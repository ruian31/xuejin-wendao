import test from 'node:test';
import assert from 'node:assert/strict';
import { nearestSectInteraction, sectLandmarkLanding } from '../src/regions/sect-navigation.js';
import { constrainSectPoint, observatory, sectBounds, sectGroundHeight, sectMapBounds, sectOutline } from '../src/regions/sect-layout.js';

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

test('the southern approach narrows with the terrace, while the central and side routes stay open', () => {
  for (const point of [{ x: 0, z: 13.85 }, { x: -17.6, z: 5.1 }, { x: 6.25, z: -15 }, { x: 15.3, z: -11 }]) {
    assert.deepEqual(constrainSectPoint({ ...point }, .44), point);
  }
  const outside = { x: 19, z: 17 };
  assert.ok(constrainSectPoint({ ...outside }, .44).x < 12);
  const target = { ...outside, id: 'off-edge', radius: .5 };
  assert.equal(sectLandmarkLanding(target, [target], { bounds: sectBounds, obstacles: [], constrainPoint: constrainSectPoint }), null);
});

test('the map frames the terrace and the observatory steps can be reached from the path', () => {
  assert.ok(sectOutline.every(([x, z]) => x > sectMapBounds.minX && x < sectMapBounds.maxX
    && z > sectMapBounds.minZ && z < sectMapBounds.maxZ));
  const { x, z } = observatory;
  assert.deepEqual([3.1, 2.77, 2.34, 0].map((offset) => sectGroundHeight(x, z + offset)), [0, .23, .51, .88]);
});
