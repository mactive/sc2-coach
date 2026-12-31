export type Race = 'P' | 'T' | 'Z';
export type Matchup = `${Race}v${Race}` | 'Custom';

export interface PracticeTarget {
  timeSec: number;
  workers: number;
  bases: number;
  production: number; // Gateways, Barracks, or Queens for the selected race
  armySupply: number;
  buildings: string;
  army: string;
}

export type StepCategory =
  | 'build'
  | 'worker'
  | 'scout'
  | 'upgrade'
  | 'timing'
  | 'macro';

export interface BuildStep {
  id: string;
  timeSec: number;
  supply: number;
  title: string;
  detail: string;
  category: StepCategory;
  tts: string;
  advanceWarnSec: number;
  critical?: boolean;
}

export interface MacroLoop {
  id: string;
  name: string;
  startSec: number;
  endSec: number;
  intervalSec: number;
  tts: string;
  badgeText: string;
  enabled: boolean;
}

export interface EnemyTimingThreat {
  id: string;
  timeSec: number;
  title: string;
  scoutClue: string;
  response: string;
  tts: string;
  severity: 'warning' | 'danger';
}

export interface KeyUpgradeItem {
  id: string;
  name: string;
  targetSec: number;
  ttsReminder: string;
}

export interface BuildOrder {
  id: string;
  name: string;
  matchup: Matchup;
  race?: Race; // Older Custom drills are Protoss
  practiceEdited?: boolean; // Local override, excluded from cloud uploads
  practiceTargets?: PracticeTarget[];
  difficulty: '入门' | '标准天梯' | '进阶';
  summary: string;
  coreGoal: string;
  isDefaultForMatchup?: boolean;
  steps: BuildStep[];
  macroLoops: MacroLoop[];
  enemyThreats: EnemyTimingThreat[];
  keyUpgrades: KeyUpgradeItem[];
}

export interface Sc2GameState {
  source: 'sc2-live' | 'simulator' | 'manual' | 'disconnected';
  inGame: boolean;
  isReplay: boolean;
  displayTime: number;
  playerRace: string;
  opponentRace: string;
  detectedMatchup: Matchup | null;
  playerName: string;
  opponentName: string;
}

export interface VisionAnalysisResult {
  timestamp: number;
  gameTimeSec: number;
  supplyStatus: string;
  resourceWarning: string;
  workerStatus: string;
  enemyStrategyGuess: string;
  predictedAttackTiming: string;
  missingActions: string[];
  immediateAdvice: string;
  threatLevel: 'low' | 'medium' | 'high' | 'critical';
  rawText?: string;
  screenshotPreview?: string;
}

export interface VoiceSettings {
  enabled: boolean;
  rate: number;
  pitch: number;
  volume: number;
  voiceURI: string;
  speakBuildSteps: boolean;
  speakMacroLoops: boolean;
  speakThreats: boolean;
  speakVisionAdvice: boolean;
  defaultAdvanceWarnSec: number;
}

export interface OverlaySettings {
  opacity: number;
  scale: number;
  width: number;
  height: number;
  clickThrough: boolean;
  compactMode: boolean;
  showMacroBar: boolean;
  showCheckpoints: boolean;
  showThreats: boolean;
  showVisionCard: boolean;
  autoSwitchBuildOnMatchStart: boolean;
}

export type VisionProvider = 'openai' | 'gemini';

export interface VisionSettings {
  provider: VisionProvider;
  apiKey: string;
  baseUrl: string;
  model: string;
  customPrompt: string;
  autoAnalyzeEnabled: boolean;
  autoAnalyzeIntervalSec: number;
  maxImageWidth: number;
}

export interface HotkeySettings {
  toggleClickThrough: string;
  analyzeScreenNow: string;
  toggleTimer: string;
  toggleOverlay: string;
}

export interface CloudSyncSettings {
  endpointUrl: string;
  autoSyncOnStartup: boolean;
  adminToken: string;
  lastSyncedAt: string | null;
  lastCloudVersion: number | null;
}

export interface CloudPresetConfig {
  voice?: Partial<VoiceSettings>;
  overlay?: Partial<OverlaySettings>;
  vision?: Partial<Omit<VisionSettings, 'apiKey'>>;
}

export interface CloudBundleResponse {
  version: number;
  updatedAt: string;
  buildCount: number;
  builds: BuildOrder[];
  cloudConfig?: CloudPresetConfig;
}

export interface CoachSettings {
  voice: VoiceSettings;
  overlay: OverlaySettings;
  vision: VisionSettings;
  hotkeys: HotkeySettings;
  cloudSync: CloudSyncSettings;
}

export interface SharedCoachState {
  activeBuildId: string;
  gameState: Sc2GameState;
  completedUpgrades: Record<string, boolean>;
  latestVision: VisionAnalysisResult | null;
  visionLoading: boolean;
  visionError: string | null;
  activeMacroAlert: { text: string; triggeredAt: number } | null;
  isOverlayLocked: boolean;
}
