import test from 'node:test';
import assert from 'node:assert/strict';
import { createSectEconomy } from '../src/systems/inventory.js';
import { createTreasureVault } from '../src/systems/treasures.ts';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: (key) => { map.delete(key); },
  };
}

test('rogue identity grants free switch, higher loot/sell multipliers, and black market access', () => {
  const storage = memoryStorage();
  const econ = createSectEconomy(() => storage);
  const switched = econ.joinFaction('rogue');
  assert.equal(switched.ok, true);
  assert.equal(switched.cost, 0);
  assert.equal(econ.bonuses().lootStoneScale, 1.25);
  assert.equal(econ.bonuses().sellPriceScale, 1.2);

  econ.addItem('cold_iron', 1);
  const sold = econ.sellItem('cold_iron', 1);
  assert.equal(sold.ok, true);
  assert.equal(sold.earned, Math.round(68 * 1.2));

  econ.addStones(200);
  const blackMarketBuy = econ.buyBlackMarket('revive_pill');
  assert.equal(blackMarketBuy.ok, true);
  assert.equal(econ.count('revive_pill'), 1);
});

test('temper pill permanently boosts HP/Spirit and caps at 2 per realm rank', () => {
  const storage = memoryStorage();
  const econ = createSectEconomy(() => storage);
  econ.addItem('temper_pill', 3);

  assert.equal(econ.useTemperPill(0).ok, true);
  assert.equal(econ.useTemperPill(0).ok, true);
  assert.equal(econ.useTemperPill(0).ok, false);
  assert.equal(econ.bonuses().temperHpBonus, 30);
  assert.equal(econ.bonuses().temperSpiritBonus, 20);

  assert.equal(econ.useTemperPill(1).ok, true);
  assert.equal(econ.bonuses().temperHpBonus, 45);
});

test('treasure vault unlocks with faction discount, persists equip state, and scales sect seal & soul banner', () => {
  const storage = memoryStorage();
  const econ = createSectEconomy(() => storage);
  econ.joinFaction('rogue');
  econ.addStones(300);

  const vault = createTreasureVault(() => storage);
  assert.equal(vault.equipped().id, 'bell');

  const buyBanner = vault.unlock('soul_banner', {
    stones: econ.stones,
    factionId: 'rogue',
    ownSectFounded: false,
    spendStones: (n) => econ.spendStones(n),
  });
  assert.equal(buyBanner.ok, true);
  assert.equal(buyBanner.cost, Math.round(210 * 0.78));
  assert.equal(vault.equipped().id, 'soul_banner');
  assert.equal(vault.bonuses(0, 5).allDamageScale, 1.2);

  const lockedSeal = vault.unlock('sect_seal', {
    stones: econ.stones,
    factionId: 'rogue',
    ownSectFounded: false,
    spendStones: (n) => econ.spendStones(n),
  });
  assert.equal(lockedSeal.ok, false);

  const freeSeal = vault.unlock('sect_seal', {
    stones: econ.stones,
    factionId: 'custom',
    ownSectFounded: true,
    spendStones: (n) => econ.spendStones(n),
  });
  assert.equal(freeSeal.ok, true);
  assert.equal(vault.bonuses(6, 0).maxHealthBonus, 36);
  assert.equal(vault.bonuses(6, 0).allDamageScale, 1.15);

  const reloaded = createTreasureVault(() => storage);
  assert.equal(reloaded.equipped().id, 'sect_seal');
  assert.equal(reloaded.owns('soul_banner'), true);
});
