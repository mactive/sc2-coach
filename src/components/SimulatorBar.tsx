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
import { Matchup, Sc2GameState } from '../types/coach';
import { formatGameTime } from '../utils/time';

interface SimulatorBarProps {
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

const QUICK_JUMPS = [
  { label: '0:15 开局', sec: 15 },
  { label: '1:20 二矿', sec: 80 },
  { label: '2:10 折跃门', sec: 130 },
  { label: '3:45 防骚扰', sec: 225 },
  { label: '4:50 一波预警', sec: 290 },
];

export const SimulatorBar: React.FC<SimulatorBarProps> = ({
  gameState,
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
  const isLive = gameState.source === 'sc2-live';

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 flex flex-col gap-2.5">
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
                ? `SC2 对局模拟器 (${simMatchup})`
                : '未检测到本地 SC2 (localhost:6119)'}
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
            {(['PvT', 'PvZ', 'PvP'] as Matchup[]).map((m) => (
              <button
                key={m}
                onClick={() => onChangeSimMatchup(m)}
                className={`px-2 py-1 rounded-md font-semibold transition ${
                  simMatchup === m
                    ? 'bg-amber-500/25 text-amber-300 border border-amber-400/50'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <button
            onClick={onToggleSimRun}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              simRunning
                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
            }`}
          >
            {simRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {simRunning ? '暂停模拟 (F7)' : '启动模拟对局 (F7)'}
          </button>

          <button
            onClick={onResetSim}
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
          max={480}
          step={1}
          value={Math.min(480, Math.floor(gameState.displayTime))}
          onChange={(e) => onSeekSim(Number(e.target.value))}
          className="flex-1 accent-amber-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
        />
        <div className="flex items-center gap-1.5 flex-wrap">
          {QUICK_JUMPS.map((j) => (
            <button
              key={j.label}
              onClick={() => onSeekSim(j.sec)}
              className="px-2 py-0.5 rounded bg-slate-800/90 hover:bg-slate-700 text-[11px] text-slate-300 border border-slate-700/80 transition"
            >
              {j.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
