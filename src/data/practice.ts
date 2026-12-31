import type { BuildOrder, PracticeTarget } from '../types/coach';
import { RACES, raceOf } from './races.ts';

export type TargetRow = [seconds: number, workers: number, bases: number, production: number,
  armySupply: number, buildings: string, army: string];

export function targets(rows: TargetRow[]): PracticeTarget[] {
  return rows.map(([timeSec, workers, bases, production, armySupply, buildings, army]) => ({
    timeSec, workers, bases, production, armySupply, buildings, army,
  }));
}

// Practice goals at game-clock times, assuming no losses. Count buildings from placement.
// Attack builds deliberately stop workers earlier than economic builds.
const opening: TargetRow[] = [
  [60, 17, 1, 1, 0, '1 气，首个水晶', '先补农民'],
  [120, 22, 2, 1, 0, 'BY、双气、2 水晶', '预留首个使徒人口'],
];
const protoss: Record<string, TargetRow[]> = {
  'drill-macro-5min-2base': [
    ...opening,
    [150, 26, 2, 1, 2, 'VC 或 VS，折跃门在研', '1 使徒或追猎'],
    [180, 30, 2, 3, 2, '1 VR，补齐第 2、3 座 BG', '首兵守口，确认对手二矿'],
    [210, 35, 2, 3, 4, '护盾电池，准备科技升级', '2 个门兵，准备出 OB'],
    [240, 40, 3, 3, 6, '下三矿和 BF', '3 个门兵，OB 探路'],
    [270, 44, 3, 4, 10, '第 4 座 BG，补二矿气', '5 个门兵或等量混编'],
    [300, 50, 3, 5, 20, '5 BG、1 VR，余矿 < 300', '8 门兵 + 1 不朽，48 农及格'],
  ],
  'drill-macro-8min-150supply': [
    ...opening,
    [150, 26, 2, 3, 2, 'VC、3 BG，折跃门在研', '1 使徒或追猎'],
    [180, 30, 2, 3, 4, '补水晶，准备下 VR', '2 个门兵控图'],
    [210, 35, 2, 3, 6, 'VR、冲锋在研', '3 个门兵，留气出 OB'],
    [240, 40, 3, 4, 8, '三矿、双 BF、4 气', '4 个门兵，OB 侦查'],
    [270, 45, 3, 5, 12, '第 5 座 BG，预留双升资源', '4 门兵 + 1 不朽'],
    [300, 50, 3, 6, 18, 'VT、双 VR、攻防在研', '7 门兵 + 1 不朽'],
    [320, 54, 3, 10, 20, '补至 10 BG，准备双拍水晶', '8 门兵 + 1 不朽'],
    [360, 64, 3, 10, 32, '6 气，双 VR 同时生产', '2 不朽 + 白球 + 10 门兵'],
    [390, 66, 3, 10, 46, '兵营分组，预留 20 人口', '3 不朽 + 2 白球，补冲锋叉'],
    [420, 66, 4, 10, 64, '拍四矿，衔接二攻二防', '棱镜跟队，3 不朽 + 3 白球'],
    [450, 66, 4, 10, 76, '10 BG 同步折跃，防卡人口', '4 不朽 + 4 白球，补冲锋叉'],
    [480, 66, 4, 10, 89, '双 VR、余矿 < 400', '155 总人口，主力集结'],
  ],
  'pvt-blink-colossus': [
    [120,22,2,1,0,'BY、双气','准备首兵'], [180,30,2,1,4,'VC，准备下 VR','2 个门兵'],
    [240,40,3,3,10,'VR、两矿电池','4 追猎 + OB，防空投'],
    [300,50,3,3,20,'BF、一攻或一防','闪追控图，OB 留家'],
    [360,60,3,6,32,'VB、6 BG','巨像在产，追猎保护后排'],
  ],
  'pvz-oracle-cia': [
    [120,22,2,1,0,'BY 封口','预留使徒位置'], [210,35,2,1,5,'1 VS','使徒守口，先知侦查'],
    [270,45,3,1,10,'VR、VC、BF','2 先知 + 2 使徒'],
    [330,56,3,8,24,'VT，补齐 8 BG','不朽 + 冲锋叉，准备合球'],
    [450,66,3,8,68,'VR 不停产','3 不朽 + 3 白球，冲锋叉包夹'],
  ],
  'pvp-2gate-robo-blink': [
    [120,21,1,2,0,'双气、BY','准备双追猎'], [180,27,2,2,4,'VR、二矿电池','2 追猎守口'],
    [240,35,2,3,12,'VC、3 BG','OB 反隐，追猎守坡'],
    [300,43,3,5,24,'BF，5–6 BG','不朽 + 追猎防反打'], [390,58,3,6,44,'VT 或 VB','白球或自爆球跟队'],
  ],
  'pvt-3gate-prism-pressure': [
    [150,26,2,1,2,'VR 开工','使徒防死神'],[210,35,2,3,8,'3 BG、1 VR','棱镜 + 3 门兵'],
    [245,40,3,3,14,'下三矿，VC 在建','棱镜首轮折跃'],[330,55,3,6,30,'BF、6 BG','闪追接应棱镜'],
  ],
  'pvt-proxy-gate-stalker': [
    [90,19,1,2,0,'双野 BG、BY','藏好前线水晶'],[145,23,2,2,4,'拍二矿','首轮 2 追猎前压'],
    [185,27,2,2,8,'VC、VR','4 追猎拉扯'],[240,35,2,2,14,'闪烁在研','OB 探路，追猎撤回'],
  ],
  'pvt-chargelot-archon-storm': [
    [180,30,2,3,4,'VC、VR','2 门兵 + OB 在产'],[240,40,3,3,12,'双 BF','冲锋叉掩护不朽'],
    [300,50,3,8,24,'VT、8 BG','不朽 + 首个白球'],[420,66,4,8,60,'双升不断','白球前排，高阶圣堂留能量'],
  ],
  'pvt-tempest-mothership': [
    [180,30,2,1,4,'1 VS','追猎防空'],[240,40,3,1,8,'舰队航标','先知提供视野'],
    [300,50,3,3,16,'双 VS、3 BG','母舰与风暴战舰在产'],[360,60,3,3,30,'空军一攻','风暴战舰远程消耗，地面护航'],
  ],
  'pvz-oracle-glaive-adepts': [
    [180,30,2,1,4,'VS 封口','2 使徒'],[240,38,2,6,10,'VC、VR、6 BG','先知 + 使徒，棱镜在产'],
    [295,40,2,7,26,'共振战刃完成','棱镜 + 先知 + 10 使徒'],[345,42,3,7,32,'未打穿就补三矿','接不朽，保存使徒'],
  ],
  'pvz-dt-archon-timing': [
    [180,29,2,1,4,'VC、VR','2 使徒守口'],[225,36,2,3,6,'隐刀塔、3 BG','棱镜起飞'],
    [265,42,2,3,12,'准备补 BG','3–4 隐刀进矿区'],[340,44,2,8,36,'8 BG、BF','双白球 + 冲锋叉'],
  ],
  'pvz-blink-colossus-timing': [
    [190,32,2,1,5,'VS','先知控图'],[240,40,3,1,8,'VR、VC、BF','先知 + 使徒'],
    [330,54,3,7,24,'VB、7 BG','闪追，首台巨像在产'],[425,60,3,8,60,'8 BG、巨像射程','3 巨像 + 追猎 + 哨兵'],
  ],
  'pvz-730-150-allin': [
    [180,30,2,1,4,'VS','使徒守口'],[240,40,3,3,8,'双 BF、VR、VC','先知控图'],
    [300,52,3,6,18,'双 VR、6 BG','冲锋叉 + 不朽'],[335,66,3,10,24,'VT，补至 10–12 BG','停农，合白球'],
    [450,66,3,12,84,'准备二攻','4 不朽 + 4 白球 + 棱镜，补冲锋叉'],
  ],
  'pvp-proxy-robo-allin': [
    [120,20,1,2,0,'双 BG、BY','双追猎在产'],[165,22,1,3,4,'野 VR、3 BG','双追猎前压'],
    [222,22,1,3,12,'前线电池','1 不朽 + 4 追猎'],[255,22,1,3,20,'棱镜接兵','棱镜 + 不朽强攻'],
  ],
  'pvp-3base-timing-punch': [
    [180,27,2,2,4,'VR、VC','双追猎'],[240,35,2,3,12,'BF、3 BG','OB 反隐 + 不朽'],
    [300,45,3,4,22,'VT、双 VR','不朽 + 冲锋叉'],[345,60,3,8,34,'8 BG，停农','棱镜 + 首批白球'],
    [405,60,3,8,60,'一攻就绪','4 不朽 + 4 白球，冲锋叉跟进'],
  ],
  'pvp-4gate-proxy-wall': [
    [82,19,1,2,0,'双 BG、BY、单气','19–20 农停产'],[135,20,1,4,2,'家里 3 BG + 野 BG','首兵守坡'],
    [190,20,1,4,10,'折跃门、野水晶','前线首刷 4 兵'],[215,20,1,4,18,'4 BG 转好','第二轮补追猎与狂热者'],
  ],
  'pvt-8gate-prism-chargelot-allin': [
    [150,26,2,1,2,'VC、双气','使徒守口'],[195,32,2,4,4,'VR、冲锋，停农撤气','使徒 + 追猎'],
    [240,32,2,8,8,'8 BG，补水晶','棱镜就位'],[290,32,2,8,24,'双矿纯采晶体','首轮 8 冲锋叉'],
    [332,32,2,8,54,'8 BG 连续折跃','三轮集结，保住棱镜'],
  ],
  'pvt-universal-bf-chargelot-macro': [
    [180,30,2,3,4,'VR、VC','2 门兵'],[245,40,3,3,12,'双 BF','OB + 不朽'],
    [300,50,3,8,24,'VT、8 BG','冲锋叉 + 不朽'],[390,66,3,8,52,'一攻一防','白球前排，圣堂留能量'],
    [510,74,4,12,104,'12 BG，持续双升','不朽 + 冲锋叉 + 白球 + 闪电'],
  ],
  'pvz-universal-2vs-skytoss-turtle': [
    [185,30,2,1,4,'VS、BF','使徒与先知'],[225,37,3,1,8,'双 VS、VF','先知控图'],
    [300,48,3,1,14,'双 BY、6 气','航母在产，先知守家'],[365,60,4,1,30,'VT、炮台和电池','2 航母 + 地面防守'],
    [425,68,4,1,50,'3 VS','母舰在产，航母集结'],[510,76,5,1,90,'补五矿','航母 + 母舰 + 高阶圣堂'],
  ],
  'pvp-universal-4gate-stalker': [
    [90,20,1,2,0,'双 BG、BY','双气采满'],[145,22,1,4,4,'4 BG，停农','2 追猎'],
    [195,22,1,4,16,'前线水晶','8 追猎集中压制'],[230,22,2,4,22,'转型时补二矿、VR','追猎控图'],
  ],
  'pvp-universal-1base-3gate-robo': [
    [90,20,1,2,0,'BY、双气','准备停在 22 农'],[155,22,1,3,4,'3 BG、VR','双追猎守口'],
    [210,22,1,3,12,'电池护坡','不朽出厂，第二个在产'],[260,22,1,3,22,'VR 连续生产','双不朽 + 棱镜 + OB，追猎跟队'],
  ],
};

export function protossTargets(id: string) {
  return targets(protoss[id]);
}

export function practiceKey(build: BuildOrder, target: PracticeTarget) {
  return `practice-${build.id}-${target.timeSec}`;
}

export function currentTarget(rows: PracticeTarget[], now: number) {
  // Hold a just-reached goal briefly, then show the next target. Keep the last goal visible.
  return rows.find(row => row.timeSec >= now - 15) ?? rows.at(-1);
}

export function describeTarget(build: BuildOrder, row: PracticeTarget) {
  const race = RACES[raceOf(build)];
  return `${row.workers} ${race.worker}，${row.bases} ${race.base}，${row.production} ${race.production}，军队 ${row.armySupply} 人口`;
}
