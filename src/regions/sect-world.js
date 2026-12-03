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
  root.name = '照雪剑宗';
  const animations = [];
  const obstacles = [];

  // Marble courtyard floor
  const floorTex = makeStoneFloorTexture('#2c3c54', '#1b2638', '#8eb6d9');
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 46),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.82 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  // Decorative central walkway
  const pathMat = new THREE.MeshStandardMaterial({ color: 0x4b5f7a, roughness: 0.78 });
  const mainPath = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 28), pathMat);
  mainPath.rotation.x = -Math.PI / 2;
  mainPath.position.set(0, 0.02, -2);
  const crossPath = new THREE.Mesh(new THREE.PlaneGeometry(24, 3.2), pathMat);
  crossPath.rotation.x = -Math.PI / 2;
  crossPath.position.set(0, 0.02, -2);
  root.add(mainPath, crossPath);

  // South center: 九州传送阵
  animations.push(createTeleportArray(root, 0, 8.2, 0x99dcff));

  // West: 任务殿 (Quest Hall)
  createPavilion(root, -11.5, -2, '任 务 殿', { roofColor: 0x2a3b57, accentColor: 0xe6c17e, rotationY: Math.PI / 2 });
  obstacles.push({ x: -11.5, z: -2, r: 3.1 });
  animations.push(createNpcFigure(root, -7.8, -2, { robeColor: 0xd9e3ef, trimColor: 0x4b6e9e, rotationY: Math.PI / 2 }));
  obstacles.push({ x: -7.8, z: -2, r: 0.45 });

  // East: 藏宝阁 (Treasure Pavilion & Forge)
  createPavilion(root, 11.5, -2, '藏 宝 阁', { roofColor: 0x473335, accentColor: 0xf5cb7d, rotationY: -Math.PI / 2 });
  obstacles.push({ x: 11.5, z: -2, r: 3.1 });
  animations.push(createNpcFigure(root, 7.8, -2, { robeColor: 0xede0c8, trimColor: 0x9b5a3c, rotationY: -Math.PI / 2, hasSword: false }));
  obstacles.push({ x: 7.8, z: -2, r: 0.45 });

  // North: 演武台 (Sect Sparring Arena)
  const arenaDais = new THREE.Mesh(
    new THREE.CylinderGeometry(5.6, 6.2, 0.34, 16),
    new THREE.MeshStandardMaterial({ color: 0x3b4961, roughness: 0.8, flatShading: true }),
  );
  arenaDais.position.set(0, 0.17, -12.8);
  arenaDais.receiveShadow = true;
  const arenaSeal = new THREE.Mesh(
    new THREE.PlaneGeometry(9.6, 9.6),
    new THREE.MeshBasicMaterial({
      map: makeRuneRingTexture('#f3cf88'),
      color: 0xf4cc86,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  arenaSeal.rotation.x = -Math.PI / 2;
  arenaSeal.position.set(0, 0.36, -12.8);
  root.add(arenaDais, arenaSeal);
  animations.push((time) => {
    arenaSeal.rotation.z = -time * 0.12;
  });
  animations.push(createNpcFigure(root, 0, -15.4, { robeColor: 0xc2d8ee, trimColor: 0x3f5e8c, rotationY: 0 }));
  obstacles.push({ x: 0, z: -15.4, r: 0.45 });

  // Northeast: 后山洞府聚灵阵 (Personal Cave Meditation Array)
  createPavilion(root, 10.5, -13.5, '雪 崖 洞 府', { roofColor: 0x26444a, accentColor: 0x98ebd6, width: 4.2, depth: 3.4, height: 3.1, rotationY: -Math.PI * 0.25 });
  obstacles.push({ x: 10.5, z: -13.5, r: 2.5 });
  animations.push(createTeleportArray(root, 8.2, -10.8, 0x8ef0d8));

  // Lanterns and perimeter snow pines
  for (const [lx, lz] of [[-4.2, 5.2], [4.2, 5.2], [-4.8, -6.4], [4.8, -6.4], [-6.2, -12.8], [6.2, -12.8]]) {
    animations.push(createLanternStand(root, lx, lz, 0xffd088));
    obstacles.push({ x: lx, z: lz, r: 0.28 });
  }
  for (const [px, pz, s] of [[-13, 8, 1.2], [13, 8, 1.15], [-14, -12, 1.3], [-9, -16, 1.1], [14.5, -8, 1.25]]) {
    createSnowPine(root, px, pz, s);
    obstacles.push({ x: px, z: pz, r: 0.8 * s });
  }

  scene.add(root);

  const interactables = [
    { id: 'sect-portal', x: 0, z: 8.2, radius: 3.2, label: '开启山海大舆图 · 御剑传送' },
    { id: 'sect-quests', x: -7.8, z: -2, radius: 2.8, label: '查看任务殿悬赏（赚灵石与贡献）' },
    { id: 'sect-pavilion', x: 7.8, z: -2, radius: 2.8, label: '进入藏宝阁（购宝 / 炼丹 / 铸剑）' },
    { id: 'sect-duel', x: 0, z: -14.8, radius: 3.2, label: '登演武台 · 宗门大比切磋同门' },
    { id: 'sect-cave', x: 8.2, z: -10.8, radius: 2.8, label: '进入后山 · 九曲洞府' },
  ];

  return {
    id: 'sect',
    name: '照雪剑宗',
    root,
    fogColor: 0x1a2c47,
    spawn: { x: 0, z: 4.5 },
    bounds: { minX: -14.5, maxX: 14.5, minZ: -17.5, maxZ: 12.2 },
    obstacles,
    groundHeight: () => 0,
    zoneAt(x, z) {
      if (z < -9 && x > 4.5) return '照雪剑宗 · 雪崖洞府';
      if (z < -8) return '照雪剑宗 · 演武台';
      if (x < -4.5) return '照雪剑宗 · 任务殿';
      if (x > 4.5) return '照雪剑宗 · 藏宝阁';
      if (z > 4.5) return '照雪剑宗 · 九州传送阵';
      return '照雪剑宗 · 问剑广场';
    },
    getInteractables(_enemies, options = {}) {
      if (options.factionId && options.factionId !== 'snow_sword') {
        return [
          ...interactables,
          { id: 'sect-rejoin', x: 0, z: -2, radius: 2.9, label: '向问剑碑重归照雪剑宗（剑伤+12%·弹反强破势）' },
        ];
      }
      return interactables;
    },
    update(_dt, time) {
      for (const fn of animations) fn(time);
    },
    dispose() {
      disposeHierarchy(root);
    },
  };
}
