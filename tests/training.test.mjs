import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { DEFAULT_BUILDS as builds, DEFAULT_SETTINGS } from '../src/data/defaultBuilds.ts';
import { currentTarget, describeTarget } from '../src/data/practice.ts';
import { validateBuilds, validateTargets } from '../src/data/validateBuilds.ts';
import { raceList, raceOf, matchups, firstBuild, simulationRaces } from '../src/data/races.ts';
import { buildingCheckpoints, upgradeCheckpoint } from '../src/data/checkpoints.ts';
import { mergeCloudBuilds, applyCloudConfigToSettings, fetchCloudBundle, pushCloudBundle } from '../src/services/cloudSyncService.ts';
import { loadBuilds } from '../src/services/storageService.ts';

const read = name => JSON.parse(readFileSync(new URL('../cloudflare/seed/'+name+'.json', import.meta.url), 'utf8'));
const snapshot = read('bundle-v2');
const legacy = read('builds');

test('all nine matchups have drills, unique tactical targets, and building and upgrade icons', () => {
  validateBuilds(builds);
  assert.deepEqual(snapshot.builds, builds);
  assert.equal(builds.length,43);
  for (const race of raceList) {
    const own = builds.filter(b => raceOf(b) === race);
    const tactics = own.filter(b => b.matchup !== 'Custom');
    assert.equal(tactics.length, race === 'P' ? 19 : 10);
    assert.equal(own.length-tactics.length, race === 'P' ? 2 : 1);
    assert.equal(firstBuild(builds,race).matchup,'Custom');
    assert.equal(new Set(tactics.map(b => JSON.stringify(b.practiceTargets))).size,tactics.length);
    for (const m of matchups(race)) {
      assert.ok(own.some(b => b.matchup === m));
      assert.equal(simulationRaces(race,m).playerRace[0],race);
      assert.equal(simulationRaces(race,m).opponentRace[0],m[2]);
    }
    for (const b of own) {
      assert.ok(b.practiceTargets.length >= 3,b.id);
      assert.ok(b.practiceTargets.every(t => t.buildings && t.army),b.id);
      assert.ok(buildingCheckpoints(b).length,b.id);
      assert.ok(b.keyUpgrades.every(u => upgradeCheckpoint(u).icon !== 'research'),b.id);
    }
  }
});

test('Protoss checks hold for 15 seconds and use the selected plan, including intentional worker stops', () => {
  const rows = firstBuild(builds,'P').practiceTargets;
  assert.equal(rows.length,8);
  assert.equal(currentTarget(rows,180).production,3);
  assert.equal(currentTarget(rows,195).workers,30);
  assert.equal(currentTarget(rows,196).workers,35);
  assert.equal(currentTarget(rows,500).production,5);
  const eight = builds.find(b => b.id === 'drill-macro-8min-150supply');
  assert.equal(eight.practiceTargets.length,14);
  assert.equal(currentTarget(eight.practiceTargets,320).production,10);
  assert.equal(currentTarget(eight.practiceTargets,360).workers,64);
  assert.match(describeTarget(eight, currentTarget(eight.practiceTargets,480)),/66 农民.*10 BG.*89/);
  assert.equal(builds.find(b => b.id === 'zvp-nydus').practiceTargets.at(-1).workers,36);
  assert.equal(builds.find(b => b.id === 'pvp-universal-1base-3gate-robo').practiceTargets.at(-1).workers,22);
});

test('old saved builds keep changes, receive new targets and races, and reject malformed cloud data', t => {
  const old = { ...legacy[0], name:'我的练习' };
  t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected fetch'); });
  globalThis.localStorage = {getItem: () => JSON.stringify([old])};
  t.after(() => { delete globalThis.localStorage; });
  const loaded = loadBuilds();
  assert.equal(loaded.length,43);
  assert.equal(loaded[0].name,old.name);
  assert.ok(loaded[0].practiceTargets.length);
  const row = loaded[0].practiceTargets[0];
  assert.throws(() => validateTargets([row, row]));
  for (const workers of [-1, 1.5, Infinity, '50', 201]) assert.throws(() => validateTargets([{...row, workers}]));
  assert.throws(() => validateBuilds([{...old, race:'Z'}]));
  assert.throws(() => validateBuilds([old,old]));
  const changed = {...loaded[0], practiceEdited:true, practiceTargets:[{...row,workers:19}]};
  const restored = mergeCloudBuilds([changed,...loaded.slice(1)],legacy,'overwrite');
  assert.equal(restored.length,43);
  assert.equal(restored[0].practiceTargets[0].workers,19);
  assert.equal(mergeCloudBuilds([changed],builds)[0].practiceTargets[0].workers,19);
  assert.deepEqual(mergeCloudBuilds([changed],builds,'overwrite')[0].practiceTargets,builds[0].practiceTargets);
});

test('v2 client and Worker round trip without modifying v1 or publishing local settings', async t => {
  const js = await build({entryPoints:['cloudflare/worker/src/index.ts'],bundle:true,write:false,platform:'node',format:'esm'});
  const {default:worker} = await import('data:text/javascript;base64,'+Buffer.from(js.outputFiles[0].contents).toString('base64'));
  const kv = new Map([['builds:v1',legacy],['meta:v1',read('meta')],['config:v1',read('config')]]);
  const env = { SYNC_ADMIN_TOKEN:'test-only', SC2_COACH_KV:{
    get: async key => kv.get(key) ?? null, put: async (key,data) => kv.set(key,JSON.parse(data)),
  }};
  const endpointUrl='https://coach.test';
  t.mock.method(globalThis,'fetch',(url,opts) => worker.fetch(new Request(url,opts),env));
  assert.deepEqual((await fetchCloudBundle(endpointUrl)).builds,legacy);
  const settings = structuredClone(DEFAULT_SETTINGS);
  settings.vision.apiKey = 'not-public';
  settings.cloudSync.adminToken = 'test-only';
  const params = {endpointUrl, settings, builds:[{...builds[0],practiceEdited:true},...builds.slice(1)], adminToken:env.SYNC_ADMIN_TOKEN};
  await assert.rejects(pushCloudBundle({...params,adminToken:'wrong'}),/401/);
  await assert.rejects(pushCloudBundle({...params,builds:[{...builds[0],practiceTargets:[{}]}]}),/400/);
  assert.equal((await pushCloudBundle(params)).buildCount,43);
  const data=await fetchCloudBundle(endpointUrl);
  assert.deepEqual(data.builds, builds);
  assert.doesNotMatch(JSON.stringify(data),/test-only|not-public|practiceEdited/);
  assert.equal(applyCloudConfigToSettings(settings,data.cloudConfig).vision.apiKey,'not-public');
  assert.deepEqual((await (await fetch(endpointUrl+'/api/bundle')).json()).builds,legacy);
  const html=await (await fetch(endpointUrl)).text();
  const script=html.match(/<script>([\s\S]+)<\/script>/)[1];
  assert.doesNotThrow(()=>new Function(script));
  assert.match(script,/api\/v2\/bundle/);
});
