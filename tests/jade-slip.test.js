import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeJadeSlip, encodeJadeSlip, importJadeSlip } from '../src/story/jade-slip.js';
import { createCampaign } from '../src/story/campaign.js';
import { createCultivation } from '../src/systems/expeditions.js';
import { createRealmJourney } from '../src/systems/realms.js';
import { createDailyLedger } from '../src/systems/daily-tower.js';
import { clues } from '../src/story/story.js';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: (key) => { map.delete(key); },
  };
}

test('jade slip round-trips campaign, cultivation, realm, and daily progress across devices', () => {
  const source = memoryStorage();
  const campaign = createCampaign(() => source);
  campaign.reach('epilogue', [clues.altar, clues.bell], 'flow', { ending: 'carry' });
  const cultivation = createCultivation(() => source);
  cultivation.reward('trial', 42);
  cultivation.upgrade('health');
  const realms = createRealmJourney(() => source);
  realms.merit(55, 'story:gate');
  realms.begin();
  realms.finish(true);
  const daily = createDailyLedger(() => source);
  daily.recordRun('2026-12-03', { cleared: 5, elapsed: 120, noHit: true, mode: 'mortal' });

  const code = encodeJadeSlip(() => source);
  assert.ok(code.startsWith('XJWD1-'));

  const target = memoryStorage();
  const imported = importJadeSlip(code, () => target);
  assert.equal(imported.ok, true);
  assert.equal(imported.count, 4);

  assert.equal(createCampaign(() => target).read().ending, 'carry');
  assert.equal(createCampaign(() => target).read().training, 'flow');
  assert.equal(createCultivation(() => target).stats().maxHealth, 112);
  assert.equal(createRealmJourney(() => target).view().name, '筑基');
  assert.equal(createRealmJourney(() => target).view().insight, 55);
  assert.equal(createDailyLedger(() => target).today('2026-12-03').record.bestFloor, 5);
});

test('tampered or malformed jade slips are rejected without modifying target storage', () => {
  const source = memoryStorage();
  source.setItem('xuejin-realms', JSON.stringify({ version: 1, rank: 1, insight: 25, claimed: [] }));
  const validCode = encodeJadeSlip(() => source);
  const tampered = validCode.slice(0, -2) + (validCode.endsWith('aa') ? 'bb' : 'aa');

  assert.equal(decodeJadeSlip('').ok, false);
  assert.equal(decodeJadeSlip('XJWD2-00000000-e30').ok, false);
  assert.equal(decodeJadeSlip(tampered).ok, false);

  const target = memoryStorage();
  target.setItem('xuejin-realms', JSON.stringify({ version: 1, rank: 2, insight: 60, claimed: [] }));
  const failed = importJadeSlip(tampered, () => target);
  assert.equal(failed.ok, false);
  assert.equal(createRealmJourney(() => target).view().name, '金丹');
});
