import { round } from '../core/modelMath';
import type { ProgrammeInputs } from './comparison';
import { electricityMixCostInputs, estimateElectricityMixCosts } from './electricityMixCosts';
import { electricityMixId, energyIssueId } from './routes';
import type { PolicyExercise } from './types';

const thermalAvailability = 0.9;
const calmNight = {
  id: 'combined-shortfall', label: 'Calm night with disrupted fuel', hours: 12,
  solar: 0, wind: 0.1, fuelDisrupted: true, plantOutage: false,
};

const stressPeriods = [
  { id: 'calm-evening', label: 'Calm evening', hours: 4, solar: 0, wind: 0.1, fuelDisrupted: false, plantOutage: false },
  { id: 'fuel-disruption', label: 'Daytime fuel disruption', hours: 4, solar: 0.5, wind: 0.45, fuelDisrupted: true, plantOutage: false },
  calmNight,
  { id: 'plant-outage', label: 'Calm evening with a large plant offline', hours: 4, solar: 0, wind: 0.1, fuelDisrupted: false, plantOutage: true },
];

function stressBalance(values: ProgrammeInputs, period: (typeof stressPeriods)[number]) {
  const { solarMW, windMW, gasMW, coalMW, nuclearMW, storageMW, storageHours } = values;
  const fuelLoss = period.fuelDisrupted ? values.fuelLoss / 100 : 0;
  const availableGas = gasMW * (1 - (1 - values.independentGas / 100) * fuelLoss) * thermalAvailability;
  const availableCoal = coalMW * (1 - (1 - values.independentCoal / 100) * fuelLoss) * thermalAvailability;
  const availableNuclear = nuclearMW * thermalAvailability;
  const lostOutput = period.plantOutage
    ? Math.min(values.outageMW, Math.max(availableGas, availableCoal, availableNuclear))
    : 0;
  const generation = solarMW * period.solar + windMW * period.wind
    + availableGas + availableCoal + availableNuclear - lostOutput;
  const energyGap = Math.max(0, values.demandMW - generation) * period.hours;
  const energyFromStorage = Math.min(energyGap, storageMW * period.hours, storageMW * storageHours);
  const demandMWh = values.demandMW * period.hours;
  const batteryMWh = round(energyFromStorage);
  const unmetMWh = round(energyGap - energyFromStorage);
  return {
    hours: period.hours, demandMWh, generationMWh: round(demandMWh - batteryMWh - unmetMWh), batteryMWh, unmetMWh,
  };
}

export function getElectricityMixSnapshot(values: ProgrammeInputs, year: number) {
  const independentCapacity = (values.gasMW * values.independentGas + values.coalMW * values.independentCoal) / 100;
  const annualContractCost = independentCapacity * values.contractCost / 1_000;
  const { onlineSettings, ...costs } = estimateElectricityMixCosts(values, annualContractCost, year);
  return {
    ...costs, independentCapacity, annualContractCost,
    calmNight: stressBalance({ ...values, ...onlineSettings }, calmNight),
  };
}

export type ElectricityMixSnapshot = ReturnType<typeof getElectricityMixSnapshot>;

export const electricityMix: PolicyExercise = {
  id: electricityMixId,
  issueId: energyIssueId,
  title: 'How different energy mixes hold up under stress',
  description: 'Compare what two new-build mixes cost to build and run, when they come online, and how much power they can deliver through disruptions. Australian federal law currently bars approval of civilian nuclear power plants. The hypothetical nuclear option assumes a change to law.',
  inputs: [
    { id: 'solarMW', label: 'Solar capacity', unit: 'MW', reference: 60, initial: 60, min: 0, max: 500, step: 5 },
    { id: 'windMW', label: 'Wind capacity', unit: 'MW', reference: 70, initial: 90, min: 0, max: 500, step: 5 },
    { id: 'nuclearMW', label: 'Hypothetical nuclear capacity', unit: 'MW', reference: 0, initial: 0, min: 0, max: 500, step: 5 },
    { id: 'gasMW', label: 'Gas-fired capacity', unit: 'MW', reference: 50, initial: 50, min: 0, max: 500, step: 5 },
    { id: 'coalMW', label: 'Coal-fired capacity', unit: 'MW', reference: 60, initial: 40, min: 0, max: 500, step: 5 },
    { id: 'storageMW', label: 'Storage discharge capacity', unit: 'MW', reference: 25, initial: 25, min: 0, max: 500, step: 5 },
    {
      id: 'storageHours', label: 'Storage duration at full discharge', unit: 'hours', reference: 4, initial: 4, min: 1, max: 48, step: 1,
      description: '25 MW for 4 hours stores 100 MWh of usable energy.',
    },
    {
      id: 'independentGas', label: 'Gas fuel needs covered by independent suppliers', unit: '%', reference: 20, initial: 60, min: 0, max: 100, step: 5,
      description: 'Share that can still reach gas plants if the other suppliers or their delivery routes are disrupted.',
    },
    {
      id: 'independentCoal', label: 'Coal fuel needs covered by independent suppliers', unit: '%', reference: 40, initial: 60, min: 0, max: 100, step: 5,
      description: 'Share that can still reach coal plants if the other suppliers or their delivery routes are disrupted.',
    },
    { id: 'demandMW', label: 'Electricity demand', unit: 'MW', initial: 105, min: 0, max: 1_000, step: 5 },
    { id: 'fuelLoss', label: 'Loss of fuel from exposed suppliers', unit: '%', initial: 75, min: 0, max: 100, step: 5 },
    { id: 'outageMW', label: 'Available capacity lost in a plant outage', unit: 'MW', initial: 40, min: 0, max: 500, step: 5 },
    {
      id: 'contractCost', label: 'Annual cost of alternative fuel contracts', unit: 'A$ thousand per MW covered', initial: 35, min: 0, max: 500, step: 5,
      description: 'An assumed fee for each MW of gas and coal capacity whose fuel needs are covered by independent suppliers.',
    },
    ...electricityMixCostInputs,
  ],
  calculate: (values) => {
    const { solarMW, windMW, nuclearMW, gasMW, coalMW, storageMW, storageHours } = values;
    const costs = getElectricityMixSnapshot(values, values.checkYear);
    const stressOutcomes = stressPeriods.map((period) => ({
      id: period.id,
      label: period.label,
      description: `${period.hours} hours after the full mix is online`,
      value: stressBalance(values, period).unmetMWh,
      unit: 'MWh unmet',
      decimals: 1,
    }));
    return [
      { id: 'build-cost', label: 'Total cost to build', value: costs.buildCost, unit: 'A$ million', decimals: 1, description: 'Includes a network allowance. 2025–26 dollars, before financing.' },
      { id: 'running-cost', label: 'Annual cost to run the full mix', value: costs.runningCost, unit: 'A$ million per year', decimals: 1, description: 'Maintenance, fuel and alternative fuel contracts in 2025–26 dollars' },
      { id: 'full-mix-online', label: 'Time until the full mix is online', value: costs.fullMixYears, unit: 'years from planning start' },
      { id: 'first-generation-online', label: 'Time until first generation is online', value: costs.firstGenerationYears, unit: 'years from planning start' },
      { id: 'generation-by-year', label: `Generation capacity online by year ${values.checkYear}`, value: costs.onlineMW, unit: 'MW' },
      { id: 'shortfall-by-year', label: `Calm night shortfall in year ${values.checkYear}`, value: costs.calmNight.unmetMWh, unit: 'MWh unmet', decimals: 1, description: '12 hours of disrupted fuel, using the mix online by this year' },
      ...stressOutcomes,
      { id: 'annual-unmet', label: 'Demand uncovered in the annual energy budget', value: costs.annualUnmetGWh, unit: 'GWh per year', decimals: 1 },
      { id: 'fixed-om', label: 'Annual fixed operating and maintenance cost', value: costs.fixedOM, unit: 'A$ million per year', decimals: 1 },
      { id: 'variable-om', label: 'Annual fuel and variable operating cost', value: costs.variableCost, unit: 'A$ million per year', decimals: 1 },
      { id: 'alternative-fuel-cost', label: 'Annual cost of alternative fuel contracts', value: costs.annualContractCost, unit: 'A$ million per year', decimals: 2 },
      { id: 'installed-generation', label: 'Total installed generation capacity', value: solarMW + windMW + nuclearMW + gasMW + coalMW, unit: 'MW' },
      { id: 'exposed-fossil-capacity', label: 'Gas and coal capacity reliant on exposed suppliers', value: gasMW + coalMW - costs.independentCapacity, unit: 'MW', decimals: 1 },
      { id: 'usable-storage', label: 'Usable energy in storage at the start of each test', value: storageMW * storageHours, unit: 'MWh' },
    ];
  },
  assumptions: [
    'Each test starts separately with the same demand and a full store. Solar supplies 50% of its installed capacity by day in the example and zero at night. Wind supplies 45% by day and 10% during calm periods. These are assumed conditions.',
    'Gas, coal and nuclear can supply 90% of installed capacity before disruptions. In a fuel shock, the chosen loss applies only to the exposed shares of gas and coal fuel. Independent supplies must have fuel and a working route for the whole period. Nuclear fuel is assumed to be on hand.',
    'In the plant outage test, the lost power is capped by the available output of the largest gas, coal or nuclear fleet. Storage covers the remaining gap within its discharge limit and the energy it held at the start of the test.',
    'Both cases are new builds. Build costs cover generation, battery equipment and a network allowance in 2025–26 Australian dollars, before financing and retirement costs. GenCost 2025–26 tables B.1, B.5 and B.9 provide the equipment, generation maintenance and fuel benchmarks. The nuclear case uses the large-scale benchmark and the first-project premium from Table 2-1. Costs scale by capacity for this comparison.',
    'The annual energy budget uses a typical average load. It assigns energy to the lowest running-cost plants first, within their annual output limits. The budget includes fixed maintenance, fuel, variable operating costs and alternative fuel contracts. It uses annual totals. The short-period tests assess timing and storage, while annual charging losses and plant start-up costs sit outside the budget.',
    'Annual output limits use 25.5% of full-year capacity for solar, 38.5% for wind, 71% for coal and nuclear, and 20% for small open-cycle gas. Nuclear fuel costs use A$1.20 per GJ. Battery maintenance scales from the four-hour benchmark in GHD’s technology review for AEMO.',
    'Projects start planning in parallel, and each technology comes online as one block. Lead times include approvals, construction and connection. Capacity can start operating once its own project and shared grid works are ready. The year check uses commissioned assets from the selected mix and assumes fuel contracts and battery charging are ready when those assets come online.',
  ],
};
