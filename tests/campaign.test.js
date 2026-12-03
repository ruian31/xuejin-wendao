import assert from 'node:assert/strict';
import test from 'node:test';
import { createCampaign } from '../src/story/campaign.js';
import { clues } from '../src/story/story.js';

function memory() {
  const cache = new Map();
  return {
    getItem: (key) => cache.get(key) ?? null,
    setItem: (key, value) => cache.set(key, value),
    removeItem: (key) => cache.delete(key),
  };
}

test('refresh and retry read the same clean checkpoint while journal arrays stay independent', () => {
  const storage = memory();
  const first = createCampaign(() => storage);
  assert.equal(first.read(), null);
  first.reach('gate', [clues.altar, clues.gate]);
  assert.equal(first.status, 'saved');

  const refreshed = createCampaign(() => storage);
  const journey = refreshed.read();
  assert.equal(journey.phase, 'crossing');
  assert.equal(journey.z, -27);
  assert.deepEqual(journey.journal, [clues.altar, clues.gate]);
  journey.journal.pop();
  assert.equal(refreshed.read().journal.length, 2);
  refreshed.clear();
  assert.equal(createCampaign(() => storage).read(), null);
});

test('damaged and unsupported saves do not prevent starting the game', () => {
  for (const raw of ['{', 'null', '{"version":2,"checkpoint":"gate"}', '{"version":1,"checkpoint":"__proto__"}']) {
    assert.equal(createCampaign(() => ({ getItem: () => raw })).read(), null);
  }
});

test('the sect guide resumes the right handoff before the existing north checkpoint', () => {
  const storage = memory();
  const campaign = createCampaign(() => storage);
  const handoffs = [
    ['sect-outbound', 'outbound', 'approach', 1, []],
    ['sect-report', 'report', 'sect-report', 1, [clues.bell, clues.gate]],
    ['sect-north', 'north', 'crossing', 2, [clues.bell, clues.gate]],
  ];
  for (const [checkpoint, guide, phase, chapter, journal] of handoffs) {
    campaign.reach(checkpoint, journal);
    const restored = createCampaign(() => storage).read();
    assert.equal(restored.region, 'sect');
    assert.equal(restored.guide, guide);
    assert.equal(restored.phase, phase);
    assert.equal(restored.chapter, chapter);
    assert.deepEqual(restored.journal, journal);
  }
  campaign.reach('gate', [clues.bell, clues.gate]);
  const restored = createCampaign(() => storage).read();
  assert.equal(restored.region, undefined);
  assert.equal(restored.guide, undefined);
  assert.equal(restored.z, -27);
});

test('known saves ignore duplicate or removed journal keys', () => {
  const data = { version: 1, checkpoint: 'gate', clues: ['not-a-clue', 'altar', 'altar'] };
  const campaign = createCampaign(() => ({ getItem: () => JSON.stringify(data) }));
  assert.deepEqual(campaign.read().journal, [clues.altar]);
});

test('a quota or access failure retains a usable checkpoint in the running game', () => {
  const campaign = createCampaign(() => ({
    getItem: () => null,
    setItem: () => { throw new Error('quota'); },
  }));
  campaign.reach('gate', []);
  assert.equal(campaign.status, 'unavailable');
  assert.equal(campaign.read().name, '山门');
});

test('the latest valid training choice is restored alongside the checkpoint', () => {
  const storage = memory();
  const campaign = createCampaign(() => storage);
  campaign.reach('gate', [clues.bell], 'flow');
  campaign.chooseTraining('guard');
  campaign.chooseTraining('corrupt');
  const restored = createCampaign(() => storage).read();
  assert.equal(restored.training, 'guard');
  assert.deepEqual(restored.journal, [clues.bell]);
});

test('a coastal checkpoint retains the lantern choice, route and remaining charm', () => {
  const storage = memory();
  const campaign = createCampaign(() => storage);
  campaign.reach('epilogue', [clues.warden], 'guard', { ending: 'carry' });
  assert.equal(campaign.read().screen, 'chapter-end');
  campaign.reach('court', [clues.tideWard], 'flow', { ending: 'carry', route: 'west', tideReward: true, tideWard: true });
  const restored = createCampaign(() => storage).read();
  assert.equal(restored.chapter, 3);
  assert.equal(restored.route, 'west');
  assert.equal(restored.ending, 'carry');
  assert.equal(restored.tideLow, true);
  assert.equal(restored.tideWard, true);
  assert.equal(restored.training, 'flow');
  assert.deepEqual(restored.journal, [clues.tideWard]);
});

test('a corrupt late save cannot move the player to a locked boss room', () => {
  for (const record of [
    { checkpoint: 'tide', ending: 'bad' },
    { checkpoint: 'court', ending: 'rest', route: 'bad' },
  ]) {
    const campaign = createCampaign(() => ({ getItem: () => JSON.stringify({ version: 1, ...record }) }));
    assert.equal(campaign.read(), null);
  }
});
