import { Check, Circle, Pencil, Plus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { currentTarget, practiceKey } from '../data/practice';
import { RACES, raceOf } from '../data/races';
import { validateTargets } from '../data/validateBuilds';
import type { BuildOrder, PracticeTarget } from '../types/coach';
import { formatGameTime, parseTimeInput } from '../utils/time';

interface Props {
  build: BuildOrder;
  now: number;
  completed: Record<string, boolean>;
  onToggle: (id: string) => void;
}

function metrics(build: BuildOrder) {
  const data = RACES[raceOf(build)];
  return { workers: data.worker, bases: data.base, production: data.production, armySupply: '军队人口' };
}

export function PracticeHud({build, now, completed, onToggle}: Props) {
  const row = currentTarget(build.practiceTargets ?? [], now);
  if (!row) return null;
  const key = practiceKey(build, row);
  return <div className="rounded-lg border border-cyan-500/35 bg-cyan-950/30 px-2.5 py-2 text-xs">
    <div className="flex items-center justify-between mb-1.5">
      <strong className="text-cyan-200">{formatGameTime(row.timeSec)} 运营目标</strong>
      <button title="按游戏画面自行核对，点击标记达标" onClick={() => onToggle(key)} aria-pressed={!!completed[key]} className="flex items-center gap-1 text-[11px] text-emerald-300">
        {completed[key] ? <Check size={14}/> : <Circle size={12}/>}{completed[key] ? '已达标 · 撤销' : '手动自查'}
      </button>
    </div>
    <div className="grid grid-cols-4 text-center rounded-md bg-black/25 py-1">
      {Object.entries(metrics(build)).map(([k,label]) => <div key={k}>
        <b className="text-base text-white font-mono">{row[k as keyof PracticeTarget]}</b>
        <div className="text-[11px] text-slate-400">{label}</div>
      </div>)}
    </div>
    <p className="mt-1 text-slate-300 break-words">{row.buildings} · {row.army}</p>
  </div>;
}

export function PracticePanel({build, now, completed, onToggle, onSeek, onChange}: Props & {
  onSeek: (sec: number) => void;
  onChange: (targets: PracticeTarget[]) => void;
}) {
  const rows = build.practiceTargets ?? [];
  const active = currentTarget(rows, now);
  const [editing,setEditing] = useState<number | null>(null);
  const [error,setError] = useState('');
  const current = useRef<HTMLTableRowElement>(null);
  const labels = metrics(build);
  const row = editing === null ? undefined : rows[editing];
  const done = rows.filter(r => completed[practiceKey(build,r)]).length;
  useEffect(() => {
    if (editing === null) current.current?.scrollIntoView({ block: 'nearest' });
  }, [active?.timeSec,editing]);
  if (editing !== null) return <form className="practice-form p-3 text-slate-300 text-xs rounded-xl bg-slate-900 space-y-3" onSubmit={e => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const text = (k: string) => String(data.get(k)).trim();
    const next: PracticeTarget = {timeSec: parseTimeInput(text('time')), workers:+text('workers'), bases:+text('bases'),
      production:+text('production'), armySupply:+text('armySupply'), buildings:text('buildings'), army:text('army')};
    const updated = [...rows.filter((_,i) => i !== editing), next].sort((a,b) => a.timeSec-b.timeSec);
    try { validateTargets(updated); }
    catch (err) { setError(String((err as Error).message)); return; }
    if (row && completed[practiceKey(build,row)]) onToggle(practiceKey(build,row));
    onChange(updated);
    setEditing(null);
  }}>
    <div className="grid grid-cols-5 gap-2">
      <label>时间 (分:秒)<input required name="time" pattern="[0-9]{1,3}:[0-5][0-9]" defaultValue={formatGameTime(row?.timeSec ?? (rows.at(-1)?.timeSec ?? 30)+30)}/></label>
      {Object.entries(labels).map(([k,label]) => <label key={k}>{label}<input name={k} required type="number" min="0" max="200" defaultValue={(row ?? rows.at(-1))?.[k as keyof PracticeTarget] ?? 0}/></label>)}
    </div>
    <div className="grid grid-cols-2 gap-2">
      <label>建筑与科技<input name="buildings" required maxLength={180} defaultValue={row?.buildings}/></label>
      <label>兵力与行动<input name="army" required maxLength={180} defaultValue={row?.army}/></label>
    </div>
    {error && <div role="alert" className="text-rose-300">{error}</div>}
    <div className="flex items-center gap-4">
      <button className="rounded-md bg-cyan-400 font-semibold text-slate-950 px-4 py-2">保存目标</button>
      <button type="button" onClick={() => setEditing(null)}>取消</button>
      {row && <button type="button" className="ml-auto flex items-center gap-1 text-rose-300" onClick={() => {
        if (completed[practiceKey(build,row)]) onToggle(practiceKey(build,row));
        onChange(rows.filter((_,i) => i !== editing)); setEditing(null);
      }}><Trash2 size={14}/>删除目标</button>}
    </div>
  </form>;
  function edit(i: number) { setEditing(i); setError(''); }
  return <div className="flex flex-col h-full text-xs">
    <div className="flex items-center gap-3 pb-2 text-slate-400">
      <span className="text-emerald-300 shrink-0">自查 {done}/{rows.length}</span>
      <span>{RACES[raceOf(build)].tip}。点击时间跳转模拟。</span>
      <button className="shrink-0 ml-auto inline-flex gap-1 items-center text-cyan-200 hover:text-white" onClick={() => edit(rows.length)}><Plus size={14}/>添加目标</button>
    </div>
    <div className="overflow-y-auto rounded-lg border border-slate-800">
      <table className="practice-table"><thead><tr>
        <th>达标</th><th>时间</th>{Object.values(labels).map(label => <th key={label}>{label}</th>)}<th>建筑与兵力</th><th>编辑</th>
      </tr></thead><tbody>
        {rows.map((r,i) => {
          const key = practiceKey(build,r);
          const time = formatGameTime(r.timeSec);
          return <tr key={key} ref={r === active ? current : undefined} data-active={r === active} className="scroll-mt-9 hover:bg-slate-800/70">
            <td><input type="checkbox" aria-label={time+' 达标'} checked={!!completed[key]} onChange={() => onToggle(key)} className="accent-emerald-400 w-4 h-4 cursor-pointer"/></td>
            <td><button className="font-mono font-bold text-cyan-300 hover:underline" onClick={() => onSeek(r.timeSec)}>{time}</button></td>
            <td>{r.workers}</td><td>{r.bases}</td><td className="text-amber-200 font-semibold">{r.production}</td><td>{r.armySupply}</td>
            <td><div>{r.buildings}</div><div className="text-slate-400">{r.army}</div></td>
            <td><button aria-label={'编辑 '+time} className="p-1 text-slate-400 hover:text-cyan-200" onClick={() => edit(i)}><Pencil size={14}/></button></td>
          </tr>;
        })}
      </tbody></table>
      {!rows.length && <p className="p-5 text-slate-400 text-center">添加第一个运营目标，练习时就会按时间提醒。</p>}
    </div>
  </div>;
}
