import './comparisonTrend.css';

type TrendPoint = { year: number; reference: number; proposed: number };
type TrendProps = {
  points: TrendPoint[];
  position: number;
  period: string;
  unit: string;
  referenceLabel: string;
  proposedLabel: string;
  format: (value: number) => string;
  formatTick?: (value: number) => string;
  onSelect: (position: number) => void;
  zeroFloor?: boolean;
  markers?: { position: number; label: string }[];
  markerLabel?: string;
};

export function ComparisonTrend({ points, position, period, unit, referenceLabel, proposedLabel,
  format, formatTick = format, onSelect, zeroFloor = false, markers = [], markerLabel = 'Event' }: TrendProps) {
  const selected = points.find((point) => point.year === position) ?? points[0];
  const values = points.flatMap((point) => [point.reference, point.proposed]);
  const min = zeroFloor ? Math.min(0, ...values) : Math.min(...values);
  const max = Math.max(...values);
  const magnitude = 10 ** Math.floor(Math.log10(max - min || 1));
  const step = magnitude / 2;
  const low = Math.floor(min / step) * step;
  const high = Math.max(low + step, Math.ceil(max / step) * step);
  const x = (index: number) => points.length === 1 ? 50 : 100 * index / (points.length - 1);
  const y = (value: number) => 100 * (high - value) / (high - low);
  const coords = (series: 'reference' | 'proposed') => points.map((point, index) => x(index) + ',' + y(point[series])).join(' ');
  const marker = x(points.indexOf(selected));
  return (
    <figure className="comparison-trend">
      <figcaption><strong>{unit}</strong><span>{period} {selected.year}</span></figcaption>
      <div className="comparison-trend__plot">
        <div className="comparison-trend__ticks" aria-hidden="true">
          {[high, (high + low) / 2, low].map((tick, index) => <span key={index}>{formatTick(tick)}</span>)}
        </div>
        <div className="comparison-trend__drawing">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img"
            aria-label={unit + ', ' + period + ' ' + points[0].year + ' to ' + points[points.length - 1].year}>
            {[0, 50, 100].map((line) => <line className="trend-grid" key={line} x1="0" x2="100" y1={line} y2={line} />)}
            <line className="trend-cursor" x1={marker} x2={marker} y1="0" y2="100" />
            {markers.map((event) => {
              const index = points.findIndex((point) => point.year === event.position);
              return index < 0 ? null : <line key={event.label + event.position} className="trend-event"
                x1={x(index)} x2={x(index)} y1="0" y2="6"><title>{event.label}</title></line>;
            })}
            <polyline className="trend-proposed" points={coords('proposed')} />
            <polyline className="trend-reference" points={coords('reference')} />
            {(['proposed', 'reference'] as const).map((series) => <line key={series} className={'trend-point trend-' + series}
              x1={marker} x2={marker + .001} y1={y(selected[series])} y2={y(selected[series])} />)}
          </svg>
          <input type="range" min={points[0].year} max={points[points.length - 1].year} step={1} value={selected.year}
            aria-label={'Inspect ' + period.toLowerCase() + ' on the ' + unit.toLowerCase() + ' chart'}
            disabled={points.length === 1} onChange={(event) => onSelect(Number(event.target.value))} />
        </div>
        <div className="comparison-trend__years" aria-hidden="true">
          <span style={{ left: x(0) + '%' }}>{points[0].year}</span>
          {points.length > 2 && <span style={{ left: x(Math.floor((points.length - 1) / 2)) + '%' }}>{points[Math.floor((points.length - 1) / 2)].year}</span>}
          {points.length > 1 && <span style={{ right: 0 }}>{points[points.length - 1].year}</span>}
        </div>
      </div>
      <dl className="comparison-trend__legend">
        <div><dt><i className="trend-key-reference" />{referenceLabel}</dt><dd>{format(selected.reference)}</dd></div>
        <div><dt><i className="trend-key-proposed" />{proposedLabel}</dt><dd>{format(selected.proposed)}</dd></div>
      </dl>
      {markers.some((event) => event.position >= points[0].year && event.position <= points[points.length - 1].year) &&
        <small className="trend-marker-key"><i aria-hidden="true" />{markerLabel}</small>}
    </figure>
  );
}
