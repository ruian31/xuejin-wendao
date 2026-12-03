import test from 'node:test';
import assert from 'node:assert/strict';
import { createSectEconomy } from '../src/systems/inventory.js';
import { createQuestBoard } from '../src/systems/sect-quests.js';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: (key) => { map.delete(key); },
  };
}

test('sect economy supports buying, rank-gated pavilion floors, alchemy, forging, selling, and cave meditation', () => {
  const store = memoryStorage();
  const econ = createSectEconomy(() => store);
  assert.equal(econ.view().stones, 90);
  assert.equal(econ.view().rank.name, '外门弟子');

  // Floor 2 item blocked at outer rank
  assert.equal(econ.buyItem('foundation_pill').ok, false);
  // Floor 1 purchase succeeds
  assert.equal(econ.buyItem('heal_pill').ok, true);
  assert.equal(econ.count('heal_pill'), 3);
  assert.equal(econ.consumeItem('heal_pill'), true);
  assert.equal(econ.count('heal_pill'), 2);

  // Alchemy crafting from gathered herbs
  econ.addItem('frost_herb', 2);
  const brewed = econ.craftRecipe('brew_heal');
  assert.equal(brewed.ok, true);
  assert.equal(econ.count('heal_pill'), 4);
  assert.equal(econ.count('frost_herb'), 0);

  // Market selling materials for spirit stones
  econ.addItem('monster_core', 3);
  const sold = econ.sellItem('monster_core', 2, { bonus: 1.25 });
  assert.equal(sold.ok, true);
  assert.equal(sold.earned, 75);
  assert.equal(econ.count('monster_core'), 1);

  // Promotion unlocks floor 2 & stipend
  econ.addContribution(65);
  assert.equal(econ.canPromote(), true);
  const promoted = econ.promoteSectRank();
  assert.equal(promoted.ok, true);
  assert.equal(promoted.rank.name, '内门弟子');
  assert.equal(econ.buyItem('foundation_pill').ok, true);

  // Sword forging upgrades damage bonus
  econ.addStones(300);
  econ.addItem('cold_iron', 2);
  const forged = econ.forgeNextSword();
  assert.equal(forged.ok, true);
  assert.equal(forged.sword.name, '灵器 · 寒渊剑');
  assert.equal(econ.bonuses().damageBonus, 0.12);

  // Cave meditation has cooldown
  const med1 = econ.claimCaveRewards(10_000);
  assert.equal(med1.ok, true);
  const med2 = econ.claimCaveRewards(20_000);
  assert.equal(med2.ok, false);
  const med3 = econ.claimCaveRewards(200_000);
  assert.equal(med3.ok, true);

  // Persistence check
  const reloaded = createSectEconomy(() => store);
  assert.equal(reloaded.view().rank.name, '内门弟子');
  assert.equal(reloaded.view().sword.tier, 1);
  assert.equal(reloaded.view().faction.id, 'snow_sword');
});

test('joining different sects persists faction choice and applies unique alchemy and combat bonuses', () => {
  const store = memoryStorage();
  const econ = createSectEconomy(() => store);
  assert.equal(econ.view().faction.id, 'snow_sword');
  assert.equal(econ.bonuses().parrySpiritBonus, 8);
  assert.equal(econ.bonuses().alchemyExtra, 0);

  // Switch to 丹霞赤焰谷: alchemy yields +1 extra pill
  const joinedAlchemy = econ.joinFaction('crimson_alchemy');
  assert.equal(joinedAlchemy.ok, true);
  assert.equal(econ.view().faction.name, '丹霞赤焰谷');
  econ.addItem('frost_herb', 2);
  const beforePills = econ.count('heal_pill');
  const brewed = econ.craftRecipe('brew_heal');
  assert.equal(brewed.ok, true);
  assert.equal(brewed.produced, 3);
  assert.equal(econ.count('heal_pill'), beforePills + 3);

  // Switch to 九霄雷音阁: talisman gains extra bolt & reload persists
  const joinedThunder = econ.joinFaction('nine_thunder');
  assert.equal(joinedThunder.ok, true);
  assert.equal(econ.bonuses().talismanExtraBolts, 1);
  assert.equal(createSectEconomy(() => store).view().faction.id, 'nine_thunder');
});

test('quest board tracks progress, grants rewards, and refreshes repeatable bounties', () => {
  const store = memoryStorage();
  const board = createQuestBoard(() => store);

  // Default starter bounties are active
  assert.equal(board.view().find((q) => q.id === 'bounty_wild_beasts').status, 'active');
  const updates = board.record('kill_any', 4);
  assert.equal(updates[0].ready, true);
  assert.equal(board.claim('bounty_wild_beasts').ok, true);
  assert.equal(board.view().find((q) => q.id === 'bounty_wild_beasts').status, 'available');

  // Re-accept repeatable bounty
  assert.equal(board.accept('bounty_wild_beasts').ok, true);
  // One-time quest marks done permanently
  assert.equal(board.accept('market_trade').ok, true);
  board.record('market_trade', 1);
  assert.equal(board.claim('market_trade').ok, true);
  assert.equal(board.view().find((q) => q.id === 'market_trade').status, 'done');
  assert.equal(board.accept('market_trade').ok, false);
});

test('auction debits once and the ambusher’s bag can be claimed only after victory', () => {
  const store = memoryStorage();
  let economy = createSectEconomy(() => store);
  const window = 1_500_128;
  assert.equal(economy.buyAuctionLot('egg', 91, true, window), false);
  assert.equal(economy.buyAuctionLot('egg', 63, true, window), true);
  economy = createSectEconomy(() => store);
  assert.equal(economy.stones, 27);
  assert.equal(economy.count('mutant_egg'), 1);
  assert.equal(economy.buyAuctionLot('egg', 5, true, window), false);
  assert.equal(economy.roadAmbush(), 'marked');
  assert.equal(economy.claimAmbushBag(), false);
  assert.equal(economy.defeatAmbusher(), true);
  economy = createSectEconomy(() => store);
  assert.equal(economy.claimAmbushBag(), true);
  assert.equal(economy.claimAmbushBag(), false);
  assert.equal(economy.stones, 203);
  assert.equal(economy.count('heal_pill'), 4);
});

test('rare prizes and companion training survive reload and cannot be duplicated', () => {
  const store = memoryStorage();
  let economy = createSectEconomy(() => store);
  economy.addStones(650);
  assert.ok(economy.buyAuctionLot('manual', 134, false, 1));
  assert.ok(economy.buyAuctionLot('blade', 148, false, 1));
  assert.ok(economy.buyAuctionLot('egg', 75, false, 1));
  assert.equal(economy.bonuses().swordDamageScale, 1.10);
  assert.ok(economy.forgeNextSword().ok);
  assert.equal(economy.count('ancient_blade'), 0);
  assert.equal(economy.hatchCompanion('invalid'), false);
  assert.ok(economy.hatchCompanion('crane'));
  assert.equal(economy.hatchCompanion('spirit'), false);
  assert.ok(economy.rescueFox());
  assert.equal(economy.rescueFox(), false);
  economy.addItem('monster_core');
  assert.ok(economy.companionBond(12, 'crane', true));
  assert.equal(economy.companionBond(12, 'crane', true), false);
  assert.ok(economy.equipCompanion('crane'));
  economy = createSectEconomy(() => store);
  assert.equal(economy.count('heal_pill'), 1);
  assert.deepEqual(economy.activeCompanion(), { id: 'crane', rank: 1, xp: 12, next: 18 });
  assert.equal(economy.hasCompanion('fox'), true);
});
