import { raceOf } from './races.ts';
import type { BuildOrder, BuildStep, KeyUpgradeItem } from '../types/coach';
import { DEFAULT_PROTOSS_BUILDS } from './defaultBuilds.ts';

// Use the construction step, not the first mention in scouting or positioning advice.
// Keep these associations outside saved builds so older local and cloud presets work too.
const buildings = {
  nat:    ['二矿', '二矿基地', /二矿|2矿|自然矿/],
  third:  ['三矿', '三矿基地', /三矿|3矿/],
  fourth: ['四矿', '四矿基地', /四矿|4矿/],
  fifth:  ['五矿', '五矿基地', /五矿|5矿/],
  by: ['BY', '控制芯核', /控制芯核|BY|Cybernetics Core/i],
  vc: ['VC', '暮光议会', /暮光议会|VC|Twilight Council/i],
  vr: ['VR', '机械台', /机械台|VR|Robotics Facility/i],
  vs: ['VS', '星门', /星门|飞机场|VS|Stargate/i],
  bf: ['锻炉', '锻炉 BF', /锻炉|BF|Forge/i],
  vt: ['VT', '圣堂档案馆', /圣堂(?:武士)?档案馆|VT|Templar Archives?/i],
  vb: ['VB', '机械支援站', /机械支援站|VB|Robotics Bay/i],
  vf: ['VF', '舰队航标', /舰队航标|VF|Fleet Beacon/i],
  dt: ['隐刀塔', '黑暗圣殿', /隐刀塔|黑暗圣殿|Dark Shrine/i],
} as const;

type Building = keyof typeof buildings;
type Objective = Building | { key: Building; supply: number } | { key: Building; targetSec: number }
  | { key: Building; alternative: Building };

// A condensed opening may give supply or a clock time for a later action.
// It must never inherit the start time of the entire opening.
const presetSteps: Record<string, Objective[]> = {
  'pvt-4': ['nat'], 'pvt-5': ['by'], 'pvt-8': ['vc'], 'pvt-9': ['vr'],
  'pvt-12': ['third'], 'pvt-13': ['bf'], 'pvt-15': ['vb'],
  'pvz-4': ['nat', 'by'], 'pvz-6': ['vs'], 'pvz-9': ['third'],
  'pvz-10': ['vr', 'vc', 'bf'], 'pvz-13': ['vt'],
  'pvp-5': ['by'], 'pvp-7': ['nat'], 'pvp-8': ['vr'], 'pvp-9': ['vc'],
  'pvp-12': ['third', 'bf'], 'pvp-13': [{ key: 'vt', alternative: 'vb' }],

  'pvt-p3g-4': ['nat', { key: 'by', supply: 20 }], 'pvt-p3g-6': ['vr'],
  'pvt-p3g-9': ['vc'], 'pvt-p3g-10': ['third'], 'pvt-p3g-11': ['bf'],
  'pvt-pg-4': ['by'], 'pvt-pg-7': ['nat'], 'pvt-pg-8': ['vc', 'vr'],
  'pvt-mn-1': [{ key: 'nat', supply: 19 }], 'pvt-mn-2': ['by'],
  'pvt-mn-3': ['vc'], 'pvt-mn-4': ['vr'], 'pvt-mn-6': ['third', 'bf'],
  'pvt-mn-7': ['vt'], 'pvt-mn-9': ['fourth'],
  'pvt-tm-1': [{ key: 'nat', supply: 19 }, { key: 'by', supply: 20 }],
  'pvt-tm-2': ['vs'], 'pvt-tm-4': ['third', 'vf'], 'pvt-tm-8': ['vc', 'fourth'],

  'pvz-oga-2': ['nat', 'by'], 'pvz-oga-3': ['vs'], 'pvz-oga-4': ['vc'],
  'pvz-oga-5': ['vr'], 'pvz-oga-9': ['third'],
  'pvz-dt-1': [{ key: 'nat', supply: 20 }, { key: 'by', supply: 20 }],
  'pvz-dt-2': ['vc'], 'pvz-dt-3': ['vr'], 'pvz-dt-4': ['dt'], 'pvz-dt-7': ['bf'],
  'pvz-bc-1': [{ key: 'nat', supply: 20 }, { key: 'by', supply: 20 }, { key: 'vs', supply: 23 }],
  'pvz-bc-2': [{ key: 'third', targetSec: 225 }], 'pvz-bc-3': ['vr', 'vc', 'bf'], 'pvz-bc-4': ['vb'],
  'pvz-150-1': [{ key: 'third', targetSec: 225 }], 'pvz-150-2': ['bf', 'vc', 'vr'], 'pvz-150-4': ['vt'],

  'pvp-pr-2': ['by'], 'pvp-pr-4': ['vr'],
  'pvp-3b-1': [{ key: 'nat', targetSec: 155 }], 'pvp-3b-2': ['vr', 'vc'],
  'pvp-3b-3': ['bf'], 'pvp-3b-4': ['third', 'vt'],
  'pvp-4g-6': ['by'],
  'pvt-8gc-3': ['nat', { key: 'by', supply: 21 }], 'pvt-8gc-5': ['vc'], 'pvt-8gc-6': ['vr'],

  'drill5-5': ['nat'], 'drill5-6': ['by'], 'drill5-7': [{ key: 'vc', alternative: 'vs' }],
  'drill5-8': ['vr'], 'drill5-10': ['third', 'bf'],
  'drill8-1': [{ key: 'nat', supply: 19 }, { key: 'by', supply: 20 }],
  'drill8-2': ['vc'], 'drill8-3': ['vr'], 'drill8-4': ['third', 'bf'],
  'drill8-5': ['vt'], 'drill8-8': ['fourth'],

  'pvt-ubf-2': ['nat', { key: 'by', supply: 20 }], 'pvt-ubf-3': ['vr'], 'pvt-ubf-4': ['vc'],
  'pvt-ubf-6': ['bf'], 'pvt-ubf-7': ['third'], 'pvt-ubf-8': ['vt'], 'pvt-ubf-10': ['fourth'],
  'pvz-sky-2': ['nat', 'by'], 'pvz-sky-3': ['vs'], 'pvz-sky-4': ['bf'],
  'pvz-sky-5': ['third', 'vf'], 'pvz-sky-8': ['fourth', 'vt'], 'pvz-sky-10': ['fifth'],
  'pvp-u4g-2': ['by'], 'pvp-u4g-7': ['nat', 'vr'],
  'pvp-3gvr-2': ['by'], 'pvp-3gvr-3': ['vr'],
};

const originalSteps = new Map(DEFAULT_PROTOSS_BUILDS.flatMap(build =>
  build.steps.map(step => [step.id, step] as const)
));
const presetUpgradeNames = new Set(DEFAULT_PROTOSS_BUILDS.flatMap(build =>
  build.keyUpgrades.map(item => item.name)
));
const buildingKeys = Object.keys(buildings) as Building[];

// Free-form builds: only explicit placement commands or standalone building titles.
// A scouting step can still contain a separate "+ 拍二矿" instruction.
function customObjectives(step: BuildStep): Objective[] {
  const result: Objective[] = [];
  for (const clause of (step.title || '').split(/[+，,。！!；;→]/)) {
    if (/侦查|观察|对手|对面|对方|敌方|敌人|是否|准备|暂不|不要|推迟|取消|人族|虫族/.test(clause)) continue;
    for (const key of buildingKeys) {
      const match = buildings[key][2].exec(clause);
      if (!match) continue;
      const before = clause.slice(0, match.index).trim();
      const after = clause.slice(match.index + match[0].length).trim();
      if (/^(?:口|斜坡|门口|附近|外围|气矿|堵口|完成|已|区域)/.test(after)) continue;
      const placement = /(?:拍下?|下|开|补|建造?|造|放|build|expand)\s*(?:自己|双|野|第?\s*\d+\s*座)?$/i.test(before);
      const standalone = step.category === 'build' && !before && /^(?:基地)?\s*(?:[（(].*?[）)])?$/.test(after);
      const supply = before.match(/^(\d{2,3})\s*(?:人口)?$/);
      if (!placement && !standalone && !supply) continue;
      const clock = before.match(/(\d+):([0-5]\d)/);
      if (clock) result.push({ key, targetSec: Number(clock[1]) * 60 + Number(clock[2]) });
      else if (supply) result.push({ key, supply: Number(supply[1]) });
      else result.push(key);
    }
  }
  return result;
}

export type CheckpointIconName = Building | 'depot' | 'factory' | 'starport' | 'hatch' | 'pool' | 'tech' | 'orbital' | 'stim' | 'speed' | 'lair' | 'warp' | 'blink' | 'charge' | 'storm' | 'lance' | 'glaives'
  | 'groundAttack' | 'groundArmor' | 'airAttack' | 'airArmor' | 'shields'
  | 'observer' | 'immortal' | 'prism' | 'mothership' | 'gateway' | 'minerals' | 'research';

export interface Checkpoint {
  id: string;
  name: string;
  label: string;
  icon: CheckpointIconName;
  secondary?: CheckpointIconName;
  targetSec: number | null;
  supply?: number;
}

export function buildingCheckpoints(build: BuildOrder): Checkpoint[] {
  const race = raceOf(build);
  if (race !== 'P') {
    const rules: [string, RegExp, CheckpointIconName][] = race === 'T'
      ? [['兵营',/下兵营/,'depot'], ['二矿',/二矿指挥中心/,'orbital'], ['重工厂',/重工厂/,'factory'],
         ['星港',/星港开工/,'starport'], ['三矿',/^(?:增至 3 兵营，补|开)?三矿/,'orbital'],
         ['工程站',/工程站/,'depot'], ['军械库',/军械库/,'factory']]
      : [['二矿',/二矿孵化场/,'hatch'], ['分裂池',/分裂池/,'pool'], ['三矿',/^(?:(?:下|开)|确认安全后拍)?三矿(?:、|，|孵化场|$)/,'hatch'],
         ['蟑螂巢',/蟑螂巢/,'tech'], ['毒爆巢',/毒爆巢/,'pool'], ['进化腔',/进化腔/,'lair'],
         ['飞龙塔',/飞龙塔/,'tech'], ['刺蛇巢',/刺蛇巢/,'tech'], ['虫洞',/虫洞网络/,'pool'], ['四矿',/^(?:开)?四矿/,'hatch']];
    const steps = [...build.steps].sort((a,b) => a.timeSec - b.timeSec);
    return rules.flatMap(([label, pattern, icon]) => {
      const step = steps.find(s => !['scout','timing'].includes(s.category) && pattern.test(s.title.split(' · ')[0]));
      return step ? [{id:'bldg-'+build.id+'-'+label, name:label, label, icon, targetSec:step.timeSec}] : [];
    }).sort((a,b) => a.targetSec - b.targetSec);
  }
  const found = new Map<Building, Checkpoint>();
  for (const step of [...build.steps].sort((a, b) => a.timeSec - b.timeSec)) {
    const original = originalSteps.get(step.id);
    const objectives = original && step.title === original.title && step.detail === original.detail
      ? presetSteps[step.id] ?? [] : customObjectives(step);
    for (const objective of objectives) {
      const item = typeof objective === 'string' ? { key: objective } : objective;
      const key = item.key;
      const secondary = 'alternative' in item ? item.alternative : undefined;
      const supply = 'supply' in item ? item.supply : undefined;
      const targetSec = 'targetSec' in item ? item.targetSec : supply ? null : step.timeSec;
      const prior = found.get(key);
      if (prior && (prior.targetSec === null || targetSec === null || prior.targetSec <= targetSec)) continue;
      const [label, name] = buildings[key];
      found.set(key, {
        id: `bldg-${build.id}-${key}`, icon: key, secondary, targetSec, supply,
        label: secondary ? label + '/' + buildings[secondary][0] : label,
        name: secondary ? name + ' 或 ' + buildings[secondary][1] : name,
      });
    }
  }
  return [...found.values()];
}

type Visual = Pick<Checkpoint, 'icon' | 'label' | 'secondary'>;

export function upgradeVisual(name: string): Visual {
  const text = (name || '').replace(/\s+/g, '');
  if (/星轨/.test(text)) return { icon: 'orbital', label: name };
  if (/兴奋剂/.test(text)) return { icon: 'stim', label: name };
  if (/战斗盾牌/.test(text)) return { icon: 'shields', label: name };
  if (/提速狗|蟑螂提速|毒爆提速/.test(text)) return { icon: 'speed', label: name };
  if (/二本虫穴|三本主巢/.test(text)) return { icon: 'lair', label: name };
  if (/刺蛇射程/.test(text)) return { icon: 'lance', label: name };
  if (/女妖隐形/.test(text)) return { icon: 'starport', label: name };
  if (/折跃门|warpgate|^WG$/i.test(text)) return { icon: 'warp', label: '折跃门' };
  if (/闪烁|闪追|blink/i.test(text)) {
    return /冲锋|charge/i.test(text) ? { icon: 'blink', secondary: 'charge', label: '闪烁/冲锋' }
      : { icon: 'blink', label: '闪烁' };
  }
  if (/冲锋|提速叉|charge/i.test(text)) return { icon: 'charge', label: '冲锋' };
  if (/灵能风暴|闪电|storm/i.test(text)) return { icon: 'storm', label: '灵能风暴' };
  if (/巨像射程|热能射线|thermallance/i.test(text)) return { icon: 'lance', label: '巨像射程' };
  if (/共振战刃|使徒攻速|glaives/i.test(text)) return { icon: 'glaives', label: '共振战刃' };
  if (/妈妈船|母舰|mothership/i.test(text)) return { icon: 'mothership', label: '母舰' };
  if (/不朽|immortal/i.test(text)) return { icon: 'immortal', label: /双|2x/i.test(text) ? '双不朽' : '不朽者' };
  if (/棱镜|prism/i.test(text)) {
    if (/OB|侦测器/i.test(text)) return { icon: 'prism', secondary: 'observer', label: '棱镜+OB' };
    if (/BG/i.test(text)) {
      const count = text.match(/(\d+)座?BG/i)?.[1] ?? '';
      return { icon: 'gateway', secondary: 'prism', label: count + 'BG+棱镜' };
    }
    return { icon: 'prism', label: '折跃棱镜' };
  }
  if (/\bOB\b|侦测器|observer/i.test(name)) return { icon: 'observer', label: 'OB 反隐' };
  if (/撤空采气|回采晶体矿/.test(text)) return { icon: 'minerals', label: '撤气采矿' };
  if (/BG|传送门|gateway/i.test(text)) {
    const count = text.match(/(\d+)座?BG/i)?.[1];
    return { icon: 'gateway', label: /野/.test(text) ? '野 BG' : count ? count + ' 座 BG' : name };
  }
  if (/护盾|等离子盾|shields/i.test(text)) return { icon: 'shields', label: name };
  const attack = /攻|weapon|attack/i.test(text);
  const armor = /防|护甲|armor/i.test(text);
  if (attack || armor) {
    const air = /空军|空中|飞龙|air/i.test(text);
    const level = text.match(/\+([123])/)?.[1];
    return {
      icon: attack ? (air ? 'airAttack' : 'groundAttack') : (air ? 'airArmor' : 'groundArmor'),
      secondary: attack && armor ? (air ? 'airArmor' : 'groundArmor') : undefined,
      label: (air ? '空军' : '地面') + (attack ? '攻' : '') + (armor ? '防' : '') + (level ? '+' + level : ''),
    };
  }
  const key = buildingKeys.find(k => buildings[k][2].test(name));
  if (key) return { icon: key, label: buildings[key][0] };
  return { icon: 'research', label: name };
}

export function upgradeCheckpoint(item: KeyUpgradeItem): Checkpoint {
  const visual = upgradeVisual(item.name);
  return {
    ...visual, id: item.id, name: item.name, targetSec: item.targetSec,
    // Keep the user's wording for edited or imported milestones.
    label: presetUpgradeNames.has(item.name) ? visual.label : item.name,
  };
}

export function checkpointStatus(
  item: Checkpoint, now: number, done: boolean, grace: number
): 'pending' | 'due' | 'done' | 'overdue' {
  if (done) return 'done';
  if (item.targetSec === null) return 'pending';
  if (now > item.targetSec + grace) return 'overdue';
  return now >= item.targetSec - 10 ? 'due' : 'pending';
}
