import * as THREE from 'three';
import { createFactionRegion } from './faction-world.js';
import { createNpcFigure } from './region-kit.js';

export function createRegion(scene) {
  const base = createFactionRegion(scene, 'leiyin');
  const duelPos = { x: 5.3, z: -1.4 };
  const duelGroup = new THREE.Group();
  duelGroup.position.set(duelPos.x, base.groundHeight(duelPos.x, duelPos.z), duelPos.z);
  base.root.add(duelGroup);
  const animDuelNpc = createNpcFigure(duelGroup, 0, 0, {
    robeColor: 0xc8c3f2,
    trimColor: 0x6f58b8,
    rotationY: -0.55,
    hasSword: true,
  });
  base.obstacles.push({ x: duelPos.x, z: duelPos.z, r: 0.44 });

  const idMap = {
    'faction-portal': { id: 'thunder-portal', label: '开启山海大舆图 · 御剑传送' },
    'faction-join': { id: 'thunder-join', label: '拜见玄霆掌律 · 拜入九霄雷音阁（引雷符+1雷+25%伤·雷伤+18%）' },
    'faction-pavilion': { id: 'thunder-pavilion', label: '进入刻符台 · 购入符箓、功法与储物袋' },
  };
  const interactables = [
    ...base.getInteractables().map((item) => ({
      ...item,
      ...(idMap[item.id] ?? {}),
    })),
    { id: 'thunder-duel', x: duelPos.x, z: duelPos.z, radius: 2.7, label: '引雷台切磋 · 挑战九霄雷使青霄' },
  ];

  return {
    ...base,
    id: 'thunder-sect',
    getInteractables: () => interactables,
    update(dt, time) {
      base.update(dt, time);
      animDuelNpc(time);
    },
  };
}
