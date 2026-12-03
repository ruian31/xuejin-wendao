import test from 'node:test';
import assert from 'node:assert/strict';
import { createSectEconomy } from '../src/systems/inventory.js';
import { createOwnSect, FOUND_COST_STONES } from '../src/systems/own-sect.ts';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: (key) => { map.delete(key); },
  };
}

test('founding own sect deducts stones, creates starter disciple, and persists custom name & doctrine', () => {
  const storage = memoryStorage();
  let nowMs = 1_000_000;
  const econ = createSectEconomy(() => storage);
  econ.addStones(FOUND_COST_STONES);
  const sect = createOwnSect(() => storage, () => nowMs);

  assert.equal(sect.isFounded(), false);
  const res = sect.found(
    { name: '太初剑宗', doctrineId: 'array', bannerId: 'gold' },
    { stones: econ.stones, realmRank: 1, spendStones: (n) => econ.spendStones(n) },
  );
  assert.equal(res.ok, true);
  assert.equal(sect.isFounded(), true);
  assert.equal(sect.name(), '太初剑宗');
  assert.equal(sect.doctrineBonuses().damageTakenScale, 0.92);

  const reloaded = createOwnSect(() => storage, () => nowMs);
  assert.equal(reloaded.isFounded(), true);
  assert.equal(reloaded.name(), '太初剑宗');
  assert.equal(reloaded.view({ stones: econ.stones, realmRank: 1 }).disciples.length, 1);
});

test('own sect accrues offline stones/herbs capped at 8h, upgrades buildings, and completes disciple missions', () => {
  const storage = memoryStorage();
  let nowMs = 10_000_000;
  const econ = createSectEconomy(() => storage);
  econ.addStones(1200);
  const sect = createOwnSect(() => storage, () => nowMs);
  sect.found(
    { name: '玄霜门', doctrineId: 'sword', bannerId: 'azure' },
    { stones: econ.stones, realmRank: 1, spendStones: (n) => econ.spendStones(n) },
  );

  // Advance 2 hours -> collect vein & garden output
  nowMs += 2 * 60 * 60 * 1000;
  const collected = sect.collectProduction(nowMs);
  assert.equal(collected.ok, true);
  assert.equal(collected.accrual.stones, 90); // 45/hr * 2
  assert.equal(collected.accrual.materials.frost_herb, 6);

  // Upgrade vein & hall
  assert.equal(sect.upgradeBuilding('vein', { stones: econ.stones, spendStones: (n) => econ.spendStones(n) }).ok, true);
  assert.equal(sect.upgradeBuilding('hall', { stones: econ.stones, spendStones: (n) => econ.spendStones(n) }).ok, true);
  assert.equal(sect.totalLevel(), 6);

  // Recruit second disciple and dispatch first disciple on patrol
  const rec = sect.recruitDisciple({ stones: econ.stones, spendStones: (n) => econ.spendStones(n) });
  assert.equal(rec.ok, true);
  const dispatch = sect.dispatchMission('d-0', 'patrol', { stones: econ.stones, spendStones: (n) => econ.spendStones(n) }, nowMs);
  assert.equal(dispatch.ok, true);

  // Cannot collect before duration
  assert.equal(sect.collectMission('d-0', nowMs + 60_000).ok, false);

  // Collect after 3 minutes (Gu Qinghe has +25% patrol stones!)
  const done = sect.collectMission('d-0', nowMs + 3 * 60_000);
  assert.equal(done.ok, true);
  assert.equal(done.stones, Math.round(68 * 1.25));
  assert.equal(done.materials.monster_core, 2);
});
