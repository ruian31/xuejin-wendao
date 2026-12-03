import assert from 'node:assert/strict';
import test from 'node:test';
import { caveCrops, cavePlots, createCaveJourney } from '../src/systems/cave.js';

const minute = 60_000;

function fixture() {
  const values = new Map();
  const storage = { getItem: (id) => values.get(id) ?? null, setItem: (id, value) => values.set(id, value) };
  let at = 1_700_000_000_000;
  return {
    cave: () => createCaveJourney(() => storage, () => at),
    advance(minutes) { at += minutes * minute; },
    storage,
  };
}

test('each crop consumes its unique seed and matures on the original timestamp after reload', () => {
  const game = fixture();
  const cave = game.cave();
  const seeds = [];
  const crops = Object.values(caveCrops);
  crops.forEach((crop, index) => {
    assert.ok(cave.plant(cavePlots[index], crop.id, (id) => { seeds.push(id); return true; }).ok);
  });
  assert.deepEqual(seeds, ['frost_seed', 'ember_seed', 'thunder_seed']);
  assert.equal(cave.plant('plot-1', 'frost', () => assert.fail('occupied plot consumed a seed')).ok, false);
  assert.equal(cave.harvest('plot-1', () => assert.fail('young crop was collected')).ok, false);
  game.advance(4);
  assert.deepEqual(game.cave().view().plots.map((plot) => [plot.ready, plot.remainingMs]), [[true, 0], [false, minute], [false, 2 * minute]]);
  const granted = [];
  assert.ok(game.cave().harvest('plot-1', (items) => { granted.push(...items); return true; }).ok);
  assert.deepEqual(granted, [{ id: 'frost_herb', count: 2 }]);
  assert.equal(cave.harvest('plot-1', () => assert.fail('an older instance repeated the harvest')).ok, false);
});

test('seed, crop and meditation transfers only change the cave after acceptance', () => {
  const game = fixture();
  const cave = game.cave();
  assert.equal(cave.plant('plot-1', 'frost', () => false).ok, false);
  assert.equal(cave.view().plots[0].crop, null);
  assert.equal(cave.plant('unknown-plot', 'frost', () => assert.fail()).ok, false);
  assert.equal(cave.plant('plot-1', '__proto__', () => assert.fail()).ok, false);
  assert.ok(cave.plant('plot-1', 'frost', () => true).ok);
  game.advance(31);
  assert.equal(cave.harvest('plot-1', () => false).ok, false);
  assert.equal(cave.view().plots[0].ready, true);
  const nested = [];
  assert.ok(cave.harvest('plot-1', (items, receipt) => {
    assert.match(receipt, /^cave:harvest:plot-1:/);
    nested.push(cave.harvest('plot-1', () => assert.fail('nested grant repeated the crop reward')).ok);
    return items[0].count === 2;
  }).ok);
  assert.deepEqual(nested, [false]);
  assert.equal(cave.meditate(() => false).ok, false);
  assert.equal(cave.view().meditation.insight, 1);
  assert.ok(cave.meditate(() => true).ok);
  assert.equal(cave.meditate(() => assert.fail('meditation paid twice')).ok, false);
});

test('offline meditation caps at eight hours and drops unclaimed older time', () => {
  const game = fixture();
  game.cave();
  game.advance(14 * 60);
  const cave = game.cave();
  assert.equal(cave.view().meditation.capHours, 8);
  const result = cave.meditate((rewards) => {
    assert.deepEqual(rewards, { insight: 16, items: [{ id: 'frost_herb', count: 4 }] });
    return true;
  });
  assert.ok(result.ok);
  assert.equal(game.cave().view().meditation.insight, 0);
  game.advance(-11);
  assert.equal(cave.view().meditation.insight, 0);
  game.advance(41);
  assert.equal(cave.view().meditation.insight, 1);
});

test('collecting each cycle still accumulates a herb every four cycles', () => {
  const game = fixture();
  const cave = game.cave();
  for (let count = 1; count <= 4; count++) {
    game.advance(30);
    const result = cave.meditate(() => true);
    assert.equal(result.insight, 1);
    assert.equal(result.items.length, count === 4 ? 1 : 0);
  }
});

test('the three vein levels improve new plots without altering old plantings', () => {
  const game = fixture();
  const cave = game.cave();
  assert.ok(cave.plant('plot-1', 'frost', () => true).ok);
  const original = cave.view().plots[0];
  assert.equal(cave.upgrade(() => false).ok, false);
  const costs = [];
  assert.equal(cave.upgrade((cost) => { costs.push(cost); return true; }).rank.id, 2);
  assert.equal(cave.upgrade((cost) => { costs.push(cost); return true; }).rank.id, 3);
  assert.deepEqual(costs, [140, 320]);
  assert.equal(cave.upgrade(() => assert.fail('maxed vein charged for another upgrade')).ok, false);
  assert.equal(cave.view().plots[0].readyAt, original.readyAt);
  assert.equal(cave.view().plots[0].quantity, original.quantity);
  const improved = cave.plant('plot-2', 'frost', () => true).plot;
  assert.ok(improved.readyAt < original.readyAt);
  assert.equal(improved.quantity, 3);
  const restored = game.cave().view();
  assert.equal(restored.rank.id, 3);
  assert.equal(restored.plots[1].quantity, 3);
});

test('a vein upgrade collects accrued merit at its old rank before changing the cadence', () => {
  const game = fixture();
  const cave = game.cave();
  game.advance(35);
  assert.equal(cave.upgrade(() => assert.fail('an unclaimed cycle charged the fee')).ok, false);
  assert.equal(cave.meditate(() => true).insight, 1);
  assert.ok(cave.upgrade(() => true).ok);
  assert.equal(cave.view().meditation.nextMs, 20 * minute);
  game.advance(20);
  assert.equal(cave.meditate(() => true).insight, 1);
});

test('restricted storage keeps the cave playable for the current session', () => {
  let at = 0;
  const cave = createCaveJourney(() => { throw new Error('storage unavailable'); }, () => at);
  assert.equal(cave.view().saved, false);
  assert.ok(cave.plant('plot-1', 'frost', () => true).ok);
  at += 4 * minute;
  assert.ok(cave.harvest('plot-1', () => true).ok);
  assert.equal(cave.view().plots[0].crop, null);
});
