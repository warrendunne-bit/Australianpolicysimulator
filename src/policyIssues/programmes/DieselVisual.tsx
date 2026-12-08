import { ComparisonTrend } from '../../components/ComparisonTrend';
import { referenceProgrammeInputs, type ProgrammeInputs } from './comparison';
import { dieselResilience, dieselSupply } from './dieselResilience';

const amount = new Intl.NumberFormat('en-AU', { maximumFractionDigits: 1 });
const litres = (value: number) => amount.format(value) + ' ML';

function DailySupply({ title, supply, day, duration, onSelect }: {
  title: string; supply: ReturnType<typeof dieselSupply>; day: number; duration: number; onSelect: (day: number) => void;
}) {
  const { remaining, delivered, unmet } = supply.onDay(day);
  const fraction = supply.reserveVolume ? remaining / supply.reserveVolume : 0;
  const shortage = Math.floor(supply.daysFullyCovered + 1e-9) + 1;
  const surplus = Math.max(0, supply.continuedLocalProduction + supply.continuedImports - supply.dailyDemand);
  const flows = [
    { key: 'local', label: 'Australian production', volume: supply.continuedLocalProduction },
    { key: 'imports', label: 'Imports arriving', volume: supply.continuedImports },
    { key: 'reserve', label: 'Delivered from reserve', volume: delivered },
    { key: 'gap', label: 'Unmet demand', volume: unmet },
  ];
  return (
    <article className="study-case">
      <h4>{title}</h4>
      <div className="stock-reading">
        <span className="stock-tank" aria-hidden="true"><i style={{ height: fraction * 100 + '%' }} /></span>
        <div><small>Reserve at end of day {day}</small><strong>{litres(remaining)}</strong><small>Started with {litres(supply.reserveVolume)}</small></div>
      </div>
      <dl className="daily-supply">
        {flows.slice(0, 3).map((flow) => <div key={flow.key}><dt><i className={'flow-key flow-' + flow.key} />{flow.label}</dt><dd>{litres(flow.volume)}</dd></div>)}
        <div><dt>Daily demand</dt><dd>{litres(supply.dailyDemand)}</dd></div>
      </dl>
      <div className="daily-cover" aria-hidden="true">{flows.map((flow) => <i className={'flow-' + flow.key} key={flow.key}
        style={{ width: 100 * flow.volume / (supply.dailyDemand + surplus) + '%' }} />)}</div>
      <p className="study-verdict">{unmet > 0 && <i className="flow-key flow-gap" />}{unmet > 0 ? litres(unmet) + ' of demand unmet' : 'Daily demand met'}</p>
      {surplus > .000001 && <p>Supply exceeds demand by {litres(surplus)}.</p>}
      {shortage <= duration ? <button type="button" className="study-link" onClick={() => onSelect(shortage)}>First shortage · day {shortage} <span aria-hidden="true">↗</span></button>
        : <small>Full supply throughout the disruption</small>}
    </article>
  );
}

export function DieselVisual({ values, day, onSelect }: { values: ProgrammeInputs; day: number; onSelect: (day: number) => void }) {
  const duration = values.disruptionDays;
  const reference = dieselSupply(referenceProgrammeInputs(dieselResilience.inputs, values));
  const proposed = dieselSupply(values);
  const points = Array.from({ length: duration }, (_, i) => ({
    year: i + 1, reference: reference.stockAfter(i + 1), proposed: proposed.stockAfter(i + 1),
  }));
  return <>
    <div className="study-day">
      <label htmlFor="diesel-inspect">Inspect day <b>{day} of {duration}</b></label>
      <button type="button" aria-label="Previous day" disabled={day === 1} onClick={() => onSelect(day - 1)}>−</button>
      <input id="diesel-inspect" type="range" min={1} max={duration} value={day} disabled={duration === 1}
        onChange={(event) => onSelect(Number(event.target.value))} />
      <button type="button" aria-label="Next day" disabled={day === duration} onClick={() => onSelect(day + 1)}>+</button>
    </div>
    <div className="study-pair">
      <DailySupply title="Reference" supply={reference} day={day} duration={duration} onSelect={onSelect} />
      <DailySupply title="Your scenario" supply={proposed} day={day} duration={duration} onSelect={onSelect} />
    </div>
    <ComparisonTrend points={points} position={day} period="Day" unit="Reserve remaining at the end of each day"
      referenceLabel="Reference" proposedLabel="Your scenario" format={litres} zeroFloor onSelect={onSelect} markerLabel="First shortage"
      markers={[reference, proposed].map((supply, index) => ({ position: Math.floor(supply.daysFullyCovered + 1e-9) + 1,
        label: (index ? 'Your scenario' : 'Reference') + ' first shortage' }))} />
  </>;
}
