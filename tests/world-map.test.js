import test from 'node:test';
import assert from 'node:assert/strict';
import { activeWorldAnomaly, getRegion, isRegionUnlocked, worldRegions, worldRoutes } from '../src/regions/registry.js';
import { createRegionLoader } from '../src/regions/loader.js';
import { sectCourtyardSites } from '../src/regions/sect-layout.js';
import { sectRoomByEntrance, sectRoomPlans } from '../src/regions/sect-room-plans.js';

test('world registry exposes connected regions with valid unlock rules and anomaly rotation', () => {
  assert.ok(worldRegions.length >= 7);
  for (const [a, b] of worldRoutes) {
    assert.ok(getRegion(a), `missing route start ${a}`);
    assert.ok(getRegion(b), `missing route end ${b}`);
  }
  assert.equal(isRegionUnlocked(getRegion('sect'), { maxChapter: 1 }), true);
  assert.equal(isRegionUnlocked(getRegion('market'), { maxChapter: 1 }), true);
  assert.equal(isRegionUnlocked(getRegion('mist-reef'), { maxChapter: 1 }), true);
  assert.equal(isRegionUnlocked(getRegion('north-snow'), { maxChapter: 1 }), false);
  assert.equal(isRegionUnlocked(getRegion('north-snow'), { maxChapter: 2 }), true);

  const a1 = activeWorldAnomaly(0, { maxChapter: 1 });
  const a2 = activeWorldAnomaly(30 * 60 * 1000, { maxChapter: 1 });
  assert.ok(['mist-reef', 'cold-mountain'].includes(a1.regionId));
  assert.notEqual(a1.regionId, a2.regionId);
});

test('the sect map entrances resolve to distinct walkable rooms outside the world atlas', () => {
  assert.equal(sectRoomPlans.length, 23);
  assert.equal(sectRoomByEntrance.size, sectRoomPlans.length);
  assert.equal(new Set(sectRoomPlans.map(({ id }) => id)).size, sectRoomPlans.length);
  for (const { id, name } of Object.values(sectCourtyardSites)) {
    assert.equal(sectRoomByEntrance.get(id)?.name, name);
  }
  for (const room of sectRoomPlans) {
    assert.equal(getRegion(room.id)?.room, room);
    assert.equal(worldRegions.some(({ id }) => id === room.id), false);
    assert.ok(room.stations.length);
    assert.equal(new Set(room.stations.map(({ id }) => id)).size, room.stations.length);
    const [width, depth] = room.size;
    for (const { id, x, z } of room.stations) {
      assert.ok(Math.abs(x) < width / 2 && Math.abs(z) < depth / 2, `${room.id} has an out-of-bounds station: ${id}`);
    }
  }
});

test('region loader loads lazily on demand and disposes previous region on switch', async () => {
  const removed = [];
  const scene = { remove: (node) => removed.push(node) };
  let disposedA = 0;
  let loadCallsA = 0;
  const mockRegions = {
    a: {
      id: 'a',
      async load() {
        loadCallsA += 1;
        return {
          createRegion() {
            return {
              root: { id: 'root-a' },
              dispose() { disposedA += 1; },
            };
          },
        };
      },
    },
    b: {
      id: 'b',
      async load() {
        return {
          createRegion() {
            return {
              root: { id: 'root-b' },
              dispose() {},
            };
          },
        };
      },
    },
  };

  const loader = createRegionLoader(scene, { resolveRegion: (id) => mockRegions[id] });
  const first = await loader.enter('a');
  assert.equal(first.id, 'a');
  assert.equal(loadCallsA, 1);
  assert.equal(disposedA, 0);

  const second = await loader.enter('b');
  assert.equal(second.id, 'b');
  assert.equal(disposedA, 1);
  assert.deepEqual(removed, [{ id: 'root-a' }]);

  // Re-entering 'a' reuses cached module without re-importing
  await loader.enter('a');
  assert.equal(loadCallsA, 1);

  loader.unload();
  assert.equal(loader.current, null);
  assert.equal(disposedA, 2);
});

test('a failed room build leaves the current region in place and unloading cancels an outstanding load', async () => {
  let finishLoad;
  let disposed = 0;
  const good = { createRegion: () => ({ dispose() { disposed++; } }) };
  const regions = {
    a: { id: 'a', load: async () => good },
    broken: { id: 'broken', load: async () => ({ createRegion() { throw new Error('room build failed'); } }) },
    pending: { id: 'pending', load: () => new Promise((resolve) => { finishLoad = resolve; }) },
  };
  const loader = createRegionLoader({}, { resolveRegion: (id) => regions[id] });
  await loader.enter('a');
  await assert.rejects(loader.enter('broken'), /room build failed/);
  assert.equal(loader.current.id, 'a');
  assert.equal(disposed, 0);

  const pending = loader.enter('pending');
  loader.unload();
  finishLoad(good);
  assert.equal(await pending, null);
  assert.equal(loader.current, null);
  assert.equal(disposed, 1);
});
