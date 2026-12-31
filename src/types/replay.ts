import type { Matchup } from './coach';
export interface ReplayFileItem {
  name: string;
  path: string;
  sizeBytes: number;
  modifiedMs: number;
}

export interface ReplayPlayerInfo {
  playerId: number; // 1-indexed tracker playerId
  workingSetSlotId: number;
  name: string;
  race: 'Protoss' | 'Terran' | 'Zerg' | 'Unknown';
  rawRace: string;
  result: 'Win' | 'Loss' | 'Tie' | 'Undecided';
  isHuman: boolean;
  teamId: number;
}

export interface ReplayStatPoint {
  timeSec: number;
  workers: number;
  minerals: number;
  vespene: number;
  mineralRate: number;
  vespeneRate: number;
  supplyUsed: number;
  supplyMade: number;
  armyMinerals: number;
  armyVespene: number;
  lostArmyTotal: number;
  lostEconomyMinerals: number;
  killedArmyTotal: number;
  killedEconomyMinerals: number;
}

export interface ReplayBuildEvent {
  timeSec: number;
  unitType: string;
  zhName: string;
  kind: 'building' | 'upgrade' | 'unit';
  supplyAtTime?: number;
}

export interface SupplyBlockWindow {
  startSec: number;
  endSec: number;
  durationSec: number;
  supply: number;
}

export interface ProbeGapWindow {
  startSec: number;
  endSec: number;
  durationSec: number;
}

export interface WorkerLossSpike {
  timeSec: number;
  lostCount: number;
}

export interface ExpansionBenchmarkCheck {
  label: string;
  actualSec: number | null;
  targetMinSec: number;
  targetMaxSec: number;
  status: 'good' | 'early' | 'late' | 'missing';
  deltaText: string;
}

export interface DiagnosisIssue {
  severity: 'critical' | 'warning' | 'good';
  category: '开矿' | '农民' | '卡人口' | '花钱' | '科技攻防' | '战损防守';
  title: string;
  detail: string;
}

export interface ReplayAnalysisReport {
  fileName: string;
  mapName: string;
  durationSec: number;
  patchVersion: string;
  baseBuild: number;
  players: ReplayPlayerInfo[];
  focusPlayerId: number;
  opponentPlayerId: number | null;
  matchup: Exclude<Matchup, 'Custom'> | 'Other';

  // Curves
  playerStats: ReplayStatPoint[];
  opponentStats: ReplayStatPoint[];

  // Key events
  playerTimeline: ReplayBuildEvent[];
  opponentTimeline: ReplayBuildEvent[];
  playerUpgrades: ReplayBuildEvent[];
  opponentUpgrades: ReplayBuildEvent[];

  // Summary metrics
  grade: 'S' | 'A' | 'B' | 'C' | 'D';
  gradeScore: number;
  expansions: ExpansionBenchmarkCheck[];
  probesAt4m: number | null;
  probesAt5m: number | null;
  probesAt6m: number | null;
  maxProbes: number;
  avgUnspentMineralsEarly: number; // 1:30 - 7:30
  avgUnspentGasEarly: number;
  totalSupplyBlockSec: number;
  supplyBlocks: SupplyBlockWindow[];
  probeGaps: ProbeGapWindow[];
  workersLostCount: number;
  workerLossSpikes: WorkerLossSpike[];
  armyTradeRatio: number; // killedArmy / lostArmy
  killedArmyTotal: number;
  lostArmyTotal: number;
  peakArmySupply: number;

  // Opponent read
  opponentSummary: string;
  issues: DiagnosisIssue[];
}
