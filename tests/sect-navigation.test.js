import test from 'node:test';
import assert from 'node:assert/strict';
import { nearestSectInteraction, sectLandmarkLanding } from '../src/regions/sect-navigation.js';

test('landmark travel lands within reach on the intended side of overlapping interactions', () => {
  const entrance = { id: 'entrance', x: 0, z: 0, radius: 2.8 };
  const neighbor = { id: 'neighbor', x: 0, z: 1.5, radius: 2.8 };
  const points = [neighbor, entrance];
  const obstacle = { x: 0, z: 0, r: .8 };
  const bounds = { minX: -4, maxX: 4, minZ: -4, maxZ: 4 };

  const landing = sectLandmarkLanding(entrance, points, { bounds, obstacles: [obstacle] });
  assert.ok(landing);
  assert.ok(Math.hypot(landing.x, landing.z) >= obstacle.r + .44);
  assert.equal(nearestSectInteraction(points, landing.x, landing.z), entrance);
});

test('landmark travel declines a landing with no walkable point inside the region', () => {
  const entrance = { id: 'entrance', x: 0, z: 0, radius: 2.8 };
  const bounds = { minX: -1, maxX: 1, minZ: -1, maxZ: 1 };
  const obstacle = { x: 0, z: 0, r: 1 };

  assert.equal(sectLandmarkLanding(entrance, [entrance], { bounds, obstacles: [obstacle] }), null);
});
