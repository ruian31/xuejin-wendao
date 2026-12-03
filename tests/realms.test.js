import test from 'node:test';
import assert from 'node:assert/strict';
import { createHeavenlyTrial, createRealmJourney } from '../src/systems/realms.js';

function storage(raw) {
  return {
    getItem: () => raw,
    setItem(_key, value) { raw = value; },
  };
}

test('story merit is unique across reloads and realm rank persists only on successful trials', () => {
  const save = storage();
  const journey = createRealmJourney(() => save);
  assert.deepEqual(journey.view(), { rank: 0, name: '炼气', insight: 0, requirement: 20, nextName: '筑基', available: false });
  assert.equal(journey.finish(true), false);
  assert.equal(journey.merit(20, 'story:gate'), 20);
  assert.equal(journey.merit(20, 'story:gate'), 0);
  assert.equal(journey.begin(), 1);
  assert.equal(journey.begin(), null);
  assert.equal(journey.view().available, false);
  assert.equal(journey.finish(false), false);
  assert.equal(journey.view().rank, 0);
  assert.equal(journey.view().insight, 20);
  assert.equal(journey.view().available, true);

  assert.equal(journey.begin(), 1);
  const reloaded = createRealmJourney(() => save);
  assert.equal(reloaded.view().rank, 0);
  assert.equal(reloaded.merit(50, 'story:gate'), 0);
  assert.equal(reloaded.begin(), 1);
  assert.equal(reloaded.finish(true), true);
  assert.equal(createRealmJourney(() => save).view().name, '筑基');
});

test('cumulative insight unlocks all realms in order, and extra merit never skips a trial', () => {
  const save = storage();
  const journey = createRealmJourney(() => save);
  journey.merit(158);
  for (const [index, name] of ['筑基', '金丹', '元婴', '化神'].entries()) {
    assert.equal(journey.begin(), index + 1);
    assert.equal(journey.finish(true), true);
    assert.equal(journey.view().name, name);
    assert.equal(journey.view().insight, 158);
  }
  assert.equal(journey.begin(), null);
  assert.deepEqual(journey.view(), { rank: 4, name: '化神', insight: 158, requirement: 0, nextName: null, available: false });
});

test('damaged or unavailable saves preserve a valid playable journey', () => {
  const corrupt = createRealmJourney(() => storage('{bo'));
  assert.equal(corrupt.view().rank, 0);
  const impossible = createRealmJourney(() => storage(JSON.stringify({ version: 1, rank: 4, insight: 2, claimed: 7 })));
  assert.equal(impossible.view().rank, 0);
  assert.equal(impossible.view().insight, 2);
  const blocked = createRealmJourney(() => { throw new Error('Storage is disabled'); });
  assert.equal(blocked.merit(22), 22);
  assert.equal(blocked.begin(), 1);
  assert.equal(blocked.finish(true), true);
  assert.equal(blocked.view().name, '筑基');
});

function watchedTrial(rank, changePosition = () => ({ x: 0, z: 1 })) {
  const events = [];
  const trial = createHeavenlyTrial(rank, {
    position: changePosition,
    warn: (event) => events.push({ type: 'warn', at: trial.run.elapsed, event }),
    strike: (event) => events.push({ type: 'strike', at: trial.run.elapsed, event }),
    finish: (success) => events.push({ type: 'finish', at: trial.run.elapsed, success }),
    signal() {},
  });
  return { trial, events };
}

test('the warning fixes the impact position and gives the full lead time to move', () => {
  let position = { x: 1, z: 0 };
  const { trial, events } = watchedTrial(1, () => position);
  trial.begin();
  trial.tick(1.2);
  assert.equal(events[0].type, 'warn');
  position = { x: 5, z: -8 };
  trial.tick(.9);
  assert.equal(events.length, 1);
  trial.tick(.4);
  assert.equal(events[1].type, 'strike');
  assert.equal(events[0].event, events[1].event);
  assert.deepEqual([events[1].event.x, events[1].event.z], [1, 0]);
  assert.ok(Math.abs(events[1].at - events[0].at - events[0].event.lead) < 1e-9);
});

test('all four 20-second trials strike only after a warning, with denser upper tiers', () => {
  const counts = [];
  for (let rank = 1; rank <= 4; rank++) {
    const { trial, events } = watchedTrial(rank);
    trial.begin();
    trial.tick(19.99);
    assert.equal(trial.run.complete, false);
    const chronological = events.every(({ at }, index) => !index || events[index - 1].at <= at);
    assert.equal(chronological, true);
    trial.tick(.01);
    assert.equal(trial.run.elapsed, 20);
    assert.equal(trial.run.complete, true);
    assert.deepEqual(events.at(-1), { type: 'finish', at: 20, success: true });
    const strikes = events.filter(({ type }) => type === 'strike');
    const warnings = events.filter(({ type }) => type === 'warn');
    assert.equal(warnings.length, strikes.length);
    assert.ok(strikes.every(({ at, event }) => warnings.find((warning) => warning.event === event).at < at));
    counts.push(strikes.length);
  }
  assert.ok(counts.every((count, index) => !index || count > counts[index - 1]));
});

test('dying to a strike immediately stops the trial even on a large timestep', () => {
  const settled = [];
  let strikes = 0;
  const trial = createHeavenlyTrial(4, {
    warn() {},
    strike() { strikes += 1; trial.fail(); },
    finish: (success) => settled.push(success),
    position: () => ({ x: 0, z: 0 }),
    signal() {},
  });
  trial.begin();
  trial.tick(20);
  trial.retire();
  assert.equal(strikes, 1);
  assert.equal(trial.run.defeated, true);
  assert.deepEqual(settled, [false]);
});
