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
  root.name = '九霄雷音阁';
  const animations = [];
  const obstacles = [];

  const floorTex = makeStoneFloorTexture('#242440', '#16172d', '#bfa8ff');
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 44),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.82 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  // South teleport array
  animations.push(createTeleportArray(root, 0, 8.2, 0xc9b2ff));

  // Four lightning pylons around central plaza
  const pylonMat = new THREE.MeshStandardMaterial({ color: 0x4c4870, metalness: 0.35, roughness: 0.55, flatShading: true });
  const orbMat = new THREE.MeshBasicMaterial({ color: 0xd9c2ff, toneMapped: false });
  for (const [px, pz] of [[-5.6, 1.5], [5.6, 1.5], [-5.6, -7.8], [5.6, -7.8]]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 3.6, 6), pylonMat);
    col.position.set(px, 1.8, pz);
    col.castShadow = true;
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), orbMat);
    orb.position.set(px, 4.1, pz);
    root.add(col, orb);
    obstacles.push({ x: px, z: pz, r: 0.52 });
    animations.push((time) => {
      orb.position.y = 4.1 + Math.sin(time * 3.1 + px) * 0.18;
      orb.rotation.y = time * 1.9;
    });
  }

  // Central Thunder Ring
  const thunderRing = new THREE.Mesh(
    new THREE.PlaneGeometry(7.8, 7.8),
    new THREE.MeshBasicMaterial({
      map: makeRuneRingTexture('#d2baff'),
      color: 0xc2a3ff,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  thunderRing.rotation.x = -Math.PI / 2;
  thunderRing.position.set(0, 0.04, -3.2);
  root.add(thunderRing);
  animations.push((time) => {
    thunderRing.rotation.z = -time * 0.42;
  });

  // West: 雷音主阁 (Faction Elder 玄霆)
  createPavilion(root, -10.8, -2.5, '雷 音 主 阁', { roofColor: 0x2f2857, accentColor: 0xd0baff, rotationY: Math.PI / 2 });
  obstacles.push({ x: -10.8, z: -2.5, r: 3.0 });
  animations.push(createNpcFigure(root, -7.1, -2.5, { robeColor: 0xdad6f5, trimColor: 0x624da3, rotationY: Math.PI / 2 }));
  obstacles.push({ x: -7.1, z: -2.5, r: 0.45 });

  // East: 天符秘库 (Talisman Pavilion)
  createPavilion(root, 10.8, -2.5, '天 符 秘 库', { roofColor: 0x352c5e, accentColor: 0xffe29c, rotationY: -Math.PI / 2 });
  obstacles.push({ x: 10.8, z: -2.5, r: 3.0 });
  animations.push(createNpcFigure(root, 7.1, -2.5, { robeColor: 0xe6e0f7, trimColor: 0x52408a, rotationY: -Math.PI / 2, hasSword: false }));
  obstacles.push({ x: 7.1, z: -2.5, r: 0.45 });

  // North: 九霄雷台 (Sparring)
  const dais = new THREE.Mesh(
    new THREE.CylinderGeometry(4.8, 5.4, 0.32, 14),
    new THREE.MeshStandardMaterial({ color: 0x343254, roughness: 0.8, flatShading: true }),
  );
  dais.position.set(0, 0.16, -13.2);
  root.add(dais);
  animations.push(createNpcFigure(root, 0, -15.6, { robeColor: 0xc8c3f2, trimColor: 0x6f58b8, rotationY: 0 }));
  obstacles.push({ x: 0, z: -15.6, r: 0.45 });

  for (const [lx, lz] of [[-4.2, 5.2], [4.2, 5.2], [-4.8, -11.5], [4.8, -11.5]]) {
    animations.push(createLanternStand(root, lx, lz, 0xd4beff));
    obstacles.push({ x: lx, z: lz, r: 0.28 });
  }
  for (const [px, pz, s] of [[-13, 7, 1.15], [13, 7, 1.15], [-13, -12, 1.25], [13, -12, 1.25]]) {
    createSnowPine(root, px, pz, s);
    obstacles.push({ x: px, z: pz, r: 0.8 * s });
  }

  scene.add(root);

  const interactables = [
    { id: 'thunder-portal', x: 0, z: 8.2, radius: 3.2, label: '开启山海大舆图 · 御剑传送' },
    { id: 'thunder-join', x: -7.1, z: -2.5, radius: 2.9, label: '拜见玄霆阁主 · 拜入九霄雷音阁（引雷符+1雷+25%伤·雷伤+18%）' },
    { id: 'thunder-pavilion', x: 7.1, z: -2.5, radius: 2.9, label: '进入天符秘库（购入符箓、功法与储物袋）' },
    { id: 'thunder-duel', x: 0, z: -14.8, radius: 3.2, label: '九霄雷台切磋 · 挑战雷使青霄' },
  ];

  return {
    id: 'thunder-sect',
    name: '九霄雷音阁',
    root,
    fogColor: 0x1c1b33,
    spawn: { x: 0, z: 4.6 },
    bounds: { minX: -14, maxX: 14, minZ: -17.5, maxZ: 12 },
    obstacles,
    groundHeight: () => 0,
    zoneAt(x, z) {
      if (z < -9) return '九霄雷音阁 · 九霄雷台';
      if (x < -4) return '九霄雷音阁 · 雷音主阁';
      if (x > 4) return '九霄雷音阁 · 天符秘库';
      return '九霄雷音阁 · 引雷法坪';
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
