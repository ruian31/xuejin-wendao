import test from 'node:test';
import assert from 'node:assert/strict';
import { createDailyLedger, dailyDateKey, dailySeedForDate } from '../src/systems/daily-tower.js';
import { createSnowTower } from '../src/systems/snow-tower.js';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: (key) => { map.delete(key); },
  };
}

test('same date produces identical daily seed, waves, and draft offers across sessions', () => {
  const seedA = dailySeedForDate('2026-12-03');
  const seedB = dailySeedForDate(new Date(2026, 11, 3, 18, 30));
  const seedNext = dailySeedForDate('2026-12-04');
  assert.equal(seedA, seedB);
  assert.notEqual(seedA, seedNext);

  const runWith = (seed) => {
    const spawns = [];
    const tower = createSnowTower(seed, {
      spawn: (kind, x, z) => spawns.push([kind, x, z]),
      recover() {},
      signal() {},
      finish() {},
      offer() {},
    });
    tower.begin();
    tower.tick(2, 0);
    const firstOffers = tower.draft().choices.map((item) => item.id);
    tower.choose(firstOffers[0]);
    return { spawns, firstOffers };
  };
  assert.deepEqual(runWith(seedA), runWith(seedB));
});

test('daily ledger ranks by floor, then no-hit, then faster time, and tracks mortal mode separately', () => {
  const store = memoryStorage();
  const ledger = createDailyLedger(() => store);
  const day = dailyDateKey('2026-12-03');

  const first = ledger.recordRun(day, { cleared: 3, elapsed: 95, noHit: false, mode: 'standard' });
  assert.equal(first.recordSet, true);
  assert.equal(first.record.bestFloor, 3);
  assert.equal(first.record.bestSeconds, 95);
  assert.equal(first.record.noHit, false);

  // Same floor with noHit beats hit run even if slightly slower
  const noHitRun = ledger.recordRun(day, { cleared: 3, elapsed: 110, noHit: true, mode: 'mortal' });
  assert.equal(noHitRun.recordSet, true);
  assert.equal(noHitRun.record.noHit, true);
  assert.equal(noHitRun.record.mortalBestFloor, 3);

  // Same floor and noHit but faster beats previous time
  const fasterNoHit = ledger.recordRun(day, { cleared: 3, elapsed: 80, noHit: true, mode: 'standard' });
  assert.equal(fasterNoHit.recordSet, true);
  assert.equal(fasterNoHit.record.bestSeconds, 80);

  // Reloading preserves exact record
  const reloaded = createDailyLedger(() => store).today(day);
  assert.equal(reloaded.record.bestFloor, 3);
  assert.equal(reloaded.record.bestSeconds, 80);
  assert.equal(reloaded.record.noHit, true);
  assert.equal(reloaded.record.mortalBestFloor, 3);
  assert.equal(reloaded.record.attempts, 3);
});
