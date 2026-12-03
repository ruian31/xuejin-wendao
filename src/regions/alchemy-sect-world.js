import * as THREE from 'three';
import { createFactionRegion } from './faction-world.js';
import { createNpcFigure } from './region-kit.js';

export function createRegion(scene) {
  const base = createFactionRegion(scene, 'danxia');
  const duelPos = { x: -5.4, z: -4.2 };
  const duelGroup = new THREE.Group();
  duelGroup.position.set(duelPos.x, base.groundHeight(duelPos.x, duelPos.z), duelPos.z);
  base.root.add(duelGroup);
  const animDuelNpc = createNpcFigure(duelGroup, 0, 0, {
    robeColor: 0xf0c2a8,
    trimColor: 0x9c3728,
    rotationY: 0.65,
    hasSword: true,
  });
  base.obstacles.push({ x: duelPos.x, z: duelPos.z, r: 0.44 });

  const idMap = {
    'faction-portal': { id: 'alchemy-portal', label: '开启山海大舆图 · 御剑传送' },
    'faction-join': { id: 'alchemy-join', label: '拜见赤阳执炉 · 拜入丹霞赤焰谷（炼丹多成1枚·火伤+18%）' },
    'faction-pavilion': { id: 'alchemy-furnace', label: '进入凝丹殿 · 借赤焰真火炼丹铸剑' },
  };
  const interactables = [
    ...base.getInteractables().map((item) => ({
      ...item,
      ...(idMap[item.id] ?? {}),
    })),
    { id: 'alchemy-duel', x: duelPos.x, z: duelPos.z, radius: 2.7, label: '真火坪切磋 · 挑战丹霞护法炎璃' },
  ];

  return {
    ...base,
    id: 'alchemy-sect',
    getInteractables: () => interactables,
    update(dt, time) {
      base.update(dt, time);
      animDuelNpc(time);
    },
  };
}
