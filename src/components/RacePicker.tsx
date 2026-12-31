import { ArrowRight, Shield } from 'lucide-react';
import { RACES, raceList, raceOf } from '../data/races';
import { loadBuilds } from '../services/storageService';
import type { Race } from '../types/coach';

const art = {
  P: <>
    <path d="M64 6 90 54 64 101 38 54Z" fill="currentColor" opacity=".35" />
    <path d="M64 6 64 78 38 54ZM64 101 64 78 90 54Z" fill="currentColor"/>
    <path d="M64 23 75 53 64 73 53 53Z" fill="#fff6d2"/>
    <path d="M37 27 15 58 40 98 60 115 29 58ZM91 27 113 58 88 98 68 115 99 58Z" fill="currentColor"/>
  </>,
  T: <>
    <path d="M64 15 98 30 98 78 64 109 30 78 30 30Z" fill="currentColor" opacity=".22"/>
    <path d="M64 15 98 30 98 78 64 109 30 78 30 30Z" stroke="currentColor" strokeWidth="5" fill="none"/>
    <path d="M5 33H23V48H12ZM12 55H23V70H19ZM123 33H105V48H116ZM116 55H105V70H109Z" fill="currentColor"/>
    <path d="M42 40H86V51H71V82L64 89 57 82V51H42Z" fill="#d9f4ff"/>
  </>,
  Z: <>
    <path d="M64 8C24 45 32 73 64 108 96 73 104 45 64 8Z" fill="currentColor" opacity=".3"/>
    <path d="M21 20Q18 60 54 83Q27 81 16 55Q14 31 21 20M107 20Q110 60 74 83Q101 81 112 55Q114 31 107 20M25 78Q48 96 59 94L64 120 69 94Q80 96 103 78Q91 105 64 120Q37 105 25 78" fill="currentColor"/>
    <path d="M64 20 48 50 64 78 80 50Z" fill="currentColor"/><path d="M64 30 60 50 64 68 68 50Z" fill="#fff"/>
  </>,
};

export function RacePicker({onChoose}: {onChoose: (race: Race) => void}) {
  const builds = loadBuilds();
  const previous = localStorage.getItem('sc2_coach_last_race');
  return <main className="race-picker">
    <section>
      <div className="flex items-center justify-center gap-2 font-bold tracking-wide text-sky-200"><Shield size={22}/>SC2 Coach</div>
      <h1 className="text-center text-3xl font-bold mt-5 mb-3">选择练习种族</h1>
      <p className="text-center text-slate-400 text-sm mb-9">先选自己的种族，再按对手和战术练习运营。训练中可随时切换。</p>
      <div className="grid grid-cols-3 gap-5">
        {raceList.map(race => {
          const data = RACES[race];
          const options = builds.filter(b => raceOf(b) === race);
          const drills = options.filter(b => b.matchup === 'Custom').length;
          return <button key={race} className={'race-card race-' + race} onClick={() => onChoose(race)}>
            {previous === race && <span className="absolute top-4 right-4 text-xs">上次选择</span>}
            <svg aria-hidden viewBox="0 0 128 128">{art[race]}</svg>
            <strong className="block text-2xl">{data.name}</strong>
            <span className="block text-xs font-mono uppercase tracking-[.22em] mt-1">{data.english}</span>
            <p className="text-slate-300 text-sm mt-6 mb-5">{data.worker} · {data.production} · {data.cycle}</p>
            <span className="flex justify-between items-center border-t border-white/10 pt-4 text-xs">
              {options.length - drills} 套战术 · {drills} 套基础训练 <ArrowRight size={17}/>
            </span>
          </button>;
        })}
      </div>
    </section>
  </main>;
}
