import type { BuildOrder, Matchup, Race } from '../types/coach';

export const RACES = {
  P: { name: '神族', english: 'Protoss', client: 'Prot', worker: '农民', production: 'BG', base: '基地', supply: '水晶塔', cycle: '星空加速', tip: 'BG 含折跃门，建筑按已开工计' },
  T: { name: '人族', english: 'Terran', client: 'Terr', worker: 'SCV', production: '兵营', base: '基地', supply: '补给站', cycle: '矿骡与扫描', tip: '基地含星轨，兵营不含重工和星港' },
  Z: { name: '虫族', english: 'Zerg', client: 'Zerg', worker: '工蜂', production: '虫后', base: '孵化场', supply: '王虫', cycle: '注卵与铺菌毯', tip: '孵化场含二本和三本，虫后按存活数计' },
} as const;

export const raceList: Race[] = ['P', 'T', 'Z'];

export function raceOf(build: Pick<BuildOrder, 'matchup' | 'race'>): Race {
  return !build.matchup || build.matchup === 'Custom' ? build.race ?? 'P' : build.matchup[0] as Race;
}

export function matchups(race: Race): Matchup[] {
  return (['T', 'Z', 'P'] as const).map(opponent => `${race}v${opponent}` as Matchup);
}

export function simulationRaces(race: Race, matchup: Matchup) {
  const opponent = matchup === 'Custom' ? undefined : matchup[2] as Race;
  return {
    playerRace: RACES[race].client,
    opponentRace: opponent ? RACES[opponent].client : 'AI',
    detectedMatchup: matchup,
  };
}

export function firstBuild(builds: BuildOrder[], race: Race, savedId?: string) {
  const options = builds.filter(b => raceOf(b) === race);
  return options.find(b => b.id === savedId) ?? options.find(b => b.matchup === 'Custom' && b.isDefaultForMatchup)
    ?? options.find(b => b.matchup === 'Custom') ?? options[0];
}
