import test from 'node:test';
import assert from 'node:assert/strict';
import { createSectEconomy } from '../src/systems/inventory.js';
import { createCultivationV2, majorRealms } from '../src/systems/cultivation-v2.ts';

function memoryStorage(seed = {}) {
  const map = new Map(Object.entries(seed));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: (key) => { map.delete(key); },
  };
}

test('cultivation-v2 starts at Mortal, unlocks abilities progressively per major realm up to Mahayana (大乘)', () => {
  const storage = memoryStorage();
  const econ = createSectEconomy(() => storage);
  econ.addStones(50000);
  const cult = createCultivationV2(() => storage);

  // Start as 凡人: no spirit pool, no flight, no spells, no nascent soul
  let v = cult.view();
  assert.equal(v.name, '凡人');
  assert.equal(v.capabilities.canSpiritPool, false);
  assert.equal(v.capabilities.canFlight, false);
  assert.equal(v.capabilities.canSpells, false);

  // Cultivate once -> 引气入体 -> 炼气一层
  const r1 = cult.cultivate({ stones: econ.stones, spendStones: (n) => econ.spendStones(n) });
  assert.equal(r1.ok, true);
  assert.equal(r1.leveledUp, true);
  v = cult.view();
  assert.equal(v.fullLabel, '炼气一层');
  assert.equal(v.capabilities.canSpiritPool, true);
  assert.equal(v.capabilities.canFlight, false);
  assert.equal(v.capabilities.canRelic, false);
  assert.equal(v.capabilities.canSpells, false);

  // Advance 炼气一层 -> 十层圆满 -> 筑基一层 (unlocks flight & low-tier relics!)
  for (let i = 0; i < 10; i++) {
    cult.cultivate({ stones: econ.stones, spendStones: (n) => econ.spendStones(n) });
  }
  assert.equal(cult.view().fullLabel, '炼气十层');
  assert.equal(cult.canBreakthroughMajor(), true);
  assert.equal(cult.completeMajorBreakthrough().ok, true);
  v = cult.view();
  assert.equal(v.fullLabel, '筑基一层');
  assert.equal(v.capabilities.canFlight, true);
  assert.equal(v.capabilities.canRelic, true);
  assert.equal(v.capabilities.canSpells, false);

  // Advance 筑基 -> 金丹 (unlocks elemental spells!)
  for (let i = 0; i < 10; i++) cult.cultivate({ stones: econ.stones, spendStones: (n) => econ.spendStones(n) });
  assert.equal(cult.completeMajorBreakthrough().ok, true);
  v = cult.view();
  assert.equal(v.fullLabel, '金丹一层');
  assert.equal(v.capabilities.canSpells, true);
  assert.equal(v.capabilities.hasNascentSoul, false);

  // Advance all the way to 大乘 (rank 8)
  while (cult.view().rank < majorRealms.length - 1) {
    for (let i = 0; i < 10; i++) cult.cultivate({ stones: econ.stones, spendStones: (n) => econ.spendStones(n) });
    assert.equal(cult.completeMajorBreakthrough().ok, true);
  }
  assert.equal(cult.view().name, '大乘');
  assert.equal(cult.view().capabilities.canMahayana, true);
});

test('Nascent Soul (元婴) grants second life on first fatal blow and drops 1 major realm while retaining core abilities on second death', () => {
  const storage = memoryStorage();
  const econ = createSectEconomy(() => storage);
  econ.addStones(20000);
  const cult = createCultivationV2(() => storage);

  // Reach 元婴一层
  cult.cultivate({ stones: econ.stones, spendStones: (n) => econ.spendStones(n) }); // -> 炼气一层
  for (let major = 1; major < 4; major++) {
    for (let i = 0; i < 10; i++) cult.cultivate({ stones: econ.stones, spendStones: (n) => econ.spendStones(n) });
    cult.completeMajorBreakthrough();
  }
  assert.equal(cult.view().fullLabel, '元婴一层');
  assert.equal(cult.view().capabilities.hasNascentSoul, true);

  // First fatal blow -> 元婴出窍 (second life!)
  const first = cult.handleFatalBlow();
  assert.equal(first.outcome, 'nascent-escape');
  assert.equal(cult.view().soulForm, true);
  assert.equal(cult.view().rank, 4);

  // Second fatal blow while in soulForm -> 兵解跌落一个大境界 (元婴 -> 金丹十层), retains spells/flight/relics!
  const second = cult.handleFatalBlow();
  assert.equal(second.outcome, 'realm-drop');
  assert.equal(cult.view().fullLabel, '金丹十层');
  assert.equal(cult.view().fallsCount, 1);
  assert.equal(cult.view().capabilities.canSpells, true);
  assert.equal(cult.view().capabilities.canFlight, true);
  assert.equal(cult.view().capabilities.canRelic, true);
});
