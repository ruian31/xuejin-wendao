import assert from 'node:assert/strict';
import test from 'node:test';
import { worldCycleMs, worldSky } from '../src/systems/world-clock.js';

const minute = 60_000;

test('the shared clock changes phase on exact boundaries and reports the next transition', () => {
  const phases = [
    [0, 4, 'dawn', 'day'], [4, 18, 'day', 'dusk'], [18, 22, 'dusk', 'night'],
    [22, 33, 'night', 'bloodMoon'], [33, 36, 'bloodMoon', 'dawn'],
  ];
  for (const [start, end, phase, next] of phases) {
    const sky = worldSky(start * minute);
    assert.equal(sky.phase, phase);
    assert.equal(sky.nextPhase, next);
    assert.equal(sky.relativeMs, start * minute);
    assert.equal(sky.phaseElapsedMs, 0);
    assert.equal(sky.phaseProgress, 0);
    assert.equal(sky.nextAt, end * minute);
    assert.equal(sky.remainingMs, (end - start) * minute);
    assert.equal(worldSky(end * minute - 1).phase, phase);
    assert.equal(worldSky(end * minute - 1).remainingMs, 1);
  }
});

test('the same offset has the same weather across shared cycles, with new per-night identifiers', () => {
  const offset = 34 * minute;
  const first = worldSky(offset);
  const afterReload = worldSky(offset + 29 * worldCycleMs);
  assert.equal(first.window, 0);
  assert.equal(afterReload.window, 29);
  assert.equal(afterReload.phaseWindow, '29:bloodMoon');
  assert.notEqual(first.phaseWindow, afterReload.phaseWindow);
  assert.equal(afterReload.nextAt - first.nextAt, 29 * worldCycleMs);
  assert.equal(afterReload.phase, first.phase);
  assert.equal(afterReload.light, first.light);
  assert.equal(afterReload.fogTint, first.fogTint);
});

test('rare auctions and stronger double-loot patrols are confined to the three-minute blood moon', () => {
  const normal = [0, 5, 19, 23].map((at) => worldSky(at * minute));
  for (const sky of normal) {
    assert.deepEqual([sky.marketNight, sky.patrolHealthScale, sky.patrolDamageScale, sky.lootScale], [false, 1, 1, 1]);
  }
  const bloodMoon = worldSky(33 * minute);
  assert.deepEqual([bloodMoon.marketNight, bloodMoon.patrolHealthScale, bloodMoon.patrolDamageScale, bloodMoon.lootScale], [true, 1.3, 1.3, 2]);
  assert.equal(worldSky(36 * minute - 1).marketNight, true);
  assert.equal(worldSky(36 * minute).marketNight, false);
});

test('weather fades between every pair of phases while the daylight and snow remain perceptibly different', () => {
  for (const boundary of [4, 18, 22, 33, 36]) {
    const prior = worldSky(boundary * minute - 1);
    const next = worldSky(boundary * minute);
    for (const field of ['light', 'fogTint', 'moon', 'snowfall']) assert.equal(prior[field], next[field]);
  }
  const sunny = worldSky(6 * minute);
  const snow = worldSky(20 * minute);
  const midnight = worldSky(35 * minute);
  assert.ok(sunny.light > snow.light && sunny.snowfall < snow.snowfall);
  assert.equal(midnight.moon, 1);
  assert.notEqual(midnight.fogTint, sunny.fogTint);
});

test('invalid timestamps resolve to the start of the shared clock', () => {
  for (const value of [-9, Infinity, NaN, null, '100']) assert.deepEqual(worldSky(value), worldSky(0));
});
