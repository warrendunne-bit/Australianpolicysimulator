import { referenceProgrammeInputs, type ProgrammeInputs } from './comparison';
import { preventionCapacity } from './households';
import type { PolicyInput } from './types';

const count = new Intl.NumberFormat('en-AU');
const limits = [
  { key: 'willingAdults', label: 'Adults willing to enrol' },
  { key: 'fundedPlaces', label: 'Funded places' },
  { key: 'staffedPlaces', label: 'Places staff can deliver' },
] as const;

export function HealthCapacityVisual({ values, inputs }: { values: ProgrammeInputs; inputs: readonly PolicyInput[] }) {
  const cases = [
    { label: 'Reference', ...preventionCapacity(referenceProgrammeInputs(inputs, values)) },
    { label: 'Your scenario', ...preventionCapacity(values) },
  ];
  const max = Math.max(1, ...cases.flatMap((item) => limits.map(({ key }) => item[key])));
  return <div className="study-pair">
    {cases.map((item) => <article className="study-case" key={item.label}>
      <h4>{item.label}</h4>
      <strong className="study-number">{count.format(item.participants)} <small>adults enrolled</small></strong>
      <div className="capacity-bars">
        {limits.map(({ key, label }) => <div className="capacity-row" key={key}>
          <div><span>{label}</span><b>{count.format(item[key])}</b></div>
          <span className="capacity-track" aria-hidden="true"><i style={{ width: 100 * item[key] / max + '%' }} /></span>
          {item[key] === item.participants && <small>Limits enrolment</small>}
        </div>)}
      </div>
      <p className="study-verdict">{count.format(item.waiting)} willing adults without a place</p>
    </article>)}
  </div>;
}
