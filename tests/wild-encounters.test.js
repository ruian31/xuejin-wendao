import assert from 'node:assert/strict';
import test from 'node:test';
import { createWildEncounter, wildEncounterSeed } from '../src/systems/wild-encounters.js';

const has = (visit, id) => visit.nodes().some((node) => node.id === `encounter:${id}`);

function findSeed(id, match) {
  for (let seed = 0; seed < 120; seed++) {
    const visit = createWildEncounter({ seed });
    const node = visit.nodes().find((entry) => entry.id === `encounter:${id}`);
    if (node && (!match || match(node))) return seed;
  }
  throw new Error(`No test seed for ${id}`);
}

test('ten-minute forest rotations are reproducible and choose two or three unique encounters', () => {
  assert.equal(wildEncounterSeed('mist-reef', 601000), wildEncounterSeed('mist-reef', 1199000));
  assert.notEqual(wildEncounterSeed('mist-reef', 601000), wildEncounterSeed('mist-reef', 1200000));
  const schedules = new Set();
  for (let window = 0; window < 40; window++) {
    const seed = wildEncounterSeed('mist-reef', window * 600000);
    const visit = createWildEncounter({ seed });
    assert.deepEqual(visit.nodes(), createWildEncounter({ seed }).nodes());
    const ids = visit.nodes().map((node) => node.id);
    assert.ok(ids.length === 2 || ids.length === 3);
    assert.equal(new Set(ids).size, ids.length);
    schedules.add(ids.join(','));
  }
  assert.ok(schedules.size >= 3);
});

test('remains pay a single validated claim and are absent on a return to the same rotation', () => {
  const seed = findSeed('remains');
  const saved = new Set();
  let total = 0;
  const visit = createWildEncounter({ seed, hooks: { claim(key, reward) {
    saved.add(key);
    total += reward.stones;
    return true;
  } } });
  const result = visit.interact('encounter:remains');
  assert.equal(result.code, 'remains');
  assert.ok(result.message && result.reward.insight > 0 && total > 0);
  assert.equal(visit.interact('encounter:remains').code, 'gone');
  assert.equal(has(createWildEncounter({ seed, claimed: saved }), 'remains'), false);
  assert.ok(createWildEncounter({ seed: `${seed}-other`, claimed: saved }).nodes().every((node) => !saved.has(node.key)));
});

test('help costs a healing pill, and only a later visit exposes the favor cache', () => {
  const seed = findSeed('traveler');
  let pills = 0, helped = false, pending = false, treasure = 0;
  const hooks = {
    help() {
      if (helped || pills < 1) return false;
      pills -= 1;
      helped = pending = true;
      return true;
    },
    claimCache(reward) {
      if (!pending) return false;
      pending = false;
      treasure += reward.stones;
      return true;
    },
  };
  const firstVisit = createWildEncounter({ seed, hooks });
  assert.equal(firstVisit.interact('encounter:traveler').code, 'needs-pill');
  assert.equal(has(firstVisit, 'traveler'), true);
  pills = 1;
  assert.equal(firstVisit.interact('encounter:traveler').code, 'helped');
  assert.equal(pills, 0);
  assert.equal(has(firstVisit, 'traveler'), false);
  assert.equal(has(firstVisit, 'stash'), false);
  const nextVisit = createWildEncounter({ seed: seed + 1, alreadyHelped: helped, mapPending: pending, hooks });
  assert.equal(has(nextVisit, 'traveler'), false);
  assert.equal(has(nextVisit, 'stash'), true);
  assert.match(nextVisit.view().mapHint, /藏宝图.*寒霜妖林/);
  assert.equal(nextVisit.interact('encounter:stash').code, 'treasure');
  assert.equal(nextVisit.view().mapHint, '');
  assert.equal(nextVisit.interact('encounter:stash').code, 'gone');
  assert.equal(treasure, 84);
});

test('both contest variants require clearing the tagged wave and collecting before the deadline', () => {
  for (const kind of ['herb', 'metal']) {
    const seed = findSeed('contest', (node) => node.kind === kind);
    const claimed = [];
    const visit = createWildEncounter({ seed, hooks: { claim(key, reward) { claimed.push({ key, reward }); return true; } } });
    const begin = visit.interact('encounter:contest');
    assert.equal(begin.code, 'fight');
    assert.ok(begin.spawns.length >= 2 && begin.spawns.every(({ x, z }) => Math.abs(x) < 15 && z > -20));
    const { seconds, remaining } = visit.view().contest;
    assert.equal(seconds, remaining);
    assert.ok(seconds >= 25 && seconds <= 35);
    assert.equal(has(visit, 'contest'), false);
    assert.equal(visit.tick(5, 1), null);
    assert.equal(visit.tick(1, 0).code, 'cache');
    assert.equal(has(visit, 'contest'), true);
    assert.equal(visit.interact('encounter:contest', { alive: 1 }).code, 'busy');
    assert.equal(visit.interact('encounter:contest', { alive: 0 }).code, 'reward');
    assert.ok((claimed.length === 1) && (claimed[0].reward.items[kind === 'herb' ? 'frost_herb' : 'cold_iron'] > 0));
    assert.equal(visit.interact('encounter:contest').code, 'gone');
    assert.equal(visit.tick(60, 0), null);
  }
});

test('the field event expires in battle or after the wave, and can be cancelled without a reward', () => {
  const seed = findSeed('contest');
  for (const stage of ['fight', 'cache', 'cancel']) {
    const visit = createWildEncounter({ seed, hooks: { claim() { throw new Error('Expired reward was paid'); } } });
    visit.interact('encounter:contest');
    if (stage === 'cache') assert.equal(visit.tick(1, 0).code, 'cache');
    const end = stage === 'cancel' ? visit.cancel() : visit.tick(31 + visit.view().contest.seconds, stage === 'fight' ? 1 : 0);
    assert.equal(end.code, 'expired');
    assert.equal(visit.view().contest.remaining, 0);
    assert.equal(visit.tick(1, 0), null);
    assert.equal(visit.interact('encounter:contest').code, 'gone');
  }
});

test('the same schedule has region-specific open field coordinates and an unknown region has no encounters', () => {
  const seed = 0;
  const forest = createWildEncounter({ seed, mapPending: true });
  const mountain = createWildEncounter({ seed, regionId: 'cold-mountain', mapPending: true });
  assert.equal(forest.nodes().length, mountain.nodes().length);
  for (const node of mountain.nodes()) {
    const equivalent = forest.nodes().find((entry) => entry.id === node.id);
    assert.notEqual(node.key, equivalent.key);
    assert.notDeepEqual([node.x, node.z], [equivalent.x, equivalent.z]);
    assert.ok(node.z >= -11.2 && node.z <= 13);
  }
  assert.match(mountain.view().mapHint, /寒灯山/);
  assert.deepEqual(createWildEncounter({ seed, regionId: 'sect', mapPending: true }).nodes(), []);
});
