import { useMemo } from 'react';
import { Building2, Sparkles } from 'lucide-react';
import { buildingCheckpoints, checkpointStatus, upgradeCheckpoint } from '../data/checkpoints';
import type { Checkpoint } from '../data/checkpoints';
import type { BuildOrder } from '../types/coach';
import { formatGameTime } from '../utils/time';
import { CheckpointIcon } from './CheckpointIcon';

interface Props {
  build: BuildOrder;
  now: number;
  completed: Record<string, boolean>;
  onToggle?: (id: string) => void;
  compact: boolean;
}

export function CheckpointBoard({ build, now, completed, onToggle, compact }: Props) {
  const buildings = useMemo(() => buildingCheckpoints(build), [build]);
  const upgrades = useMemo(() => build.keyUpgrades.map(upgradeCheckpoint), [build.keyUpgrades]);
  if (!buildings.length && !upgrades.length) return null;

  const groups = [
    { name: '关键建筑', items: buildings, grace: 12, icon: Building2, kind: 'building' },
    { name: '升级与里程碑', items: upgrades, grace: 10, icon: Sparkles, kind: 'upgrade' },
  ].filter(group => group.items.length).map(group => ({
    ...group,
    items: group.items.map(item => ({
      item,
      status: checkpointStatus(item, now, !!completed[item.id], group.grace),
    })),
  }));
  const all = groups.flatMap(group => group.items);
  const overdue = all.filter(entry => entry.status === 'overdue').length;
  const done = all.filter(entry => entry.status === 'done').length;

  function renderItem({ item, status }: { item: Checkpoint; status: ReturnType<typeof checkpointStatus> }) {
    const { name, targetSec, supply, id } = item;
    const target = targetSec === null ? `${supply}人口` : formatGameTime(targetSec);
    const checked = status === 'done';
    const display = status === 'overdue' && targetSec !== null ? `+${Math.floor(now - targetSec)}s` : target;
    return (
      <button
        key={id}
        type="button"
        aria-pressed={checked}
        aria-label={`${name}，目标 ${target}${status === 'overdue' ? '，已超时' : ''}`}
        title={`${name} · 目标 ${target} · 点击${checked ? '撤销完成' : '标记完成'}`}
        className="checkpoint"
        data-status={status}
        onClick={() => onToggle?.(id)}
      >
        <CheckpointIcon icon={item.icon} secondary={item.secondary} />
        <span className="min-w-0">
          <span className="block font-semibold">{item.label}</span>
          <span className="checkpoint-time">{checked ? '✓ 完成' : display}</span>
        </span>
      </button>
    );
  }

  return (
    <div className={`checkpoint-board${compact ? ' is-compact' : ''}`}>
      {groups.map(({ name, kind, items, icon: Icon }, index) => (
        <section key={kind} aria-label={name} className={`checkpoint-group ${kind}`}>
          <div className="flex items-center justify-between gap-1 mb-1 text-[10px]">
            <h3 className="inline-flex items-center gap-1 font-bold"><Icon size={12} />{name}</h3>
            {index === 0 && (
              <span className="flex gap-2 text-slate-400 tabular-nums">
                {overdue > 0 && <strong className="text-rose-300">{overdue} 项超时</strong>}
                <span>已完成 {done}/{all.length}</span>
              </span>
            )}
          </div>
          <div className="checkpoint-grid">{items.map(renderItem)}</div>
        </section>
      ))}
    </div>
  );
}
