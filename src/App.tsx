import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Brain,
  Cloud,
  FileSearch,
  LayoutList,
  RefreshCw,
  Settings,
  Shield,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BuildOrder,
  CoachSettings,
  Matchup,
  Race,
  Sc2GameState,
  SharedCoachState,
  VisionAnalysisResult,
} from './types/coach';
import {
  loadActiveBuildId,
  loadBuilds,
  loadSettings,
  saveActiveBuildId,
  saveBuilds,
  saveSettings,
} from './services/storageService';
import { voiceService } from './services/voiceService';
import {
  analyzeGameScreenshot,
  generateMockSc2Screenshot,
} from './services/visionService';
import {
  applyCloudConfigToSettings,
  fetchCloudBundle,
  mergeCloudBuilds,
  pushCloudBundle,
} from './services/cloudSyncService';
import {
  captureGameScreen,
  emitCrossWindowEvent,
  isTauriEnv,
  listenCrossWindowEvent,
  pollSc2ClientApi,
  quitApp,
  setOverlayClickThrough,
  setOverlaySize,
  showOverlayWindow,
  toggleOverlayVisibility,
} from './services/tauriBridge';
import { HudOverlay } from './components/HudOverlay';
import { SimulatorBar } from './components/SimulatorBar';
import { BuildEditor } from './components/BuildEditor';
import { VisionCoachPanel } from './components/VisionCoachPanel';
import { VoiceAndOverlaySettings } from './components/VoiceAndOverlaySettings';
import { ReplayAnalyzerPanel } from './components/ReplayAnalyzerPanel';

import { RacePicker } from './components/RacePicker';
import { DEFAULT_BUILDS } from './data/defaultBuilds';
import { firstBuild, RACES, raceOf, simulationRaces } from './data/races';
import { describeTarget, practiceKey } from './data/practice';

type MainTab = 'builds' | 'replay' | 'vision' | 'settings';

const INITIAL_GAME_STATE: Sc2GameState = {
  source: 'disconnected',
  inGame: false,
  isReplay: false,
  displayTime: 0,
  playerRace: '',
  opponentRace: '',
  detectedMatchup: null,
  playerName: '',
  opponentName: '',
};

const STATE_SYNC_EVENT = 'coach://state-sync';
const BUILD_SYNC_EVENT = 'coach://builds-sync';
const SETTINGS_SYNC_EVENT = 'coach://settings-sync';

function OverlayWindowApp() {
  const [builds, setBuilds] = useState<BuildOrder[]>(() => loadBuilds());
  const [settings, setSettings] = useState<CoachSettings>(() => loadSettings());
  const [shared, setShared] = useState<SharedCoachState>(() => ({
    activeBuildId: loadActiveBuildId(loadBuilds()),
    gameState: INITIAL_GAME_STATE,
    completedUpgrades: {},
    latestVision: null,
    visionLoading: false,
    visionError: null,
    activeMacroAlert: null,
    isOverlayLocked: false,
  }));

  useEffect(() => {
    document.body.className = 'overlay-mode';

    const unsubs: (() => void)[] = [];
    void listenCrossWindowEvent<SharedCoachState>(STATE_SYNC_EVENT, (payload) => {
      setShared(payload);
    }).then((fn) => unsubs.push(fn));

    void listenCrossWindowEvent<BuildOrder[]>(BUILD_SYNC_EVENT, (payload) => {
      setBuilds(payload);
    }).then((fn) => unsubs.push(fn));

    void listenCrossWindowEvent<CoachSettings>(SETTINGS_SYNC_EVENT, (payload) => {
      setSettings(payload);
    }).then((fn) => unsubs.push(fn));

    void listenCrossWindowEvent<boolean>('coach://overlay-lock-changed', (locked) => {
      setShared((prev) => ({ ...prev, isOverlayLocked: locked }));
    }).then((fn) => unsubs.push(fn));

    // Also react to localStorage updates if windows share storage
    const onStorage = () => {
      const latest = loadBuilds();
      setBuilds(latest);
      setShared(prev => ({ ...prev, activeBuildId: loadActiveBuildId(latest) }));
      setSettings(loadSettings());
    };
    window.addEventListener('storage', onStorage);

    return () => {
      window.removeEventListener('storage', onStorage);
      unsubs.forEach((fn) => fn());
    };
  }, []);

  const activeBuild = useMemo(
    () => builds.find((b) => b.id === shared.activeBuildId) ?? builds[0],
    [builds, shared.activeBuildId]
  );

  return (
    <div className="w-full h-full p-1">
      <HudOverlay
        build={activeBuild}
        gameState={shared.gameState}
        settings={settings}
        completedUpgrades={shared.completedUpgrades}
        onToggleUpgrade={(id) => void emitCrossWindowEvent('coach://toggle-checkpoint', id)}
        latestVision={shared.latestVision}
        visionLoading={shared.visionLoading}
        visionError={shared.visionError}
        activeMacroAlert={shared.activeMacroAlert}
        isLocked={shared.isOverlayLocked}
        onToggleLock={() => void setOverlayClickThrough(!shared.isOverlayLocked)}
        onHideOverlay={() => void showOverlayWindow(false)}
        onQuitApp={() => void quitApp()}
        onTriggerVision={() => void emitCrossWindowEvent('coach://hotkey', 'analyze_screen')}
        isStandaloneWindow
      />
    </div>
  );
}

function StudioWindowApp({race, onSwitch}: {race: Race; onSwitch: () => void}) {
  const [builds, setBuilds] = useState<BuildOrder[]>(() => loadBuilds());
  const [settings, setSettings] = useState<CoachSettings>(() => loadSettings());
  const [activeBuildId, setActiveBuildId] = useState<string>(() =>
    firstBuild(builds, race, localStorage.getItem('sc2_coach_last_'+race)
      ?? localStorage.getItem('sc2_coach_active_build_v1') ?? undefined).id
  );
  const [activeTab, setActiveTab] = useState<MainTab>('builds');

  // Game & Simulator State
  const [gameState, setGameState] = useState<Sc2GameState>(INITIAL_GAME_STATE);
  const [simRunning, setSimRunning] = useState(false);
  const [simSpeed, setSimSpeed] = useState(1);


  // Tracking & AI Coach State
  const [completedUpgrades, setCompletedUpgrades] = useState<Record<string, boolean>>({});
  const [latestVision, setLatestVision] = useState<VisionAnalysisResult | null>(null);
  const [visionLoading, setVisionLoading] = useState(false);
  const [visionError, setVisionError] = useState<string | null>(null);
  const [activeMacroAlert, setActiveMacroAlert] = useState<{
    text: string;
    triggeredAt: number;
  } | null>(null);
  const [isOverlayLocked, setIsOverlayLocked] = useState(false);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [cloudMessage, setCloudMessage] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);
  const hasAutoSyncedRef = useRef(false);

  // Refs for voice trigger deduplication
  const firedStepsRef = useRef<Set<string>>(new Set());
  const firedThreatsRef = useRef<Set<string>>(new Set());
  const firedUpgradesRef = useRef<Set<string>>(new Set());
  const lastLoopBucketRef = useRef<Record<string, number>>({});
  const lastMatchSignatureRef = useRef<string>('');
  const prevTimeRef = useRef<number>(0);

  const raceBuilds = useMemo(() => builds.filter(b => raceOf(b) === race), [builds,race]);
  const activeBuild = firstBuild(raceBuilds, race, activeBuildId);
  const simMatchup = activeBuild.matchup;
  const mounted = useRef(false);
  const latestBuilds = useRef(builds);
  const selected = useRef(activeBuildId);

  useEffect(() => {
    mounted.current = true;
    document.body.className = 'studio-mode';
    void setOverlayClickThrough(false);
    return () => { mounted.current = false; voiceService.stop(); };
  }, []);
  useEffect(() => {
    selected.current = activeBuild.id;
    saveActiveBuildId(activeBuild.id);
    localStorage.setItem('sc2_coach_last_'+race, activeBuild.id);
  }, [activeBuild.id, race]);

  // Persist & sync builds/settings to overlay window
  const handleUpdateBuilds = useCallback((next: BuildOrder[]) => {
    latestBuilds.current = next;
    setBuilds(next);
    saveBuilds(next);
    void emitCrossWindowEvent(BUILD_SYNC_EVENT, next);
  }, []);

  const handleSelectBuild = useCallback((id: string) => {
    if (selected.current === id) return;
    selected.current = id;
    setActiveBuildId(id);
    setActiveMacroAlert(null);
    setLatestVision(null);
    setSimRunning(false);
    setGameState(prev => prev.source === 'sc2-live' ? prev : INITIAL_GAME_STATE);
    voiceService.stop();
    firedStepsRef.current.clear();
    firedThreatsRef.current.clear();
    firedUpgradesRef.current.clear();
    lastLoopBucketRef.current = {};
    setCompletedUpgrades({});
  }, []);

  const handleUpdateSettings = useCallback((updater: (prev: CoachSettings) => CoachSettings) => {
    setSettings((prev) => {
      const next = updater(prev);
      saveSettings(next);
      void emitCrossWindowEvent(SETTINGS_SYNC_EVENT, next);
      return next;
    });
  }, []);

  // Cloud Sync: Pull presets & config from Cloudflare (sc2.macmeng.com)
  const handlePullFromCloud = useCallback(
    async (mode: 'merge' | 'overwrite' = 'merge', silent = false) => {
      setCloudSyncing(true);
      if (!silent) setCloudMessage(null);
      try {
        const bundle = await fetchCloudBundle(settings.cloudSync.endpointUrl);
        if (!mounted.current) return;
        const merged = mergeCloudBuilds(latestBuilds.current, bundle.builds, mode);
        handleUpdateBuilds(merged);
        handleSelectBuild(firstBuild(merged,race,selected.current).id);
        handleUpdateSettings((prev) => {
          const withConfig = applyCloudConfigToSettings(prev, bundle.cloudConfig);
          return {
            ...withConfig,
            cloudSync: {
              ...withConfig.cloudSync,
              lastSyncedAt: new Date().toISOString(),
              lastCloudVersion: bundle.version,
            },
          };
        });
        if (!silent) {
          setCloudMessage({
            type: 'ok',
            text: `已从云端同步 v${bundle.version}（共 ${bundle.buildCount} 套预设，当前战术库 ${merged.length} 套）。`,
          });
        }
      } catch (err) {
        if (!silent) {
          setCloudMessage({
            type: 'error',
            text: err instanceof Error ? err.message : '云端同步失败',
          });
        }
      } finally {
        setCloudSyncing(false);
      }
    },
    [
      race,
      handleSelectBuild,
      handleUpdateBuilds,
      handleUpdateSettings,
      settings.cloudSync.endpointUrl,
    ]
  );

  // Cloud Sync: Push current builds & safe preset config to Cloudflare
  const handlePushToCloud = useCallback(async () => {
    setCloudSyncing(true);
    setCloudMessage(null);
    try {
      const res = await pushCloudBundle({
        endpointUrl: settings.cloudSync.endpointUrl,
        adminToken: settings.cloudSync.adminToken,
        builds,
        settings,
      });
      handleUpdateSettings((prev) => ({
        ...prev,
        cloudSync: {
          ...prev.cloudSync,
          lastSyncedAt: res.updatedAt,
          lastCloudVersion: res.version,
        },
      }));
      setCloudMessage({
        type: 'ok',
        text: `已成功推送 ${res.buildCount} 套战术与预设配置到 ${settings.cloudSync.endpointUrl}（云端版本 v${res.version}）。`,
      });
    } catch (err) {
      setCloudMessage({
        type: 'error',
        text: err instanceof Error ? err.message : '推送到云端失败',
      });
    } finally {
      setCloudSyncing(false);
    }
  }, [builds, handleUpdateSettings, settings]);

  // Auto-sync from Cloudflare once on startup when enabled
  useEffect(() => {
    if (hasAutoSyncedRef.current || !settings.cloudSync.autoSyncOnStartup) return;
    hasAutoSyncedRef.current = true;
    void handlePullFromCloud('merge', true);
  }, [handlePullFromCloud, settings.cloudSync.autoSyncOnStartup]);

  // Sync live state to overlay window whenever state updates
  useEffect(() => {
    const payload: SharedCoachState = {
      activeBuildId,
      gameState,
      completedUpgrades,
      latestVision,
      visionLoading,
      visionError,
      activeMacroAlert,
      isOverlayLocked,
    };
    void emitCrossWindowEvent(STATE_SYNC_EVENT, payload);
  }, [
    activeBuildId,
    gameState,
    completedUpgrades,
    latestVision,
    visionLoading,
    visionError,
    activeMacroAlert,
    isOverlayLocked,
  ]);

  // Clear macro pulse banner after 5.5s
  useEffect(() => {
    if (!activeMacroAlert) return;
    const timer = window.setTimeout(() => setActiveMacroAlert(null), 5500);
    return () => window.clearTimeout(timer);
  }, [activeMacroAlert]);

  const clearTriggerMemory = useCallback(() => {
    firedStepsRef.current.clear();
    firedThreatsRef.current.clear();
    firedUpgradesRef.current.clear();
    lastLoopBucketRef.current = {};
  }, []);

  // Auto-switch build order for a detected matchup
  const autoSelectBuildForMatchup = useCallback(
    (matchup: Matchup) => {
      const target =
        raceBuilds.find((b) => b.matchup === matchup && b.isDefaultForMatchup) ??
        raceBuilds.find((b) => b.matchup === matchup);
      if (target) handleSelectBuild(target.id);
    },
    [raceBuilds, handleSelectBuild]
  );

  // Poll official SC2 Client API (localhost:6119) every 500ms in Tauri
  const pollSc2Now = useCallback(async () => {
    if (!isTauriEnv()) return;
    try {
      const live = await pollSc2ClientApi(RACES[race].client);
      if (live && live.inGame && live.playerRace === RACES[race].client) {
        setSimRunning(false);
        setGameState(live);

        const matchSig = `${live.playerName}-${live.opponentName}-${live.opponentRace}`;
        if (matchSig !== lastMatchSignatureRef.current || live.displayTime < 5) {
          if (live.displayTime < prevTimeRef.current - 5 || matchSig !== lastMatchSignatureRef.current) {
            clearTriggerMemory();
            setCompletedUpgrades({});
            lastMatchSignatureRef.current = matchSig;
            if (
              settings.overlay.autoSwitchBuildOnMatchStart &&
              simMatchup !== 'Custom' && live.detectedMatchup
            ) {
              autoSelectBuildForMatchup(live.detectedMatchup);
            }
          }
        }
      } else if (!simRunning) {
        lastMatchSignatureRef.current = '';
        setGameState((prev) =>
          prev.source === 'sc2-live' ? INITIAL_GAME_STATE : prev
        );
      }
    } catch {
      // SC2 not running
    }
  }, [
    race, simMatchup, autoSelectBuildForMatchup,
    clearTriggerMemory,
    settings.overlay.autoSwitchBuildOnMatchStart,
    simRunning,
  ]);

  useEffect(() => {
    if (!isTauriEnv()) return;
    const interval = window.setInterval(() => {
      void pollSc2Now();
    }, 500);
    return () => window.clearInterval(interval);
  }, [pollSc2Now]);

  // Simulator clock tick
  useEffect(() => {
    if (!simRunning) return;
    const interval = window.setInterval(() => {
      setGameState((prev) => ({
        ...prev,
        source: 'simulator',
        inGame: true,
        ...simulationRaces(race, simMatchup),
        displayTime: prev.displayTime + 0.5 * simSpeed,
      }));
    }, 500);
    return () => window.clearInterval(interval);
  }, [simRunning, simSpeed, simMatchup, race]);

  // Core Coaching Engine: Trigger Build Steps, Macro Loops, Enemy Threats & Upgrade Nags
  useEffect(() => {
    if (!activeBuild) return;
    const now = gameState.displayTime;

    // If user scrubbed backwards, clear fired markers for future events
    if (now < prevTimeRef.current - 1) {
      clearTriggerMemory();
    }
    prevTimeRef.current = now;

    if (!gameState.inGame || now <= 0) return;

    // 1. Timeline Steps
    for (const step of activeBuild.steps) {
      const warnSec = step.advanceWarnSec ?? settings.voice.defaultAdvanceWarnSec;
      const triggerAt = Math.max(1, step.timeSec - warnSec);
      if (now >= triggerAt && now <= step.timeSec + 6 && !firedStepsRef.current.has(step.id)) {
        firedStepsRef.current.add(step.id);
        if (settings.voice.speakBuildSteps) {
          voiceService.speak(
            step.tts || step.title,
            settings.voice,
            step.critical ? 'urgent' : 'normal'
          );
        }
      }
    }

    // 2. Enemy Timing Threats
    for (const threat of activeBuild.enemyThreats) {
      const triggerAt = Math.max(1, threat.timeSec - 15);
      if (
        now >= triggerAt &&
        now <= threat.timeSec + 10 &&
        !firedThreatsRef.current.has(threat.id)
      ) {
        firedThreatsRef.current.add(threat.id);
        if (settings.voice.speakThreats) {
          voiceService.speak(threat.tts || threat.title, settings.voice, 'urgent');
        }
      }
    }

    // 3. Recurring macro loops and practice checks
    const nearCheck = activeBuild.practiceTargets?.some(t => Math.abs(t.timeSec - now) < 4);
    for (const loop of activeBuild.macroLoops) {
      if (!loop.enabled || loop.intervalSec < 8) continue;
      if (now >= loop.startSec && now <= loop.endSec) {
        const bucket = Math.floor((now - loop.startSec) / loop.intervalSec);
        const prevBucket = lastLoopBucketRef.current[loop.id];
        if (prevBucket !== bucket) {
          lastLoopBucketRef.current[loop.id] = bucket;
          // Skip bucket 0 if we just scrubbed mid-game to avoid spam burst
          if (prevBucket !== undefined || Math.abs(now - loop.startSec) < 3) {
            setActiveMacroAlert({
              text: loop.badgeText || loop.name,
              triggeredAt: Date.now(),
            });
            if (settings.voice.speakMacroLoops && !nearCheck) {
              voiceService.speak(loop.tts || loop.name, settings.voice, 'normal');
            }
          }
        }
      }
    }

    for (const row of activeBuild.practiceTargets ?? []) {
      const id = practiceKey(activeBuild,row);
      if (now < row.timeSec || now > row.timeSec + 2 || firedStepsRef.current.has(id)) continue;
      firedStepsRef.current.add(id);
      if (!completedUpgrades[id] && settings.voice.speakMacroLoops) {
        voiceService.speak('运营自查，' + describeTarget(activeBuild,row), settings.voice, 'normal');
      }
    }

    // 4. Key Upgrade Overdue Nags
    for (const upg of activeBuild.keyUpgrades) {
      if (completedUpgrades[upg.id]) continue;
      if (
        now >= upg.targetSec + 12 &&
        now <= upg.targetSec + 25 &&
        !firedUpgradesRef.current.has(upg.id)
      ) {
        firedUpgradesRef.current.add(upg.id);
        if (settings.voice.speakBuildSteps) {
          voiceService.speak(upg.ttsReminder || `检查 ${upg.name}`, settings.voice, 'normal');
        }
      }
    }
  }, [activeBuild, completedUpgrades, gameState.displayTime, gameState.inGame, settings.voice, clearTriggerMemory]);

  // Vision AI Analysis Runner
  const runVisionWithImage = useCallback(
    async (imageDataUrl: string) => {
      setVisionLoading(true);
      setVisionError(null);
      try {
        const result = await analyzeGameScreenshot({
          imageDataUrl,
          settings: settings.vision,
          gameTimeSec: gameState.displayTime,
          build: activeBuild,
        });
        if (!mounted.current || selected.current !== activeBuild.id) return;
        setLatestVision(result);
        if (settings.voice.speakVisionAdvice && result.immediateAdvice) {
          voiceService.speak(result.immediateAdvice, settings.voice, 'urgent');
        }
      } catch (err) {
        setVisionError(err instanceof Error ? err.message : String(err));
      } finally {
        setVisionLoading(false);
      }
    },
    [activeBuild, gameState.displayTime, settings.vision, settings.voice]
  );

  const handleAnalyzeLiveScreen = useCallback(async () => {
    try {
      setVisionError(null);
      setVisionLoading(true);
      const dataUrl = await captureGameScreen(settings.vision.maxImageWidth);
      await runVisionWithImage(dataUrl);
    } catch (err) {
      setVisionLoading(false);
      setVisionError(err instanceof Error ? err.message : String(err));
    }
  }, [runVisionWithImage, settings.vision.maxImageWidth]);

  const handleAnalyzeSimulatedFrame = useCallback(async () => {
    const mockImg = generateMockSc2Screenshot(
      gameState.displayTime || 255,
      simMatchup, race
    );
    await runVisionWithImage(mockImg);
  }, [race, simMatchup, gameState.displayTime, runVisionWithImage]);

  // Optional auto-analyze timer during active match
  useEffect(() => {
    if (!settings.vision.autoAnalyzeEnabled || !gameState.inGame || !isTauriEnv()) {
      return;
    }
    const ms = Math.max(20, settings.vision.autoAnalyzeIntervalSec) * 1000;
    const timer = window.setInterval(() => {
      if (!visionLoading) {
        void handleAnalyzeLiveScreen();
      }
    }, ms);
    return () => window.clearInterval(timer);
  }, [
    gameState.inGame,
    handleAnalyzeLiveScreen,
    settings.vision.autoAnalyzeEnabled,
    settings.vision.autoAnalyzeIntervalSec,
    visionLoading,
  ]);

  const toggleTimer = useCallback(() => {
    if (gameState.source === 'sc2-live') return;
    setGameState(prev => ({ ...prev, source: 'simulator', inGame: true, ...simulationRaces(race, simMatchup) }));
    setSimRunning(running => !running);
  }, [gameState.source,race,simMatchup]);

  const handleToggleOverlayLock = useCallback(async () => {
    const next = !isOverlayLocked;
    setIsOverlayLocked(next);
    await setOverlayClickThrough(next);
  }, [isOverlayLocked]);

  // Listen to Tauri global hotkeys (F6/F7/F8/F9) + browser fallback shortcuts
  useEffect(() => {
    const unsubs: (() => void)[] = [];

    void listenCrossWindowEvent<string>('coach://hotkey', (action) => {
      if (action === 'toggle_timer') {
        toggleTimer();
      } else if (action === 'analyze_screen') {
        void handleAnalyzeLiveScreen();
      }
    }).then((fn) => unsubs.push(fn));

    void listenCrossWindowEvent<boolean>('coach://overlay-lock-changed', (locked) => {
      setIsOverlayLocked(locked);
    }).then((fn) => unsubs.push(fn));

    void listenCrossWindowEvent<string>('coach://toggle-checkpoint', (checkpointId) => {
      setCompletedUpgrades((prev) => ({ ...prev, [checkpointId]: !prev[checkpointId] }));
    }).then((fn) => unsubs.push(fn));

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'F7') {
        e.preventDefault();
        toggleTimer();
      } else if (e.key === 'F8') {
        e.preventDefault();
        void handleToggleOverlayLock();
      } else if (e.key === 'F9') {
        e.preventDefault();
        if (isTauriEnv()) {
          void handleAnalyzeLiveScreen();
        } else {
          void handleAnalyzeSimulatedFrame();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      unsubs.forEach((fn) => fn());
    };
  }, [handleAnalyzeLiveScreen, handleAnalyzeSimulatedFrame, handleToggleOverlayLock, toggleTimer]);

  const seek = (sec: number) => {
    if (gameState.source === 'sc2-live') return;
    voiceService.stop();
    setActiveMacroAlert(null);
    setGameState({ ...INITIAL_GAME_STATE, source: 'simulator', inGame: true, ...simulationRaces(race, simMatchup), displayTime: sec });
  };
  const updateRaceBuilds = (next: BuildOrder[]) => {
    const others = latestBuilds.current.filter(b => raceOf(b) !== race);
    if (others.some(other => next.some(b => b.id === other.id))) throw new Error('编号与其他种族战术冲突');
    handleUpdateBuilds([...next, ...others]);
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#070b14] text-slate-100 overflow-hidden">
      {/* Top App Bar */}
      <header className="px-4 py-2.5 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-cyan-400 flex items-center justify-center text-slate-950 font-black shadow-lg">
            <Shield className="w-5 h-5" />
          </div>
          <h1 className="text-base font-bold text-white whitespace-nowrap">SC2 Coach</h1>
          <button className="text-xs font-semibold bg-sky-500/10 text-sky-200 border border-sky-500/30 hover:bg-sky-500/20 rounded-lg px-3 py-2 whitespace-nowrap" onClick={onSwitch}>
            {RACES[race].name} · 切换种族
          </button>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-xl p-1 text-xs">
          <button
            onClick={() => setActiveTab('builds')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition ${
              activeTab === 'builds'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-400/50'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <LayoutList className="w-3.5 h-3.5" />
            战术编排 ({raceBuilds.length})
          </button>
          <button
            onClick={() => setActiveTab('replay')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition ${
              activeTab === 'replay'
                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/50'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <FileSearch className="w-3.5 h-3.5" />
            录像复盘
          </button>
          <button
            onClick={() => setActiveTab('vision')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition ${
              activeTab === 'vision'
                ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/50'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Brain className="w-3.5 h-3.5" />
            AI 识图
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition ${
              activeTab === 'settings'
                ? 'bg-purple-500/20 text-purple-200 border border-purple-400/50'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            设置
          </button>
        </nav>

        {/* Quick Cloud Sync & Voice Mute Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => void handlePullFromCloud('merge', false)}
            disabled={cloudSyncing}
            title={`从 ${settings.cloudSync.endpointUrl} 同步线上预设战术`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border bg-cyan-500/10 hover:bg-cyan-500/20 border-cyan-500/40 text-cyan-200 disabled:opacity-50 transition"
          >
            {cloudSyncing ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Cloud className="w-3.5 h-3.5 text-emerald-400" />
            )}
            <span>
              {cloudSyncing
                ? '同步中...'
                : settings.cloudSync.lastCloudVersion !== null
                ? `云端 v${settings.cloudSync.lastCloudVersion}`
                : '同步云端'}
            </span>
          </button>

          <button
            onClick={() =>
              handleUpdateSettings((prev) => ({
                ...prev,
                voice: { ...prev.voice, enabled: !prev.voice.enabled },
              }))
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
              settings.voice.enabled
                ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                : 'bg-slate-900 border-slate-700 text-slate-400'
            }`}
          >
            {settings.voice.enabled ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
            {settings.voice.enabled ? '语音开启' : '语音静音'}
          </button>
        </div>
      </header>

      {cloudMessage && activeTab !== 'settings' && (
        <button onClick={() => setCloudMessage(null)} className={'mx-3 mt-2 rounded-md p-2 text-xs ' +
          (cloudMessage.type === 'ok' ? 'bg-emerald-900 text-emerald-100' : 'bg-rose-950 text-rose-100')}>
          {cloudMessage.text}　×
        </button>
      )}
      {/* Main Content Split: Left Workspace + Right Live HUD Preview */}
      <div className="flex-1 flex overflow-hidden p-3 gap-3">
        {/* Left Studio Area */}
        <main className="flex-1 flex flex-col gap-3 min-w-0 overflow-hidden">
          <SimulatorBar
            build={activeBuild} race={race}
            gameState={gameState}
            simRunning={simRunning}
            simSpeed={simSpeed}
            simMatchup={simMatchup}
            onToggleSimRun={toggleTimer}
            onResetSim={() => {
              setSimRunning(false);
              clearTriggerMemory();
              setCompletedUpgrades({});
              setActiveMacroAlert(null);
              voiceService.stop();
              setGameState({
                ...INITIAL_GAME_STATE,
                source: 'simulator',
                inGame: true,
                ...simulationRaces(race, simMatchup),
                displayTime: 0,
              });
            }}
            onSeekSim={seek}
            onChangeSimSpeed={setSimSpeed}
            onChangeSimMatchup={autoSelectBuildForMatchup}
            onStartLivePolling={() => void pollSc2Now()}
          />

          <div className="flex-1 min-h-0 overflow-hidden">
            {activeTab === 'builds' && (
              <BuildEditor
                builds={raceBuilds} race={race} now={gameState.displayTime} onSeek={seek}
                completed={completedUpgrades} onToggle={id => setCompletedUpgrades(prev => ({...prev,[id]: !prev[id]}))}
                activeBuildId={activeBuild?.id ?? ''}
                settings={settings}
                onSelectBuild={handleSelectBuild}
                onUpdateBuilds={updateRaceBuilds}
                onResetDefaults={() => {
                  const defaults = DEFAULT_BUILDS.filter(b => raceOf(b) === race);
                  updateRaceBuilds(defaults);
                  handleSelectBuild(firstBuild(defaults,race).id);
                }}
              />
            )}

            {activeTab === 'replay' && (
              <ReplayAnalyzerPanel race={race} settings={settings} />
            )}

            {activeTab === 'vision' && (
              <VisionCoachPanel
                settings={settings}
                activeBuild={activeBuild}
                latestVision={latestVision}
                visionLoading={visionLoading}
                visionError={visionError}
                onUpdateVision={(patch) =>
                  handleUpdateSettings((prev) => ({
                    ...prev,
                    vision: { ...prev.vision, ...patch },
                  }))
                }
                onAnalyzeLiveScreen={() => void handleAnalyzeLiveScreen()}
                onAnalyzeCustomImage={(dataUrl) => void runVisionWithImage(dataUrl)}
                onAnalyzeSimulatedFrame={() => void handleAnalyzeSimulatedFrame()}
              />
            )}

            {activeTab === 'settings' && (
              <VoiceAndOverlaySettings
                settings={settings}
                isOverlayLocked={isOverlayLocked}
                cloudSyncing={cloudSyncing}
                cloudMessage={cloudMessage}
                onUpdateVoice={(patch) =>
                  handleUpdateSettings((prev) => ({
                    ...prev,
                    voice: { ...prev.voice, ...patch },
                  }))
                }
                onUpdateOverlay={(patch) =>
                  handleUpdateSettings((prev) => ({
                    ...prev,
                    overlay: { ...prev.overlay, ...patch },
                  }))
                }
                onApplyOverlaySize={(width, height) => {
                  handleUpdateSettings((prev) => ({
                    ...prev,
                    overlay: { ...prev.overlay, width, height },
                  }));
                  void setOverlaySize(width, height);
                }}
                onUpdateCloudSync={(patch) =>
                  handleUpdateSettings((prev) => ({
                    ...prev,
                    cloudSync: { ...prev.cloudSync, ...patch },
                  }))
                }
                onPullCloud={(mode) => void handlePullFromCloud(mode, false)}
                onPushCloud={() => void handlePushToCloud()}
                onToggleOverlayLock={() => void handleToggleOverlayLock()}
                onToggleOverlayVisible={() => void toggleOverlayVisibility()}
              />
            )}
          </div>
        </main>

        {/* Right Live HUD Preview Column */}
        <aside className="w-[32vw] max-w-[370px] shrink-0 flex flex-col gap-2 overflow-hidden">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-slate-300 tracking-wide">
              游戏内 HUD 悬浮窗实时预览
            </span>
            <span className="text-[11px] text-slate-500">
              {isTauriEnv() ? '独立置顶窗已同步' : '浏览器模拟预览'}
            </span>
          </div>
          <div className="flex-1 overflow-y-auto pr-0.5">
            <HudOverlay
              build={activeBuild}
              gameState={gameState}
              settings={settings}
              completedUpgrades={completedUpgrades}
              onToggleUpgrade={(id) =>
                setCompletedUpgrades((prev) => ({ ...prev, [id]: !prev[id] }))
              }
              latestVision={latestVision}
              visionLoading={visionLoading}
              visionError={visionError}
              activeMacroAlert={activeMacroAlert}
              isLocked={isOverlayLocked}
              onToggleLock={() => void handleToggleOverlayLock()}
              onTriggerVision={() =>
                isTauriEnv()
                  ? void handleAnalyzeLiveScreen()
                  : void handleAnalyzeSimulatedFrame()
              }
            />
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function App() {
  const isOverlayRoute =
    typeof window !== 'undefined' && window.location.hash === '#overlay';
  const [race, setRace] = useState<Race | null>(null);
  if (isOverlayRoute) return <OverlayWindowApp />;
  if (!race) return <RacePicker onChoose={next => {
    localStorage.setItem('sc2_coach_last_race', next);
    setRace(next);
    void showOverlayWindow(true);
  }}/>;
  return <StudioWindowApp race={race} onSwitch={() => {
    void showOverlayWindow(false);
    setRace(null);
  }}/>;
}
