import React from 'react';
import {
  FastForward,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Tv,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { matchups } from '../data/races';
import { BuildOrder, Race, Matchup, Sc2GameState } from '../types/coach';
import { formatGameTime } from '../utils/time';

interface SimulatorBarProps {
  build: BuildOrder;
  race: Race;
  gameState: Sc2GameState;
  simRunning: boolean;
  simSpeed: number;
  simMatchup: Matchup;
  onToggleSimRun: () => void;
  onResetSim: () => void;
  onSeekSim: (seconds: number) => void;
  onChangeSimSpeed: (speed: number) => void;
  onChangeSimMatchup: (matchup: Matchup) => void;
  onStartLivePolling: () => void;
}

export const SimulatorBar: React.FC<SimulatorBarProps> = ({
  build, race, gameState,
  simRunning,
  simSpeed,
  simMatchup,
  onToggleSimRun,
  onResetSim,
  onSeekSim,
  onChangeSimSpeed,
  onChangeSimMatchup,
  onStartLivePolling,
}) => {
  const rows = build.practiceTargets ?? [];
  const end = Math.max(480,...rows.map(t => t.timeSec), ...build.steps.map(s => s.timeSec), ...build.keyUpgrades.map(u => u.targetSec));
  const jumps = rows.filter((_,i) => i === rows.length - 1 || i % Math.ceil(rows.length/4) === 0);
  const isLive = gameState.source === 'sc2-live';

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-2 flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Connection Status */}
        <div className="flex items-center gap-3">
          <div
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
              isLive
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                : gameState.source === 'simulator'
                ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                : 'bg-slate-800 border-slate-700 text-slate-400'
            }`}
          >
            {isLive ? (
              <Wifi className="w-3.5 h-3.5" />
            ) : gameState.source === 'simulator' ? (
              <Tv className="w-3.5 h-3.5" />
            ) : (
              <WifiOff className="w-3.5 h-3.5" />
            )}
            <span>
              {isLive
                ? `SC2 官方 API 已连接 (${gameState.detectedMatchup ?? '检测中'})`
                : gameState.source === 'simulator'
                ? `模拟 · ${simMatchup === 'Custom' ? '运营练习' : simMatchup}`
                : '等待对局'}
            </span>
          </div>

          {!isLive && (
            <button
              onClick={onStartLivePolling}
              className="text-xs text-slate-400 hover:text-cyan-300 inline-flex items-center gap-1 transition"
              title="重新检测本机运行的 StarCraft II 客户端 API"
            >
              <Radio className="w-3.5 h-3.5" />
              检测 SC2
            </button>
          )}
        </div>

        {/* Simulator Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg bg-slate-950 border border-slate-800 p-0.5 text-xs">
            {([...matchups(race), 'Custom'] as Matchup[]).map((m) => (
              <button
                key={m}
                onClick={() => onChangeSimMatchup(m)}
                className={`px-2 py-1 rounded-md font-semibold transition ${
                  simMatchup === m
                    ? 'bg-amber-500/25 text-amber-300 border border-amber-400/50'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {m === 'Custom' ? '运营练习' : m}
              </button>
            ))}
          </div>

          <button
            disabled={isLive} onClick={onToggleSimRun}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              simRunning
                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
            }`}
          >
            {simRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {simRunning ? '暂停 F7' : '开始练习 F7'}
          </button>

          <button
            disabled={isLive} onClick={onResetSim}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            归零
          </button>

          <div className="inline-flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs">
            <FastForward className="w-3.5 h-3.5 text-slate-400" />
            {[1, 2, 4].map((spd) => (
              <button
                key={spd}
                onClick={() => onChangeSimSpeed(spd)}
                className={`px-1.5 py-0.5 rounded font-mono ${
                  simSpeed === spd
                    ? 'bg-cyan-500/25 text-cyan-300 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Scrub Timeline + Quick Jumps */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-mono text-sm font-bold text-cyan-300 w-12">
          {formatGameTime(gameState.displayTime)}
        </span>
        <input
          type="range"
          min={0}
          max={end} disabled={isLive}
          step={1}
          value={Math.min(end, Math.floor(gameState.displayTime))}
          onChange={(e) => onSeekSim(Number(e.target.value))}
          className="flex-1 accent-amber-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
        />
        <div className="flex items-center gap-1.5 flex-wrap">
          {jumps.map((j) => (
            <button
              key={j.timeSec} disabled={isLive}
              onClick={() => onSeekSim(j.timeSec)}
              className="px-2 py-0.5 rounded bg-slate-800/90 hover:bg-slate-700 text-[11px] text-slate-300 border border-slate-700/80 transition"
            >
              {formatGameTime(j.timeSec)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
