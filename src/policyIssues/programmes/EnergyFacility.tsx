import './energyFacility.css';

export type EnergyFacilityKind = 'solar' | 'wind' | 'gas' | 'coal' | 'nuclear' | 'battery';

const outline = '#283e45';
const light = '#f3ead5';
const steel = '#a0aeac';
const shade = '#566e71';

function Turbine({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M-1 0 1 0 3 36-2 36Z" fill={light} />
      <g className="energy-facility__rotor" fill={light} strokeWidth="1">
        {[0, 120, 240].map((angle) => (
          <path key={angle} transform={`rotate(${angle})`} d="M-1 1-2-5 0-19 1-20 2-6 1 0Z" />
        ))}
        <circle r="2" fill="#d4a566" />
      </g>
    </g>
  );
}

const facilities = {
  wind: (
    <>
      <Turbine x={70} y={31} scale={0.7} />
      <Turbine x={33} y={22} />
    </>
  ),
  solar: (
    <>
      <path d="M32 28v14m35-12v17M16 46v10m35-8v12" stroke={shade} strokeWidth="3.5" />
      <path d="m38 15 46 8-17 16-47-9Z" fill="#456c83" />
      <path d="m49 17-17 15m29-13L44 34m29-13L56 36M29 22l46 9" stroke="#b4d5db" strokeWidth="1.2" />
      <path d="m25 31 46 8-18 17L6 47Z" fill="#36576b" />
      <path d="m36 33-18 16m30-14L30 51m29-14L42 53M16 39l47 8" stroke="#b4d5db" strokeWidth="1.2" />
      <path d="m6 47 47 9 18-17" fill="none" stroke={light} strokeWidth="1.6" />
    </>
  ),
  gas: (
    <>
      <path d="M51 41V17h5v24m11 0V9h6v34" fill={steel} />
      <path d="M49 17h9v3h-9zm16-8h10v3H65Z" fill={shade} />
      <path d="m42 37 11-6 28 4 1 17-13 5-27-5Z" fill="#849e97" />
      <path d="m42 37 28 4 11-6-28-4Z" fill={light} />
      <path d="m70 41-1 16" fill="none" />
      <path d="M9 47h8m-4-1v-6q0-4 4-4h9" fill="none" strokeWidth="3" />
      <path d="M18 42q1-6 7-7l22 4q8 1 8 10 0 8-8 8l-23-4q-8-1-6-11Z" fill="#b28359" />
      <path d="M46 40q-7 4-6 10 0 5 5 7m-17-21q-7 4-7 11" fill="none" />
      <path d="m47 44 17 2v8l-16-2q-5-3-1-8Z" fill={steel} />
    </>
  ),
  coal: (
    <>
      <path d="m57 40 2-31h6l2 32m5 0 2-38h6l2 39" fill="#ac836a" />
      <path d="M59 15h6m9-6h6" stroke={light} strokeWidth="3" />
      <path d="m38 35 13-7 20 5v19l-14 5-19-5Z" fill="#a49172" />
      <path d="m38 35 19 4 14-6-20-5Z" fill="#d4c4aa" />
      <path d="M57 39v18m4-14 6-2m-6 6 6-2" fill="none" />
      <path d="m14 46 27-18 3 4-28 19Z" fill={steel} />
      <path d="M31 39v13m-4-10 4 10" fill="none" />
      <path d="m5 55 5-5 7-6 6 2 6 4 4 6Z" fill="#41474a" />
      <path d="m69 46 8-4 12 4v8l-8 4-12-4Z" fill={shade} />
    </>
  ),
  nuclear: (
    <>
      <path d="M48 57q9-22 4-40h22q-5 20 5 38l-10 4Z" fill="#c9cbbd" />
      <path d="M69 17q-5 19 2 39l7-2q-9-18-4-37Z" fill={steel} stroke="none" />
      <ellipse cx="63" cy="17" rx="11" ry="2.8" fill={shade} />
      <path d="m48 55 12 3 18-3" fill="none" />
      <path d="M12 43q1-15 15-18 14 0 18 15v13l-16 5-17-5Z" fill={light} />
      <path d="M12 43q14 5 33-3m-17 6v11" fill="none" />
      <path d="m39 47 9-4 15 4v9l-11 4-13-4Z" fill="#a4aaa0" />
      <path d="m39 47 13 4 11-4m-11 4v9" fill="none" />
    </>
  ),
  battery: (
    <>
      <path d="m30 26 13-7 37 7v19l-13 7-37-7Z" fill={steel} />
      <path d="m30 26 37 7 13-7-37-7Z" fill={light} />
      <path d="M67 33v19m5-19 5-3m-5 7 5-3" fill="none" />
      <path d="m9 35 13-7 38 8v18l-13 7-38-8Z" fill="#b0bbab" />
      <path d="m9 35 38 8 13-7-38-8Z" fill="#e6e5d1" />
      <path d="M47 43v18m4-15 6-3m-6 7 6-3m-42-6 6 1m-6 3 6 1m-6 3 6 1" fill="none" />
      <path d="m34 41-7 7 4 1-2 6 8-9-5-1Z" fill="#e9bd66" strokeWidth="0.9" />
    </>
  ),
};

export function EnergyFacility({ kind, className, operating = false }: {
  kind: EnergyFacilityKind;
  className?: string;
  operating?: boolean;
}) {
  return (
    <svg
      className={`energy-facility${className ? ` ${className}` : ''}`}
      data-operating={operating}
      viewBox="0 0 96 64"
      aria-hidden="true"
      focusable="false"
    >
      <ellipse cx="48" cy="58" rx="37" ry="3.4" fill="#192e2b" opacity="0.19" />
      <g stroke={outline} strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round">
        {facilities[kind]}
      </g>
    </svg>
  );
}
