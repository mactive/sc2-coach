import type { BuildOrder, PracticeTarget } from '../types/coach';

export function validateTargets(rows: PracticeTarget[]) {
  if (!Array.isArray(rows)) throw new Error('运营目标应为列表');
  let previous = -1;
  for (const row of rows) {
    if (!row || !Number.isInteger(row.timeSec) || row.timeSec <= previous || row.timeSec > 35999) {
      throw new Error('时间应按顺序排列，不能重复，最大 599:59');
    }
    if (![row.bases, row.workers, row.production, row.armySupply].every(n => Number.isInteger(n) && n >= 0 && n <= 200)
      || row.workers + row.armySupply > 200) throw new Error('数量必须为非负整数，农民和军队人口之和不能超过 200');
    if (typeof row.buildings !== 'string' || typeof row.army !== 'string') throw new Error('请填写建筑和兵力要求');
    previous = row.timeSec;
  }
}

export function validateBuilds(builds: BuildOrder[]) {
  if (!Array.isArray(builds) || !builds.length) throw new Error('战术列表为空');
  const ids = new Set<string>();
  for (const b of builds) {
    if (!b || typeof b.id !== 'string' || !b.id || ids.has(b.id) || typeof b.name !== 'string'
      || ![b.steps,b.macroLoops,b.enemyThreats,b.keyUpgrades].every(Array.isArray)
      || !/^(?:[PTZ]v[PTZ]|Custom)$/.test(b.matchup)
      || (b.race !== undefined && (!['P','T','Z'].includes(b.race) || (b.matchup !== 'Custom' && b.matchup[0] !== b.race)))) {
      throw new Error('战术格式、种族或编号无效');
    }
    ids.add(b.id);
    if (b.practiceTargets !== undefined) validateTargets(b.practiceTargets);
  }
}
