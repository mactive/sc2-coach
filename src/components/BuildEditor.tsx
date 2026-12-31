import { PracticePanel } from './PracticePanel';
import { matchups, raceOf, RACES } from '../data/races';
import { validateBuilds } from '../data/validateBuilds';
import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Copy,
  Download,
  Plus,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Star,
  Trash2,
  Upload,
  Users,
  Volume2,
} from 'lucide-react';
import {
  BuildOrder,
  BuildStep,
  CoachSettings,
  EnemyTimingThreat,
  KeyUpgradeItem,
  MacroLoop,
  Matchup, Race,
  StepCategory,
} from '../types/coach';
import { CheckpointIcon } from './CheckpointIcon';
import { upgradeVisual } from '../data/checkpoints';
import { voiceService } from '../services/voiceService';
import { formatGameTime, generateId, parseTimeInput } from '../utils/time';

interface BuildEditorProps {
  race: Race;
  now: number;
  onSeek: (sec: number) => void;
  completed: Record<string, boolean>;
  onToggle: (key: string) => void;
  builds: BuildOrder[];
  activeBuildId: string;
  settings: CoachSettings;
  onSelectBuild: (id: string) => void;
  onUpdateBuilds: (next: BuildOrder[]) => void;
  onResetDefaults: () => void;
}

type EditorSubTab = 'practice' | 'steps' | 'macro' | 'threats' | 'upgrades';

const CATEGORIES: { value: StepCategory; label: string }[] = [
  { value: 'build', label: '建筑' },
  { value: 'worker', label: '农民' },
  { value: 'scout', label: '侦查' },
  { value: 'upgrade', label: '科技升级' },
  { value: 'timing', label: '进攻/防守点' },
  { value: 'macro', label: '运营提醒' },
];

export const BuildEditor: React.FC<BuildEditorProps> = ({
  builds, race, now, onSeek, completed, onToggle,
  activeBuildId,
  settings,
  onSelectBuild,
  onUpdateBuilds,
  onResetDefaults,
}) => {
  const [subTab, setSubTab] = useState<EditorSubTab>('practice');
  const [matchupFilter, setMatchupFilter] = useState<'ALL' | Matchup>(() => builds.find(b => b.id === activeBuildId)?.matchup ?? 'ALL');
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeBuild = builds.find((b) => b.id === activeBuildId) ?? builds[0];
  const filteredBuilds =
    matchupFilter === 'ALL'
      ? builds
      : builds.filter((b) => b.matchup === matchupFilter);

  React.useEffect(() => {
    if (matchupFilter !== 'ALL' && activeBuild && activeBuild.matchup !== matchupFilter) {
      setMatchupFilter(activeBuild.matchup);
    }
  }, [activeBuild?.matchup, matchupFilter]);
  const filters: ('ALL'|Matchup)[] = ['ALL', ...matchups(race), 'Custom'];

  const handleSetDefaultForMatchup = () => {
    if (!activeBuild) return;
    onUpdateBuilds(
      builds.map((b) =>
        b.matchup === activeBuild.matchup
          ? { ...b, isDefaultForMatchup: b.id === activeBuild.id }
          : b
      )
    );
  };

  const patchActiveBuild = (updater: (b: BuildOrder) => BuildOrder) => {
    if (!activeBuild) return;
    onUpdateBuilds(builds.map((b) => (b.id === activeBuild.id ? updater(b) : b)));
  };

  const handleCreateNewBuild = () => {
    const newBuild: BuildOrder = {
      id: generateId('build'),
      name: '自定义' + RACES[race].name + '战术',
      race, matchup: matchupFilter === 'ALL' ? matchups(race)[0] : matchupFilter,
      practiceTargets: [],
      difficulty: '标准天梯',
      summary: '在这里填写战术思路与核心衔接。',
      coreGoal: '例如：5:30 成型 60 农民 + 关键科技兵种',
      steps: [
        {
          id: generateId('step'),
          timeSec: 17,
          supply: 14,
          title: '补第一个' + RACES[race].supply,
          detail: '持续补充' + RACES[race].worker + '，检查侦查路线。',
          category: 'build',
          tts: '检查' + RACES[race].supply,
          advanceWarnSec: 5,
        },
      ],
      macroLoops: [
        {
          id: generateId('loop'),
          name: '补农民提醒',
          startSec: 35,
          endSec: 360,
          intervalSec: 22,
          tts: '记得持续补农民',
          badgeText: '补农民！',
          enabled: true,
        },
      ],
      enemyThreats: [],
      keyUpgrades: [],
    };
    onUpdateBuilds([...builds, newBuild]);
    onSelectBuild(newBuild.id);
  };

  const handleDuplicateBuild = () => {
    if (!activeBuild) return;
    const copy: BuildOrder = {
      ...JSON.parse(JSON.stringify(activeBuild)),
      id: generateId('build'),
      name: `${activeBuild.name} (副本)`,
      isDefaultForMatchup: false,
    };
    onUpdateBuilds([...builds, copy]);
    onSelectBuild(copy.id);
  };

  const handleDeleteBuild = () => {
    if (!activeBuild || builds.length <= 1) return;
    const next = builds.filter((b) => b.id !== activeBuild.id);
    onUpdateBuilds(next);
    onSelectBuild(next[0].id);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(builds, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sc2-coach-${race}-builds-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const list: BuildOrder[] = Array.isArray(parsed) ? parsed : [parsed];
      if (!list.every((b) => b && b.name && Array.isArray(b.steps))) {
        throw new Error('JSON 缺少 name 或 steps 字段');
      }
      const normalized = list.map((b) => ({
        ...b,
        id: b.id || generateId('build'),
        matchup: b.matchup ?? 'Custom',
        race: b.race ?? (b.matchup && b.matchup !== 'Custom' ? raceOf(b) : 'P'),
        practiceEdited: b.practiceTargets !== undefined,
        macroLoops: Array.isArray(b.macroLoops) ? b.macroLoops : [],
        enemyThreats: Array.isArray(b.enemyThreats) ? b.enemyThreats : [],
        keyUpgrades: Array.isArray(b.keyUpgrades) ? b.keyUpgrades : [],
      }));
      validateBuilds(normalized);
      const incoming = normalized.filter(b => raceOf(b) === race);
      if (!incoming.length) throw new Error('该文件没有' + RACES[race].name + '战术，请切换种族');
      const merged = new Map(builds.map(b => [b.id,b]));
      for (const b of incoming) merged.set(b.id,{ ...b, practiceTargets: b.practiceTargets ?? merged.get(b.id)?.practiceTargets });
      onUpdateBuilds([...merged.values()]);
      onSelectBuild(incoming[0].id);
      setImportError(null);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : '导入 JSON 失败');
    } finally {
      e.target.value = '';
    }
  };

  // Step mutations
  const addStep = () => {
    const lastSec = activeBuild?.steps.reduce((m, s) => Math.max(m, s.timeSec), 0) ?? 0;
    const lastSupply = activeBuild?.steps[activeBuild.steps.length - 1]?.supply ?? 14;
    const step: BuildStep = {
      id: generateId('step'),
      timeSec: lastSec + 20,
      supply: lastSupply + 4,
      title: '新战术节点',
      detail: '补充具体建筑位置、侦查细节或操作注意事项',
      category: 'build',
      tts: '执行新战术节点',
      advanceWarnSec: 5,
      critical: false,
    };
    patchActiveBuild((b) => ({ ...b, steps: [...b.steps, step] }));
  };

  const updateStep = (stepId: string, patch: Partial<BuildStep>) => {
    patchActiveBuild((b) => ({
      ...b,
      steps: b.steps.map((s) => (s.id === stepId ? { ...s, ...patch } : s)),
    }));
  };

  const moveStep = (index: number, delta: -1 | 1) => {
    patchActiveBuild((b) => {
      const next = [...b.steps];
      const target = index + delta;
      if (target < 0 || target >= next.length) return b;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...b, steps: next };
    });
  };

  const sortStepsByTime = () => {
    patchActiveBuild((b) => ({
      ...b,
      steps: [...b.steps].sort((a, b2) => a.timeSec - b2.timeSec),
    }));
  };

  const deleteStep = (stepId: string) => {
    patchActiveBuild((b) => ({
      ...b,
      steps: b.steps.filter((s) => s.id !== stepId),
    }));
  };

  // Macro Loop mutations
  const addMacroLoop = () => {
    const loop: MacroLoop = {
      id: generateId('loop'),
      name: '新循环运营提醒',
      startSec: 60,
      endSec: 420,
      intervalSec: 30,
      tts: '检查运营循环',
      badgeText: '检查运营',
      enabled: true,
    };
    patchActiveBuild((b) => ({ ...b, macroLoops: [...b.macroLoops, loop] }));
  };

  // Threat mutations
  const addThreat = () => {
    const threat: EnemyTimingThreat = {
      id: generateId('threat'),
      timeSec: 270,
      title: '敌方关键进攻时间点',
      scoutClue: '描述侦查到该战术的标志建筑/兵力',
      response: '描述应对方法（电池/停农/兵种转型）',
      tts: '警惕敌方关键进攻时间点',
      severity: 'danger',
    };
    patchActiveBuild((b) => ({ ...b, enemyThreats: [...b.enemyThreats, threat] }));
  };

  // Key upgrade mutations
  const addUpgrade = () => {
    const item: KeyUpgradeItem = {
      id: generateId('upg'),
      name: '新关键升级',
      targetSec: 240,
      ttsReminder: '检查关键升级点了吗',
    };
    patchActiveBuild((b) => ({ ...b, keyUpgrades: [...b.keyUpgrades, item] }));
  };

  if (!activeBuild) return null;

  return (
    <div className="h-full flex flex-col gap-2 overflow-hidden">
      {/* Build Selector Row with Matchup Filter */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 text-xs">
            {filters.map((mf) => (
              <button
                key={mf}
                onClick={() => {
                  setMatchupFilter(mf);
                  const first = builds.find(b => b.matchup === mf);
                  if (first && activeBuild.matchup !== mf) onSelectBuild(first.id);
                }}
                disabled={mf !== 'ALL' && !builds.some(b => b.matchup === mf)}
                className={`px-2 py-1 rounded-lg font-semibold transition border ${
                  matchupFilter === mf
                    ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {mf === 'ALL' ? '全部战术' : mf === 'Custom' ? '基础训练' : mf} ({mf === 'ALL' ? builds.length : builds.filter(b => b.matchup === mf).length})
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={handleSetDefaultForMatchup}
              title="设为该对抗开局自动选中的默认战术"
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
                activeBuild.isDefaultForMatchup
                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-300'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300'
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              {activeBuild.isDefaultForMatchup ? '已设默认' : '设为默认'}
            </button>
            <button
              onClick={handleCreateNewBuild}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-200"
            >
              <Plus className="w-3.5 h-3.5" />
              新建
            </button>
            <button
              onClick={handleDuplicateBuild}
              title="复制当前战术"
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleExportJson}
              title="导出当前种族战术 JSON"
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              title="导入战术 JSON"
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
            >
              <Upload className="w-3.5 h-3.5" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={handleImportJson}
            />
            <button
              onClick={() => { if (window.confirm('恢复当前种族的内置战术？本族自定义内容将被清除。')) onResetDefaults(); }}
              title="恢复当前种族的内置战术"
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            {builds.length > 1 && (
              <button
                onClick={handleDeleteBuild}
                title="删除当前战术"
                className="p-1.5 rounded-lg bg-rose-950/70 hover:bg-rose-900 text-rose-300 border border-rose-800/70"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 max-h-[72px] overflow-y-auto pr-1">
          {filteredBuilds.map((b) => (
            <button
              key={b.id}
              onClick={() => onSelectBuild(b.id)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition flex items-center gap-1.5 ${
                b.id === activeBuild.id
                  ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                  : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-600'
              }`}
            >
              <span className="px-1 py-0.2 rounded bg-cyan-500/20 text-cyan-300 font-mono text-[10px]">
                {b.matchup === 'Custom' ? '训练' : b.matchup}
              </span>
              {b.isDefaultForMatchup && (
                <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />
              )}
              <span className="max-w-[210px] truncate">{b.name}</span>
              <span className="text-[10px] px-1 rounded bg-slate-800 text-slate-400 shrink-0">
                {b.difficulty}
              </span>
            </button>
          ))}
        </div>
      </div>

      {importError && (
        <div className="px-3 py-2 rounded-lg bg-rose-950/70 border border-rose-500/60 text-xs text-rose-200">
          导入失败：{importError}
        </div>
      )}

      {/* Build Meta Header */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-2 grid grid-cols-1 md:grid-cols-12 gap-2.5 text-xs">
        <div className="md:col-span-5">
          <label className="text-[11px] text-slate-400 block mb-1">战术名称</label>
          <input
            value={activeBuild.name}
            onChange={(e) => patchActiveBuild((b) => ({ ...b, name: e.target.value }))}
            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white focus:border-cyan-400 outline-none"
          />
        </div>
        <div className="md:col-span-2">
          <label className="text-[11px] text-slate-400 block mb-1">对抗种族</label>
          <select
            value={activeBuild.matchup}
            onChange={(e) =>
              patchActiveBuild((b) => ({ ...b, race, matchup: e.target.value as Matchup, isDefaultForMatchup:false }))
            }
            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white outline-none"
          >
            {matchups(race).map(m => <option key={m} value={m}>{m}</option>)}
            <option value="Custom">基础训练</option>
          </select>
        </div>
        <div className="md:col-span-5">
          <label className="text-[11px] text-slate-400 block mb-1">核心运营目标</label>
          <input
            value={activeBuild.coreGoal}
            onChange={(e) => patchActiveBuild((b) => ({ ...b, coreGoal: e.target.value }))}
            title={activeBuild.coreGoal}
            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-amber-200 focus:border-cyan-400 outline-none"
          />
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between border-b border-slate-800 pb-1 gap-1">
        <div className="flex items-center gap-1.5 text-xs">
          <button onClick={() => setSubTab('practice')}
            className={'px-2 py-1.5 rounded-lg font-semibold ' + (subTab === 'practice' ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/50' : 'text-slate-400 hover:text-white')}>
            运营目标 ({activeBuild.practiceTargets?.length ?? 0})
          </button>
          <button
            onClick={() => setSubTab('steps')}
            className={`px-2 py-1.5 rounded-lg font-semibold transition ${
              subTab === 'steps'
                ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/50'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            时间轴 ({activeBuild.steps.length})
          </button>
          <button
            onClick={() => setSubTab('macro')}
            className={`px-2 py-1.5 rounded-lg font-semibold transition inline-flex items-center gap-1 ${
              subTab === 'macro'
                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/50'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            循环 ({activeBuild.macroLoops.length})
          </button>
          <button
            onClick={() => setSubTab('threats')}
            className={`px-2 py-1.5 rounded-lg font-semibold transition inline-flex items-center gap-1 ${
              subTab === 'threats'
                ? 'bg-rose-500/20 text-rose-200 border border-rose-400/50'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            进攻预警 ({activeBuild.enemyThreats.length})
          </button>
          <button
            onClick={() => setSubTab('upgrades')}
            className={`px-2 py-1.5 rounded-lg font-semibold transition inline-flex items-center gap-1 ${
              subTab === 'upgrades'
                ? 'bg-purple-500/20 text-purple-200 border border-purple-400/50'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            关键升级 ({activeBuild.keyUpgrades.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          {subTab === 'steps' && (
            <>
              <button
                onClick={sortStepsByTime}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
                按时间排序
              </button>
              <button
                onClick={addStep}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950"
              >
                <Plus className="w-3.5 h-3.5" />
                添加节点
              </button>
            </>
          )}
          {subTab === 'macro' && (
            <button
              onClick={addMacroLoop}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950"
            >
              <Plus className="w-3.5 h-3.5" />
              添加循环提醒
            </button>
          )}
          {subTab === 'threats' && (
            <button
              onClick={addThreat}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold bg-rose-500 hover:bg-rose-400 text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              添加敌方预警
            </button>
          )}
          {subTab === 'upgrades' && (
            <button
              onClick={addUpgrade}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold bg-purple-500 hover:bg-purple-400 text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              添加关键升级
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Editor Content */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-2">
        {subTab === 'practice' && (
          <PracticePanel key={activeBuild.id} build={activeBuild} now={now} completed={completed}
            onSeek={onSeek} onToggle={onToggle}
            onChange={practiceTargets => patchActiveBuild(b => ({...b, practiceTargets, practiceEdited:true}))}/>
        )}
        {subTab === 'steps' &&
          activeBuild.steps.map((step, idx) => (
            <div
              key={step.id}
              className={`p-3 rounded-xl border bg-slate-900/75 space-y-2 text-xs ${
                step.critical ? 'border-amber-500/50' : 'border-slate-800'
              }`}
            >
              <div className="grid grid-cols-12 gap-2 items-center">
                <div className="col-span-2">
                  <label className="text-[10px] text-slate-400">时间 (mm:ss)</label>
                  <input
                    defaultValue={formatGameTime(step.timeSec)}
                    key={`${step.id}-${step.timeSec}`}
                    onBlur={(e) =>
                      updateStep(step.id, { timeSec: parseTimeInput(e.target.value) })
                    }
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-amber-300"
                  />
                </div>
                <div className="col-span-1">
                  <label className="text-[10px] text-slate-400">人口</label>
                  <input
                    type="number"
                    value={step.supply}
                    onChange={(e) =>
                      updateStep(step.id, { supply: Math.max(12, Number(e.target.value)) })
                    }
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-cyan-300"
                  />
                </div>
                <div className="col-span-2">
                  <label className="text-[10px] text-slate-400">类型</label>
                  <select
                    value={step.category}
                    onChange={(e) =>
                      updateStep(step.id, { category: e.target.value as StepCategory })
                    }
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 text-slate-200"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-5">
                  <label className="text-[10px] text-slate-400">悬浮窗提示标题</label>
                  <input
                    value={step.title}
                    onChange={(e) => updateStep(step.id, { title: e.target.value })}
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 text-white font-semibold"
                  />
                </div>
                <div className="col-span-2 flex items-end justify-end gap-1 pt-3">
                  <button
                    onClick={() => voiceService.speak(step.tts || step.title, settings.voice, 'urgent')}
                    title="试听语音"
                    className="p-1.5 rounded bg-slate-800 hover:bg-cyan-500/20 text-cyan-300"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => moveStep(idx, -1)}
                    disabled={idx === 0}
                    className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => moveStep(idx, 1)}
                    disabled={idx === activeBuild.steps.length - 1}
                    className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-30"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => deleteStep(step.id)}
                    className="p-1.5 rounded bg-rose-950/70 hover:bg-rose-900 text-rose-300"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-12 gap-2">
                <div className="col-span-6">
                  <label className="text-[10px] text-slate-400">操作细节 / 教练说明</label>
                  <input
                    value={step.detail}
                    onChange={(e) => updateStep(step.id, { detail: e.target.value })}
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-800 text-slate-300"
                  />
                </div>
                <div className="col-span-4">
                  <label className="text-[10px] text-slate-400">语音播报文案 (TTS)</label>
                  <input
                    value={step.tts}
                    onChange={(e) => updateStep(step.id, { tts: e.target.value })}
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-800 text-cyan-200"
                  />
                </div>
                <div className="col-span-2 flex items-end gap-2">
                  <div className="flex-1">
                    <label className="text-[10px] text-slate-400">提前(秒)</label>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={step.advanceWarnSec}
                      onChange={(e) =>
                        updateStep(step.id, { advanceWarnSec: Number(e.target.value) })
                      }
                      className="w-full px-1.5 py-1 rounded bg-slate-950 border border-slate-800 font-mono text-slate-200"
                    />
                  </div>
                  <label className="inline-flex items-center gap-1 pb-1.5 cursor-pointer text-[11px] text-amber-300 shrink-0">
                    <input
                      type="checkbox"
                      checked={!!step.critical}
                      onChange={(e) => updateStep(step.id, { critical: e.target.checked })}
                      className="accent-amber-400"
                    />
                    重点
                  </label>
                </div>
              </div>
            </div>
          ))}

        {subTab === 'macro' &&
          activeBuild.macroLoops.map((loop) => (
            <div
              key={loop.id}
              className="p-3 rounded-xl border border-slate-800 bg-slate-900/75 grid grid-cols-12 gap-2 text-xs items-center"
            >
              <div className="col-span-3">
                <label className="text-[10px] text-slate-400">提醒名称</label>
                <input
                  value={loop.name}
                  onChange={(e) =>
                    patchActiveBuild((b) => ({
                      ...b,
                      macroLoops: b.macroLoops.map((l) =>
                        l.id === loop.id ? { ...l, name: e.target.value } : l
                      ),
                    }))
                  }
                  className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 text-white"
                />
              </div>
              <div className="col-span-1">
                <label className="text-[10px] text-slate-400">开始(s)</label>
                <input
                  type="number"
                  value={loop.startSec}
                  onChange={(e) =>
                    patchActiveBuild((b) => ({
                      ...b,
                      macroLoops: b.macroLoops.map((l) =>
                        l.id === loop.id ? { ...l, startSec: Number(e.target.value) } : l
                      ),
                    }))
                  }
                  className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono"
                />
              </div>
              <div className="col-span-1">
                <label className="text-[10px] text-slate-400">结束(s)</label>
                <input
                  type="number"
                  value={loop.endSec}
                  onChange={(e) =>
                    patchActiveBuild((b) => ({
                      ...b,
                      macroLoops: b.macroLoops.map((l) =>
                        l.id === loop.id ? { ...l, endSec: Number(e.target.value) } : l
                      ),
                    }))
                  }
                  className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono"
                />
              </div>
              <div className="col-span-1">
                <label className="text-[10px] text-slate-400">间隔(s)</label>
                <input
                  type="number"
                  min={10}
                  value={loop.intervalSec}
                  onChange={(e) =>
                    patchActiveBuild((b) => ({
                      ...b,
                      macroLoops: b.macroLoops.map((l) =>
                        l.id === loop.id
                          ? { ...l, intervalSec: Math.max(8, Number(e.target.value)) }
                          : l
                      ),
                    }))
                  }
                  className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-emerald-300"
                />
              </div>
              <div className="col-span-4">
                <label className="text-[10px] text-slate-400">语音播报 / HUD 文案</label>
                <input
                  value={loop.tts}
                  onChange={(e) =>
                    patchActiveBuild((b) => ({
                      ...b,
                      macroLoops: b.macroLoops.map((l) =>
                        l.id === loop.id
                          ? { ...l, tts: e.target.value, badgeText: e.target.value }
                          : l
                      ),
                    }))
                  }
                  className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 text-cyan-200"
                />
              </div>
              <div className="col-span-2 flex items-center justify-end gap-2 pt-3">
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={loop.enabled}
                    onChange={(e) =>
                      patchActiveBuild((b) => ({
                        ...b,
                        macroLoops: b.macroLoops.map((l) =>
                          l.id === loop.id ? { ...l, enabled: e.target.checked } : l
                        ),
                      }))
                    }
                    className="accent-emerald-400"
                  />
                  启用
                </label>
                <button
                  onClick={() =>
                    patchActiveBuild((b) => ({
                      ...b,
                      macroLoops: b.macroLoops.filter((l) => l.id !== loop.id),
                    }))
                  }
                  className="p-1.5 rounded bg-rose-950/70 text-rose-300"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}

        {subTab === 'threats' &&
          activeBuild.enemyThreats.map((threat) => (
            <div
              key={threat.id}
              className="p-3 rounded-xl border border-rose-900/60 bg-slate-900/80 space-y-2 text-xs"
            >
              <div className="grid grid-cols-12 gap-2">
                <div className="col-span-2">
                  <label className="text-[10px] text-slate-400">预警时间</label>
                  <input
                    defaultValue={formatGameTime(threat.timeSec)}
                    key={`${threat.id}-${threat.timeSec}`}
                    onBlur={(e) =>
                      patchActiveBuild((b) => ({
                        ...b,
                        enemyThreats: b.enemyThreats.map((t) =>
                          t.id === threat.id
                            ? { ...t, timeSec: parseTimeInput(e.target.value) }
                            : t
                        ),
                      }))
                    }
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-rose-300"
                  />
                </div>
                <div className="col-span-5">
                  <label className="text-[10px] text-slate-400">对手战术/进攻名称</label>
                  <input
                    value={threat.title}
                    onChange={(e) =>
                      patchActiveBuild((b) => ({
                        ...b,
                        enemyThreats: b.enemyThreats.map((t) =>
                          t.id === threat.id ? { ...t, title: e.target.value } : t
                        ),
                      }))
                    }
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 text-white font-semibold"
                  />
                </div>
                <div className="col-span-4">
                  <label className="text-[10px] text-slate-400">语音预警文案</label>
                  <input
                    value={threat.tts}
                    onChange={(e) =>
                      patchActiveBuild((b) => ({
                        ...b,
                        enemyThreats: b.enemyThreats.map((t) =>
                          t.id === threat.id ? { ...t, tts: e.target.value } : t
                        ),
                      }))
                    }
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 text-amber-200"
                  />
                </div>
                <div className="col-span-1 flex items-end justify-end">
                  <button
                    onClick={() =>
                      patchActiveBuild((b) => ({
                        ...b,
                        enemyThreats: b.enemyThreats.filter((t) => t.id !== threat.id),
                      }))
                    }
                    className="p-1.5 rounded bg-rose-950/70 text-rose-300"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400">侦查识别特征</label>
                  <input
                    value={threat.scoutClue}
                    onChange={(e) =>
                      patchActiveBuild((b) => ({
                        ...b,
                        enemyThreats: b.enemyThreats.map((t) =>
                          t.id === threat.id ? { ...t, scoutClue: e.target.value } : t
                        ),
                      }))
                    }
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-800 text-slate-300"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400">推荐应对方案</label>
                  <input
                    value={threat.response}
                    onChange={(e) =>
                      patchActiveBuild((b) => ({
                        ...b,
                        enemyThreats: b.enemyThreats.map((t) =>
                          t.id === threat.id ? { ...t, response: e.target.value } : t
                        ),
                      }))
                    }
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-800 text-emerald-200"
                  />
                </div>
              </div>
            </div>
          ))}

        {subTab === 'upgrades' &&
          activeBuild.keyUpgrades.map((upg) => (
            <div
              key={upg.id}
              className="p-3 rounded-xl border border-slate-800 bg-slate-900/75 grid grid-cols-12 gap-2 text-xs items-center"
            >
              <div className="col-span-4 flex items-center gap-2">
                <CheckpointIcon {...upgradeVisual(upg.name)} />
                <label className="min-w-0 flex-1 text-[10px] text-slate-400">
                  升级 / 里程碑名称
                  <input
                    value={upg.name}
                    onChange={(e) =>
                      patchActiveBuild((b) => ({
                        ...b,
                        keyUpgrades: b.keyUpgrades.map((u) =>
                          u.id === upg.id ? { ...u, name: e.target.value } : u
                        ),
                      }))
                    }
                    className="w-full text-xs px-2 py-1 rounded bg-slate-950 border border-slate-700 text-white"
                  />
                </label>
              </div>
              <div className="col-span-2">
                <label className="text-[10px] text-slate-400">最晚时间</label>
                <input
                  defaultValue={formatGameTime(upg.targetSec)}
                  key={`${upg.id}-${upg.targetSec}`}
                  onBlur={(e) =>
                    patchActiveBuild((b) => ({
                      ...b,
                      keyUpgrades: b.keyUpgrades.map((u) =>
                        u.id === upg.id
                          ? { ...u, targetSec: parseTimeInput(e.target.value) }
                          : u
                      ),
                    }))
                  }
                  className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-purple-300"
                />
              </div>
              <div className="col-span-5">
                <label className="text-[10px] text-slate-400">超时未确认语音催促</label>
                <input
                  value={upg.ttsReminder}
                  onChange={(e) =>
                    patchActiveBuild((b) => ({
                      ...b,
                      keyUpgrades: b.keyUpgrades.map((u) =>
                        u.id === upg.id ? { ...u, ttsReminder: e.target.value } : u
                      ),
                    }))
                  }
                  className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 text-cyan-200"
                />
              </div>
              <div className="col-span-1 flex justify-end pt-3">
                <button
                  onClick={() =>
                    patchActiveBuild((b) => ({
                      ...b,
                      keyUpgrades: b.keyUpgrades.filter((u) => u.id !== upg.id),
                    }))
                  }
                  className="p-1.5 rounded bg-rose-950/70 text-rose-300"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
};
