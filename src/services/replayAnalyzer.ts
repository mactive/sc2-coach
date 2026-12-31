import {
  DiagnosisIssue,
  ExpansionBenchmarkCheck,
  ProbeGapWindow,
  ReplayAnalysisReport,
  ReplayBuildEvent,
  ReplayPlayerInfo,
  ReplayStatPoint,
  SupplyBlockWindow,
  WorkerLossSpike,
} from '../types/replay';
import { VisionSettings } from '../types/coach';
import { formatGameTime } from '../utils/time';
import { MpqArchive } from './mpqReader';
import {
  asArray,
  asNumber,
  asString,
  asStruct,
  Sc2VersionedDecoder,
} from './sc2VersionedDecoder';
import { invokeTextLlmProxy, isTauriEnv } from './tauriBridge';

const GAME_LOOPS_PER_REAL_SECOND = 22.4;

const KEY_BUILDING_ZH: Record<string, string> = {
  // Protoss
  Nexus: '星灵枢纽 (基地)',
  Pylon: '水晶塔',
  Assimilator: '吸纳厂 (气矿)',
  Gateway: '传送门 (BG)',
  WarpGate: '折跃门 (WG)',
  CyberneticsCore: '控制芯核 (BY)',
  Forge: '锻炉 (BF)',
  PhotonCannon: '光子炮台',
  ShieldBattery: '护盾电池',
  TwilightCouncil: '暮光议会 (VC)',
  RoboticsFacility: '机械台 (VR)',
  RoboticsBay: '机械支援站 (VB)',
  Stargate: '星门 (VS)',
  FleetBeacon: '舰队航标 (VF)',
  TemplarArchive: '圣堂档案馆 (VT)',
  DarkShrine: '黑暗圣殿 (隐刀塔)',
  // Terran
  CommandCenter: '指挥中心',
  OrbitalCommand: '星轨指挥中心',
  PlanetaryFortress: '行星要塞',
  Barracks: '兵营',
  BarracksTechLab: '兵营科技室',
  BarracksReactor: '兵营反应堆',
  Factory: '重工厂',
  FactoryTechLab: '重工科技室',
  FactoryReactor: '重工反应堆',
  Starport: '星港 (机场)',
  StarportTechLab: '星港科技室',
  StarportReactor: '星港反应堆',
  EngineeringBay: '工程湾 (BE)',
  Armory: '军械库',
  Bunker: '地堡',
  GhostAcademy: '幽灵学院',
  FusionCore: '融合核心 (大和)',
  // Zerg
  Hatchery: '孵化场',
  Lair: '虫穴 (二本)',
  Hive: '蜂巢 (三本)',
  SpawningPool: '分裂池 (血池)',
  RoachWarren: '蟑螂巢',
  BanelingNest: '毒爆虫巢',
  EvolutionChamber: '进化腔',
  HydraliskDen: '刺蛇巢',
  LurkerDenMP: '潜伏者巢穴',
  Spire: '螺旋塔',
  GreaterSpire: '大螺旋塔',
  InfestationPit: '感染深渊',
  NydusNetwork: '坑道网络 (虫洞)',
  UltraliskCavern: '雷兽洞穴',
  SpineCrawler: '脊椎爬虫',
  SporeCrawler: '孢子爬虫',
};

const KEY_UPGRADE_ZH: Record<string, string> = {
  WarpGateResearch: '折跃门研究 (WG)',
  BlinkTech: '追猎者闪烁 (Blink)',
  Charge: '狂热者冲锋 (Charge)',
  AdeptPiercingAttack: '共振战刃 (使徒攻速)',
  ExtendedThermalLance: '巨像射程 (热能射线)',
  PsiStormTech: '灵能风暴 (闪电)',
  GraviticDrive: '棱镜提速',
  ObserverGraviticBooster: 'OB 提速',
  PhoenixRangeUpgrade: '凤凰射程',
  ProtossGroundWeaponsLevel1: '地面 +1 攻击',
  ProtossGroundWeaponsLevel2: '地面 +2 攻击',
  ProtossGroundWeaponsLevel3: '地面 +3 攻击',
  ProtossGroundArmorsLevel1: '地面 +1 护甲',
  ProtossGroundArmorsLevel2: '地面 +2 护甲',
  ProtossGroundArmorsLevel3: '地面 +3 护甲',
  ProtossShieldsLevel1: '护盾 +1',
  ProtossShieldsLevel2: '护盾 +2',
  ProtossAirWeaponsLevel1: '空军 +1 攻击',
  ProtossAirWeaponsLevel2: '空军 +2 攻击',
  // Enemy key upgrades
  Stimpack: '人族兴奋剂',
  ShieldWall: '人族战斗盾牌',
  PunisherGrenades: '光头震荡弹',
  PersonalCloaking: '鬼兵隐形',
  BansheeCloak: '女妖隐形',
  DrillClaws: '寡妇雷速埋',
  zerglingmovementspeed: '提速狗',
  CentrificalHooks: '提速毒爆',
  GlialReconstitution: '提速蟑螂',
  EvolveGroovedSpines: '刺蛇射程',
  DiggingClaws: '潜伏者速埋',
  LurkerRange: '潜伏者射程',
};

const WORKER_TYPES = new Set(['Probe', 'SCV', 'Drone']);

function normalizeRace(raw: string): 'Protoss' | 'Terran' | 'Zerg' | 'Unknown' {
  const s = raw.trim().toLowerCase();
  if (s.includes('prot') || s.includes('星灵') || s.includes('神族')) return 'Protoss';
  if (s.includes('terr') || s.includes('人类') || s.includes('人族')) return 'Terran';
  if (s.includes('zerg') || s.includes('异虫') || s.includes('虫族')) return 'Zerg';
  return 'Unknown';
}

function decodeResult(code: number): 'Win' | 'Loss' | 'Tie' | 'Undecided' {
  if (code === 1) return 'Win';
  if (code === 2) return 'Loss';
  if (code === 3) return 'Tie';
  return 'Undecided';
}

function getStatAtTime(stats: ReplayStatPoint[], targetSec: number): ReplayStatPoint | null {
  if (stats.length === 0) return null;
  const last = stats[stats.length - 1];
  if (last.timeSec < targetSec - 20) return null;
  let best = stats[0];
  let bestDiff = Math.abs(best.timeSec - targetSec);
  for (const pt of stats) {
    const diff = Math.abs(pt.timeSec - targetSec);
    if (diff < bestDiff) {
      best = pt;
      bestDiff = diff;
    }
  }
  return bestDiff <= 20 ? best : null;
}

function evaluateExpansion(
  label: string,
  actualSec: number | null,
  targetMinSec: number,
  targetMaxSec: number,
  durationSec: number
): ExpansionBenchmarkCheck {
  if (actualSec === null) {
    const missing = durationSec >= targetMaxSec + 40;
    return {
      label,
      actualSec: null,
      targetMinSec,
      targetMaxSec,
      status: missing ? 'missing' : 'good',
      deltaText: missing
        ? `整局未开（标准 ${formatGameTime(targetMinSec)}–${formatGameTime(targetMaxSec)}）`
        : '对局提前结束',
    };
  }
  if (actualSec < targetMinSec) {
    const early = Math.round(targetMinSec - actualSec);
    return {
      label,
      actualSec,
      targetMinSec,
      targetMaxSec,
      status: 'early',
      deltaText: `偏快 ${early}s（偏贪，注意防守）`,
    };
  }
  if (actualSec <= targetMaxSec) {
    return {
      label,
      actualSec,
      targetMinSec,
      targetMaxSec,
      status: 'good',
      deltaText: `完美达标（标准 ${formatGameTime(targetMinSec)}–${formatGameTime(targetMaxSec)}）`,
    };
  }
  const late = Math.round(actualSec - targetMaxSec);
  return {
    label,
    actualSec,
    targetMinSec,
    targetMaxSec,
    status: 'late',
    deltaText: `偏慢 +${late}s（标准 ≤ ${formatGameTime(targetMaxSec)}）`,
  };
}

function summarizeOpponentStrategy(
  opponentRace: ReplayPlayerInfo['race'] | undefined,
  opponentTimeline: ReplayBuildEvent[],
  opponentUpgrades: ReplayBuildEvent[]
): string {
  if (!opponentRace || opponentRace === 'Unknown') {
    return '未识别对手种族';
  }
  const earlyBuildings = opponentTimeline.filter((e) => e.timeSec <= 360);
  const count = (type: string) => earlyBuildings.filter((e) => e.unitType === type).length;
  const firstTime = (type: string) =>
    earlyBuildings.find((e) => e.unitType === type)?.timeSec ?? null;

  if (opponentRace === 'Terran') {
    const cc2 = earlyBuildings.filter((e) => e.unitType === 'CommandCenter')[0]?.timeSec ?? null;
    const factories = count('Factory');
    const starports = count('Starport');
    const rax = count('Barracks');
    const hasStim = opponentUpgrades.some((u) => u.unitType === 'Stimpack');
    const hasFusion = firstTime('FusionCore') !== null;

    const tags: string[] = [];
    if (cc2 === null) tags.push('疑似单矿强攻/野建筑');
    else tags.push(`二矿 ${formatGameTime(cc2)}`);
    if (factories >= 2) tags.push(`多机械化重工 (${factories}VF)`);
    else if (rax >= 3 || hasStim) tags.push(`生化兵营路线 (${Math.max(rax, 1)}BB${hasStim ? '+兴奋剂' : ''})`);
    if (starports >= 1) tags.push(`机场 (${starports}VS)`);
    if (hasFusion) tags.push('融合核心(大和)');
    return `人族：${tags.join(' · ') || '常规开局'}`;
  }

  if (opponentRace === 'Zerg') {
    const pool = firstTime('SpawningPool');
    const roach = firstTime('RoachWarren');
    const bane = firstTime('BanelingNest');
    const spire = firstTime('Spire');
    const nydus = firstTime('NydusNetwork');
    const hatches = count('Hatchery');
    const tags: string[] = [];
    if (pool !== null && pool < 60) tags.push(`极速早血池 (${formatGameTime(pool)})`);
    tags.push(`前6分钟拍 ${hatches} 个新孵化场`);
    if (roach !== null) tags.push(`蟑螂巢 ${formatGameTime(roach)}`);
    if (bane !== null) tags.push(`毒爆巢 ${formatGameTime(bane)}`);
    if (spire !== null) tags.push(`螺旋塔 ${formatGameTime(spire)}`);
    if (nydus !== null) tags.push(`虫洞 ${formatGameTime(nydus)}`);
    return `虫族：${tags.join(' · ')}`;
  }

  // Protoss mirror
  const nexus2 = earlyBuildings.find((e) => e.unitType === 'Nexus')?.timeSec ?? null;
  const gates = count('Gateway');
  const vr = firstTime('RoboticsFacility');
  const vs = firstTime('Stargate');
  const dt = firstTime('DarkShrine');
  const tags: string[] = [];
  if (nexus2 !== null) tags.push(`二矿 ${formatGameTime(nexus2)}`);
  else tags.push('单矿快攻/高风险开局');
  if (gates >= 3) tags.push(`${gates}BG`);
  if (dt !== null) tags.push(`隐刀塔 ${formatGameTime(dt)}`);
  if (vs !== null) tags.push(`飞机场 ${formatGameTime(vs)}`);
  if (vr !== null) tags.push(`机械台 ${formatGameTime(vr)}`);
  return `神族：${tags.join(' · ')}`;
}

export interface ParsedReplayRaw {
  fileName: string;
  mapName: string;
  durationSec: number;
  patchVersion: string;
  baseBuild: number;
  players: ReplayPlayerInfo[];
  statsByPlayer: Map<number, ReplayStatPoint[]>;
  buildingsByPlayer: Map<number, ReplayBuildEvent[]>;
  upgradesByPlayer: Map<number, ReplayBuildEvent[]>;
  probeBirthTimesByPlayer: Map<number, number[]>;
  workerDeathTimesByPlayer: Map<number, number[]>;
}

export function parseSc2Replay(
  buffer: ArrayBuffer | Uint8Array,
  fileName: string
): ParsedReplayRaw {
  const archive = new MpqArchive(buffer);

  // 1. Decode replay.header (UserData header)
  let durationSec = 0;
  let patchVersion = 'Unknown';
  let baseBuild = 0;
  if (archive.userDataHeader && archive.userDataHeader.length > 0) {
    const headerDec = new Sc2VersionedDecoder(archive.userDataHeader);
    const header = asStruct(headerDec.readValue());
    if (header) {
      const elapsedLoops = asNumber(header.get(3), 0);
      durationSec = elapsedLoops / GAME_LOOPS_PER_REAL_SECOND;
      const ver = asStruct(header.get(1));
      if (ver) {
        const major = asNumber(ver.get(1), 5);
        const minor = asNumber(ver.get(2), 0);
        const rev = asNumber(ver.get(3), 0);
        baseBuild = asNumber(ver.get(5), asNumber(ver.get(4), 0));
        patchVersion = `${major}.${minor}.${rev}.${baseBuild}`;
      }
    }
  }

  // 2. Decode replay.details
  const detailsBytes = archive.readFile('replay.details');
  if (!detailsBytes || detailsBytes.length === 0) {
    throw new Error('录像中缺少 replay.details 数据');
  }
  const detailsDec = new Sc2VersionedDecoder(detailsBytes);
  const details = asStruct(detailsDec.readValue());
  if (!details) {
    throw new Error('解析 replay.details 结构失败');
  }

  const mapName = asString(details.get(1)) || 'Unknown Map';
  const rawPlayerList = asArray(details.get(0));
  const players: ReplayPlayerInfo[] = rawPlayerList.map((entry, idx) => {
    const st = asStruct(entry);
    const rawName = st ? asString(st.get(0)) : `Player ${idx + 1}`;
    // Strip SC2 clan tag markup like "<sp/>" if present
    const cleanName = rawName.replace(/<sp\/>/g, ' ').replace(/&lt;|&gt;/g, '').trim();
    const rawRace = st ? asString(st.get(2)) : '';
    const control = st ? asNumber(st.get(4), 2) : 2;
    const teamId = st ? asNumber(st.get(5), idx) : idx;
    const resultCode = st ? asNumber(st.get(8), 0) : 0;
    const workingSetSlotId = st && st.get(9) !== null && st.get(9) !== undefined
      ? asNumber(st.get(9), idx)
      : idx;

    return {
      playerId: idx + 1,
      workingSetSlotId,
      name: cleanName || `Player ${idx + 1}`,
      race: normalizeRace(rawRace),
      rawRace,
      result: decodeResult(resultCode),
      isHuman: control === 2,
      teamId,
    };
  });

  // 3. Decode replay.tracker.events
  const trackerBytes = archive.readFile('replay.tracker.events');
  if (!trackerBytes || trackerBytes.length === 0) {
    throw new Error('录像中缺少 replay.tracker.events（可能是过老版本或自定义损坏录像）');
  }

  const statsByPlayer = new Map<number, ReplayStatPoint[]>();
  const buildingsByPlayer = new Map<number, ReplayBuildEvent[]>();
  const upgradesByPlayer = new Map<number, ReplayBuildEvent[]>();
  const probeBirthTimesByPlayer = new Map<number, number[]>();
  const workerDeathTimesByPlayer = new Map<number, number[]>();
  const slotToPlayerId = new Map<number, number>();
  const unitRegistry = new Map<string, { unitType: string; ownerId: number }>();

  const ensureList = <T>(map: Map<number, T[]>, pid: number): T[] => {
    let arr = map.get(pid);
    if (!arr) {
      arr = [];
      map.set(pid, arr);
    }
    return arr;
  };

  const dec = new Sc2VersionedDecoder(trackerBytes);
  let gameloop = 0;

  while (!dec.isDone()) {
    const deltaVal = dec.readValue();
    const delta = asNumber(deltaVal, 0);
    gameloop += delta;
    const timeSec = gameloop / GAME_LOOPS_PER_REAL_SECOND;

    const eventId = asNumber(dec.readValue(), -1);
    const body = asStruct(dec.readValue());
    if (!body) continue;

    if (eventId === 9) {
      // SPlayerSetupEvent: tag 0 = m_playerId, tag 3 = m_slotId
      const pid = asNumber(body.get(0), 0);
      const slotVal = body.get(3);
      if (pid > 0 && slotVal !== null && slotVal !== undefined) {
        slotToPlayerId.set(asNumber(slotVal, -1), pid);
      }
    } else if (eventId === 0) {
      // SPlayerStatsEvent
      const pid = asNumber(body.get(0), 0);
      const st = asStruct(body.get(1));
      if (pid > 0 && st) {
        ensureList(statsByPlayer, pid).push({
          timeSec,
          minerals: asNumber(st.get(0), 0),
          vespene: asNumber(st.get(1), 0),
          mineralRate: asNumber(st.get(2), 0),
          vespeneRate: asNumber(st.get(3), 0),
          workers: asNumber(st.get(4), 0),
          armyMinerals: asNumber(st.get(11), 0),
          armyVespene: asNumber(st.get(14), 0),
          lostArmyTotal: asNumber(st.get(17), 0) + asNumber(st.get(20), 0),
          lostEconomyMinerals: asNumber(st.get(18), 0),
          killedArmyTotal: asNumber(st.get(23), 0) + asNumber(st.get(26), 0),
          killedEconomyMinerals: asNumber(st.get(24), 0),
          supplyUsed: Math.round(asNumber(st.get(29), 0) / 4096),
          supplyMade: Math.round(asNumber(st.get(30), 0) / 4096),
        });
      }
    } else if (eventId === 1) {
      // SUnitBornEvent
      const tagIdx = asNumber(body.get(0), 0);
      const tagRec = asNumber(body.get(1), 0);
      const unitType = asString(body.get(2));
      const ownerId = asNumber(body.get(3), 0);
      unitRegistry.set(`${tagIdx}:${tagRec}`, { unitType, ownerId });

      if (ownerId > 0) {
        if (WORKER_TYPES.has(unitType) && gameloop > 0) {
          ensureList(probeBirthTimesByPlayer, ownerId).push(timeSec);
        }
        // Track key combat units or starting units that appear via Born instead of Init (e.g., Oracle, Immortal, Observer, Colossus)
        if (
          gameloop > 0 &&
          (unitType === 'Observer' ||
            unitType === 'Oracle' ||
            unitType === 'WarpPrism' ||
            unitType === 'Immortal' ||
            unitType === 'Colossus' ||
            unitType === 'Disruptor' ||
            unitType === 'Mothership' ||
            unitType === 'Tempest' ||
            unitType === 'Carrier')
        ) {
          const existing = ensureList(buildingsByPlayer, ownerId);
          // Log the first 2 of each major tech unit to keep timeline clean
          if (existing.filter((e) => e.unitType === unitType).length < 2) {
            existing.push({
              timeSec,
              unitType,
              zhName:
                unitType === 'Observer'
                  ? '侦测器 (OB)'
                  : unitType === 'Oracle'
                  ? '先知 (Oracle)'
                  : unitType === 'WarpPrism'
                  ? '折跃棱镜'
                  : unitType === 'Immortal'
                  ? '不朽者'
                  : unitType === 'Colossus'
                  ? '巨像'
                  : unitType === 'Disruptor'
                  ? '自爆球'
                  : unitType === 'Mothership'
                  ? '妈妈船'
                  : unitType === 'Tempest'
                  ? '风暴战舰'
                  : '航母',
              kind: 'unit',
            });
          }
        }
      }
    } else if (eventId === 6) {
      // SUnitInitEvent (building started constructing!)
      const tagIdx = asNumber(body.get(0), 0);
      const tagRec = asNumber(body.get(1), 0);
      const unitType = asString(body.get(2));
      const ownerId = asNumber(body.get(3), 0);
      unitRegistry.set(`${tagIdx}:${tagRec}`, { unitType, ownerId });

      if (ownerId > 0 && KEY_BUILDING_ZH[unitType]) {
        ensureList(buildingsByPlayer, ownerId).push({
          timeSec,
          unitType,
          zhName: KEY_BUILDING_ZH[unitType],
          kind: 'building',
        });
      }
    } else if (eventId === 2) {
      // SUnitDiedEvent
      const tagIdx = asNumber(body.get(0), 0);
      const tagRec = asNumber(body.get(1), 0);
      const reg = unitRegistry.get(`${tagIdx}:${tagRec}`);
      if (reg && WORKER_TYPES.has(reg.unitType) && reg.ownerId > 0) {
        ensureList(workerDeathTimesByPlayer, reg.ownerId).push(timeSec);
      }
    } else if (eventId === 5) {
      // SUpgradeEvent
      const pid = asNumber(body.get(0), 0);
      const upgName = asString(body.get(1));
      if (pid > 0 && gameloop > 0 && !upgName.startsWith('Spray')) {
        ensureList(upgradesByPlayer, pid).push({
          timeSec,
          unitType: upgName,
          zhName: KEY_UPGRADE_ZH[upgName] || upgName,
          kind: 'upgrade',
        });
      }
    }
  }

  // Reconcile playerId using SPlayerSetupEvent slot mapping if present
  for (const p of players) {
    const mapped = slotToPlayerId.get(p.workingSetSlotId);
    if (mapped) {
      p.playerId = mapped;
    }
  }

  if (durationSec <= 0) {
    durationSec = gameloop / GAME_LOOPS_PER_REAL_SECOND;
  }

  return {
    fileName,
    mapName,
    durationSec,
    patchVersion,
    baseBuild,
    players,
    statsByPlayer,
    buildingsByPlayer,
    upgradesByPlayer,
    probeBirthTimesByPlayer,
    workerDeathTimesByPlayer,
  };
}

export function buildReplayReport(
  raw: ParsedReplayRaw,
  preferredPlayerId?: number,
  preferredRace = 'Protoss'
): ReplayAnalysisReport {
  // Choose focus player: preferred -> human of the selected race -> selected race -> first player
  const focusPlayer =
    (preferredPlayerId
      ? raw.players.find((p) => p.playerId === preferredPlayerId)
      : undefined) ??
    raw.players.find((p) => p.race === preferredRace && p.isHuman) ??
    raw.players.find((p) => p.race === preferredRace) ??
    raw.players[0];

  if (!focusPlayer) {
    throw new Error('录像中未找到有效玩家信息');
  }

  const opponent =
    raw.players.find(
      (p) => p.playerId !== focusPlayer.playerId && p.teamId !== focusPlayer.teamId
    ) ?? raw.players.find((p) => p.playerId !== focusPlayer.playerId) ?? null;

  const matchup = (opponent && opponent.race !== 'Unknown' && focusPlayer.race !== 'Unknown'
    ? focusPlayer.race[0] + 'v' + opponent.race[0] : 'Other') as ReplayAnalysisReport['matchup'];

  const playerStats = raw.statsByPlayer.get(focusPlayer.playerId) ?? [];
  const opponentStats = opponent ? raw.statsByPlayer.get(opponent.playerId) ?? [] : [];
  const playerTimeline = [...(raw.buildingsByPlayer.get(focusPlayer.playerId) ?? [])].sort(
    (a, b) => a.timeSec - b.timeSec
  );
  const opponentTimeline = opponent
    ? [...(raw.buildingsByPlayer.get(opponent.playerId) ?? [])].sort((a, b) => a.timeSec - b.timeSec)
    : [];
  const playerUpgrades = [...(raw.upgradesByPlayer.get(focusPlayer.playerId) ?? [])].sort(
    (a, b) => a.timeSec - b.timeSec
  );
  const opponentUpgrades = opponent
    ? [...(raw.upgradesByPlayer.get(opponent.playerId) ?? [])].sort((a, b) => a.timeSec - b.timeSec)
    : [];

  // 1. Expansion timings (Nexus / CommandCenter / Hatchery starts after 0:05)
  const baseUnitType =
    focusPlayer.race === 'Terran'
      ? 'CommandCenter'
      : focusPlayer.race === 'Zerg'
      ? 'Hatchery'
      : 'Nexus';
  const nexusStarts = playerTimeline
    .filter((e) => e.unitType === baseUnitType && e.timeSec > 5)
    .map((e) => e.timeSec);

  const expTargets =
    focusPlayer.race === 'Terran' ? { nat: [95,140], third: [250,375], fourth: [420,560] } :
    focusPlayer.race === 'Zerg' ? { nat: [45,85], third: [145,230], fourth: [330,460] } :
    matchup === 'PvZ'
      ? { nat: [80, 98], third: [220, 275], fourth: [420, 495] }
      : matchup === 'PvP'
      ? { nat: [140, 175], third: [270, 345], fourth: [480, 580] }
      : { nat: [80, 96], third: [240, 290], fourth: [420, 495] }; // PvT & default

  const expansions: ExpansionBenchmarkCheck[] = [
    evaluateExpansion('2 矿 (Natural)', nexusStarts[0] ?? null, expTargets.nat[0], expTargets.nat[1], raw.durationSec),
    evaluateExpansion('3 矿 (3rd Base)', nexusStarts[1] ?? null, expTargets.third[0], expTargets.third[1], raw.durationSec),
    evaluateExpansion('4 矿 (4th Base)', nexusStarts[2] ?? null, expTargets.fourth[0], expTargets.fourth[1], raw.durationSec),
  ];

  // 2. Probe benchmarks
  const probesAt4m = raw.durationSec < 240 ? null : getStatAtTime(playerStats, 240)?.workers ?? null;
  const probesAt5m = raw.durationSec < 300 ? null : getStatAtTime(playerStats, 300)?.workers ?? null;
  const probesAt6m = raw.durationSec < 360 ? null : getStatAtTime(playerStats, 360)?.workers ?? null;
  const maxProbes = playerStats.reduce((m, s) => Math.max(m, s.workers), 0);

  // 3. Supply blocks (using 10s snapshot intervals)
  const supplyBlocks: SupplyBlockWindow[] = [];
  let blockStart: number | null = null;
  let blockSupply = 0;
  for (let i = 0; i < playerStats.length; i++) {
    const pt = playerStats[i];
    const isBlocked = pt.supplyUsed >= pt.supplyMade && pt.supplyMade < 200 && pt.timeSec >= 25;
    if (isBlocked) {
      if (blockStart === null) {
        blockStart = pt.timeSec;
        blockSupply = pt.supplyMade;
      }
    } else if (blockStart !== null) {
      const endSec = pt.timeSec;
      const dur = Math.max(8, Math.round(endSec - blockStart));
      supplyBlocks.push({ startSec: blockStart, endSec, durationSec: dur, supply: blockSupply });
      blockStart = null;
    }
  }
  if (blockStart !== null && playerStats.length > 0) {
    const endSec = playerStats[playerStats.length - 1].timeSec;
    supplyBlocks.push({
      startSec: blockStart,
      endSec,
      durationSec: Math.max(8, Math.round(endSec - blockStart)),
      supply: blockSupply,
    });
  }
  const totalSupplyBlockSec = supplyBlocks.reduce((acc, b) => acc + b.durationSec, 0);

  // 4. Probe production gaps (> 26s without a new Probe between 0:30 and 5:30)
  const probeBirths = (raw.probeBirthTimesByPlayer.get(focusPlayer.playerId) ?? [])
    .filter((t) => t >= 15 && t <= Math.min(340, raw.durationSec))
    .sort((a, b) => a - b);
  const probeGaps: ProbeGapWindow[] = [];
  for (let i = 1; i < probeBirths.length; i++) {
    const gap = probeBirths[i] - probeBirths[i - 1];
    if (gap >= 26) {
      probeGaps.push({
        startSec: probeBirths[i - 1],
        endSec: probeBirths[i],
        durationSec: Math.round(gap),
      });
    }
  }

  // 5. Unspent minerals & gas (1:30 - 7:30)
  const earlyStats = playerStats.filter((s) => s.timeSec >= 90 && s.timeSec <= 450);
  const avgUnspentMineralsEarly =
    earlyStats.length > 0
      ? Math.round(earlyStats.reduce((a, s) => a + s.minerals, 0) / earlyStats.length)
      : 0;
  const avgUnspentGasEarly =
    earlyStats.length > 0
      ? Math.round(earlyStats.reduce((a, s) => a + s.vespene, 0) / earlyStats.length)
      : 0;

  // 6. Worker deaths & spikes
  const workerDeaths = (raw.workerDeathTimesByPlayer.get(focusPlayer.playerId) ?? []).sort(
    (a, b) => a - b
  );
  const workerLossSpikes: WorkerLossSpike[] = [];
  let idx = 0;
  while (idx < workerDeaths.length) {
    const startT = workerDeaths[idx];
    let endIdx = idx;
    while (endIdx + 1 < workerDeaths.length && workerDeaths[endIdx + 1] - startT <= 25) {
      endIdx++;
    }
    const count = endIdx - idx + 1;
    if (count >= 4) {
      workerLossSpikes.push({ timeSec: startT, lostCount: count });
    }
    idx = endIdx + 1;
  }

  // 7. Army trade & peak supply
  const lastStat = playerStats[playerStats.length - 1];
  const killedArmyTotal = lastStat?.killedArmyTotal ?? 0;
  const lostArmyTotal = lastStat?.lostArmyTotal ?? 0;
  const armyTradeRatio =
    lostArmyTotal > 0 ? Number((killedArmyTotal / lostArmyTotal).toFixed(2)) : killedArmyTotal > 0 ? 9.9 : 1.0;
  const peakArmySupply = playerStats.reduce(
    (m, s) => Math.max(m, Math.max(0, s.supplyUsed - s.workers)),
    0
  );

  // 8. Automated 2026 Protoss Diagnosis & Score
  const issues: DiagnosisIssue[] = [];
  let score = 100;

  // Expansion checks
  const natCheck = expansions[0];
  if (natCheck.status === 'late') {
    score -= 12;
    issues.push({
      severity: 'warning',
      category: '开矿',
      title: `二矿偏晚 (${formatGameTime(natCheck.actualSec!)})`,
      detail: `${matchup} 建议二矿时间为 ${formatGameTime(natCheck.targetMinSec)}–${formatGameTime(natCheck.targetMaxSec)}，本次${natCheck.deltaText}。除非防对手极限狗招，否则二矿越晚前期经济雪球越吃亏。`,
    });
  }
  const thirdCheck = expansions[1];
  if (thirdCheck.status === 'late' || thirdCheck.status === 'missing') {
    score -= 14;
    issues.push({
      severity: 'critical',
      category: '开矿',
      title: thirdCheck.actualSec
        ? `三矿明显偏晚 (${formatGameTime(thirdCheck.actualSec)})`
        : '中盘未开出三矿',
      detail: `建议三矿窗口为 ${formatGameTime(thirdCheck.targetMinSec)}–${formatGameTime(thirdCheck.targetMaxSec)}（${thirdCheck.deltaText}）。若非执行两矿极限一波，三矿拖过 5:30 很容易被对手经济压死。`,
    });
  }

  // Probe count checks
  const target5m = focusPlayer.race === 'Terran' ? 40 : matchup === 'PvP' ? 42 : 48;
  if (probesAt5m !== null && probesAt5m < target5m) {
    const diff = target5m - probesAt5m;
    score -= Math.min(20, diff * 2);
    issues.push({
      severity: diff >= 8 ? 'critical' : 'warning',
      category: '农民',
      title: `5:00 仅 ${probesAt5m} 农民（低于标准 ${target5m}+）`,
      detail: `前 5 分钟少补了 ${diff} 个农民，相当于少了一片矿的采矿速度！${
        probeGaps.length > 0
          ? `检测到 ${probeGaps.length} 次明显断农空窗，最长一次在 ${formatGameTime(
              probeGaps[0].startSec
            )}–${formatGameTime(probeGaps[0].endSec)}（停工 ${probeGaps[0].durationSec} 秒）。`
          : '按战术检查补农节奏，计划停农或遭到骚扰时单独复盘。'
      }`,
    });
  } else if (probesAt5m !== null) {
    issues.push({
      severity: 'good',
      category: '农民',
      title: `5:00 农民达标 (${probesAt5m} 农)`,
      detail: `前期农民节奏非常扎实，达到 ${matchup} 练习参考线（≥${target5m}）。`,
    });
  }

  // Supply blocks
  if (totalSupplyBlockSec >= 25) {
    score -= Math.min(22, Math.floor(totalSupplyBlockSec / 4));
    const topBlocks = supplyBlocks
      .slice()
      .sort((a, b) => b.durationSec - a.durationSec)
      .slice(0, 3)
      .map((b) => `${formatGameTime(b.startSec)} 卡 ${b.supply} 人口 (${b.durationSec}s)`)
      .join('；');
    issues.push({
      severity: totalSupplyBlockSec >= 45 ? 'critical' : 'warning',
      category: '卡人口',
      title: `累计卡人口约 ${totalSupplyBlockSec} 秒`,
      detail: `卡人口会影响补农和出兵。主要卡点：${topBlocks}。在下一轮生产前预留人口。`,
    });
  } else if (raw.durationSec >= 240) {
    issues.push({
      severity: 'good',
      category: '卡人口',
      title: `人口控制极佳（仅卡约 ${totalSupplyBlockSec} 秒）`,
      detail: '人口节奏把控出色，几乎没有出现严重卡人口断档。',
    });
  }

  // Unspent minerals
  if (avgUnspentMineralsEarly >= 500) {
    score -= avgUnspentMineralsEarly >= 800 ? 18 : 10;
    issues.push({
      severity: avgUnspentMineralsEarly >= 800 ? 'critical' : 'warning',
      category: '花钱',
      title: `前中期平均余矿偏高 (${avgUnspentMineralsEarly} 晶体矿)`,
      detail:
        '检查产能利用率和扩张计划，虫族还需检查注卵与幼虫分配。',
    });
  }

  // Key upgrades check (WarpGate, Forge +1)
  const wgUpg = playerUpgrades.find((u) => u.unitType === 'WarpGateResearch');
  if (focusPlayer.race === 'Protoss' && raw.durationSec >= 230) {
    if (!wgUpg) {
      score -= 15;
      issues.push({
        severity: 'critical',
        category: '科技攻防',
        title: '整局未检测到折跃门 (Warp Gate) 完成！',
        detail: 'BY 造好后第一时间（~2:12）必须点下折跃门研究，否则刷兵效率与防一波能力腰斩。',
      });
    } else if (wgUpg.timeSec > 235) {
      score -= 8;
      issues.push({
        severity: 'warning',
        category: '科技攻防',
        title: `折跃门完成偏晚 (${formatGameTime(wgUpg.timeSec)})`,
        detail: '标准折跃门在 3:10–3:35 完成（BY 好了立刻点+拍一次加速），本次明显晚点。',
      });
    }
  }

  const hasPlusOne = playerUpgrades.some(
    (u) =>
      u.unitType === 'ProtossGroundWeaponsLevel1' ||
      u.unitType === 'ProtossGroundArmorsLevel1'
  );
  if (focusPlayer.race === 'Protoss' && raw.durationSec >= 450 && !hasPlusOne) {
    score -= 10;
    issues.push({
      severity: 'warning',
      category: '科技攻防',
      title: '打到 7 分半仍未完成地面 +1 攻/防！',
      detail: '2026 标准应在 4:20–4:45 拍下锻炉 (BF) 点起 +1 攻（PvZ必先攻）或 +1 防（PvT抗枪兵）。',
    });
  }

  // Worker losses
  if (workerLossSpikes.length > 0) {
    score -= Math.min(15, workerLossSpikes.length * 6);
    const spikeDesc = workerLossSpikes
      .slice(0, 3)
      .map((s) => `${formatGameTime(s.timeSec)} 附近瞬间掉 ${s.lostCount} 农`)
      .join('；');
    issues.push({
      severity: 'critical',
      category: '战损防守',
      title: `矿区防骚扰失守（整局共损失 ${workerDeaths.length} 个农民）`,
      detail: `高危掉农波次：${spikeDesc}。请检查 3:50 后 OB 反隐、矿区护盾电池以及小地图警觉度！`,
    });
  }

  score = Math.max(0, Math.min(100, score));
  const grade: ReplayAnalysisReport['grade'] =
    score >= 88 ? 'S' : score >= 75 ? 'A' : score >= 62 ? 'B' : score >= 48 ? 'C' : 'D';

  const opponentSummary = summarizeOpponentStrategy(
    opponent?.race,
    opponentTimeline,
    opponentUpgrades
  );

  return {
    fileName: raw.fileName,
    mapName: raw.mapName,
    durationSec: raw.durationSec,
    patchVersion: raw.patchVersion,
    baseBuild: raw.baseBuild,
    players: raw.players,
    focusPlayerId: focusPlayer.playerId,
    opponentPlayerId: opponent?.playerId ?? null,
    matchup,
    playerStats,
    opponentStats,
    playerTimeline,
    opponentTimeline,
    playerUpgrades,
    opponentUpgrades,
    grade,
    gradeScore: score,
    expansions,
    probesAt4m,
    probesAt5m,
    probesAt6m,
    maxProbes,
    avgUnspentMineralsEarly,
    avgUnspentGasEarly,
    totalSupplyBlockSec,
    supplyBlocks,
    probeGaps,
    workersLostCount: workerDeaths.length,
    workerLossSpikes,
    armyTradeRatio,
    killedArmyTotal,
    lostArmyTotal,
    peakArmySupply,
    opponentSummary,
    issues,
  };
}

/**
 * Sends structured replay telemetry to the user's configured LLM (OpenAI-compatible / Gemini)
 * for deep Grandmaster coaching advice.
 */
export async function requestAiReplayReview(
  report: ReplayAnalysisReport,
  visionSettings: VisionSettings
): Promise<string> {
  if (!visionSettings.apiKey.trim()) {
    throw new Error('请先在「AI 识图教练」标签页中配置 API Key（支持 OpenAI 兼容或 Gemini）');
  }

  const focusPlayer = report.players.find((p) => p.playerId === report.focusPlayerId);
  const summaryPayload = {
    map: report.mapName,
    matchup: report.matchup,
    duration: formatGameTime(report.durationSec),
    result: focusPlayer?.result,
    player: focusPlayer?.name,
    grade: `${report.grade} (${report.gradeScore}/100)`,
    expansions: report.expansions.map((e) => ({
      base: e.label,
      actual: e.actualSec ? formatGameTime(e.actualSec) : '未开',
      eval: e.deltaText,
    })),
    probes: {
      at4m: report.probesAt4m,
      at5m: report.probesAt5m,
      at6m: report.probesAt6m,
      max: report.maxProbes,
      lostTotal: report.workersLostCount,
      lossSpikes: report.workerLossSpikes.map((s) => `${formatGameTime(s.timeSec)} 掉 ${s.lostCount} 农`),
      probeGaps: report.probeGaps.slice(0, 4).map((g) => `${formatGameTime(g.startSec)}-${formatGameTime(g.endSec)} (${g.durationSec}s)`),
    },
    macro: {
      totalSupplyBlockSec: report.totalSupplyBlockSec,
      avgUnspentMineralsEarly: report.avgUnspentMineralsEarly,
      avgUnspentGasEarly: report.avgUnspentGasEarly,
      armyTradeRatio: report.armyTradeRatio,
      killedArmy: report.killedArmyTotal,
      lostArmy: report.lostArmyTotal,
    },
    playerKeyEvents: report.playerTimeline
      .filter((e) => e.timeSec <= 480)
      .slice(0, 28)
      .map((e) => `[${formatGameTime(e.timeSec)}] ${e.zhName}`),
    playerUpgrades: report.playerUpgrades.map((u) => `[${formatGameTime(u.timeSec)}] ${u.zhName}`),
    opponentSummary: report.opponentSummary,
    opponentKeyEvents: report.opponentTimeline
      .filter((e) => e.timeSec <= 480)
      .slice(0, 20)
      .map((e) => `[${formatGameTime(e.timeSec)}] ${e.zhName}`),
    opponentUpgrades: report.opponentUpgrades.map((u) => `[${formatGameTime(u.timeSec)}] ${u.zhName}`),
  };

  const prompt = `你是星际争霸2 (LotV 2026 Patch 5.0.15) 复盘教练，请按 ${report.matchup} 的我方种族分析。
下面是从玩家真实 .SC2Replay 录像中提取的精确对局数据，请你给出直击要害、可直接执行的中文复盘报告：
1. **本局胜负关键转折点**（结合对手建筑/科技与我方掉农、战损比判断输赢根因）
2. **前 6 分钟运营核心短板**（精准点评开矿、断农空窗、卡人口与余矿问题）
3. **对手战术拆解与下次应对策略**（下次遇到同类开局该如何侦查和转型）
4. **下一把立刻能改的 3 条肌肉记忆指令**（简短明确，可直接放进语音教练里练）

【录像精确数据】
${JSON.stringify(summaryPayload, null, 2)}`;

  if (isTauriEnv()) {
    return invokeTextLlmProxy({
      provider: visionSettings.provider,
      apiKey: visionSettings.apiKey.trim(),
      baseUrl: visionSettings.baseUrl.trim(),
      model: visionSettings.model.trim(),
      prompt,
    });
  }

  // Browser fallback
  if (visionSettings.provider === 'gemini') {
    const base = (
      visionSettings.baseUrl.trim() || 'https://generativelanguage.googleapis.com/v1beta'
    ).replace(/\/+$/, '');
    const model = visionSettings.model.trim() || 'gemini-2.5-flash';
    const url = `${base}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(
      visionSettings.apiKey.trim()
    )}`;
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.35 },
      }),
    });
    if (!resp.ok) throw new Error(`Gemini 复盘请求失败 (${resp.status})`);
    const data = await resp.json();
    return (
      data?.candidates?.[0]?.content?.parts
        ?.map((p: { text?: string }) => p.text ?? '')
        .join('') ?? ''
    );
  }

  const base = (visionSettings.baseUrl.trim() || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const url = base.endsWith('/chat/completions') ? base : `${base}/chat/completions`;
  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${visionSettings.apiKey.trim()}`,
    },
    body: JSON.stringify({
      model: visionSettings.model.trim() || 'gpt-4o-mini',
      temperature: 0.35,
      max_tokens: 1200,
      messages: [{ role: 'user', content: prompt }],
    }),
  });
  if (!resp.ok) throw new Error(`大模型复盘请求失败 (${resp.status})`);
  const data = await resp.json();
  return data?.choices?.[0]?.message?.content ?? '';
}
