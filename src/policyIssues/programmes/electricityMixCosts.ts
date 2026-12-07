import type { PolicyInput } from './types';

const hoursPerYear = 8_760;
const gigajoulesPerMWh = 3.6;
const dollarsPerMillion = 1_000_000;
const thousandsPerMillion = 1_000;

// GenCost 2025–26 final report, 2025 benchmarks from tables B.1 and B.9.
// Annual output limits use the midpoint capacity factors from B.9.
const generators = [
  {
    id: 'solar', label: 'Solar PV', buildCost: 1_621, fixedOM: 12, variableOM: 0, fuelUse: 0,
    capacityFactor: 0.255, leadYears: 3,
  },
  {
    id: 'wind', label: 'Onshore wind', buildCost: 3_248, fixedOM: 29, variableOM: 0, fuelUse: 0,
    capacityFactor: 0.385, leadYears: 5,
  },
  {
    id: 'nuclear', label: 'Hypothetical nuclear', buildCost: 10_332, fixedOM: 200, variableOM: 5.3,
    fuelUse: gigajoulesPerMWh / 0.33, capacityFactor: 0.71, leadYears: 15,
  },
  {
    id: 'gas', label: 'Open-cycle gas (small)', buildCost: 2_914, fixedOM: 17.4, variableOM: 16.1,
    fuelUse: gigajoulesPerMWh / 0.36, capacityFactor: 0.20, leadYears: 4,
  },
  {
    id: 'coal', label: 'Black coal', buildCost: 6_946, fixedOM: 64.9, variableOM: 4.7,
    fuelUse: gigajoulesPerMWh / 0.42, capacityFactor: 0.71, leadYears: 7,
  },
] as const;

const costAndDeliveryAssumptions: readonly PolicyInput[] = [
  {
    id: 'checkYear', label: 'Year to check available capacity', unit: 'years from planning start', initial: 5, min: 0, max: 40, step: 1,
    description: 'The shortfall by this year uses only equipment commissioned by then.',
  },
  {
    id: 'averageLoad', label: 'Typical annual demand', unit: '% of stress-test demand', initial: 80, min: 0, max: 100, step: 1,
    description: 'Average load across the year for the operating cost estimate.',
  },
  { id: 'gasFuelPrice', label: 'Gas fuel price', unit: 'A$ per GJ', initial: 15.3, min: 0, max: 100, step: 0.01 },
  { id: 'coalFuelPrice', label: 'Black coal fuel price', unit: 'A$ per GJ', initial: 4.15, min: 0, max: 100, step: 0.01 },
  {
    id: 'gridCostAllowance', label: 'Network and connection allowance', unit: '% of equipment build cost', initial: 10, min: 0, max: 200, step: 1,
    description: 'An illustrative allowance for connecting the mix and any shared upgrades.',
  },
  {
    id: 'gridLeadYears', label: 'Shared grid work ready in', unit: 'years from planning start', initial: 2, min: 0, max: 40, step: 1,
    description: 'Capacity can come online once its own project and the shared grid work are ready.',
  },
];

const technologyAssumptions: readonly PolicyInput[] = [
  {
    id: 'nuclearPremium', label: 'Premium on the first Australian nuclear build', unit: '% above benchmark build cost', initial: 120, min: 0, max: 500, step: 1,
    description: 'GenCost suggests an uplift for the first large-scale project. This is a long-term hypothetical.',
  },
  ...generators.flatMap((generator) => [
    { id: `${generator.id}BuildCost`, label: `${generator.label} build cost`, unit: 'A$ thousand per MW', initial: generator.buildCost, min: 0, max: 100_000, step: 1 },
    { id: `${generator.id}LeadYears`, label: `${generator.label} ready in`, unit: 'years from planning start', initial: generator.leadYears, min: 1, max: 40, step: 1 },
  ]),
  // GenCost B.5 four-hour battery, split between equipment and power-side balance of plant.
  { id: 'batteryPowerCost', label: 'Battery power equipment cost', unit: 'A$ thousand per MW', initial: 480, min: 0, max: 10_000, step: 1 },
  { id: 'batteryEnergyCost', label: 'Battery energy capacity cost', unit: 'A$ thousand per MWh', initial: 265, min: 0, max: 10_000, step: 1 },
  { id: 'batteryLeadYears', label: 'Battery ready in', unit: 'years from planning start', initial: 2, min: 1, max: 40, step: 1 },
];

export const electricityMixCostInputs = [
  ...costAndDeliveryAssumptions.map((input) => ({ ...input, assumptionGroup: 'Cost and delivery assumptions' })),
  ...technologyAssumptions.map((input) => ({ ...input, assumptionGroup: 'Technology costs and lead times' })),
];

export function estimateElectricityMixCosts(values: Readonly<Record<string, number>>, annualContractCost: number, year: number) {
  const fuelPrices = { solar: 0, wind: 0, nuclear: 1.2, gas: values.gasFuelPrice, coal: values.coalFuelPrice };
  const projects = generators.map((generator) => {
    const capacity = values[`${generator.id}MW`];
    const premium = generator.id === 'nuclear' ? values.nuclearPremium / 100 : 0;
    return {
      id: generator.id,
      label: generator.label,
      capacityMW: capacity,
      readyYear: Math.max(values.gridLeadYears, values[`${generator.id}LeadYears`]),
      buildCost: capacity * values[`${generator.id}BuildCost`] * (1 + premium) / thousandsPerMillion,
      fixedOM: capacity * generator.fixedOM / thousandsPerMillion,
      annualMWh: capacity * hoursPerYear * generator.capacityFactor,
      costPerMWh: generator.variableOM + generator.fuelUse * fuelPrices[generator.id],
    };
  });

  const storageMWh = values.storageMW * values.storageHours;
  const batteryBuildCost = (values.storageMW * values.batteryPowerCost + storageMWh * values.batteryEnergyCost) / thousandsPerMillion;
  const buildCost = (batteryBuildCost + projects.reduce((total, project) => total + project.buildCost, 0))
    * (1 + values.gridCostAllowance / 100);
  // Scale the four-hour GHD Table 6.4 battery maintenance benchmark by energy capacity.
  const fixedOM = storageMWh * 4 / thousandsPerMillion + projects.reduce((total, project) => total + project.fixedOM, 0);

  const annualDemand = values.demandMW * values.averageLoad / 100 * hoursPerYear;
  let remainingDemand = annualDemand;
  let variableCost = 0;
  for (const project of [...projects].sort((first, second) => first.costPerMWh - second.costPerMWh)) {
    const generated = Math.min(remainingDemand, project.annualMWh);
    variableCost += generated * project.costPerMWh / dollarsPerMillion;
    remainingDemand -= generated;
  }

  const battery = {
    id: 'battery' as const, label: 'Battery storage', capacityMW: values.storageMW,
    readyYear: Math.max(values.gridLeadYears, values.batteryLeadYears),
  };
  const schedule = [...projects, battery].map(({ id, label, capacityMW, readyYear }) => ({
    id, label, capacityMW, readyYear, online: capacityMW > 0 && readyYear <= year,
  }));
  const generatorTimes = projects.filter(({ capacityMW }) => capacityMW > 0).map(({ readyYear }) => readyYear);
  const onlineSettings = Object.fromEntries(schedule.map(({ id, capacityMW, online }) => [
    id === 'battery' ? 'storageMW' : `${id}MW`, online ? capacityMW : 0,
  ]));
  return {
    buildCost,
    fixedOM,
    variableCost,
    runningCost: fixedOM + variableCost + annualContractCost,
    annualUnmetGWh: remainingDemand / 1_000,
    firstGenerationYears: generatorTimes.length ? Math.min(...generatorTimes) : 0,
    fullMixYears: Math.max(battery.capacityMW > 0 ? battery.readyYear : 0, ...generatorTimes),
    onlineMW: projects.reduce((total, { id }) => total + onlineSettings[`${id}MW`], 0),
    onlineSettings,
    projects: schedule,
  };
}
