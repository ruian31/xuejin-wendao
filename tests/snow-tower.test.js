import test from 'node:test';
import assert from 'node:assert/strict';
import { createSnowTower } from '../src/systems/snow-tower.js';

function harness(seed = '寒灯') {
  let actors = [];
  const results = [];
  let recoveries = 0;
  let offers = 0;
  const tower = createSnowTower(seed, {
    spawn: (kind, x, z, delay, stats) => actors.push({ kind, x, z, delay, stats }),
    signal() {},
    recover() { recoveries += 1; },
    finish: (success, reason) => results.push({ success, reason }),
    offer() { offers += 1; },
  });
  return {
    tower, results,
    get recoveries() { return recoveries; },
    get offers() { return offers; },
    takeActors() {
      const wave = actors;
      actors = [];
      return wave;
    },
  };
}

test('a cleared floor offers one of each core build without counting time at the draft', () => {
  const { tower } = harness();
  assert.equal(tower.retire(), false);
  assert.equal(tower.choose('steam'), false);
  tower.begin();
  tower.tick(6, 1);
  assert.equal(tower.run.floor, 1);
  assert.equal(tower.run.cleared, 0);
  assert.deepEqual(tower.draft().choices, []);
  tower.tick(3, 0);
  tower.tick(4, 0);
  const first = tower.draft();
  assert.equal(tower.run.elapsed, 9);
  assert.equal(first.floor, 1);
  assert.deepEqual(new Set(first.choices.map(({ id }) => id)), new Set(['steam', 'shadow', 'swords']));
  assert.deepEqual(new Set(first.choices.map(({ category }) => category)), new Set(['剑诀', '心法', '法宝']));
  assert.ok(first.choices.every(({ rank, max }) => rank === 0 && max === 3));
  assert.equal(tower.choose('tideboss'), false);
  assert.equal(tower.choose('swords'), true);
  assert.equal(tower.choose('steam'), false);
  assert.equal(tower.run.floor, 2);
  assert.equal(tower.run.build.swords, 1);
  assert.deepEqual(tower.draft().build, [{ name: '万剑归宗', rank: 1 }]);
});

test('same seeds share waves and offers, with different champions every fifth floor', () => {
  function advance(seed) {
    const state = harness(seed);
    const { tower } = state;
    tower.begin();
    const rounds = [];
    for (let floor = 1; floor <= 15; floor++) {
      const wave = state.takeActors();
      tower.tick(1, 0);
      const { choices } = tower.draft();
      rounds.push({ wave, choices });
      tower.choose(choices[0].id);
    }
    assert.equal(state.offers, 15);
    assert.equal(state.recoveries, 15);
    return rounds;
  }
  const left = advance('2026-12-03');
  assert.deepEqual(left, advance('2026-12-03'));
  assert.notDeepEqual(left, advance('2026-12-04'));
  const champions = new Set([4, 9, 14].map((index) => left[index].wave[0].kind));
  assert.deepEqual(champions, new Set(['boss', 'warden', 'tideboss']));
  assert.ok(left.every(({ wave }) => wave.length <= 6 && wave.every(({ x, z }) => Math.abs(x) < 9 && z > -16 && z < 9)));
});

test('permanent ranks cap at three and the tower continues with one-floor blessings', () => {
  const state = harness();
  const { tower } = state;
  tower.begin();
  for (let index = 0; index < 27; index++) {
    state.takeActors();
    tower.tick(1, 0);
    const { choices } = tower.draft();
    assert.equal(choices.length, 3);
    assert.equal(new Set(choices.map(({ id }) => id)).size, 3);
    assert.equal(tower.choose(choices.find(({ temporary }) => !temporary).id), true);
  }
  assert.equal(Object.keys(tower.run.build).length, 9);
  assert.ok(Object.values(tower.run.build).every((rank) => rank === 3));
  tower.tick(1, 0);
  const boons = tower.draft().choices;
  assert.ok(boons.every(({ temporary }) => temporary));
  assert.equal(tower.choose('edge'), true);
  assert.equal(tower.run.boon, 'edge');
  tower.tick(1, 0);
  assert.equal(tower.run.boon, null);
  assert.equal(tower.choose('ward'), true);
  assert.equal(tower.run.boon, 'ward');
  assert.equal(tower.run.floor, 30);
  assert.equal(tower.run.cleared, 29);
});

test('retirement and defeat report cleared floors exactly once', () => {
  const retired = harness();
  retired.tower.begin();
  retired.tower.tick(2, 0);
  assert.equal(retired.tower.retire(), true);
  assert.equal(retired.tower.retire(), false);
  assert.equal(retired.tower.fail(), false);
  assert.deepEqual(retired.results, [{ success: true, reason: '主动归山 · 已闯过 1 层。' }]);
  const defeated = harness();
  defeated.tower.begin();
  defeated.tower.tick(3, 0);
  defeated.tower.choose(defeated.tower.draft().choices[0].id);
  assert.equal(defeated.tower.fail(), true);
  assert.equal(defeated.tower.fail(), false);
  assert.deepEqual(defeated.results, [{ success: false, reason: '止步第 2 层 · 已闯过 1 层。' }]);
});
