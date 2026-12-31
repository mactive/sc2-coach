import { RACES } from '../data/races';
import type { Race } from '../types/coach';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Brain,
  CheckCircle2,
  Clock,
  FileSearch,
  FolderOpen,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Upload,
} from 'lucide-react';
import { CoachSettings } from '../types/coach';
import {
  ReplayAnalysisReport,
  ReplayFileItem,
  ReplayStatPoint,
} from '../types/replay';
import {
  buildReplayReport,
  ParsedReplayRaw,
  parseSc2Replay,
  requestAiReplayReview,
} from '../services/replayAnalyzer';
import {
  isTauriEnv,
  listRecentSc2Replays,
  readReplayFileBytes,
} from '../services/tauriBridge';
import { formatGameTime } from '../utils/time';

interface ReplayAnalyzerPanelProps {
  race: Race;
  settings: CoachSettings;
}

function SimpleDualLineChart({
  title,
  seriesA,
  seriesB,
  labelA,
  labelB,
  colorA,
  colorB,
  maxTime,
  valueFn,
}: {
  title: string;
  seriesA: ReplayStatPoint[];
  seriesB: ReplayStatPoint[];
  labelA: string;
  labelB: string;
  colorA: string;
  colorB: string;
  maxTime: number;
  valueFn: (pt: ReplayStatPoint) => number;
}) {
  const w = 420;
  const h = 135;
  const padL = 34;
  const padR = 10;
  const padT = 12;
  const padB = 22;

  const allVals = [...seriesA.map(valueFn), ...seriesB.map(valueFn), 10];
  const maxVal = Math.max(...allVals) * 1.1;
  const safeMaxTime = Math.max(maxTime, 60);

  const toPoints = (arr: ReplayStatPoint[]) =>
    arr
      .map((pt) => {
        const x = padL + (pt.timeSec / safeMaxTime) * (w - padL - padR);
        const y = h - padB - (valueFn(pt) / maxVal) * (h - padT - padB);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-3">
      <div className="flex items-center justify-between mb-1.5 text-[11px]">
        <span className="font-bold text-slate-200">{title}</span>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1" style={{ color: colorA }}>
            <span className="w-2.5 h-0.5 inline-block" style={{ background: colorA }} />
            {labelA}
          </span>
          {seriesB.length > 0 && (
            <span className="inline-flex items-center gap-1" style={{ color: colorB }}>
              <span className="w-2.5 h-0.5 inline-block" style={{ background: colorB }} />
              {labelB}
            </span>
          )}
        </div>
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-36">
        {ticks.map((t) => {
          const y = h - padB - t * (h - padT - padB);
          const val = Math.round(t * maxVal);
          return (
            <g key={t}>
              <line
                x1={padL}
                y1={y}
                x2={w - padR}
                y2={y}
                stroke="rgba(51,65,85,0.45)"
                strokeDasharray="2 3"
              />
              <text x={padL - 4} y={y + 3} textAnchor="end" fill="#64748b" fontSize="9">
                {val}
              </text>
            </g>
          );
        })}

        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const x = padL + t * (w - padL - padR);
          return (
            <text
              key={t}
              x={x}
              y={h - 5}
              textAnchor="middle"
              fill="#64748b"
              fontSize="9"
            >
              {formatGameTime(t * safeMaxTime)}
            </text>
          );
        })}

        {seriesB.length > 1 && (
          <polyline
            fill="none"
            stroke={colorB}
            strokeWidth="1.8"
            strokeOpacity="0.75"
            points={toPoints(seriesB)}
          />
        )}
        {seriesA.length > 1 && (
          <polyline
            fill="none"
            stroke={colorA}
            strokeWidth="2.4"
            points={toPoints(seriesA)}
          />
        )}
      </svg>
    </div>
  );
}

export const ReplayAnalyzerPanel: React.FC<ReplayAnalyzerPanelProps> = ({ settings, race }) => {
  const [recentFiles, setRecentFiles] = useState<ReplayFileItem[]>([]);
  const [scanning, setScanning] = useState(false);
  const [rawReplay, setRawReplay] = useState<ParsedReplayRaw | null>(null);
  const [report, setReport] = useState<ReplayAnalysisReport | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [aiReview, setAiReview] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const scanLocalReplays = useCallback(async () => {
    if (!isTauriEnv()) return;
    setScanning(true);
    try {
      const files = await listRecentSc2Replays(20);
      setRecentFiles(files);
    } catch {
      // ignore
    } finally {
      setScanning(false);
    }
  }, []);

  useEffect(() => {
    void scanLocalReplays();
  }, [scanLocalReplays]);

  const loadReplayBuffer = useCallback((buffer: ArrayBuffer | Uint8Array, fileName: string) => {
    setParseError(null);
    setAiReview(null);
    setAiError(null);
    try {
      const parsed = parseSc2Replay(buffer, fileName);
      const nextReport = buildReplayReport(parsed, undefined, RACES[race].english);
      setRawReplay(parsed);
      setReport(nextReport);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : '解析录像失败');
    }
  }, [race]);

  const handleOpenLocalReplay = async (item: ReplayFileItem) => {
    try {
      setParseError(null);
      const bytes = await readReplayFileBytes(item.path);
      loadReplayBuffer(bytes, item.name);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : '读取本地录像失败');
    }
  };

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    const buf = await file.arrayBuffer();
    loadReplayBuffer(buf, file.name);
  };

  const handleSwitchPlayer = (playerId: number) => {
    if (!rawReplay) return;
    setAiReview(null);
    setReport(buildReplayReport(rawReplay, playerId));
  };

  const handleRunAiReview = async () => {
    if (!report) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const text = await requestAiReplayReview(report, settings.vision);
      setAiReview(text);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI 复盘失败');
    } finally {
      setAiLoading(false);
    }
  };

  const focusPlayer = report?.players.find((p) => p.playerId === report.focusPlayerId);

  return (
    <div className="h-full overflow-y-auto pr-1 space-y-3 text-xs">
      {/* Top Dropzone + Auto-Scanned Windows/Mac SC2 Replay Picker */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const f = e.dataTransfer.files?.[0];
          void handleFileSelected(f);
        }}
        className={`rounded-xl border-2 border-dashed p-3.5 transition ${
          isDragging
            ? 'border-amber-400 bg-amber-500/10'
            : 'border-slate-700 bg-slate-900/80'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-300">
              <FileSearch className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">
                .SC2Replay 录像复盘分析器（优先分析{RACES[race].name}玩家）
              </div>
              <div className="text-[11px] text-slate-400">
                拖入任意星际2录像文件，自动拆解 2/3/4 矿时间、卡人口、断农空窗、余矿、对手战术与 AI 宗师复盘
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isTauriEnv() && (
              <button
                onClick={() => void scanLocalReplays()}
                disabled={scanning}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
                刷新本机 SC2 录像
              </button>
            )}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
            >
              <Upload className="w-3.5 h-3.5" />
              选择 .SC2Replay 文件
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".SC2Replay,.sc2replay"
              className="hidden"
              onChange={(e) => {
                void handleFileSelected(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </div>
        </div>

        {/* Auto-detected local SC2 replays strip (Tauri Desktop) */}
        {recentFiles.length > 0 && (
          <div className="mt-3 pt-2.5 border-t border-slate-800">
            <div className="text-[11px] text-slate-400 mb-1.5 flex items-center gap-1.5">
              <FolderOpen className="w-3.5 h-3.5 text-cyan-400" />
              自动检测到本机最近 SC2 对局录像（点击一键复盘）：
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
              {recentFiles.slice(0, 12).map((item) => (
                <button
                  key={item.path}
                  onClick={() => void handleOpenLocalReplay(item)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] transition flex items-center gap-1.5 ${
                    report?.fileName === item.name
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200 font-semibold'
                      : 'bg-slate-950/75 border-slate-800 text-slate-300 hover:border-cyan-400'
                  }`}
                >
                  <span className="max-w-[200px] truncate">{item.name.replace(/\.SC2Replay$/i, '')}</span>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {new Date(item.modifiedMs).toLocaleDateString()}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {parseError && (
        <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/60 text-rose-200 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{parseError}</span>
        </div>
      )}

      {!report && !parseError && (
        <div className="p-8 rounded-xl border border-slate-800 bg-slate-900/50 text-center space-y-2 text-slate-400">
          <FileSearch className="w-10 h-10 mx-auto text-slate-600" />
          <div className="text-sm font-semibold text-slate-300">
            把刚才打完的 `.SC2Replay` 直接拖到上方虚线框内即可秒出复盘报告
          </div>
          <div className="text-xs">
            Windows 录像默认路径：<code className="text-cyan-300">文档\StarCraft II\Accounts\...\Replays\Multiplayer\</code>
          </div>
        </div>
      )}

      {report && (
        <>
          {/* Match Summary Header & Grade */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`w-14 h-14 rounded-xl flex flex-col items-center justify-center font-black border-2 ${
                  report.grade === 'S' || report.grade === 'A'
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                    : report.grade === 'B'
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                    : 'bg-rose-500/20 border-rose-400 text-rose-300'
                }`}
              >
                <span className="text-2xl leading-none">{report.grade}</span>
                <span className="text-[10px] font-mono mt-0.5">{report.gradeScore}分</span>
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300 font-bold">
                    {report.matchup}
                  </span>
                  <span className="text-sm font-extrabold text-white">{report.mapName}</span>
                  <span className="font-mono text-cyan-300 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {formatGameTime(report.durationSec)}
                  </span>
                  {focusPlayer && (
                    <span
                      className={`px-2 py-0.5 rounded font-bold text-[11px] ${
                        focusPlayer.result === 'Win'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50'
                          : focusPlayer.result === 'Loss'
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-400/50'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {focusPlayer.result === 'Win'
                        ? '胜利 WIN'
                        : focusPlayer.result === 'Loss'
                        ? '战败 LOSS'
                        : focusPlayer.result}
                    </span>
                  )}
                </div>

                {/* Switch Perspective Player */}
                <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                  <span className="text-[11px] text-slate-400">分析视角：</span>
                  {report.players.map((p) => (
                    <button
                      key={p.playerId}
                      onClick={() => handleSwitchPlayer(p.playerId)}
                      className={`px-2 py-0.5 rounded text-[11px] border transition ${
                        p.playerId === report.focusPlayerId
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 font-bold'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {p.name} ({p.race})
                    </button>
                  ))}
                  <span className="text-[10px] text-slate-500 font-mono ml-1">
                    Patch {report.patchVersion}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={() => void handleRunAiReview()}
              disabled={aiLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold bg-gradient-to-r from-cyan-500 to-indigo-500 hover:from-cyan-400 hover:to-indigo-400 text-slate-950 disabled:opacity-50 shadow-lg"
            >
              <Brain className="w-4 h-4" />
              {aiLoading ? 'AI 宗师复盘生成中...' : 'AI 宗师深度复盘'}
            </button>
          </div>

          {/* AI Deep Review Box */}
          {(aiReview || aiError) && (
            <div className="p-4 rounded-xl bg-indigo-950/45 border border-indigo-400/50 space-y-2">
              <div className="font-bold text-indigo-200 flex items-center gap-1.5 text-sm">
                <Sparkles className="w-4 h-4 text-amber-300" />
                AI 宗师级深度复盘报告
              </div>
              {aiError && <div className="text-rose-300">{aiError}</div>}
              {aiReview && (
                <div className="whitespace-pre-wrap text-slate-200 leading-relaxed text-xs">
                  {aiReview}
                </div>
              )}
            </div>
          )}

          {/* 2/3/4 Expansion Timings + Macro KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
            {report.expansions.map((exp) => (
              <div
                key={exp.label}
                className={`p-2.5 rounded-xl border ${
                  exp.status === 'good'
                    ? 'bg-emerald-950/30 border-emerald-500/40'
                    : exp.status === 'early'
                    ? 'bg-cyan-950/30 border-cyan-500/40'
                    : 'bg-rose-950/30 border-rose-500/45'
                }`}
              >
                <div className="text-[10px] text-slate-400">{exp.label}</div>
                <div className="font-mono text-base font-extrabold text-white mt-0.5">
                  {exp.actualSec !== null ? formatGameTime(exp.actualSec) : '未开'}
                </div>
                <div className="text-[10px] text-slate-300 mt-0.5 leading-tight">
                  {exp.deltaText}
                </div>
              </div>
            ))}

            <div className="p-2.5 rounded-xl border border-slate-800 bg-slate-900/80">
              <div className="text-[10px] text-slate-400">农民 (4m / 5m / 6m)</div>
              <div className="font-mono text-sm font-extrabold text-emerald-300 mt-1">
                {report.probesAt4m ?? '-'} / {report.probesAt5m ?? '-'} / {report.probesAt6m ?? '-'}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                峰值 {report.maxProbes} 农 · 掉 {report.workersLostCount} 农
              </div>
            </div>

            <div className="p-2.5 rounded-xl border border-slate-800 bg-slate-900/80">
              <div className="text-[10px] text-slate-400">卡人口 / 平均余矿</div>
              <div
                className={`font-mono text-sm font-extrabold mt-1 ${
                  report.totalSupplyBlockSec >= 35 ? 'text-rose-400' : 'text-cyan-300'
                }`}
              >
                {report.totalSupplyBlockSec}s / {report.avgUnspentMineralsEarly}矿
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                平均余气 {report.avgUnspentGasEarly}
              </div>
            </div>

            <div className="p-2.5 rounded-xl border border-slate-800 bg-slate-900/80">
              <div className="text-[10px] text-slate-400">军队战损比 (击杀/损失)</div>
              <div
                className={`font-mono text-base font-extrabold mt-0.5 ${
                  report.armyTradeRatio >= 1.0 ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {report.armyTradeRatio}x
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                杀 {report.killedArmyTotal} / 损 {report.lostArmyTotal}
              </div>
            </div>
          </div>

          {/* Curves */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <SimpleDualLineChart
              title="农民数量曲线（对比对手经济）"
              seriesA={report.playerStats}
              seriesB={report.opponentStats}
              labelA="我方农民"
              labelB="对手农民"
              colorA="#34d399"
              colorB="#f87171"
              maxTime={report.durationSec}
              valueFn={(pt) => pt.workers}
            />
            <SimpleDualLineChart
              title="部队价值曲线（矿+气总值）"
              seriesA={report.playerStats}
              seriesB={report.opponentStats}
              labelA="我方部队价值"
              labelB="对手部队价值"
              colorA="#22d3ee"
              colorB="#f59e0b"
              maxTime={report.durationSec}
              valueFn={(pt) => pt.armyMinerals + pt.armyVespene}
            />
          </div>

          {/* Expert Diagnostic Issues */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 space-y-2">
            <div className="font-bold text-white flex items-center gap-1.5 text-sm">
              <Award className="w-4 h-4 text-amber-400" />
              自动运营体检诊断（按所选玩家种族评估）
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {report.issues.map((iss, i) => (
                <div
                  key={i}
                  className={`p-2.5 rounded-lg border ${
                    iss.severity === 'critical'
                      ? 'bg-rose-950/45 border-rose-500/50 text-rose-100'
                      : iss.severity === 'warning'
                      ? 'bg-amber-950/35 border-amber-500/45 text-amber-100'
                      : 'bg-emerald-950/35 border-emerald-500/45 text-emerald-100'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold mb-1">
                    {iss.severity === 'good' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <ShieldAlert
                        className={`w-3.5 h-3.5 shrink-0 ${
                          iss.severity === 'critical' ? 'text-rose-400' : 'text-amber-400'
                        }`}
                      />
                    )}
                    <span className="px-1.5 py-0.2 rounded bg-black/30 text-[10px]">
                      {iss.category}
                    </span>
                    <span>{iss.title}</span>
                  </div>
                  <p className="text-[11px] opacity-90 leading-relaxed">{iss.detail}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Side-by-Side Build Order & Opponent Strategy Reconstruction */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 space-y-2">
              <div className="font-bold text-cyan-200 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4" />
                你的建筑、核心兵与攻防时间轴（前 8 分钟）
              </div>
              <div className="max-h-56 overflow-y-auto space-y-1 pr-1">
                {[...report.playerTimeline, ...report.playerUpgrades]
                  .filter((e) => e.timeSec <= 540)
                  .sort((a, b) => a.timeSec - b.timeSec)
                  .map((e, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between px-2 py-1 rounded bg-slate-950/70 border border-slate-800/70 text-[11px]"
                    >
                      <span className="font-mono text-amber-300 w-12 shrink-0">
                        {formatGameTime(e.timeSec)}
                      </span>
                      <span
                        className={`flex-1 ${
                          e.kind === 'upgrade'
                            ? 'text-purple-300 font-semibold'
                            : e.kind === 'unit'
                            ? 'text-cyan-300'
                            : 'text-slate-200'
                        }`}
                      >
                        {e.kind === 'upgrade' ? `✨ [完成] ${e.zhName}` : e.zhName}
                      </span>
                    </div>
                  ))}
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 space-y-2">
              <div className="font-bold text-rose-200 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-rose-400" />
                对手战术还原：{report.opponentSummary}
              </div>
              <div className="max-h-56 overflow-y-auto space-y-1 pr-1">
                {[...report.opponentTimeline, ...report.opponentUpgrades]
                  .filter((e) => e.timeSec <= 540)
                  .sort((a, b) => a.timeSec - b.timeSec)
                  .map((e, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between px-2 py-1 rounded bg-slate-950/70 border border-slate-800/70 text-[11px]"
                    >
                      <span className="font-mono text-rose-300 w-12 shrink-0">
                        {formatGameTime(e.timeSec)}
                      </span>
                      <span
                        className={`flex-1 ${
                          e.kind === 'upgrade' ? 'text-amber-300 font-semibold' : 'text-slate-300'
                        }`}
                      >
                        {e.kind === 'upgrade' ? `⚠️ [完成] ${e.zhName}` : e.zhName}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
