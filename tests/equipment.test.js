import test from 'node:test';
import assert from 'node:assert/strict';
import { createEquipmentVault } from '../src/systems/equipment.ts';
import { createSectEconomy } from '../src/systems/inventory.js';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: (key) => { map.delete(key); },
  };
}

test('equipment vault provides starter gear, rolls boss drops, equips, enhances, and sells unused gear', () => {
  const storage = memoryStorage();
  const econ = createSectEconomy(() => storage);
  econ.addStones(1000);
  const vault = createEquipmentVault(() => storage);

  const initial = vault.view();
  assert.equal(initial.equipped.weapon?.name, '凡品·青霜剑');
  assert.equal(initial.equipped.armor?.name, '凡品·素布道衫');
  assert.equal(initial.equipped.accessory, null);

  // Roll a high-realm accessory drop -> auto-equips empty accessory slot!
  const drop = vault.rollLoot(5, { boss: true, slot: 'accessory', seed: 12345 });
  assert.equal(drop.slot, 'accessory');
  assert.ok(drop.rarity >= 2);
  assert.equal(vault.view().equipped.accessory?.uid, drop.uid);

  // Enhance drop
  const enh = vault.enhance(drop.uid, { stones: econ.stones, spendStones: (n) => econ.spendStones(n) });
  assert.equal(enh.ok, true);
  assert.equal(enh.item?.enhance, 1);

  // Cannot sell equipped item
  assert.equal(vault.sell(drop.uid).ok, false);

  // Roll second weapon, equip it, sell old starter sword for spirit stones
  const newSword = vault.rollLoot(4, { boss: true, slot: 'weapon', seed: 98765 });
  assert.equal(vault.equip(newSword.uid).ok, true);
  const sold = vault.sell('eq-1', 1.2);
  assert.equal(sold.ok, true);
  assert.ok(sold.earned > 0);

  // Reload persists equipped items & bonuses
  const reloaded = createEquipmentVault(() => storage);
  assert.equal(reloaded.view().equipped.weapon?.uid, newSword.uid);
  assert.ok(reloaded.bonuses().attackPct > 0.05);
});
