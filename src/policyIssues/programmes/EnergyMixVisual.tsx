import { useEffect, useState, type Ref } from 'react';
import { referenceProgrammeInputs, type ProgrammeInputs } from './comparison';
import { electricityMix, getElectricityMixSnapshot, type ElectricityMixSnapshot } from './electricityMix';
import { EnergyFacility, type EnergyFacilityKind } from './EnergyFacility';
import './energyMixVisual.css';

const amount = new Intl.NumberFormat('en-AU', { maximumFractionDigits: 1 });
const money = new Intl.NumberFormat('en-AU', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const sourceNames: Record<EnergyFacilityKind, string> = {
  solar: 'Solar', wind: 'Wind', gas: 'Gas', coal: 'Coal', nuclear: 'Nuclear*', battery: 'Battery',
};

function MixCost({ label, value, scale }: { label: string; value: number; scale: number }) {
  return (
    <div className="mix-cost">
      <span>{label}</span>
      <strong>A${money.format(value)}<small>m</small></strong>
      <div className="mix-cost__track" aria-hidden="true"><i style={{ width: `${scale > 0 ? value / scale * 100 : 0}%` }} /></div>
    </div>
  );
}

function NightBalance({ balance, expanded }: { balance: ElectricityMixSnapshot['calmNight']; expanded: boolean }) {
  const flows = [
    { id: 'generation', label: 'Generation', value: balance.generationMWh },
    { id: 'battery', label: 'Battery', value: balance.batteryMWh },
    { id: 'unmet', label: 'Unmet', value: balance.unmetMWh },
  ];
  return (
    <div className="mix-card__night">
      <div className="mix-night__headline">
        <h4>Calm-night shortfall</h4>
        <strong>{amount.format(balance.unmetMWh)} MWh</strong>
      </div>
      {balance.demandMWh > 0 ? (
        <>
          <div className="mix-night__bar" aria-hidden="true">
            {flows.map((flow) => <i key={flow.id} data-flow={flow.id} style={{ width: `${flow.value / balance.demandMWh * 100}%` }} />)}
          </div>
          {expanded
            ? <div className="mix-night__key">{flows.map((flow) => (
                <span key={flow.id}><i data-flow={flow.id} aria-hidden="true" />{flow.label} <b>{amount.format(flow.value)} MWh</b></span>
              ))}</div>
            : <p>{amount.format(balance.demandMWh - balance.unmetMWh)} of {amount.format(balance.demandMWh)} MWh supplied over {balance.hours} hours.</p>}
        </>
      ) : <p>No electricity demand in this test.</p>}
    </div>
  );
}

function MixCard({ proposed, snapshot, sources, night, maxBuild, maxRun, maxCapacity }: {
  proposed?: boolean; snapshot: ElectricityMixSnapshot; sources: EnergyFacilityKind[]; night: boolean;
  maxBuild: number; maxRun: number; maxCapacity: number;
}) {
  const sites = sources.map((id) => snapshot.projects.find((project) => project.id === id)!);
  const columns = { gridTemplateColumns: `repeat(${sites.length || 1}, minmax(0, 1fr))` };
  const stateOf = (project: ElectricityMixSnapshot['projects'][number]) =>
    project.capacityMW === 0 ? 'absent' : project.online ? 'online' : 'planned';
  return (
    <article className="mix-card" data-mix={proposed ? 'proposed' : 'reference'} aria-label={proposed ? 'Proposed energy mix' : 'Reference energy mix'}>
      <header className="mix-card__heading">
        <h3>{proposed ? 'Proposed mix' : 'Reference mix'}</h3>
        <span className="mix-card__online"><b>{amount.format(snapshot.onlineMW)} MW</b> generation online</span>
      </header>
      <div className="mix-landscape" data-night={night} aria-hidden="true">
        <span className="mix-landscape__light" />
        <div className="mix-landscape__sites" style={columns}>
          {sites.map((site) => (
            <span className="mix-landscape__facility" key={site.id} data-state={stateOf(site)} data-source={site.id}>
              {site.capacityMW > 0 && <EnergyFacility kind={site.id} operating={night && site.online} />}
            </span>
          ))}
        </div>
      </div>
      <div className="mix-sites" style={columns} aria-label="Commissioning schedule">
        {sites.map((site) => (
          <div className="mix-site" key={site.id} data-state={stateOf(site)}>
            <b>{sourceNames[site.id]}</b>
            <span>{site.capacityMW === 0 ? 'Absent' : site.online ? `Online Y${site.readyYear}` : `Due Y${site.readyYear}`}</span>
            {site.capacityMW > 0 && <small>{amount.format(site.capacityMW)} MW</small>}
            <span className="mix-site__capacity" aria-hidden="true"><i style={{ width: `${site.capacityMW / maxCapacity * 100}%` }} /></span>
          </div>
        ))}
      </div>
      <p className="mix-card__milestones">
        {snapshot.firstGenerationYears > 0 ? `First generation in year ${snapshot.firstGenerationYears}` : 'No generation planned'}
        {' · '}{snapshot.fullMixYears > 0 ? `Full mix in year ${snapshot.fullMixYears}` : 'No projects planned'}
      </p>
      <div className="mix-card__costs">
        <MixCost label="Cost to build" value={snapshot.buildCost} scale={maxBuild} />
        <MixCost label="Annual cost to run" value={snapshot.runningCost} scale={maxRun} />
      </div>
      <NightBalance balance={snapshot.calmNight} expanded={night} />
    </article>
  );
}

export function EnergyMixVisual({ id, sectionRef, values, inspectionYear, pending, onYearChange, onEdit }: {
  id: string; sectionRef: Ref<HTMLElement>; values: ProgrammeInputs; inspectionYear: number;
  pending: boolean; onYearChange: (year: number) => void; onEdit: () => void;
}) {
  const [night, setNight] = useState(false);
  const [playing, setPlaying] = useState(false);
  const year = values.checkYear;
  const reference = getElectricityMixSnapshot(referenceProgrammeInputs(electricityMix.inputs, values), year);
  const proposed = getElectricityMixSnapshot(values, year);
  const lastYear = Math.max(1, reference.fullMixYears, proposed.fullMixYears, inspectionYear);
  const sources = (Object.keys(sourceNames) as EnergyFacilityKind[]).filter((id) =>
    [reference, proposed].some((mix) => mix.projects.some((project) => project.id === id && project.capacityMW > 0)));
  const maxBuild = Math.max(reference.buildCost, proposed.buildCost);
  const maxRun = Math.max(reference.runningCost, proposed.runningCost);
  const maxCapacity = Math.max(1, ...reference.projects.map((site) => site.capacityMW), ...proposed.projects.map((site) => site.capacityMW));

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      const next = Math.min(year + 1, lastYear);
      onYearChange(next);
      if (next === lastYear) setPlaying(false);
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [playing, year, lastYear, onYearChange]);

  function selectYear(next: number) {
    setPlaying(false);
    onYearChange(next);
  }

  function togglePlayback() {
    if (!playing && year >= lastYear) onYearChange(0);
    setPlaying(!playing);
  }

  return (
    <section id={id} className="mix-atlas" aria-labelledby="mix-atlas-title" ref={sectionRef} tabIndex={-1}>
      <header className="mix-atlas__header">
        <div>
          <h2 id="mix-atlas-title" tabIndex={-1}>Compare energy mixes</h2>
          <p>Build and test two electricity mixes in an illustrated landscape of the NSW Southern Tablelands.</p>
        </div>
        <div className="mix-atlas__modes" role="group" aria-label="Landscape view">
          <button type="button" aria-pressed={!night} onClick={() => setNight(false)}>Build-out</button>
          <button type="button" aria-pressed={night} onClick={() => setNight(true)}>Calm night</button>
        </div>
      </header>
      <div className="mix-atlas__timeline" role="group" aria-label="Commissioning timeline">
        <output className="mix-atlas__year" htmlFor="mix-year">Year {year}</output>
        <div className="mix-atlas__track">
          <label className="sr-only" htmlFor="mix-year">Year from planning start</label>
          <input id="mix-year" type="range" min={0} max={lastYear} step={1} value={year}
            aria-valuetext={`Year ${year} from planning start`} onChange={(event) => selectYear(Number(event.currentTarget.value))} />
          <div className="mix-atlas__range-labels"><span>Planning start</span><span>Year {lastYear}</span></div>
        </div>
        <div className="mix-atlas__steps">
          <button type="button" aria-label="Previous year" disabled={year === 0} onClick={() => selectYear(year - 1)}>‹</button>
          <button type="button" aria-label={playing ? 'Pause timeline' : 'Play timeline'} onClick={togglePlayback}>{playing ? 'Pause' : 'Play'}</button>
          <button type="button" aria-label="Next year" disabled={year >= lastYear} onClick={() => selectYear(year + 1)}>›</button>
        </div>
      </div>
      <p className="mix-atlas__assumption">{night
        ? `Over 12 hours, solar output falls to zero and wind runs at 10%. Exposed fuel supplies fall by ${values.fuelLoss}%. Commissioned batteries start full.`
        : 'Step through the years to see when each project and its grid connection are ready. Faded facilities are still planned.'}</p>
      {pending && <p className="programme-pending">Your mix settings have edits. Choose Compare scenarios to apply them.</p>}
      <div className="mix-atlas__cards">
        <MixCard snapshot={reference} sources={sources} night={night} maxBuild={maxBuild} maxRun={maxRun} maxCapacity={maxCapacity} />
        <MixCard proposed snapshot={proposed} sources={sources} night={night} maxBuild={maxBuild} maxRun={maxRun} maxCapacity={maxCapacity} />
      </div>
      <footer className="mix-atlas__footer">
        <p>Costs cover the full mix in 2025–26 Australian dollars. Build costs include grid connection and exclude financing.
          {sources.includes('nuclear') && ' *Nuclear assumes a change to Australian law.'}</p>
        <button type="button" className="mix-atlas__edit" onClick={() => { setPlaying(false); onEdit(); }}>Edit mix settings <span aria-hidden="true">↓</span></button>
      </footer>
    </section>
  );
}
