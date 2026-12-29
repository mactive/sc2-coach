import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Brain,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  History,
  Lock,
  Radio,
  ShieldAlert,
  Sparkles,
  Unlock,
  Users,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  BuildOrder,
  CoachSettings,
  Sc2GameState,
  StepCategory,
  VisionAnalysisResult,
} from '../types/coach';
import { startOverlayDrag, startOverlayResize } from '../services/tauriBridge';
import { formatGameTime } from '../utils/time';

interface HudOverlayProps {
  build: BuildOrder | undefined;
  gameState: Sc2GameState;
  settings: CoachSettings;
  completedUpgrades: Record<string, boolean>;
  onToggleUpgrade?: (upgradeId: string) => void;
  latestVision: VisionAnalysisResult | null;
  visionLoading: boolean;
  visionError: string | null;
  activeMacroAlert: { text: string; triggeredAt: number } | null;
  isLocked: boolean;
  onToggleLock?: () => void;
  onHideOverlay?: () => void;
  onQuitApp?: () => void;
  onTriggerVision?: () => void;
  isStandaloneWindow?: boolean;
}

interface BuildingCheckpoint {
  id: string;
  label: string;
  targetSec: number;
}

const BUILDING_MATCHERS: { key: string; label: string; regex: RegExp }[] = [
  { key: 'nat', label: '二矿', regex: /二矿|2矿|自然矿/ },
  { key: 'by', label: 'BY', regex: /BY|控制芯核/ },
  { key: 'vc', label: 'VC', regex: /VC|暮光议会/ },
  { key: 'vr', label: 'VR', regex: /VR|机械台/ },
  { key: 'vs', label: 'VS', regex: /VS|星门|飞机场/ },
  { key: 'bf', label: '锻炉BF', regex: /BF|锻炉/ },
  { key: 'third', label: '三矿', regex: /三矿|3矿/ },
  { key: 'vt', label: '圣堂VT', regex: /VT|圣堂档案馆/ },
  { key: 'vb', label: '支援站VB', regex: /VB|机械支援站/ },
  { key: 'vf', label: '航标VF', regex: /VF|舰队航标/ },
  { key: 'dt', label: '隐刀塔', regex: /隐刀塔|黑暗圣殿/ },
  { key: 'fourth', label: '四矿', regex: /四矿|4矿/ },
];

function extractBuildingCheckpoints(build: BuildOrder | undefined): BuildingCheckpoint[] {
  if (!build) return [];
  const sorted = [...build.steps].sort((a, b) => a.timeSec - b.timeSec);
  const found: BuildingCheckpoint[] = [];
  const seen = new Set<string>();

  for (const step of sorted) {
    const text = `${step.title} ${step.detail}`;
    for (const matcher of BUILDING_MATCHERS) {
      if (seen.has(matcher.key)) continue;
      if (matcher.regex.test(text)) {
        seen.add(matcher.key);
        found.push({
          id: `bldg-${build.id}-${matcher.key}`,
          label: matcher.label,
          targetSec: step.timeSec,
        });
      }
    }
  }
  return found.sort((a, b) => a.targetSec - b.targetSec);
}

const CATEGORY_META: Record<
  StepCategory,
  { label: string; badgeClass: string; icon: React.ReactNode }
> = {
  build: {
    label: '建筑',
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
    icon: <Wrench className="w-3 h-3" />,
  },
  worker: {
    label: '农民',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    icon: <Users className="w-3 h-3" />,
  },
  scout: {
    label: '侦查',
    badgeClass: 'bg-amber-500/25 text-amber-300 border-amber-400/50',
    icon: <Eye className="w-3 h-3" />,
  },
  upgrade: {
    label: '升级',
    badgeClass: 'bg-purple-500/25 text-purple-300 border-purple-400/50',
    icon: <Sparkles className="w-3 h-3" />,
  },
  timing: {
    label: '关键点',
    badgeClass: 'bg-rose-500/25 text-rose-300 border-rose-400/50',
    icon: <Zap className="w-3 h-3" />,
  },
  macro: {
    label: '运营',
    badgeClass: 'bg-teal-500/20 text-teal-300 border-teal-400/40',
    icon: <Radio className="w-3 h-3" />,
  },
};

export const HudOverlay: React.FC<HudOverlayProps> = ({
  build,
  gameState,
  settings,
  completedUpgrades,
  onToggleUpgrade,
  latestVision,
  visionLoading,
  visionError,
  activeMacroAlert,
  isLocked,
  onToggleLock,
  onHideOverlay,
  onQuitApp,
  onTriggerVision,
  isStandaloneWindow = false,
}) => {
  const nowSec = gameState.displayTime;
  const sortedSteps = useMemo(
    () => (build ? [...build.steps].sort((a, b) => a.timeSec - b.timeSec) : []),
    [build]
  );

  const buildingCheckpoints = useMemo(() => extractBuildingCheckpoints(build), [build]);

  // Current step: first step whose timeSec >= nowSec - 8
  const currentIdx = sortedSteps.findIndex((s) => s.timeSec >= nowSec - 8);
  const effectiveIdx = currentIdx === -1 ? Math.max(0, sortedSteps.length - 1) : currentIdx;
  const activeStep = sortedSteps[effectiveIdx];
  const prevStep = effectiveIdx > 0 ? sortedSteps[effectiveIdx - 1] : null;
  const showPrevRecall =
    prevStep !== null && nowSec > prevStep.timeSec + 8 && nowSec <= prevStep.timeSec + 48;

  const upcomingSteps = sortedSteps.slice(
    effectiveIdx + 1,
    effectiveIdx + (settings.overlay.compactMode ? 3 : 4)
  );

  // Active enemy timing threat within [-22s, +24s]
  const activeThreat = build?.enemyThreats.find(
    (t) => nowSec >= t.timeSec - 22 && nowSec <= t.timeSec + 24
  );

  const overdueUpgrades =
    build?.keyUpgrades.filter(
      (u) => !completedUpgrades[u.id] && nowSec >= u.targetSec + 10
    ) ?? [];

  const overdueBuildings = buildingCheckpoints.filter(
    (b) => !completedUpgrades[b.id] && nowSec >= b.targetSec + 12
  );

  const sourceLabel =
    gameState.source === 'sc2-live'
      ? 'SC2 实时同步'
      : gameState.source === 'simulator'
      ? '模拟对局'
      : gameState.source === 'manual'
      ? '手动计时'
      : '等待 SC2';

  const sourceDotColor =
    gameState.source === 'sc2-live'
      ? 'bg-emerald-400'
      : gameState.source === 'simulator'
      ? 'bg-cyan-400'
      : gameState.source === 'manual'
      ? 'bg-amber-400'
      : 'bg-slate-500';

  const countdownSec = activeStep ? Math.ceil(activeStep.timeSec - nowSec) : 0;
  const scale = Math.min(1.3, Math.max(0.85, settings.overlay.scale || 1));

  return (
    <div
      style={{
        backgroundColor: `rgba(8, 13, 25, ${settings.overlay.opacity})`,
        zoom: scale,
      }}
      className={`relative w-full rounded-xl border ${
        isLocked
          ? 'border-cyan-500/40'
          : 'border-amber-400/65 shadow-[0_0_24px_rgba(234,179,8,0.18)]'
      } backdrop-blur-md text-slate-100 overflow-hidden flex flex-col ${
        isStandaloneWindow ? 'h-full' : 'shadow-2xl'
      }`}
    >
      {/* Top Drag Header */}
      <div
        onMouseDown={() => {
          if (isStandaloneWindow && !isLocked) {
            void startOverlayDrag();
          }
        }}
        className={`px-3 py-2 bg-gradient-to-r from-slate-900/95 via-slate-900/90 to-sky-950/90 border-b border-slate-700/70 flex items-center justify-between gap-2 shrink-0 ${
          isStandaloneWindow && !isLocked ? 'cursor-move' : ''
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300 font-bold text-xs tracking-wide shrink-0">
            {build?.matchup ?? 'Pv?'}
          </span>
          <div className="flex items-center gap-1.5 text-xs text-slate-300 truncate">
            <span className={`w-2 h-2 rounded-full shrink-0 ${sourceDotColor}`} />
            <span className="truncate">{sourceLabel}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-1 font-mono text-lg font-extrabold text-cyan-300 tracking-wider mr-0.5">
            <Clock className="w-4 h-4 text-amber-400" />
            {formatGameTime(nowSec)}
          </div>
          {onToggleLock && (
            <button
              onMouseDown={(e) => e.stopPropagation()}
              onClick={onToggleLock}
              title={isLocked ? '已开启鼠标穿透 (按 F8 解锁拖动/缩放)' : '点击锁定鼠标穿透 (F8)'}
              className={`p-1 rounded border text-xs transition ${
                isLocked
                  ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300'
                  : 'bg-amber-500/20 border-amber-400/60 text-amber-300 hover:bg-amber-500/30'
              }`}
            >
              {isLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
            </button>
          )}
          {isStandaloneWindow && onHideOverlay && (
            <button
              onMouseDown={(e) => e.stopPropagation()}
              onClick={onHideOverlay}
              title="隐藏悬浮窗 (按 F6 可重新显示)"
              className="p-1 rounded border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition"
            >
              <EyeOff className="w-3.5 h-3.5" />
            </button>
          )}
          {isStandaloneWindow && onQuitApp && (
            <button
              onMouseDown={(e) => e.stopPropagation()}
              onClick={onQuitApp}
              title="关闭程序（同时退出控制台与悬浮窗）"
              className="p-1 rounded border border-rose-500/50 bg-rose-500/20 hover:bg-rose-500/40 text-rose-300 hover:text-white transition"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Build title + Hotkey hint */}
      <div className="px-3 py-1.5 bg-slate-950/55 border-b border-slate-800/70 flex items-center justify-between text-[11px] shrink-0">
        <span className="text-amber-200/90 font-medium truncate pr-2">
          {build?.name ?? '未选择战术'}
        </span>
        <span className="text-slate-400 font-mono shrink-0">
          {isLocked ? 'F8解锁 · F9识图' : '右下角拖缩放 · F8穿透'}
        </span>
      </div>

      <div className="p-2.5 space-y-2.5 flex-1 overflow-y-auto">
        {/* Live Macro Reminder Pulse Strip */}
        {settings.overlay.showMacroBar && activeMacroAlert && (
          <div className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/60 flex items-center justify-between animate-pulse">
            <div className="flex items-center gap-1.5 text-emerald-200 text-xs font-bold">
              <Users className="w-3.5 h-3.5 text-emerald-300" />
              <span>运营提醒：{activeMacroAlert.text}</span>
            </div>
            <span className="text-[10px] text-emerald-300/80 font-mono">MACRO</span>
          </div>
        )}

        {/* Enemy Timing Threat Banner */}
        {settings.overlay.showThreats && activeThreat && (
          <div
            className={`p-2.5 rounded-lg border ${
              activeThreat.severity === 'danger'
                ? 'bg-rose-950/75 border-rose-500/80 text-rose-100'
                : 'bg-amber-950/70 border-amber-500/75 text-amber-100'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <div className="flex items-center gap-1.5 font-bold text-xs">
                <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{activeThreat.title}</span>
              </div>
              <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-black/35">
                {formatGameTime(activeThreat.timeSec)}
              </span>
            </div>
            <p className="text-[11px] opacity-90 leading-snug">
              <span className="font-semibold text-amber-300">应对：</span>
              {activeThreat.response}
            </p>
          </div>
        )}

        {/* Replay-Style Key Buildings & Upgrades Checkpoint Matrix (Never Lose Track After Fighting!) */}
        {settings.overlay.showCheckpoints &&
          (buildingCheckpoints.length > 0 || (build?.keyUpgrades.length ?? 0) > 0) && (
            <div className="p-2 rounded-lg bg-slate-950/80 border border-slate-800/90 space-y-1.5">
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-bold text-cyan-300 flex items-center gap-1">
                  <Building2 className="w-3 h-3" />
                  关键建筑 & 技能检查点（漏了立刻标红）
                </span>
                {overdueBuildings.length + overdueUpgrades.length > 0 && (
                  <span className="text-rose-400 font-bold animate-pulse">
                    {overdueBuildings.length + overdueUpgrades.length} 项已过时间点!
                  </span>
                )}
              </div>

              {/* Row 1: Key Buildings */}
              {buildingCheckpoints.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {buildingCheckpoints.map((b) => {
                    const done = !!completedUpgrades[b.id];
                    const dueNow = !done && nowSec >= b.targetSec - 10 && nowSec <= b.targetSec + 12;
                    const overdue = !done && nowSec > b.targetSec + 12;
                    const lateSec = Math.floor(nowSec - b.targetSec);
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => onToggleUpgrade?.(b.id)}
                        title={`点击标记「${b.label}」已完成（目标 ${formatGameTime(b.targetSec)}）`}
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] border transition ${
                          done
                            ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 line-through opacity-70'
                            : overdue
                            ? 'bg-rose-500/25 border-rose-400/80 text-rose-200 font-bold'
                            : dueNow
                            ? 'bg-amber-500/25 border-amber-400 text-amber-200 font-bold animate-pulse'
                            : 'bg-slate-900/90 border-slate-700/80 text-slate-300 hover:border-cyan-400'
                        }`}
                      >
                        <span className="font-semibold">{b.label}</span>
                        <span className="font-mono opacity-85">
                          {done
                            ? '✓'
                            : overdue
                            ? `+${lateSec}s`
                            : formatGameTime(b.targetSec)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Row 2: Key Upgrades / Tech Skills */}
              {build && build.keyUpgrades.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-800/70">
                  {build.keyUpgrades.map((u) => {
                    const done = !!completedUpgrades[u.id];
                    const dueNow = !done && nowSec >= u.targetSec - 10 && nowSec <= u.targetSec + 10;
                    const overdue = !done && nowSec > u.targetSec + 10;
                    const lateSec = Math.floor(nowSec - u.targetSec);
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => onToggleUpgrade?.(u.id)}
                        title={`点击标记「${u.name}」已研究（目标 ${formatGameTime(u.targetSec)}）`}
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] border transition ${
                          done
                            ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 line-through opacity-70'
                            : overdue
                            ? 'bg-rose-500/25 border-rose-400 text-rose-200 font-bold animate-pulse'
                            : dueNow
                            ? 'bg-purple-500/30 border-purple-400 text-purple-200 font-bold'
                            : 'bg-slate-900/80 border-slate-700 text-purple-200/80 hover:border-purple-400'
                        }`}
                      >
                        <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                        <span>{u.name}</span>
                        <span className="font-mono opacity-80">
                          {done
                            ? '✓'
                            : overdue
                            ? `晚${lateSec}s`
                            : formatGameTime(u.targetSec)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

        {/* Just-Passed Step Recall Strip (So You Never Lose Place After Microing!) */}
        {showPrevRecall && prevStep && (
          <div className="px-2.5 py-1.5 rounded-md bg-slate-900/90 border border-amber-500/35 flex items-center gap-1.5 text-[11px] text-amber-200/85">
            <History className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="font-mono text-amber-300 shrink-0">
              上一步 {formatGameTime(prevStep.timeSec)}
            </span>
            <span className="truncate">{prevStep.title}</span>
          </div>
        )}

        {/* Active Step Hero Card */}
        {activeStep ? (
          <div
            className={`p-3 rounded-lg border bg-gradient-to-br from-slate-900/95 to-sky-950/60 ${
              activeStep.critical || (countdownSec <= 5 && countdownSec >= -3)
                ? 'border-amber-400/85 hud-pulse-gold'
                : 'border-cyan-500/50'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-mono text-xs font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/40">
                  {formatGameTime(activeStep.timeSec)}
                </span>
                <span className="font-mono text-xs font-bold px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-200 border border-cyan-400/30">
                  {activeStep.supply} 人口
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                    CATEGORY_META[activeStep.category].badgeClass
                  }`}
                >
                  {CATEGORY_META[activeStep.category].icon}
                  {CATEGORY_META[activeStep.category].label}
                </span>
              </div>
              <span
                className={`font-mono text-xs font-bold shrink-0 ${
                  countdownSec <= 0
                    ? 'text-emerald-300'
                    : countdownSec <= 5
                    ? 'text-amber-300'
                    : 'text-slate-300'
                }`}
              >
                {countdownSec > 0 ? `-${countdownSec}s` : '立刻执行!'}
              </span>
            </div>

            <div className="text-sm font-bold text-white leading-snug mb-1">
              {activeStep.title}
            </div>
            {!settings.overlay.compactMode && (
              <p className="text-xs text-slate-300 leading-relaxed">{activeStep.detail}</p>
            )}
          </div>
        ) : (
          <div className="p-3 rounded-lg border border-slate-700/60 bg-slate-900/60 text-xs text-slate-400 text-center">
            当前战术暂无步骤，请在控制台添加
          </div>
        )}

        {/* Upcoming Queue */}
        {upcomingSteps.length > 0 && (
          <div className="space-y-1">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold px-0.5">
              接下来节点
            </div>
            {upcomingSteps.map((step) => {
              const delta = Math.max(0, Math.ceil(step.timeSec - nowSec));
              return (
                <div
                  key={step.id}
                  className="px-2.5 py-1.5 rounded-md bg-slate-900/75 border border-slate-800/80 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-mono text-[11px] text-slate-400 shrink-0">
                      {formatGameTime(step.timeSec)}
                    </span>
                    <span className="font-mono text-[11px] text-cyan-300/90 shrink-0">
                      [{step.supply}]
                    </span>
                    <span className="text-slate-200 truncate">{step.title}</span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400 shrink-0">
                    +{delta}s
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Multimodal Vision AI Coach Card */}
        {settings.overlay.showVisionCard && (
          <div className="p-2.5 rounded-lg bg-indigo-950/55 border border-indigo-500/45 space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-200">
                <Brain className="w-3.5 h-3.5 text-cyan-300" />
                <span>AI 视觉战术识别</span>
              </div>
              {onTriggerVision && !isLocked && (
                <button
                  onClick={onTriggerVision}
                  disabled={visionLoading}
                  className="px-2 py-0.5 rounded text-[10px] font-semibold bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/50 text-cyan-200 disabled:opacity-50"
                >
                  {visionLoading ? '分析中...' : '立即识图 (F9)'}
                </button>
              )}
            </div>

            {visionLoading && (
              <div className="text-xs text-cyan-300 animate-pulse">
                正在截屏并调用多模态大模型分析局势...
              </div>
            )}

            {visionError && !visionLoading && (
              <div className="text-[11px] text-rose-300 flex items-start gap-1">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{visionError}</span>
              </div>
            )}

            {latestVision && !visionLoading && (
              <div className="space-y-1 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-amber-300 font-bold leading-snug">
                    💡 {latestVision.immediateAdvice}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono uppercase shrink-0 ${
                      latestVision.threatLevel === 'critical' || latestVision.threatLevel === 'high'
                        ? 'bg-rose-500/30 text-rose-200 border border-rose-400/60'
                        : 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                    }`}
                  >
                    {latestVision.threatLevel}
                  </span>
                </div>
                <div className="text-slate-300">
                  <span className="text-slate-400">敌方判断：</span>
                  {latestVision.enemyStrategyGuess}
                </div>
                <div className="text-slate-300">
                  <span className="text-slate-400">预计进攻：</span>
                  <span className="text-rose-300 font-semibold">
                    {latestVision.predictedAttackTiming}
                  </span>
                </div>
                <div className="text-slate-300">
                  <span className="text-slate-400">运营状态：</span>
                  {latestVision.supplyStatus} · {latestVision.resourceWarning}
                </div>
              </div>
            )}

            {!latestVision && !visionLoading && !visionError && (
              <div className="text-[11px] text-slate-400">
                侦查到敌方建筑或想检查卡钱/卡人口时，按{' '}
                <kbd className="px-1 bg-slate-800 rounded text-cyan-300">F9</kbd>{' '}
                让大模型看图分析并语音播报。
              </div>
            )}
          </div>
        )}
      </div>

      {/* Native Window Resize Handles (visible & draggable when unlocked in Tauri standalone overlay) */}
      {isStandaloneWindow && !isLocked && (
        <>
          <div
            onMouseDown={(e) => {
              e.stopPropagation();
              void startOverlayResize('East');
            }}
            className="absolute top-2 right-0 bottom-4 w-1.5 cursor-ew-resize hover:bg-amber-400/40 transition"
            title="拖动调整宽度"
          />
          <div
            onMouseDown={(e) => {
              e.stopPropagation();
              void startOverlayResize('South');
            }}
            className="absolute left-2 right-4 bottom-0 h-1.5 cursor-ns-resize hover:bg-amber-400/40 transition"
            title="拖动调整高度"
          />
          <div
            onMouseDown={(e) => {
              e.stopPropagation();
              void startOverlayResize('West');
            }}
            className="absolute top-2 left-0 bottom-4 w-1.5 cursor-ew-resize hover:bg-amber-400/40 transition"
            title="拖动调整宽度"
          />
          <div
            onMouseDown={(e) => {
              e.stopPropagation();
              void startOverlayResize('SouthEast');
            }}
            title="按住拖动自由调整悬浮窗大小"
            className="absolute right-0 bottom-0 w-5 h-5 cursor-nwse-resize flex items-end justify-end p-1 group"
          >
            <svg
              viewBox="0 0 12 12"
              className="w-3.5 h-3.5 text-amber-400/80 group-hover:text-amber-300"
            >
              <path
                d="M11 3L3 11M11 7L7 11"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </>
      )}
    </div>
  );
};
