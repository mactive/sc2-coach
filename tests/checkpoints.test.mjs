import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { DEFAULT_PROTOSS_BUILDS } from '../src/data/defaultBuilds.ts';
import {
  buildingCheckpoints, checkpointStatus, upgradeCheckpoint, upgradeVisual,
} from '../src/data/checkpoints.ts';

const presets = new Map(DEFAULT_PROTOSS_BUILDS.map(build => [build.id, build]));
const checkpoints = id => buildingCheckpoints(presets.get(id));
const find = (id, icon) => checkpoints(id).find(item => item.icon === icon);

test('PvT scouting at 00:36 does not trigger a Nexus or invent a late Archives', () => {
  assert.deepEqual(checkpoints('pvt-blink-colossus').map(c => [c.icon, c.targetSec]), [
    ['nat', 82], ['by', 94], ['vc', 155], ['vr', 185], ['third', 240], ['bf', 265], ['vb', 320],
  ]);
});

test('walls, enemy bases, preparation and alternative tech paths are distinct from construction', () => {
  const pvz = 'pvz-oracle-cia';
  assert.equal(find(pvz, 'nat').targetSec, 84);
  assert.equal(find(pvz, 'third').targetSec, 225);
  assert.deepEqual(checkpoints(pvz).filter(c => c.targetSec === 250).map(c => c.icon), ['vr', 'vc', 'bf']);
  assert.equal(find('pvp-2gate-robo-blink', 'nat').targetSec, 145);
  assert.equal(find('pvp-2gate-robo-blink', 'vt').secondary, 'vb');
  assert.equal(find('pvp-2gate-robo-blink', 'vb'), undefined);
  assert.equal(find('pvp-4gate-proxy-wall', 'third'), undefined);
  assert.equal(find('drill-macro-8min-150supply', 'third').targetSec, 240);
  assert.equal(find('pvt-universal-bf-chargelot-macro', 'fourth').targetSec, 400);
  assert.equal(find('pvz-universal-2vs-skytoss-turtle', 'fifth').targetSec, 510);
});

test('condensed openings respect explicit clock or supply targets', () => {
  assert.equal(find('pvp-3base-timing-punch', 'nat').targetSec, 155);
  assert.equal(find('pvz-blink-colossus-timing', 'third').targetSec, 225);
  assert.equal(find('pvz-730-150-allin', 'third').targetSec, 225);
  const base = find('pvt-tempest-mothership', 'nat');
  assert.equal(base.supply, 19);
  assert.equal(base.targetSec, null);
  assert.equal(checkpointStatus(base, 999, false, 12), 'pending');
  assert.equal(checkpointStatus(base, 999, true, 12), 'done');
});

test('local edits, copied builds and custom construction titles work without matching scouting text', () => {
  const copy = structuredClone(presets.get('pvt-blink-colossus'));
  copy.id = 'copy';
  copy.steps.reverse();
  copy.steps.find(step => step.id === 'pvt-4').timeSec = 88;
  assert.equal(buildingCheckpoints(copy)[0].targetSec, 88);
  copy.steps.find(step => step.id === 'pvt-4').title = '侦查对方是否下二矿';
  assert.equal(buildingCheckpoints(copy).some(c => c.icon === 'nat'), false);

  const steps = [
    '二矿口下水晶', '确认敌方开三矿', 'VR完成，立刻出 OB', '准备拍二矿',
    '侦查对手 + 拍下二矿基地', '下机械台 (VR) + 暮光议会 (VC)', '再下 VR', '3:45 拍三矿',
  ].map((title, i) => ({
    id: String(i), title, category: i === 4 ? 'scout' : 'build',
    timeSec: 40 + 10 * i, detail: '侦查对手是否有二矿、VF、三矿',
  }));
  assert.deepEqual(buildingCheckpoints({ id: 'custom', steps }).map(c => [c.icon, c.targetSec]), [
    ['nat', 80], ['vr', 90], ['vc', 90], ['third', 225],
  ]);
});

test('all shipped and cloud presets resolve icons and retain independent click targets', () => {
  const seed = JSON.parse(readFileSync(new URL('../cloudflare/seed/builds.json', import.meta.url), 'utf8'));
  for (const build of DEFAULT_PROTOSS_BUILDS) {
    const buildings = buildingCheckpoints(build);
    const upgrades = build.keyUpgrades.map(upgradeCheckpoint);
    assert.ok(buildings.length, build.id);
    assert.deepEqual(buildingCheckpoints(seed.find(b => b.id === build.id)), buildings);
    const items = [...buildings, ...upgrades];
    assert.equal(new Set(items.map(c => c.id)).size, items.length, build.id);
    for (const item of items) {
      assert.notEqual(item.icon, 'research', item.name);
      assert.ok(item.targetSec > 0 || item.supply > 0, item.name);
    }
  }
  assert.equal(upgradeVisual('折跃门 (WG)').icon, 'warp');
  assert.equal(upgradeVisual('双BY 空军 +1攻/+1防').secondary, 'airArmor');
  assert.equal(upgradeVisual('地面 +2 攻击').label, '地面攻+2');
  assert.equal(upgradeVisual('闪烁 / 冲锋').secondary, 'charge');
  assert.equal(upgradeVisual('训练自查').icon, 'research');
  assert.equal(upgradeCheckpoint({ name: '只在被压制时补闪烁' }).label, '只在被压制时补闪烁');
});

test('count and tile use the same status at the deadline, after it and on completion', () => {
  for (const grace of [10, 12]) {
    const status = (time, done = false) => checkpointStatus({ targetSec: 82 }, time, done, grace);
    assert.equal(status(36), 'pending');
    assert.equal(status(72), 'due');
    assert.equal(status(82 + grace), 'due');
    assert.equal(status(83 + grace), 'overdue');
    assert.equal(status(83 + grace, true), 'done');
  }
});
