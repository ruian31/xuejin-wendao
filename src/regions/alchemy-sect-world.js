import * as THREE from 'three';
import {
  createLanternStand,
  createNpcFigure,
  createPavilion,
  createSnowPine,
  createTeleportArray,
  disposeHierarchy,
  makeRuneRingTexture,
  makeStoneFloorTexture,
} from './region-kit.js';

export function createRegion(scene) {
  const root = new THREE.Group();
  root.name = '丹霞赤焰谷';
  const animations = [];
  const obstacles = [];

  const floorTex = makeStoneFloorTexture('#3d2528', '#251519', '#f0a267');
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 44),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.86 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  // South teleport pad
  animations.push(createTeleportArray(root, 0, 8.2, 0xff9f66));

  // Center-north: 丹霞九鼎真火炉 (Grand Alchemy Cauldron)
  const furnaceBase = new THREE.Mesh(
    new THREE.CylinderGeometry(2.4, 2.9, 0.5, 12),
    new THREE.MeshStandardMaterial({ color: 0x573432, roughness: 0.78, flatShading: true }),
  );
  furnaceBase.position.set(0, 0.25, -3.5);
  const cauldron = new THREE.Mesh(
    new THREE.SphereGeometry(1.35, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0x7c4832, metalness: 0.45, roughness: 0.45, flatShading: true }),
  );
  cauldron.position.set(0, 1.35, -3.5);
  cauldron.castShadow = true;
  const fireCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.68, 0),
    new THREE.MeshBasicMaterial({ color: 0xffb36b, toneMapped: false }),
  );
  fireCore.position.set(0, 2.7, -3.5);
  const fireRing = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 6.8),
    new THREE.MeshBasicMaterial({
      map: makeRuneRingTexture('#ffb578'),
      color: 0xff8d4d,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  fireRing.rotation.x = -Math.PI / 2;
  fireRing.position.set(0, 0.04, -3.5);
  root.add(furnaceBase, cauldron, fireCore, fireRing);
  obstacles.push({ x: 0, z: -3.5, r: 2.3 });
  animations.push((time) => {
    fireRing.rotation.z = time * 0.34;
    fireCore.rotation.y = time * 1.4;
    fireCore.position.y = 2.7 + Math.sin(time * 2.8) * 0.14;
  });

  // West pavilion: 丹霞主阁 (Faction Elder 赤阳子)
  createPavilion(root, -10.5, -2.5, '丹 霞 丹 阁', { roofColor: 0x6b2c26, accentColor: 0xffc07a, rotationY: Math.PI / 2 });
  obstacles.push({ x: -10.5, z: -2.5, r: 3.0 });
  animations.push(createNpcFigure(root, -6.8, -2.5, { robeColor: 0xf4d4bd, trimColor: 0xb2432e, rotationY: Math.PI / 2, hasSword: false }));
  obstacles.push({ x: -6.8, z: -2.5, r: 0.45 });

  // East pavilion: 赤焰炼器台
  createPavilion(root, 10.5, -2.5, '赤 焰 炉 堂', { roofColor: 0x59302a, accentColor: 0xf5be75, rotationY: -Math.PI / 2 });
  obstacles.push({ x: 10.5, z: -2.5, r: 3.0 });
  animations.push(createNpcFigure(root, 6.8, -2.5, { robeColor: 0xe6ccb5, trimColor: 0x8f3a29, rotationY: -Math.PI / 2, hasSword: false }));
  obstacles.push({ x: 6.8, z: -2.5, r: 0.45 });

  // North: 丹火试剑台 (Sparring)
  const dais = new THREE.Mesh(
    new THREE.CylinderGeometry(4.8, 5.3, 0.3, 14),
    new THREE.MeshStandardMaterial({ color: 0x4c2d2e, roughness: 0.82, flatShading: true }),
  );
  dais.position.set(0, 0.15, -13.2);
  root.add(dais);
  animations.push(createNpcFigure(root, 0, -15.6, { robeColor: 0xf0c2a8, trimColor: 0x9c3728, rotationY: 0 }));
  obstacles.push({ x: 0, z: -15.6, r: 0.45 });

  for (const [lx, lz] of [[-4.2, 5.2], [4.2, 5.2], [-4.8, -8.5], [4.8, -8.5]]) {
    animations.push(createLanternStand(root, lx, lz, 0xff9b5e));
    obstacles.push({ x: lx, z: lz, r: 0.28 });
  }
  for (const [px, pz, s] of [[-13, 7, 1.15], [13, 7, 1.15], [-13, -12, 1.25], [13, -12, 1.25]]) {
    createSnowPine(root, px, pz, s);
    obstacles.push({ x: px, z: pz, r: 0.8 * s });
  }

  scene.add(root);

  const interactables = [
    { id: 'alchemy-portal', x: 0, z: 8.2, radius: 3.2, label: '开启山海大舆图 · 御剑传送' },
    { id: 'alchemy-join', x: -6.8, z: -2.5, radius: 2.9, label: '拜见赤阳长老 · 拜入丹霞赤焰谷（炼丹多成1枚·火伤+18%）' },
    { id: 'alchemy-furnace', x: 6.8, z: -2.5, radius: 2.9, label: '借赤焰真火开炉炼丹 / 铸剑' },
    { id: 'alchemy-duel', x: 0, z: -14.8, radius: 3.2, label: '丹火台切磋 · 挑战丹霞护法炎璃' },
  ];

  return {
    id: 'alchemy-sect',
    name: '丹霞赤焰谷',
    root,
    fogColor: 0x331c21,
    spawn: { x: 0, z: 4.6 },
    bounds: { minX: -14, maxX: 14, minZ: -17.5, maxZ: 12 },
    obstacles,
    groundHeight: () => 0,
    zoneAt(x, z) {
      if (z < -9) return '丹霞赤焰谷 · 丹火试剑台';
      if (x < -4) return '丹霞赤焰谷 · 丹霞主阁';
      if (x > 4) return '丹霞赤焰谷 · 赤焰炉堂';
      return '丹霞赤焰谷 · 九鼎丹坪';
    },
    getInteractables: () => interactables,
    update(_dt, time) {
      for (const fn of animations) fn(time);
    },
    dispose() {
      disposeHierarchy(root);
    },
  };
}
