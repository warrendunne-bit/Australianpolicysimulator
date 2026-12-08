import { useState } from 'react';
import {
  BASELINE_COMPARISON_OUTCOMES,
  type BaselineComparison,
  type OutcomeScores,
} from '../simulation/model';
import { formatMoney, formatPercent } from './formatters';
import { ComparisonTrend } from './ComparisonTrend';

export function BaselineComparisonPanel({ comparison, selectedYear, onYearChange }: {
  comparison: BaselineComparison; selectedYear: number; onYearChange: (year: number) => void;
}) {
  type Metric = (typeof BASELINE_COMPARISON_OUTCOMES)[number]['key'];
  const [metric, setMetric] = useState<Metric>('wellbeing');
  const scenario = comparison.scenario.history[selectedYear - 1];
  const baseline = comparison.baseline.history[selectedYear - 1];
  const points = comparison.scenario.history.map((annual, index) => ({
    year: annual.year, reference: comparison.baseline.history[index][metric], proposed: annual[metric],
  }));
  const rows = BASELINE_COMPARISON_OUTCOMES.map((definition) => ({
    key: definition.key,
    label: definition.label,
    value: formatOutcome(definition.key, scenario[definition.key]),
    baseline: formatOutcome(definition.key, baseline[definition.key]),
    delta: scenario[definition.key] - baseline[definition.key],
    lowerIsBetter: definition.lowerIsBetter,
  }));

  return (
    <section className="section-block baseline-panel">
      <div>
        <h2>Baseline comparison · Year {selectedYear}</h2>
        <p>Compare your enacted settings with the Balanced baseline across the same years and event shocks.</p>
      </div>
      <label className="baseline-measure">Chart measure
        <select value={metric} onChange={(event) => setMetric(event.target.value as Metric)}>
          {BASELINE_COMPARISON_OUTCOMES.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      <ComparisonTrend points={points} position={selectedYear} period="Year" unit={metric === 'governmentBalance'
        ? 'Government balance (A$ billion)' : metric === 'economicGrowth' ? 'Economic growth (%)' : rows.find((row) => row.key === metric)!.label + ' (index points)'}
        referenceLabel="Balanced baseline" proposedLabel="Your scenario" format={(value) => formatOutcome(metric, value)}
        formatTick={(value) => value.toLocaleString('en-AU', { maximumFractionDigits: 3 })}
        markers={comparison.scenario.history.filter((row) => row.activeEvents.length > 0).map((row) => ({
          position: row.year, label: row.activeEvents.join(', '),
        }))} onSelect={onYearChange} />
      <p>Active events in year {selectedYear} · {scenario.activeEvents.join(', ') || 'None'}</p>
      <div className="baseline-grid">
        {rows.map((row) => (
          <article key={row.label}>
            <span>{row.label}</span>
            <strong>{row.value}</strong>
            <small>Baseline: {row.baseline}</small>
            <small className={row.delta * (row.lowerIsBetter ? -1 : 1) < 0 ? 'movement-badge is-negative' : 'movement-badge'}>
              {row.delta > 0 ? '+' : ''}{row.delta.toFixed(1)} {row.key === 'governmentBalance' ? 'A$b' : row.key === 'economicGrowth' ? 'pp' : 'pts'}
            </small>
          </article>
        ))}
      </div>
    </section>
  );
}

function formatOutcome(key: keyof OutcomeScores, value: number | string) {
  if (typeof value !== 'number') return String(value);
  if (key === 'economicGrowth') return formatPercent(value);
  if (key === 'governmentBalance') return formatMoney(value);
  return value.toFixed(1);
}
