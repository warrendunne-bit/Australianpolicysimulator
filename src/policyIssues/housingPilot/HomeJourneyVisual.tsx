import { compareFirstHome, firstHomeAssumptions } from './homeOwnership';

type Comparison = ReturnType<typeof compareFirstHome>;
const money = new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD', maximumFractionDigits: 0 });

export function HomeJourneyVisual({ comparison }: { comparison: Comparison }) {
  const options = [
    { label: 'Keep renting', home: comparison.renting },
    { label: 'Buy nearer', home: comparison.nearer },
    { label: 'Buy farther', home: comparison.farther },
  ];
  const buffer = firstHomeAssumptions.monthlyCashBuffer;
  const cash = options.map(({ home }) => home.monthlyCash);
  const min = Math.min(0, ...cash);
  const max = Math.max(buffer, ...cash);
  const percent = (value: number) => 100 * (value - min) / (max - min);
  const maxMinutes = Math.max(...options.map(({ home }) => home.commute.minutes));
  return <div className="home-journeys" aria-label="Home and commute comparison">
    {options.map(({ label, home }) => <article className="study-case" key={label}>
      <h4>{label}</h4>
      <div className="journey-length"><b>{home.commute.minutes} min</b><small>one way to the same workplace</small>
        <span className="journey-track" aria-hidden="true"><i style={{ width: 100 * home.commute.minutes / maxMinutes + '%' }} /></span>
      </div>
      <strong className="study-number">{money.format(home.monthlyCash)}</strong>
      <small>left per month after essentials</small>
      <div className="cash-track" aria-hidden="true">
        <i data-deficit={home.monthlyCash < 0} style={{ left: percent(Math.min(home.monthlyCash, 0)) + '%', width: Math.abs(percent(home.monthlyCash) - percent(0)) + '%' }} />
        <span className="cash-zero" style={{ left: percent(0) + '%' }} /><span className="cash-target" style={{ left: percent(buffer) + '%' }} />
      </div>
      <p className="study-verdict">{money.format(Math.abs(home.monthlyCash - buffer))} {home.monthlyCash >= buffer ? 'above' : 'below'} the {money.format(buffer)} buffer</p>
      <small>{'monthsToSave' in home ? home.monthsToSave + ' months to save deposit and costs' : 'Current rental home'}</small>
    </article>)}
  </div>;
}
