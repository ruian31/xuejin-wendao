import test from 'node:test';
import assert from 'node:assert/strict';
import { createCultivation, createExpedition, mirrorCache } from '../src/systems/expeditions.js';

function run(id) {
  const enemies = [];
  const results = [];
  const recovery = [];
  const expedition = createExpedition(id, {
    spawn: (...parameters) => enemies.push(parameters),
    signal() {},
    recover: () => recovery.push(true),
    finish: (success) => results.push(success),
  });
  return { expedition, enemies, results, recovery };
}

test('the three trials allow recovery between waves and complete only once', () => {
  const { expedition, enemies, results, recovery } = run('trial');
  expedition.begin();
  assert.equal(enemies.length, 2);
  for (const waveTotal of [5, 8]) {
    expedition.tick(.1, 0);
    assert.ok(expedition.run.rest > 0);
    expedition.tick(2.1, 0);
    assert.equal(enemies.length, waveTotal);
  }
  expedition.tick(.2, 1);
  assert.deepEqual(results, []);
  expedition.tick(.2, 0);
  expedition.fail();
  assert.deepEqual(results, [true]);
  assert.equal(recovery.length, 2);
});

test('each mirror needs its own element, and its seal cannot be claimed while defended', () => {
  const { expedition, enemies, results } = run('mirror');
  expedition.openCache();
  assert.equal(expedition.run.cache, true);
  expedition.interact('thunder', 0);
  assert.equal(enemies.length, 0);
  for (const [i, element] of ['frost', 'fire', 'thunder'].entries()) {
    expedition.interact(element, 0);
    expedition.interact(element, 1);
    assert.equal(expedition.run.seals, i);
    expedition.interact(element, 0);
    assert.equal(expedition.run.seals, i + 1);
  }
  assert.deepEqual(results, []);
  expedition.interact('thunder', 0);
  assert.deepEqual(results, [true]);
});

test('star expedition can time out and a new attempt stops timing after the final light', () => {
  const failed = run('star');
  failed.expedition.tick(18, 0);
  assert.deepEqual(failed.results, [false]);
  const { expedition, enemies, results } = run('star');
  expedition.tick(15, 0);
  expedition.interact('frost', 0);
  assert.equal(expedition.run.timer, 14);
  expedition.interact('frost', 0);
  expedition.interact('frost', 0);
  assert.equal(enemies[0][0], 'warden');
  expedition.tick(50, 1);
  assert.deepEqual(results, []);
  expedition.tick(.1, 0);
  assert.deepEqual(results, [true]);
});

test('first and repeat rewards, route unlocks, best times and upgrades survive reload', () => {
  const keys = new Map();
  const storage = { getItem: (key) => keys.get(key), setItem: (key, value) => keys.set(key, value) };
  let cultivation = createCultivation(() => storage);
  assert.ok(cultivation.unlocked('trial', 1));
  assert.ok(!cultivation.unlocked('mirror', 1));
  assert.ok(cultivation.unlocked('mirror', 2));
  assert.equal(cultivation.upgrade('health'), null);
  assert.equal(cultivation.reward('trial', 42).earned, 26);
  assert.equal(cultivation.reward('trial', 40.4).earned, 12);
  assert.ok(cultivation.unlocked('mirror', 1));
  assert.equal(cultivation.upgrade('health').level, 1);
  assert.equal(cultivation.reward('mirror', 57, mirrorCache.bonus).earned, 52);
  assert.equal(cultivation.upgrade('damage').level, 1);
  assert.ok(cultivation.unlocked('star', 1));
  cultivation = createCultivation(() => storage);
  assert.deepEqual(cultivation.stats(), { maxHealth: 112, maxSpirit: 100, damageScale: 1.06 });
  const profile = cultivation.view(1, false, false);
  assert.equal(profile.activities[0].best, 41);
  assert.equal(profile.activities[0].completions, 2);
  assert.equal(profile.essence, 50);
});

test('tower records rank by floor before time and failed climbs keep a smaller reward', () => {
  const keys = new Map();
  const storage = { getItem: (key) => keys.get(key), setItem: (key, value) => keys.set(key, value) };
  const cultivation = createCultivation(() => storage);
  assert.equal(cultivation.towerReward(0, 20, false).earned, 0);
  assert.equal(cultivation.towerReward(5, 55, true).earned, 55);
  assert.equal(cultivation.towerReward(4, 20, true).recordSet, false);
  assert.equal(cultivation.towerReward(6, 75, false).earned, 38);
  const profile = createCultivation(() => storage).view(1, false, false);
  const tower = profile.activities.find((activity) => activity.id === 'tower');
  assert.deepEqual([tower.highestFloor, tower.best, tower.completions], [6, 75, 3]);
});
