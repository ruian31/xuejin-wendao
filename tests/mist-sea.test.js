import test from 'node:test';
import assert from 'node:assert/strict';
import { constrainMistSeaGap, createMistSeaState, isOverMistSeaGap, mistBeacons } from '../src/story/mist-sea-story.js';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => { map.set(key, String(value)); },
  };
}

test('mist sea chasm blocks walking until frost bridge is frozen or player flies over it', () => {
  const pos = { x: 0, z: -4.2 };
  constrainMistSeaGap(pos, -2.5, 0.38, { iceBridge: false, flying: false });
  assert.equal(pos.z, -3.2);
  assert.equal(isOverMistSeaGap({ x: 0, z: -5.5 }, { iceBridge: false }), true);

  // Walking across works once iceBridge is frozen
  const walkBridge = { x: 0.8, z: -5.5 };
  constrainMistSeaGap(walkBridge, -2.5, 0.38, { iceBridge: true, flying: false });
  assert.equal(walkBridge.z, -5.5);
  assert.equal(isOverMistSeaGap({ x: 0.8, z: -5.5 }, { iceBridge: true }), false);

  // Flying bypasses chasm even without iceBridge
  const flyAcross = { x: 5.0, z: -6.0 };
  constrainMistSeaGap(flyAcross, -2.5, 0.38, { iceBridge: false, flying: true });
  assert.equal(flyAcross.z, -6.0);
});

test('lighting all three beacons clears mist, unlocks boss, and persists ledger completion', () => {
  const store = memoryStorage();
  const sea = createMistSeaState(() => store);
  assert.equal(sea.view().iceBridge, false);
  assert.equal(sea.freezeBridge(), true);
  assert.equal(sea.freezeBridge(), false);

  let lastFog = sea.view().fogDensity;
  for (const beacon of mistBeacons) {
    const lit = sea.lightBeacon(beacon.id);
    assert.ok(lit);
    assert.ok(sea.view().fogDensity < lastFog);
    lastFog = sea.view().fogDensity;
  }
  assert.equal(sea.view().allLit, true);
  assert.equal(sea.claimLedger().ok, false);

  sea.markBossDefeated();
  const firstClaim = sea.claimLedger();
  assert.equal(firstClaim.ok, true);
  assert.equal(firstClaim.firstTime, true);
  assert.equal(firstClaim.reward.stones, 145);

  const reloaded = createMistSeaState(() => store);
  assert.equal(reloaded.view().cleared, true);
  assert.equal(reloaded.view().claimedLedger, true);
});
