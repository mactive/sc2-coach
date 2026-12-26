export interface PatchHighlight {
  tag: string;
  title: string;
  detail: string;
  impact: string;
}

export interface TimelineBenchmarkRow {
  time: string;
  bases: string;
  probes: string;
  armySupply: string;
  production: string;
  upgrades: string;
  focus: string;
}

export interface MatchupMacroBenchmark {
  matchup: 'PvT' | 'PvZ' | 'PvP';
  title: string;
  summary: string;
  expansions: {
    natural: string;
    third: string;
    fourth: string;
    fifthNote: string;
  };
  workerTargets: {
    min4: string;
    min5: string;
    min6: string;
    lateGame: string;
  };
  upgradePriority: string;
  timeline: TimelineBenchmarkRow[];
  commonMistakes: string[];
}

export interface UnitCounterEntry {
  race: 'Terran' | 'Zerg' | 'Protoss';
  unit: string;
  en: string;
  role: string;
  hardCounters: string[];
  softCounters: string[];
  avoid: string[];
  tip: string;
}

export interface BuildingTraitEntry {
  race: 'Terran' | 'Zerg' | 'Protoss';
  name: string;
  en: string;
  mechanic: string;
  scoutTell: string;
  protossAction: string;
}

export const PATCH_2026_NOTES: PatchHighlight[] = [
  {
    tag: '5.0.14 / 5.0.15 核心机制',
    title: '基地技能：能量充能 (Energy Recharge) 全面取代电池过载',
    detail:
      '旧版护盾电池过载已移除；基地新增「能量充能」(45秒CD、范围12、瞬间回复目标单位或建筑50点能量，取代原电池硬抗机制)。',
    impact:
      '实战影响：前期不能再靠单电池过载硬顶一波，必须提前做好站位/多补电池或提前刷兵；进攻与侦查端质变——先知吃充能可连续开炮/挂天启，哨兵秒放幻象侦查，闪电刷出瞬间吃充能可「秒放灵能风暴」！',
  },
  {
    tag: '后期质变',
    title: '妈妈船 (Mothership) 免疫飞蛇拉拽 + 群体分裂普攻',
    detail:
      '妈妈船造价 400/400、8人口，彻底免疫虫族飞蛇的「绑架/拉拽」(Abduct)，且改为多目标分裂火力（5.0.15 移速回调至 2.25）。',
    impact:
      '实战影响：PvZ 与 PvT 后期黄金舰队/破机械化体系的绝对核心，不再一见面就被飞蛇白白拉死，配合风暴/航母与时间扭曲统治力极强。',
  },
  {
    tag: '空军优化',
    title: '风暴战舰 (Tempest) 降至 4 人口',
    detail:
      '风暴战舰人口占用从 5 降至 4（对空射程微调至 13，对地建筑/巨型单位威慑依旧顶尖）。',
    impact:
      '实战影响：破人族龟壳机械化、点杀解放者/大和、以及打虫族大龙时更容易批量成型，不卡总人口上限。',
  },
  {
    tag: '对手机制',
    title: '人族飓风 (Cyclone) 回归高爆发锁定型 + 电池满能范围 12',
    detail:
      '人族飓风已回调为旧版高伤害锁定型；神族在基地 12 格范围内新造的护盾电池自带满能量（与能量充能施法距离一致）。',
    impact:
      '实战影响：侦查到人族重工挂科技实验室出飓风时，追猎别落单白给，需靠闪烁拉断锁定或用冲锋叉/不朽压制。',
  },
];

export const MACRO_BENCHMARKS: MatchupMacroBenchmark[] = [
  {
    matchup: 'PvT',
    title: 'PvT 2026 主流运营标准（单BG速二矿 → 闪追/冲锋 → 巨像闪电）',
    summary:
      'PvT 是最吃开矿节奏与多线防空投的对局。失去电池过载后，前期防死神/地雷/两船兵更依赖「OB提前就位 + 闪烁追猎分兵拦截 + 基地能量充能给先知/闪电」。',
    expansions: {
      natural: '1:22 – 1:30（19 人口标准拍二矿；防野兵营则延后至 2:10+）',
      third: '4:00 – 4:45（稳健闪追/电池 4:15~4:45；贪经济 4:00；防单矿坦克一波延至 5:15）',
      fourth: '7:00 – 8:00（防住两船兵反推后立刻扩张，补足 8 气矿转巨像+闪电）',
      fifthNote: '9:30+ 随主矿采干滚动开五矿，同时大量拍水晶与折跃门防换家。',
    },
    workerTargets: {
      min4: '38 – 42 农民（主矿满采 + 二矿近满）',
      min5: '48 – 54 农民（两矿全满 + 开始向三矿转农）',
      min6: '60 – 66 农民（三矿采矿迅速饱和）',
      lateGame: '75 – 82 农民（四矿满采，后期极度富裕可适当送农留 125+ 兵力人口）',
    },
    upgradePriority:
      '单/双 BF 4:15–4:45 落下：优先【+1护甲】（大幅降低枪兵单发伤害）或双BF齐升【+1/+1】；核心科技顺序：折跃门(2:12) → 闪烁/冲锋(3:20) → 巨像射程(6:00) / 闪电(5:30)。',
    timeline: [
      {
        time: '03:00',
        bases: '2 矿运行',
        probes: '30 – 32',
        armySupply: '4 – 8（1使徒 + 2~3追猎）',
        production: '1~3 BG + VC/VR/VS 其一',
        upgrades: '折跃门研究中（即将完成）',
        focus: '防死神/火车，确认人族二矿和机场/重工科技',
      },
      {
        time: '04:00',
        bases: '2 矿满 / 拍 3 矿',
        probes: '38 – 42',
        armySupply: '12 – 18（4~6追猎 + OB/先知）',
        production: '3 BG + VR + VC + 护盾电池',
        upgrades: '闪烁/冲锋研究过半；准备拍 BF',
        focus: '最高警戒地雷空投、隐形女妖与解放者架矿区！',
      },
      {
        time: '05:00',
        bases: '3 矿建造/成型',
        probes: '48 – 54',
        armySupply: '32 – 42（闪烁追猎成型）',
        production: '4~6 BG + VR + BF',
        upgrades: '+1护甲/攻击已点；闪烁完成',
        focus: '迎接人族 5:00 两船兵兴奋剂出门，半路拉扯消耗',
      },
      {
        time: '06:00',
        bases: '3 矿饱和',
        probes: '60 – 66',
        armySupply: '52 – 68（总人口 115–130）',
        production: '6~8 BG + VB(巨像) / VT(闪电)',
        upgrades: '+1/+1 将成；点巨像射程或灵能风暴',
        focus: '防坦克生化推进，补齐6气矿准备成型 AOE 兵种',
      },
      {
        time: '07:30',
        bases: '拍下 4 矿',
        probes: '72 – 78',
        armySupply: '85 – 105（总人口 160–180）',
        production: '9~12 BG + VR + 双BF',
        upgrades: '+2/+2 研究中；冲锋+闪烁双全',
        focus: '多线防空投（每矿留电池+炮台），棱镜绕后刷叉子',
      },
      {
        time: '09:30+',
        bases: '4~5 矿运转',
        probes: '75 – 80',
        armySupply: '115 – 125（满200人口）',
        production: '12~14 BG + 巨像/闪电/自爆球/风暴',
        upgrades: '冲向 +3/+3，补护盾与能量充能秒放闪电',
        focus: '用 OB 盯紧鬼兵 EMP 站位，分摊闪电、切忌扎堆吃 EMP',
      },
    ],
    commonMistakes: [
      '4:00 忘记造 OB 反隐和主副矿分兵，被一颗寡妇雷炸飞 10 个农民直接崩盘。',
      '防住 5:00 第一波两船兵后太兴奋直接冲去送光追猎，忘记回家拍四矿和下巨像/闪电。',
      '8 分钟后不补 BG（还停在 4~5 座 BG），晶体矿浮到 1500+ 刷不出冲锋叉肉盾。',
    ],
  },
  {
    matchup: 'PvZ',
    title: 'PvZ 2026 主流运营标准（二矿堵口先知三开 → CIA / 闪追巨像 / 黄金舰队）',
    summary:
      '2026 年能量充能机制极大强化了 PvZ 先知开局！先知吃基地充能后拥有近乎无限的控图、清菌毯、天启视野与反制狗毒爆/蟑螂能力，让神族能以 3:45–4:15 的极快节奏稳开三矿。',
    expansions: {
      natural: '1:24 – 1:32（20 人口二矿，必须完成斜坡建筑学堵口留 1 格门！）',
      third: '3:45 – 4:30（先知控场标准 3:45~4:15；若侦查到虫族暴狗/早蟑螂延后至 4:45）',
      fourth: '7:00 – 8:00（三矿满采后开四矿抢 8 气，准备闪电/巨像或转航母妈妈船）',
      fifthNote: '9:30+ 配合炮台+电池建立防线开五矿，进入后期黄金舰队+闪电决战。',
    },
    workerTargets: {
      min4: '38 – 42 农民（不断补农 + 门口使徒按 H 原地站稳）',
      min5: '48 – 54 农民（先知看清虫族三矿农民数：若虫族停农则我也立刻停农防一波！）',
      min6: '62 – 68 农民（三矿迅速满采；若打 7:30 一波则在 5:35 精确停在 66 农）',
      lateGame: '75 – 84 农民（转黄金舰队需极高矿气支撑，四五矿气矿全满）',
    },
    upgradePriority:
      '【+1地面攻击】绝对最优先（+1攻狂热者 2 刀秒一条提速狗，质变！），4:30 下 BF 4:50 点起 → 6:45 接 +2攻 → 9:00 接 +3攻；转黄金舰队时双 BY 优先升【空军攻防】。',
    timeline: [
      {
        time: '03:00',
        bases: '2 矿堵口',
        probes: '30 – 33',
        armySupply: '4 – 8（2使徒 + 第1架先知出厂）',
        production: '1 BG + VS（飞机场）',
        upgrades: '折跃门即将完成',
        focus: '使徒按 H 堵死二矿口！先知给能量充能直扑虫族矿区与侦查科技',
      },
      {
        time: '04:00',
        bases: '拍下 3 矿',
        probes: '38 – 43',
        armySupply: '12 – 18（2先知 + 使徒/追猎）',
        production: '2~3 BG + VS + 下 VR/VC/BF',
        upgrades: '准备点冲锋/闪烁与 +1 攻击',
        focus: '先知清菌毯 + 检查虫族三矿是否下蟑螂巢/毒爆巢',
      },
      {
        time: '05:00',
        bases: '3 矿运转',
        probes: '48 – 55',
        armySupply: '30 – 42（不朽者+先知+哨兵/使徒）',
        production: '4~6 BG + VR + VC + BF',
        upgrades: '+1攻击 + 冲锋/闪烁研究中',
        focus: '关键节点：先知数虫族三矿农民！防 4:45–5:15 蟑螂火蟑螂一波',
      },
      {
        time: '06:00',
        bases: '3 矿满采',
        probes: '62 – 68',
        armySupply: '58 – 72（总人口 125–140）',
        production: '8 BG + VR(双VR或VB) + VT(白球)',
        upgrades: '+1攻与冲锋完成；准备下四矿或准备 7:30 一波',
        focus: '防飞龙换家/刺蛇压制，折跃棱镜出厂准备控图与压制',
      },
      {
        time: '07:30',
        bases: '拍 4 矿（或 150 人口一波）',
        probes: '66（一波）/ 75（运营）',
        armySupply: '85 – 100（总人口 150–175）',
        production: '10~12 BG + 双VR / 闪电 / 转双VS',
        upgrades: '+2攻研究中；灵能风暴完成',
        focus: '正面 CIA / 闪追巨像强压虫族四矿，或稳步转航母妈妈船',
      },
      {
        time: '10:00+',
        bases: '4~5 矿炮台电池阵',
        probes: '75 – 80',
        armySupply: '120（满 200 人口）',
        production: '3 VS(航母/风暴/先知) + 妈妈船 + 闪电白球',
        upgrades: '地面+3攻 / 空军+2+3攻防；妈妈船免疫飞蛇拉拽！',
        focus: '先知挂天启防潜伏者，高阶圣堂反馈飞蛇+风暴洗腐化，绝不脱节',
      },
    ],
    commonMistakes: [
      '二矿门口的堵口单位忘记按 H（原地警戒）或 F2 全选拉走了，直接被 12 条小狗钻进家团灭农民！',
      '先知只顾着杀农民被女王点死，导致 4:45 变成瞎子，完全不知道虫族停农爆蟑螂一波。',
      '中期忘记下锻炉升 +1 攻击，导致 0 攻冲锋叉砍小狗需要 3 刀，正面团战瞬间蒸发。',
    ],
  },
  {
    matchup: 'PvP',
    title: 'PvP 2026 主流运营标准（双BG双气安全双开 → VR反隐 → 闪烁不朽白球自爆球）',
    summary:
      'PvP 容错最低、前期隐刀/野VR/先知/4BG 变招最多。2026 年标准必须依靠「双BG双气开局 + 哨兵能量充能秒放幻象凤凰全图侦查 + 4:00前必有OB」，看清对手一切动向再拍三矿！',
    expansions: {
      natural: '2:25 – 2:45（确认非单矿野BG/光炮后拍二矿，二矿必第一时间配护盾电池！）',
      third: '4:30 – 5:30（运营优势/打三矿一拳 4:30~4:50；稳健防守局 5:15~5:45）',
      fourth: '8:00 – 9:30（中后期自爆球/白球拉锯战时再开，防棱镜隐刀偷矿）',
      fifthNote: '内战常在 3 矿半决胜负；拖入后期则比拼四矿经济与风暴/航母转空。',
    },
    workerTargets: {
      min4: '32 – 36 农民（优先保证不断兵、不死于隐刀与棱镜一波）',
      min5: '44 – 50 农民（两矿满采 + 准备开三矿）',
      min6: '54 – 62 农民（三矿补农中）',
      lateGame: '68 – 75 农民（内战人口极其紧张，通常不必超过 75 农）',
    },
    upgradePriority:
      '内战前期兵力 > 攻防，BF 通常在 4:30–5:30 拍下：优先【+1地面攻击】（提升白球、不朽与狂热者换血效率）→ 7:00 接 +2攻；白球成群后后期可补【护盾升级】。',
    timeline: [
      {
        time: '02:30',
        bases: '拍下 2 矿 + 电池',
        probes: '22 – 24',
        armySupply: '8 – 10（追猎/使徒 + 哨兵）',
        production: '2 BG + 拍 VR 或 VS 或 VC',
        upgrades: '折跃门研究中',
        focus: '哨兵吃「能量充能」立刻放幻象凤凰飞对面主矿，100% 看清对手科技！',
      },
      {
        time: '04:00',
        bases: '2 矿运转',
        probes: '32 – 36',
        armySupply: '22 – 28（追猎 + 不朽 + 第1个OB）',
        production: '3 BG + VR + VC',
        upgrades: '闪烁或冲锋研究中',
        focus: '最高警戒 3:55–4:25 隐刀切矿 & 3:45 野VR不朽压制！',
      },
      {
        time: '05:00',
        bases: '拍下 3 矿',
        probes: '44 – 50',
        armySupply: '38 – 48（闪烁追猎 + 2不朽 + 棱镜）',
        production: '5~6 BG + VR(或双VR) + BF',
        upgrades: '闪烁/冲锋完成；+1攻击点起',
        focus: '三矿必配电池；用 OB 监控对手是走白球冲锋叉还是自爆球',
      },
      {
        time: '06:30',
        bases: '3 矿饱和',
        probes: '58 – 64',
        armySupply: '65 – 80（总人口 125–145）',
        production: '8~10 BG + 双VR(不朽/自爆球) + VT(白球)',
        upgrades: '+1攻完成；准备点 +2攻',
        focus: '6:45 经典三矿 Timing 决战窗口，注意散兵躲自爆球！',
      },
      {
        time: '08:30+',
        bases: '4 矿扩张',
        probes: '68 – 74',
        armySupply: '105 – 125（逼近满人口）',
        production: '10~12 BG + 双VR自爆球/不朽 + 航母/风暴转空',
        upgrades: '+2攻完成冲+3攻，后期补空军攻防/护盾',
        focus: '拉锯战中谁先在隐蔽处转出 2~3 VS 航母/风暴或炸出关键自爆球谁赢',
      },
    ],
    commonMistakes: [
      '2:30 拍了二矿却忘记第一时间在二矿放护盾电池，被对手4个追猎+使徒直接平推。',
      '4:00 没出 OB 也没造炮台，隐刀一刀一个农民瞬间 GG。',
      '中盘部队扎成一团走狭窄路口，被对手两颗自爆球直接炸飞 40 人口主力。',
    ],
  },
];

export const UNIT_COUNTERS: UnitCounterEntry[] = [
  // ==================== VS TERRAN ====================
  {
    race: 'Terran',
    unit: '陆战队员 (枪兵)',
    en: 'Marine',
    role: '人族生化主力 · 轻甲高射速',
    hardCounters: ['巨像 (Colossus)', '高阶圣堂闪电 (Storm)', '自爆球 (Disruptor)'],
    softCounters: ['冲锋狂热者 (Chargelot)', '护盾+1/+2 执政官 (Archon)'],
    avoid: ['无闪烁追猎硬拼', '虚空辉光舰', '无AOE纯不朽'],
    tip: '枪兵最怕 AOE 与高护甲！优先升 +1/+2 护甲，巨像射程或灵能风暴成型后枪兵瞬间融化。',
  },
  {
    race: 'Terran',
    unit: '掠夺者 (光头)',
    en: 'Marauder',
    role: '重甲反重甲核心 · 震荡弹减速',
    hardCounters: ['冲锋狂热者 (Chargelot)', '不朽者 (Immortal)', '虚空辉光舰'],
    softCounters: ['执政官 (Archon)', '灵能风暴 (Storm)'],
    avoid: ['纯追猎者正面硬A（被光头完美克制）', '单巨像无肉盾'],
    tip: '光头对重甲（追猎/巨像）伤害翻倍，但打轻甲冲锋叉非常慢！冲锋叉贴脸+不朽后排点杀光头是标准解法。',
  },
  {
    race: 'Terran',
    unit: '死神 (Reaper)',
    en: 'Reaper',
    role: '前期跳崖骚扰与侦查',
    hardCounters: ['使徒 (Adept)', '追猎者 (Stalker)'],
    softCounters: ['护盾电池保护农民'],
    avoid: ['慢速无冲锋狂热者追着跑'],
    tip: '第一个使徒或追猎出来就能轻松驱赶死神，矿区边缘别留残血农民被单杀。',
  },
  {
    race: 'Terran',
    unit: '幽灵特工 (鬼兵)',
    en: 'Ghost',
    role: '后期神族克星 · EMP 削蓝削盾',
    hardCounters: ['自爆球 (Disruptor)', '巨像 (Colossus)', '棱镜藏闪电 (HT in Prism)'],
    softCounters: ['冲锋狂热者多角度包夹', '高阶圣堂反馈 (Feedback)'],
    avoid: ['所有白球与闪电扎堆站一起（一发 EMP 全废）'],
    tip: '对抗鬼兵核心是「散阵型 + 折跃棱镜装闪电随时空投秒放 + 用自爆球/巨像逼走鬼兵」；记得带 OB 防隐身鬼兵。',
  },
  {
    race: 'Terran',
    unit: '恶火 / 恶蝠 (火车/火蝠)',
    en: 'Hellion / Hellbat',
    role: '轻甲杀手 · 烧农民与冲锋叉',
    hardCounters: ['追猎者 (Stalker)', '先知 (Oracle)', '巨像 (Colossus)'],
    softCounters: ['不朽者 (对抗火蝠)', '执政官'],
    avoid: ['纯狂热者（被蓝火火蝠烤成焦炭）'],
    tip: '二三矿口用建筑学+电池收窄通道防火车冲矿；先知激光对轻甲伤害爆表，瞬间蒸发火车。',
  },
  {
    race: 'Terran',
    unit: '寡妇雷 (Widow Mine)',
    en: 'Widow Mine',
    role: '隐形高爆发空投/埋地陷阱',
    hardCounters: ['侦测器 OB + 闪烁追猎', '巨像 (超远射程白点)', '先知天启 + 凤凰/追猎'],
    softCounters: ['单拉1个狂热者踩雷排雷'],
    avoid: ['无反隐盲冲', '农民扎堆采矿不拉'],
    tip: '3:50 起主副矿必留 OB！空投来了先拉农民离开红线，用追猎点杀医疗船再排雷。',
  },
  {
    race: 'Terran',
    unit: '飓风 (Cyclone)',
    en: 'Cyclone',
    role: '2026回归高爆发锁定型 · 游击点杀',
    hardCounters: ['冲锋狂热者 (Chargelot)', '闪烁追猎 (Blink 断锁定)', '不朽者+棱镜'],
    softCounters: ['凤凰抬起打断锁定'],
    avoid: ['无闪烁追猎/棱镜在野外落单'],
    tip: '被飓风锁定后，追猎向后闪烁超出射程可瞬间拉断锁定！正面冲锋叉贴脸即可碾碎飓风。',
  },
  {
    race: 'Terran',
    unit: '攻城坦克 (Siege Tank)',
    en: 'Siege Tank',
    role: '重甲远程溅射炮台 · 阵地核心',
    hardCounters: ['冲锋狂热者多线包夹 (触发友伤)', '不朽者 (Immortal)', '风暴战舰 / 航母'],
    softCounters: ['自爆球远程炸架起坦克', '棱镜空投叉子骑脸', '闪烁追猎秒杀落单坦克'],
    avoid: ['一字长蛇冲进坦克正面火力网', '纯巨像硬拼坦克'],
    tip: '绝对不要从狭窄路口硬冲架好的坦克！侧面包夹让冲锋叉贴脸触发坦克自残，或用风暴战舰配先知天启白嫖。',
  },
  {
    race: 'Terran',
    unit: '雷神 (Thor)',
    en: 'Thor',
    role: '机械化重甲巨兽 · 反轻甲/反重型空军',
    hardCounters: ['不朽者 (Immortal)', '自爆球 (Disruptor)', '冲锋狂热者包围'],
    softCounters: ['高阶圣堂闪电 (大体积吃满伤害)', '先知静态陷阱'],
    avoid: ['无保护纯航母/风暴正面冲雷神（高冲击模式极克大船）'],
    tip: '不朽者是雷神的天生噩梦！配合冲锋叉吸收伤害，几轮齐射就能点爆雷神。',
  },
  {
    race: 'Terran',
    unit: '医疗船 (Medivac)',
    en: 'Medivac',
    role: '生化回血 + 多线空投核心',
    hardCounters: ['闪烁追猎 (精准点杀)', '高阶圣堂反馈 (Feedback)', '凤凰 (Phoenix)'],
    softCounters: ['矿区炮台 + 电池延缓'],
    avoid: ['只打下面枪兵不点医疗船'],
    tip: '人族空投核心是医疗船！追猎点爆满载的医疗船等于白吃 8~10 人口，高阶圣堂直接反馈满蓝医疗船。',
  },
  {
    race: 'Terran',
    unit: '维京战机 (Viking)',
    en: 'Viking',
    role: '远程反巨像/反神族空军核心',
    hardCounters: ['闪烁追猎 (Stalker)', '高阶圣堂闪电 (Storm)', '执政官 (Archon)'],
    softCounters: ['凤凰（需数量/攻防优势）'],
    avoid: ['孤立巨像/风暴/航母不带对空保护'],
    tip: '维京非常脆且爱扎堆！一把灵能风暴加闪烁追猎齐射即可清空天上的维京，保护你的巨像与风暴。',
  },
  {
    race: 'Terran',
    unit: '解放者 (Liberator)',
    en: 'Liberator',
    role: '架地圈超高单点伤害 · 封路口/骚扰矿区',
    hardCounters: ['风暴战舰 (Tempest · 13射程白点)', '闪烁追猎 (Blink 进圈或绕边点)', '凤凰'],
    softCounters: ['灵能风暴逼迫收起'],
    avoid: ['地面部队硬站在解放者红圈里挨打'],
    tip: '前期矿区解放者用 3~4 追猎点掉即可；后期带射程升级的多架解放者必须出风暴战舰超远点杀！',
  },
  {
    race: 'Terran',
    unit: '女妖 (Banshee)',
    en: 'Banshee',
    role: '隐形对地矿区杀手',
    hardCounters: ['OB 反隐 + 闪烁追猎', '凤凰 (配 OB/先知天启)', '炮台+电池'],
    softCounters: ['先知挂天启视野'],
    avoid: ['家里完全没有反隐手段'],
    tip: '4:00 OB 留家里 + 4 个追猎即可零损击杀女妖，切忌把唯一 OB 拉去前线送掉。',
  },
  {
    race: 'Terran',
    unit: '大和战巡 (Battlecruiser)',
    en: 'Battlecruiser',
    role: '折跃偷矿 + 大和炮点杀大单位',
    hardCounters: ['风暴战舰 (Tempest · 追着风筝点)', '虚空辉光舰 (开棱镜校准)', '闪烁追猎(前期防单大和)'],
    softCounters: ['护盾电池保护矿区', '先知天启防跳走后失踪'],
    avoid: ['航母小飞机硬拼高防大和（3防大和几乎免疫小飞机！）'],
    tip: '前期单大和折跃进矿用 6~8 闪烁追猎+电池轻松赶走；中后期成群大和必须转风暴战舰+虚空+闪电，千万别出航母！',
  },

  // ==================== VS ZERG ====================
  {
    race: 'Zerg',
    unit: '跳虫 (小狗 Zergling)',
    en: 'Zergling',
    role: '极速轻甲海 · 绕矿与包围核心',
    hardCounters: ['执政官 (Archon)', '巨像 (Colossus)', '+1攻冲锋狂热者', '先知 (Oracle)'],
    softCounters: ['使徒 (前期)', '灵能风暴', '哨兵力场堵口'],
    avoid: ['无掩护纯追猎/纯不朽在野外被狗海包围'],
    tip: '二矿口建筑学堵死是生命线！+1 攻冲锋叉 2 刀一条狗，白球 1 发溅射清一片小狗。',
  },
  {
    race: 'Zerg',
    unit: '毒爆虫 (Baneling)',
    en: 'Baneling',
    role: '自爆对轻甲超高溅射 · 破口与清叉子',
    hardCounters: ['执政官 (Archon · 非轻甲硬吃)', '不朽者 (Immortal)', '哨兵力场分割', '灵能风暴'],
    softCounters: ['自爆球 (Disruptor)', '闪烁追猎边退边点'],
    avoid: ['冲锋叉扎堆迎面撞毒爆', '二矿口只靠单建筑不补墙'],
    tip: '白球既不是轻甲又不怕毒爆，还能瞬间蒸发冲过来的毒爆！交战时让白球不朽顶前面吃毒爆。',
  },
  {
    race: 'Zerg',
    unit: '蟑螂 / 火蟑螂 (Roach / Ravager)',
    en: 'Roach / Ravager',
    role: '中期重甲推进与一波主力 · 胆汁砸力场/电池',
    hardCounters: ['不朽者 (Immortal · 绝对天敌)', '虚空辉光舰 / 先知', '自爆球'],
    softCounters: ['冲锋狂热者包夹', '闪烁追猎拉扯躲胆汁'],
    avoid: ['纯使徒硬A蟑螂', '哨兵力场站着不动被火蟑螂秒砸'],
    tip: '双 VR 不朽者+电池可以以少打多轻松吃掉蟑螂火蟑螂一波！看到红色胆汁圈立刻走位躲开。',
  },
  {
    race: 'Zerg',
    unit: '刺蛇 (Hydralisk)',
    en: 'Hydralisk',
    role: '中期高 DPS 轻甲万金油（对地对空）',
    hardCounters: ['巨像 (Colossus)', '高阶圣堂闪电 (Storm)', '自爆球 (Disruptor)'],
    softCounters: ['冲锋狂热者 + 白球', '航母（需高攻防+闪电保护）'],
    avoid: ['无 AOE 纯追猎/纯不朽/纯虚空硬拼刺蛇海'],
    tip: '刺蛇脆且移动慢，是巨像、闪电和自爆球最喜欢的靶子！出 3 巨像或 4 把闪电刺蛇海直接消失。',
  },
  {
    race: 'Zerg',
    unit: '潜伏者 (Lurker)',
    en: 'Lurker',
    role: '埋地直线超高重甲穿透 · 地面神族噩梦',
    hardCounters: ['自爆球 (Disruptor · 直接炸飞)', '不朽者 + OB/先知天启', '航母 / 风暴战舰 (直接转空)'],
    softCounters: ['高阶圣堂闪电消耗'],
    avoid: ['无反隐硬冲', '冲锋叉和追猎排成直线往潜伏者刺上撞'],
    tip: '打潜伏者必须保证 OB 或先知天启不断！地面用自爆球+不朽点杀，大后期最彻底的解法是转航母+风暴+妈妈船无视潜伏者。',
  },
  {
    race: 'Zerg',
    unit: '飞龙 (Mutalisk)',
    en: 'Mutalisk',
    role: '高机动轻甲多线偷矿 · 换家杀手',
    hardCounters: ['凤凰 (Phoenix · 升射程彻底完克)', '闪烁追猎 + 护盾电池', '执政官 (Archon)'],
    softCounters: ['灵能风暴', '矿区双炮台+电池'],
    avoid: ['纯冲锋叉/不朽/巨像在家被白嫖'],
    tip: '侦查到螺旋塔立刻补双 VS 出凤凰并升【阴离子脉冲晶体(射程)】，同时主副三矿各拍电池+炮台，千万别盲目出门换家。',
  },
  {
    race: 'Zerg',
    unit: '腐化者 (Corruptor)',
    en: 'Corruptor',
    role: '重甲专业防空 · 克制航母/风暴/巨像',
    hardCounters: ['虚空辉光舰 (开技能融化重甲)', '执政官 (Archon · 溅射)', '高阶圣堂闪电 (Storm)'],
    softCounters: ['闪烁追猎齐射'],
    avoid: ['纯风暴/孤立巨像/纯航母无地面支援硬拼腐化海'],
    tip: '腐化者是重甲且飞行极爱扎堆！后期黄金舰队必配「高阶圣堂闪电 + 执政官 + 少量虚空」，腐化敢冲进来直接被洗成灰。',
  },
  {
    race: 'Zerg',
    unit: '飞蛇 (Viper)',
    en: 'Viper',
    role: '后期拉拽核心单位 + 雾霾/寄生炸弹',
    hardCounters: ['高阶圣堂反馈 (Feedback · 唯一神解)', '妈妈船 (2026已免疫拉拽！)', '闪烁追猎/风暴先手点杀'],
    softCounters: ['凤凰提前拦截'],
    avoid: ['高价值巨像/航母顶在最前面且不带高阶圣堂'],
    tip: '2026 版本妈妈船已彻底免疫飞蛇拉拽！交战时让高阶圣堂站在主力稍前位置疯狂反馈飞蛇，或把中寄生炸弹的空军单拉出去。',
  },
  {
    race: 'Zerg',
    unit: '雷兽 (大牛 Ultralisk)',
    en: 'Ultralisk',
    role: '超高护甲重甲巨兽 · 碾压轻甲地面',
    hardCounters: ['不朽者 (Immortal)', '虚空辉光舰 / 航母 / 风暴', '执政官'],
    softCounters: ['先知静态陷阱 / 妈妈船时间扭曲'],
    avoid: ['纯狂热者/追猎/巨像（打高防大牛几乎不掉血）'],
    tip: '看到虫族下大牛塔立刻双 VR 补不朽或全面转空军，不朽者打大牛刀刀烈火！',
  },
  {
    race: 'Zerg',
    unit: '巢虫领主 (大龙 Brood Lord)',
    en: 'Brood Lord',
    role: '超远程重甲攻城空军 · 召唤小虫阻挡地面',
    hardCounters: ['风暴战舰 (Tempest · 4人口超远点杀)', '虚空辉光舰', '闪烁追猎强跳大龙脸'],
    softCounters: ['航母 + 妈妈船'],
    avoid: ['纯地面慢速部队被小虫无限风筝卡死'],
    tip: '看到大龙立刻下舰队航标出 4~6 架风暴战舰（2026仅占4人口），配合先知天启轻松点爆大龙！',
  },

  // ==================== VS PROTOSS ====================
  {
    race: 'Protoss',
    unit: '狂热者 (冲锋叉 Zealot)',
    en: 'Zealot',
    role: '低气高血肉盾 · 贴脸缠斗',
    hardCounters: ['执政官 (Archon · 生物额外伤害)', '巨像 (Colossus)', '自爆球 (Disruptor)'],
    softCounters: ['哨兵力场分割', '先知（前期）'],
    avoid: ['纯追猎/纯不朽被满屏冲锋叉贴脸白吃'],
    tip: 'PvP 后期冲锋叉海必须靠多白球（生物克星）或巨像清扫，阵型拉开不让叉子瞬间包住不朽。',
  },
  {
    race: 'Protoss',
    unit: '追猎者 (Stalker)',
    en: 'Stalker',
    role: '前中期重甲机动核心',
    hardCounters: ['不朽者 (Immortal · 重甲粉碎机)', '冲锋狂热者 (贴脸)', '自爆球 (Disruptor)'],
    softCounters: ['虚空辉光舰 (前期)'],
    avoid: ['盲目跟对手拼纯追猎数量而不下 VR/VC'],
    tip: '内战不朽者打追猎简直是爸爸打儿子；用闪烁追猎打时注意不要被不朽免费白点。',
  },
  {
    race: 'Protoss',
    unit: '隐刀 (Dark Templar)',
    en: 'Dark Templar',
    role: '永久隐形高斩杀 · 4:00 偷矿杀手',
    hardCounters: ['侦测器 OB + 任意部队', '先知天启视野', '光子炮台 + 护盾电池'],
    softCounters: ['两矿口堵口建筑学'],
    avoid: ['4分钟家里没有任何反隐手段'],
    tip: 'PvP 4:00 前必出一个 OB 留家里！若走 VS 开局被隐刀切入，立刻给先知拍「能量充能」挂天启反杀！',
  },
  {
    race: 'Protoss',
    unit: '不朽者 (Immortal)',
    en: 'Immortal',
    role: '内战地面重甲之王',
    hardCounters: ['冲锋狂热者 (海量小攻击破盾)', '执政官 (Archon)', '自爆球 / 航母'],
    softCounters: ['凤凰抬起（让其无法输出）'],
    avoid: ['纯追猎/纯巨像正面与不朽对射'],
    tip: '不朽者只怕高数量冲锋叉围殴、白球溅射、以及自爆球远程秒杀，后期航母小飞机也能轻松吃掉不朽。',
  },
  {
    race: 'Protoss',
    unit: '自爆球 (Disruptor)',
    en: 'Disruptor',
    role: '高爆发远程清场 · 瞬间逆转战局',
    hardCounters: ['凤凰 (抬起打断发球)', '闪烁追猎 (球CD时瞬间跳脸点杀)', '折跃棱镜空投叉子骑脸', '转空军航母/风暴'],
    softCounters: ['提前散兵成大弧线'],
    avoid: ['部队挤在一起走窄口'],
    tip: '自爆球发射净化新星后有漫长真空期且本体脆弱！躲开第一轮球后立刻闪烁/冲锋贴脸强吃，或直接转航母无视自爆球。',
  },
  {
    race: 'Protoss',
    unit: '虚空辉光舰 / 航母 (Skytoss)',
    en: 'Void Ray / Carrier',
    role: '神族空军舰队',
    hardCounters: ['风暴战舰 (点杀航母)', '高阶圣堂闪电 + 执政官 (清航母小飞机)', '闪烁追猎 (打少量虚空)'],
    softCounters: ['凤凰 (打虚空/先知)'],
    avoid: ['纯不朽/纯自爆球看着天空发呆'],
    tip: '打对方虚空前期直接闪烁追猎+电池强点；打后期成型航母必须出「白球+闪电清小飞机」配合「风暴战舰点航母本体」并提前升空军攻防！',
  },
];

export const BUILDING_GUIDES: BuildingTraitEntry[] = [
  // ==================== TERRAN BUILDINGS ====================
  {
    race: 'Terran',
    name: '兵营 + 挂件 (反应堆 vs 科技实验室)',
    en: 'Barracks + Reactor / Tech Lab',
    mechanic: '挂件可互换给重工/机场使用！反应堆(双管)双倍产能；科技实验室(蓝灯箱)解锁光头、兴奋剂、盾牌、震荡弹。',
    scoutTell: '1:50 没看到主矿兵营=野兵营！2:30 看到兵营先挂反应堆往往换给重工出火车/地雷，或换给机场出双船；挂科技室早升兴奋剂=5:00 两船兵 Timing。',
    protossAction: '发现野兵营立刻二矿推迟+主矿坡口下电池出追猎；看到双气单兵营+科技室高度警惕隐形女妖或飓风。',
  },
  {
    race: 'Terran',
    name: '重工厂 (Factory)',
    en: 'Factory',
    mechanic: '可飞起换挂件；生产火车、寡妇雷、飓风、坦克、雷神。',
    scoutTell: '重工挂反应堆 = 火车/寡妇雷骚扰（3:50 高发）；挂科技室 = 坦克推进或飓风游击；出现第 2、3 座重工 = 机械化体系！',
    protossAction: '单重工正常 VR 出 OB+闪烁；确认双重工以上机械化立刻大胆开三四矿，转风暴战舰+妈妈船+不朽！',
  },
  {
    race: 'Terran',
    name: '星港 / 机场 (Starport)',
    en: 'Starport',
    mechanic: '生产医疗船、维京、解放者、女妖、渡鸦、大和（需融合核心）。',
    scoutTell: '星港挂反应堆 = 双医疗船生化空投或爆维京；挂科技室且在闪烁研究 = 隐形女妖（3:55 进矿）或渡鸦（干扰巨像/反隐）。',
    protossAction: '看到科技室星港立刻留 OB 在家+追猎分驻主副矿；看到融合核心 (Fusion Core) 立刻警戒 5:30 折跃大和！',
  },
  {
    race: 'Terran',
    name: '星轨指挥中心 vs 行星要塞',
    en: 'Orbital Command vs Planetary Fortress',
    mechanic: '星轨能砸矿骡(经济爆发)与全图扫描(反隐/窥屏)；行星要塞拥有超高护甲与范围溅射火炮，可被 SCV 群体维修。',
    scoutTell: '人族三矿/四矿拍行星要塞 = 龟壳防冲锋叉换家或机械化运营。',
    protossAction: '绝对不要拿少量冲锋叉白撞行星要塞！用不朽者/风暴战舰远距离拆毁，或先闪电洗掉周围维修的 SCV。',
  },
  {
    race: 'Terran',
    name: '感应塔 (Sensor Tower)',
    en: 'Sensor Tower',
    mechanic: '超大雷达圈（可穿透战争迷雾显示神族部队红点位置），极大克制多线绕后与棱镜偷袭。',
    scoutTell: '人族中后期边缘立感应塔 = 防守意识极强，正准备架解放者/坦克打阵地战。',
    protossAction: '折跃棱镜绕开感应塔白圈边缘飞行，或直接用闪烁追猎/风暴先点爆感应塔拔掉人族眼睛。',
  },
  {
    race: 'Terran',
    name: '幽灵学院 (Ghost Academy)',
    en: 'Ghost Academy',
    mechanic: '解锁幽灵特工 (EMP 削减 100 护盾与 100 能量，神族后期最大威胁) 与核弹。',
    scoutTell: 'OB 看到幽灵学院落地 = 人族准备在 8~9 分钟决战中大量出鬼兵 EMP 你的白球和闪电！',
    protossAction: '立刻补自爆球/巨像，把高阶圣堂装进折跃棱镜保命，大军交战前分散站位切忌扎堆！',
  },

  // ==================== ZERG BUILDINGS ====================
  {
    race: 'Zerg',
    name: '孵化场与虫卵机制 (Hatchery & Inject)',
    en: 'Hatchery / Queen Inject',
    mechanic: '虫族所有兵与农民共享虫卵！意味着虫族要么「全爆农民」，要么「瞬间全爆兵」，转型爆发力极强。',
    scoutTell: '关键侦查密码：2:45 没看到虫族三基地 = 两矿一波（狗毒爆/蟑螂/虫洞）；4:45 三矿几乎没农民 = 假三开真一波，30秒内大军压境！',
    protossAction: '用先知持续看虫族三矿农民数！只要虫族停农，神族立刻停农、补电池、加速不朽与冲锋叉守住即赢。',
  },
  {
    race: 'Zerg',
    name: '分裂池 (血池 Spawning Pool)',
    en: 'Spawning Pool',
    mechanic: '解锁跳虫、女王与提速狗代谢升级；标准时间在 1:15 左右拍下（先二矿后血池）。',
    scoutTell: '1:25 农民探路看到血池已经造了一大半且没二矿 = 12D 极速早池跳狗！看到虫族还在继续采气(超过100气) = 准备毒爆或速二本。',
    protossAction: '遇到 12D 早池立刻停拍二矿，二矿口补第 2 座 BG 把口完全封死，加速出狂热者+电池稳守！',
  },
  {
    race: 'Zerg',
    name: '蟑螂巢 (Roach Warren) & 毒爆虫巢 (Baneling Nest)',
    en: 'Roach Warren / Baneling Nest',
    mechanic: '蟑螂巢解锁蟑螂与火蟑螂；毒爆巢解锁自爆破口单位。',
    scoutTell: '3:15 前早下毒爆巢 = 3:45 狗毒爆强破你二矿口！3:30–4:00 下蟑螂巢 + 三矿少农 = 4:45 蟑螂火蟑螂一波！',
    protossAction: '看到毒爆巢立刻在二矿口后方补第二层建筑学防破口+护盾电池；看到蟑螂巢立刻下 VR 加速出不朽者！',
  },
  {
    race: 'Zerg',
    name: '螺旋塔 (Spire)',
    en: 'Spire',
    mechanic: '二本建筑，建造时间长(71秒)，完成后可瞬间同批爆出 8~12 条飞龙或腐化者。',
    scoutTell: '5:30–6:30 先知或幻象凤凰看到螺旋塔正在建造 = 70秒后必有成群飞龙进矿或腐化防空！',
    protossAction: '第一时间下双 VS 出凤凰并升凤凰射程，每个矿区补 1 电池 + 2 炮台，千万别在没防空时全军出门！',
  },
  {
    race: 'Zerg',
    name: '潜伏者巢穴 (Lurker Den)',
    en: 'Lurker Den',
    mechanic: '刺蛇巢衍生的高级建筑，解锁潜伏者及射程/速埋升级（升级后极难正面突破）。',
    scoutTell: '看到潜伏者巢落地 = 虫族准备打阵地推进，纯冲锋叉白球正面将极难推进。',
    protossAction: '立刻下 VB 转自爆球 + 多补 OB/先知反隐，同时规划转航母/风暴黄金舰队彻底绕过潜伏者！',
  },
  {
    race: 'Zerg',
    name: '坑道网络 (虫洞 Nydus Network)',
    en: 'Nydus Network',
    mechanic: '可在地图任何有视野的角落（包括你主矿阴影里！）钻出虫洞倾泻大军，钻出时全图有咆哮音效提示。',
    scoutTell: '虫族二本快且家里兵不出门，必防虫洞！大嘟嘟课堂第13期重点强调的偷鸡杀招。',
    protossAction: '主矿边缘多插水晶开满全图视野！听到虫洞音效立刻看小地图，拉 4~6 农民加主力追猎/叉子第一时间强点正在钻出的虫洞头！',
  },

  // ==================== PROTOSS BUILDINGS (SELF & MIRROR) ====================
  {
    race: 'Protoss',
    name: '星灵枢纽 (基地 Nexus · 2026 能量充能核心)',
    en: 'Nexus (Chrono Boost + Energy Recharge)',
    mechanic: '两大核心技能：① 星空加速 (50能量，加速建筑50%研发/生产)；② 能量充能 (50能量，45s CD，12格内瞬间给单位/电池回50能量)；③ 群体召回 (85s CD 救回孤军)。',
    scoutTell: 'PvP 中看对手基地能量是否一直满着：没用星空加速往往在攒能量准备给先知/哨兵充能。',
    protossAction: '养成肌肉记忆：基地能量绝不溢出！前期加速给农民/折跃门/闪烁，实战中充能给先知、哨兵放幻象、以及新刷出的高阶圣堂秒放闪电！',
  },
  {
    race: 'Protoss',
    name: '护盾电池 (Shield Battery)',
    en: 'Shield Battery',
    mechanic: '2026 新机制：造在基地 12 格范围内落地自带满能量（100点），且可吃基地「能量充能」再回 50 能量；但旧版无限过载已移除。',
    scoutTell: 'PvP 对手在二矿口放了 2~3 个电池 = 纯龟壳防守，别硬冲坡口，直接开三矿或棱镜绕主矿。',
    protossAction: '防守一波时单个电池已不够扛全额爆发，请提前在二三矿口各补 1~2 个电池，并在基地 12 格范围内建造！',
  },
  {
    race: 'Protoss',
    name: '折跃门 & 折跃棱镜 (Warp Gate & Prism)',
    en: 'Warp Gate / Warp Prism',
    mechanic: '快折跃区（基地/折跃门旁水晶 & 折跃棱镜展开模式）仅需 3.6 秒刷兵；普通野水晶慢刷需 11 秒极易被点杀。',
    scoutTell: 'PvP 侦查到对手单矿 3~4 BG 却不开二矿 = 棱镜 4BG 一波！',
    protossAction: '进攻永远用折跃棱镜当移动快刷点！防守时优先集火点爆对手展开的棱镜即可瞬间切断增援。',
  },
  {
    race: 'Protoss',
    name: '黑暗圣殿 (隐刀塔 Dark Shrine)',
    en: 'Dark Shrine',
    mechanic: '暮光议会(VC)衍生建筑，造价 150/150，建造时间 71 秒，解锁隐刀并可直接两两合体成白球。',
    scoutTell: 'PvP 3:00–3:30 幻象凤凰在对手主矿看不到科技建筑（少气却没 VR/VS）= 90% 藏了隐刀塔！',
    protossAction: 'PvP 4:00 前必有 OB 留家！或者用先知留能量随时天启，切忌贪矿不造反隐。',
  },
  {
    race: 'Protoss',
    name: '机械台 (VR) & 机械支援站 (VB)',
    en: 'Robotics Facility / Robotics Bay',
    mechanic: 'VR 产 OB、折跃棱镜、不朽者；VB 解锁巨像、自爆球与棱镜提速/OB提速。',
    scoutTell: 'PvP 对手主矿少建筑且没拍二矿 = 极可能在你家附近偷拍了「野 VR」准备 3:40 不朽棱镜一波！',
    protossAction: 'PvP 派农民顺手扫一下自家三四矿阴影；一旦发现野 VR，立刻停农、主矿高地坡口拍双电池+自己下 VR 出不朽防守！',
  },
];
