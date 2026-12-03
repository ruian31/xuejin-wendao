import * as THREE from 'three';
import {
  createLanternStand,
  createNpcFigure,
  createPavilion,
  createSnowPine,
  createTeleportArray,
  disposeHierarchy,
  makeStoneFloorTexture,
} from './region-kit.js';

export function createRegion(scene) {
  const root = new THREE.Group();
  root.name = '云津坊市';
  const animations = [];
  const obstacles = [];

  const floorTex = makeStoneFloorTexture('#322f3c', '#201e2b', '#e2b678');
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(42, 42),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.85 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  // Market main avenue
  const street = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 26),
    new THREE.MeshStandardMaterial({ color: 0x4b4454, roughness: 0.82 }),
  );
  street.rotation.x = -Math.PI / 2;
  street.position.set(0, 0.02, -2);
  root.add(street);

  // South teleport array
  animations.push(createTeleportArray(root, 0, 8.2, 0xf6c978));

  // West stall: 云津商会 (Sell materials + discounted pills/talismans)
  createPavilion(root, -9.2, -2.5, '云 津 商 会', { roofColor: 0x5c342f, accentColor: 0xf7cf82, rotationY: Math.PI / 2 });
  obstacles.push({ x: -9.2, z: -2.5, r: 3.0 });
  animations.push(createNpcFigure(root, -5.6, -2.5, { robeColor: 0xf2dfc0, trimColor: 0xa4543d, rotationY: Math.PI / 2, hasSword: false }));
  obstacles.push({ x: -5.6, z: -2.5, r: 0.45 });

  // East stall: 丹器奇珍铺 (Alchemy & Forging in town)
  createPavilion(root, 9.2, -2.5, '百 草 丹 阁', { roofColor: 0x2b4a4a, accentColor: 0x9cebd6, rotationY: -Math.PI / 2 });
  obstacles.push({ x: 9.2, z: -2.5, r: 3.0 });
  animations.push(createNpcFigure(root, 5.6, -2.5, { robeColor: 0xd0e9e4, trimColor: 0x3b7872, rotationY: -Math.PI / 2, hasSword: false }));
  obstacles.push({ x: 5.6, z: -2.5, r: 0.45 });

  // North: 黑市奇人 & 散修消息摊
  createPavilion(root, 0, -13.2, '云 津 仙 楼', { roofColor: 0x3b3154, accentColor: 0xd0b8ff, width: 6.2, depth: 4.4, height: 4.2 });
  obstacles.push({ x: 0, z: -13.2, r: 3.4 });
  animations.push(createNpcFigure(root, 0, -9.2, { robeColor: 0x2c2b42, trimColor: 0x9980d9, rotationY: 0 }));
  obstacles.push({ x: 0, z: -9.2, r: 0.45 });

  for (const [lx, lz] of [[-3.8, 5.2], [3.8, 5.2], [-3.8, -0.5], [3.8, -0.5], [-4.2, -7.2], [4.2, -7.2]]) {
    animations.push(createLanternStand(root, lx, lz, 0xffad63));
    obstacles.push({ x: lx, z: lz, r: 0.28 });
  }
  for (const [px, pz, s] of [[-12.5, 6.5, 1.1], [12.5, 6.5, 1.15], [-12.5, -11, 1.2], [12.5, -11, 1.2]]) {
    createSnowPine(root, px, pz, s);
    obstacles.push({ x: px, z: pz, r: 0.8 * s });
  }

  scene.add(root);

  const interactables = [
    { id: 'market-portal', x: 0, z: 8.2, radius: 3.2, label: '开启山海大舆图 · 御剑传送' },
    { id: 'market-merchant', x: -5.6, z: -2.5, radius: 2.8, label: '云津商会（高价收购灵材 · 9折丹符）' },
    { id: 'market-alchemy', x: 5.6, z: -2.5, radius: 2.8, label: '百草丹阁（炼丹炉与铸剑炉）' },
    { id: 'market-rumor', x: 0, z: -9.2, radius: 2.8, label: '向黑市奇人打探天地异象与传闻' },
  ];

  return {
    id: 'market',
    name: '云津坊市',
    root,
    fogColor: 0x262336,
    spawn: { x: 0, z: 4.5 },
    bounds: { minX: -13.5, maxX: 13.5, minZ: -15.5, maxZ: 11.8 },
    obstacles,
    groundHeight: () => 0,
    zoneAt(x, z) {
      if (z < -7) return '云津坊市 · 仙楼黑市';
      if (x < -3.5) return '云津坊市 · 云津商会';
      if (x > 3.5) return '云津坊市 · 百草丹阁';
      return '云津坊市 · 灯火长街';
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
