import test from 'node:test';
import assert from 'node:assert/strict';
import { createLifeSkills } from '../src/systems/life-skills.ts';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
  };
}

test('life skills: daily fortune draws once per day, Dao encounters grant rewards & shift Dao Heart', () => {
  const storage = memoryStorage();
  const ls = createLifeSkills(() => storage);
  const now = Date.UTC(2026, 11, 6, 4, 0, 0);

  const f1 = ls.drawDailyFortune(now, 0);
  assert.equal(f1.ok, true);
  assert.equal(f1.fortune.id, 'qi');
  assert.equal(f1.bonusStones, 25);
  assert.equal(ls.bonuses(now).qiScale, 1.3);

  // Second draw on same day fails
  const f2 = ls.drawDailyFortune(now + 3600_000, 1);
  assert.equal(f2.ok, false);

  // Dao encounter choice
  const enc = ls.currentEncounter(now);
  assert.equal(enc.ready, true);
  const pick = ls.resolveEncounter(enc.encounter.choices[0].id, now);
  assert.equal(pick.ok, true);
  assert.equal(ls.view(now).daoClarity, 1);

  // Cooldown active immediately after
  assert.equal(ls.currentEncounter(now + 10_000).ready, false);
  assert.equal(ls.currentEncounter(now + 95_000).ready, true);
});

test('life skills: alchemy fire-control quality, fishing catches, and rotating market/trader offers', () => {
  const storage = memoryStorage();
  const ls = createLifeSkills(() => storage);
  const now = Date.UTC(2026, 11, 6, 5, 0, 0);

  let stones = 200;
  const items = { frost_herb: 3, monster_core: 2 };
  const spendStones = (n) => {
    if (stones < n) return false;
    stones -= n;
    return true;
  };
  const consumeItem = (id, qty = 1) => {
    if ((items[id] ?? 0) < qty) return false;
    items[id] -= qty;
    return true;
  };

  // High accuracy alchemy produces 极品 (3 pills) + bonus stones
  const craft = ls.resolveAlchemy('craft_healing', 95, {
    stones,
    items,
    spendStones,
    consumeItem,
    factionAlchemyBonus: 1,
    now,
  });
  assert.equal(craft.ok, true);
  assert.equal(craft.quality, '极品');
  assert.equal(craft.yieldCount, 4); // 3 base + 1 faction bonus
  assert.ok(craft.bonusStones > 0);

  // Fishing perfect catch with rare seed yields gear drop
  const catchRes = ls.resolveFishing('perfect', now, 5);
  assert.equal(catchRes.caught, true);
  assert.equal(catchRes.gearDrop, true);

  // Market quotes have exactly 2 surging items
  const quotes = ls.marketQuotes(now);
  assert.equal(quotes.filter((q) => q.trend === 'surge').length, 2);

  // Trader offer can be purchased once per 15-min slot
  const offers = ls.traderOffers(now);
  assert.equal(offers.length, 3);
  const buy1 = ls.buyTraderOffer(offers[0].id, { stones, spendStones, now });
  assert.equal(buy1.ok, true);
  const buy2 = ls.buyTraderOffer(offers[0].id, { stones, spendStones, now });
  assert.equal(buy2.ok, false);

  // Reload preserves progress
  const reloaded = createLifeSkills(() => storage);
  assert.equal(reloaded.view(now).fishingCount, 1);
  assert.equal(reloaded.view(now).alchemyCount, 1);
});
