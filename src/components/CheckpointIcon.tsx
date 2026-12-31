import type { ReactElement } from 'react';
import type { CheckpointIconName } from '../data/checkpoints';

// Small, self-contained HUD glyphs. Flat facets stay crisp at 20–32 px in both webviews.
const gold = '#ffd374';
const bronze = '#c87735';
const light = '#e3fcff';
const ice = '#65edff';
const blue = '#278bee';
const violet = '#ba9aff';
const ink = '#102044';

function nexus(rank: number) {
  return <>
    <path fill={bronze} d="M1 21 8 13 16 4 24 13 31 21 16 28Z" />
    <path fill={gold} d="M2 21 9 11 10 18 16 22 22 18 23 11 30 21 23 19 16 25 9 19Z" />
    <path fill={ink} d="M9 16 16 1 23 16 16 21Z" />
    <path fill={blue} d="M11 15 16 3 21 15 16 19Z" />
    <path fill={ice} d="M11 15 16 3V19Z" />
    <path fill={light} d="M16 4 18 13 16 16 14 13Z" />
    {Array.from({ length: rank }, (_, i) => (
      <rect key={i} x={14.5 + (i - (rank - 1) / 2) * 4.5} y="27" width="3" height="3" rx=".6" fill={ice} />
    ))}
  </>;
}

const glyphs: Record<CheckpointIconName, ReactElement> = {
  nat: nexus(2), third: nexus(3), fourth: nexus(4), fifth: nexus(5),
  by: <>
    <path fill={gold} d="M2 8 11 3 8 10 5 16 10 20 6 25 1 18ZM30 8 21 3 24 10 27 16 22 20 26 25 31 18ZM8 27 16 21 24 27 16 30Z" />
    <circle cx="16" cy="14" r="9" fill={blue} stroke={ice} strokeWidth="1.5" />
    <circle cx="16" cy="14" r="6" fill={ink} />
    <path fill={ice} d="M16 7 21 14 16 21 11 14Z" /><circle cx="16" cy="14" r="2.5" fill={light} />
  </>,
  vc: <>
    <circle cx="16" cy="13" r="9" fill={violet} /><circle cx="19" cy="10" r="8" fill={ink} />
    <path fill={gold} d="M3 5 10 18 16 22 22 18 29 5 27 21 16 30 5 21Z" />
    <path fill={bronze} d="M4 12 9 21 16 26 23 21 28 12 26 22 16 30 6 22Z" />
    <path fill={light} d="M19 3 20 9 25 10 20 12 19 17 17 12 13 10 17 9Z" />
  </>,
  vr: <>
    <path fill={gold} d="M4 8 12 3 12 9 7 12 7 21 1 26ZM28 8 20 3 20 9 25 12 25 21 31 26Z" />
    <path fill={bronze} d="M5 23 12 17H20L27 23 24 29H8Z" />
    <path fill={gold} d="M5 23 11 19H21L27 23 22 25H10Z" />
    <path fill={blue} stroke={ice} strokeWidth="1.5" d="M10 12 16 9 22 12V20L16 23 10 20Z" />
    <path fill={light} d="M16 11 19 16 16 21 13 16Z" />
  </>,
  vs: <>
    <ellipse cx="16" cy="16" rx="7" ry="12" transform="rotate(36 16 16)" fill={ink} stroke={ice} strokeWidth="3" />
    <path fill={gold} d="M1 22 9 11 19 4 28 3 20 7 11 14 5 25ZM31 10 23 21 13 28 4 29 12 25 21 18 27 7Z" />
    <path fill={light} d="M16 8 18 14 24 16 18 18 16 24 14 18 8 16 14 14Z" />
  </>,
  bf: <>
    <path fill={bronze} d="M2 12 7 6 11 17 21 17 25 6 30 12 28 23 21 28H11L4 23Z" />
    <path fill={gold} d="M2 12 9 16 16 24 23 16 30 12 24 23 16 27 8 23Z" />
    <path fill="#ff7342" d="M16 2Q16 9 21 11L22 7Q25 15 16 21Q6 15 12 8L13 11Z" />
    <path fill="#fffac0" d="M16 9 19 16 16 20 13 16Z" />
    <path fill={ice} d="M2 24 11 28 5 29ZM30 24 21 28 27 29Z" />
  </>,
  vt: <>
    <path fill={gold} d="M3 23 5 7 10 14 10 21 15 25V30ZM29 23 27 7 22 14 22 21 17 25V30Z" />
    <path fill={violet} d="M16 1 22 11 16 24 10 11Z" /><path fill={light} d="M16 2V20L12 11Z" />
    <path fill={ice} d="M2 14 6 23 12 28 2 24ZM30 14 26 23 20 28 30 24Z" />
  </>,
  vb: <>
    <path fill={gold} d="M2 20 5 8 9 4 10 17 15 20 14 27 6 23 2 28ZM30 20 27 8 23 4 22 17 17 20 18 27 26 23 30 28Z" />
    <path fill={blue} d="M10 12 16 5 22 12 20 22 16 29 12 22Z" />
    <path fill={ice} d="M12 12 16 7 20 12 16 16ZM12 17 16 20 20 17V21L16 25 12 21Z" />
    <path fill={light} d="M4 16 7 9V17L4 20ZM28 16 25 9V17L28 20Z" />
  </>,
  vf: <>
    <ellipse cx="16" cy="17" rx="13" ry="6" fill="none" stroke={gold} strokeWidth="3" />
    <path fill={gold} d="M16 1 21 10 16 29 11 10Z" />
    <path fill={ink} d="M16 6 20 15 16 25 12 15Z" /><path fill={ice} d="M16 8 18 15 16 22 14 15Z" />
    <path fill={light} d="M2 7 9 13 4 17ZM30 7 23 13 28 17Z" />
  </>,
  dt: <>
    <path fill="#7652d8" d="M15 2 11 15 16 27 5 24 2 16 6 19 7 10ZM20 5 29 13 25 17 28 22 16 30 21 17Z" />
    <path fill={violet} d="M15 2 12 14 15 20 8 15ZM20 5 27 13 22 17Z" />
    <path fill="#70ffcd" d="M18 8 20 17 16 26 14 17Z" />
  </>,
  gateway: <>
    <path fill={gold} d="M2 27 5 11 16 2 27 11 30 27 23 25 22 13 16 9 10 13 9 25Z" />
    <path fill={blue} d="M11 25 12 15 16 11 20 15 21 25Z" />
    <path fill={ice} d="M16 13 18 26H14Z" /><path fill={bronze} d="M3 28 16 24 29 28 16 30Z" />
  </>,
  warp: <>
    <ellipse cx="16" cy="16" rx="10" ry="13" fill="#2436a5" stroke={violet} strokeWidth="2.5" />
    <path fill={ice} d="M24 8C10 1 6 22 18 23 7 15 18 6 24 8ZM8 24C22 31 26 10 14 9 25 17 14 26 8 24Z" />
    <path fill={light} d="M16 9 18 15 29 16 18 17 16 23 14 17 3 16 14 15Z" />
  </>,
  blink: <>
    <path fill="#6259d5" d="M1 6 11 16 1 26 5 16Z" /><path fill={violet} d="M7 4 20 16 7 28 13 16Z" />
    <path fill={ice} d="M14 2 30 16 14 30 21 16Z" /><path fill={light} d="M22 8 30 16 22 24 25 16Z" />
  </>,
  charge: <>
    <path fill="#ff9851" d="M1 14 19 5 11 14ZM3 29 16 17 22 18ZM11 30 25 17 24 23Z" />
    <path fill={gold} d="M4 23 22 4 30 2 27 12 10 24 16 16Z" /><path fill={light} d="M5 23 23 5 29 3 17 15Z" />
  </>,
  storm: <>
    <path stroke={violet} strokeWidth="2.5" fill="none" d="M10 4 4 12 9 15 3 23M23 27 29 20 24 16 29 8" />
    <path fill={violet} d="M16 2H25L18 12H25L8 31 13 19H7Z" /><path fill={light} d="M18 3H23L15 14H21L11 26 16 17H11Z" />
  </>,
  lance: <>
    <path stroke="#fd6934" strokeWidth="5" d="M3 23 22 4M9 29 28 10" />
    <path stroke="#fff0a5" strokeWidth="2" d="M3 23 22 4M9 29 28 10" />
    <path fill={light} d="M23 1 24 5 29 6 24 8 23 13 21 8 16 6 21 5Z" />
  </>,
  glaives: <>
    {[0,120,240].map(angle => <path key={angle} transform={`rotate(${angle} 16 16)`} fill={gold} d="M12 15Q7 5 22 1L16 7 19 12Z" />)}
    <circle cx="16" cy="16" r="4" fill={ice} stroke={light} strokeWidth="1.5" />
  </>,
  groundAttack: <>
    <path fill={gold} d="M8 20 23 4 30 2 28 10 12 24Z" /><path fill={light} d="M9 20 23 4 30 2 12 21Z" />
    <path stroke={ice} strokeWidth="3.5" d="M4 15 17 28M10 22 3 29" />
  </>,
  groundArmor: <>
    <path fill={gold} d="M16 2 29 7Q29 24 16 30 3 24 3 7Z" />
    <path fill={blue} d="M16 6 25 10Q24 21 16 26 8 21 7 10Z" /><path fill={ice} d="M16 6V26Q8 21 7 10Z" />
  </>,
  airAttack: <>
    <path fill={gold} d="M16 1 22 16 30 12 25 22 19 21 16 29 13 21 7 22 2 12 10 16Z" />
    <path fill={light} d="M16 1 18 16 16 21 14 16Z" /><path stroke={ice} strokeWidth="2" d="M9 4V12M23 4V12" />
  </>,
  airArmor: <>
    <path fill={gold} d="M1 5 12 11 16 25 4 18ZM31 5 20 11 16 25 28 18Z" />
    <path fill={blue} stroke={ice} strokeWidth="2" d="M16 5 24 10 21 23 16 28 11 23 8 10Z" />
    <path fill={light} d="M16 7 10 11 13 22 16 26Z" />
  </>,
  shields: <>
    <path fill="#2945ac" stroke={ice} strokeWidth="2.5" d="M16 2 28 9V23L16 30 4 23V9Z" />
    <path stroke={ice} fill="none" strokeWidth="1.6" d="M4 9 16 16 28 9M16 16V30M11 13V8L16 5 21 8V13" />
  </>,
  observer: <>
    <path fill={gold} d="M1 16Q16 -3 31 16 16 35 1 16Z" />
    <circle cx="16" cy="16" r="9" fill={ink} /><circle cx="16" cy="16" r="6" fill={ice} />
    <circle cx="16" cy="16" r="3.5" fill={blue} /><circle cx="18" cy="14" r="2" fill={light} />
  </>,
  immortal: <>
    <path fill={gold} d="M1 5H7L10 13 6 23 2 20ZM31 5H25L22 13 26 23 30 20ZM9 11 16 6 23 11 21 20 26 28 18 24 16 19 14 24 6 28 11 20Z" />
    <path fill={ink} d="M10 12 16 10 22 12 19 18H13Z" /><path stroke={ice} strokeWidth="3" d="M12 14H20M4 7V14M28 7V14" />
  </>,
  prism: <>
    <path fill={gold} d="M1 7 13 12 12 27 5 21ZM31 7 19 12 20 27 27 21Z" />
    <path fill={violet} stroke={light} strokeWidth="1.5" d="M16 3 24 15 16 29 8 15Z" /><path fill={blue} d="M16 5V27L10 15Z" />
  </>,
  mothership: <>
    <path fill={gold} d="M16 1 31 25 16 21 1 25Z" /><path fill={ink} d="M16 8 25 21 16 17 7 21Z" />
    <circle cx="16" cy="16" r="5" fill={blue} stroke={ice} strokeWidth="2" />
    <path fill={light} d="M16 12 18 16 16 29 14 16Z" />
  </>,
  minerals: <>
    <path fill={blue} d="M2 11 9 8 13 18 22 12 30 13 25 25 12 29 5 24Z" />
    <path fill={ice} d="M2 11 9 8 10 20ZM10 8 19 2 22 8 15 27ZM30 13 24 14 18 26Z" />
    <path fill={light} d="M10 8 19 2 14 12Z" />
  </>,
  depot: <><path fill={blue} d="M3 11 10 4H22L29 11V27H3Z"/><path fill={light} d="M7 11H25V15H7ZM11 19H21V27H11Z"/></>,
  factory: <><path fill={ice} d="M2 28V14L11 8V14L20 8V14H23V4H28V28Z"/><path stroke={ink} strokeWidth="4" d="M6 21H11M14 21H19M22 21H26"/></>,
  starport: <><path fill={blue} d="M2 23 5 14 12 12 16 2 20 12 27 14 30 23 19 20 20 28H12L13 20Z"/><path fill={light} d="M16 4 19 17 16 22 13 17Z"/></>,
  orbital: <><circle cx="16" cy="16" r="10" fill={blue}/><ellipse cx="16" cy="16" rx="16" ry="6" transform="rotate(-35 16 16)" stroke={light} strokeWidth="2" fill="none"/><circle cx="25" cy="5" r="3" fill={gold}/></>,
  hatch: <><path fill={violet} d="M2 25Q2 9 12 6L16 13 20 6Q30 9 30 25L22 21 16 29 10 21Z"/><circle cx="16" cy="19" r="5" fill={ink}/></>,
  pool: <><ellipse cx="16" cy="20" rx="14" ry="9" fill={violet}/><ellipse cx="16" cy="18" rx="10" ry="6" fill="#79e898"/><path fill={light} d="M3 6 11 17 6 16ZM29 6 21 17 26 16Z"/></>,
  tech: <><path fill={violet} d="M2 25 9 11 13 16 16 2 19 16 23 11 30 25 16 29Z"/><path fill={light} d="M16 12 19 22 16 26 13 22Z"/></>,
  stim: <g transform="rotate(40 16 16)"><path d="M10 3H22M16 3V8M8 8H24M16 22V31" stroke={light} strokeWidth="2"/><path fill="#fb7185" stroke={ice} strokeWidth="2" d="M11 8H21V22H11Z"/></g>,
  speed: <path fill={violet} d="M2 5H10L19 16 10 27H2L11 16ZM14 5H22L31 16 22 27H14L23 16Z"/>,
  lair: <><path fill={violet} d="M3 4 11 15 16 3 21 15 29 4 26 23 16 30 6 23Z"/><path fill={ink} d="M16 13 21 20 16 26 11 20Z"/></>,
  research: <>
    <path fill={violet} d="M16 2 29 16 16 30 3 16Z" /><path fill={ink} d="M16 7 24 16 16 25 8 16Z" />
    <path fill={light} d="M16 9 18 14 22 16 18 18 16 23 14 18 10 16 14 14Z" />
  </>,
};

export function CheckpointIcon({ icon, secondary }: { icon: CheckpointIconName; secondary?: CheckpointIconName }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className="checkpoint-icon" data-icon={icon}>
      {secondary ? <>
        <g transform="scale(.76)">{glyphs[icon]}</g>
        <g transform="translate(11 11) scale(.68)">
          <circle cx="16" cy="16" r="16" fill="#0c1730" />
          {glyphs[secondary]}
        </g>
      </> : glyphs[icon]}
    </svg>
  );
}
