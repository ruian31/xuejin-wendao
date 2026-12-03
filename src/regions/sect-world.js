import * as THREE from 'three';
import {
  createLanternStand,
  createNpcFigure,
  createTeleportArray,
  disposeHierarchy,
  makeRuneRingTexture,
} from './region-kit.js';
import { createSectArchitecture, makeCourtyardStone } from './sect-architecture.js';

const guide = { id: 'sect-guide', x: .45, z: .75, radius: 3.05, height: 2.35 };
const portal = { id: 'sect-portal', x: 0, z: 9.35, radius: 2.48, height: .95 };

export function createRegion(scene) {
  const root = new THREE.Group();
  root.name = '照雪剑宗';
  const animations = [];
  const obstacles = [];
  const architecture = createSectArchitecture(root);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(34, 34.6),
    new THREE.MeshStandardMaterial({ map: makeCourtyardStone(), roughness: .87 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = -3.8;
  floor.receiveShadow = true;
  root.add(floor);

  const terrace = new THREE.Mesh(new THREE.BoxGeometry(34, 2.4, 34.6),
    new THREE.MeshStandardMaterial({ color: 0x798391, roughness: .93 }));
  terrace.position.set(0, -1.26, -3.8);
  root.add(terrace);

  architecture.pavilion(-11.8, -2.0, .70, '任务殿');
  architecture.pavilion(11.8, -1.8, -.38, '藏宝阁', 7.8, 5.7, true);
  architecture.pavilion(11.9, -15.0, -Math.PI * .22, '雪崖洞府', 4.9, 4.2);
  obstacles.push({ x: -11.8, z: -2, r: 3.5 }, { x: 11.8, z: -1.8, r: 3.6 }, { x: 11.9, z: -15, r: 2.6 });

  architecture.noticeBoard(1.85, .10);
  obstacles.push({ x: 2.15, z: .1, r: .72 });
  animations.push(createNpcFigure(root, guide.x, guide.z, { robeColor: 0x48667e, trimColor: 0xa1b4c2, hasSword: false, gesture: 'greet' }));
  obstacles.push({ x: guide.x, z: guide.z, r: .51 });

  animations.push(createNpcFigure(root, -7.8, -1.45, { robeColor: 0xbecdd8, trimColor: 0x4b6e9e, rotationY: .55, gesture: 'greet' }));
  animations.push(createNpcFigure(root, 8.1, -1.35, { robeColor: 0xe3dccd, trimColor: 0x74543e, rotationY: -.62, hasSword: false, gesture: 'greet' }));
  obstacles.push({ x: -7.8, z: -1.45, r: .46 }, { x: 8.1, z: -1.35, r: .46 });

  animations.push(createTeleportArray(root, portal.x, portal.z, 0x8fe8fe));
  animations.push(createTeleportArray(root, 8.2, -10.8, 0x8ee5c9));
  architecture.arena(0, -13.2);
  const seal = new THREE.Mesh(new THREE.PlaneGeometry(5.9, 5.9), new THREE.MeshBasicMaterial({
    map: makeRuneRingTexture('#edcf9f'), color: 0xeccc96, transparent: true, opacity: .58, depthWrite: false,
  }));
  seal.position.set(0, .58, -13.2);
  seal.rotation.x = -Math.PI / 2;
  root.add(seal);

  const stage = new THREE.Group();
  stage.position.y = .57;
  root.add(stage);
  animations.push(createNpcFigure(stage, 0, -15.6, { robeColor: 0xc2d8ee, trimColor: 0x3f5e8c }));
  animations.push(createNpcFigure(stage, -3.34, -12.7, { robeColor: 0x8095a7, trimColor: 0xd3e1eb, rotationY: 1.9, gesture: 'practice' }));
  animations.push(createNpcFigure(stage, 3.34, -12.5, { robeColor: 0xb6c4d2, trimColor: 0x536c87, rotationY: -1.38, gesture: 'practice' }));

  for (const [x, z] of [[-4.2, 6.0], [4.3, 5.8], [-6.0, -8.2], [5.9, -8.2]]) {
    animations.push(createLanternStand(root, x, z, 0xffcb87));
    obstacles.push({ x, z, r: .24 });
  }

  architecture.edgeRail(13.6, 12.6, 8.6, 0);
  architecture.edgeRail(-11.9, 12.6, 11.9, 0);
  architecture.edgeRail(16.4, -2.9, 29.4, Math.PI / 2);
  architecture.edgeRail(-16.4, -2.9, 29.4, Math.PI / 2);
  architecture.edgeRail(0, -19.7, 32.6, 0);
  for (let i = 0; i < 13; i++) {
    const offset = Math.sin(i * 2.81);
    const x = -16.5 + i * 2.75;
    architecture.stone(x, -3.38 + .57 * offset, 13.40 + .46 * offset, 2.9 + offset * .52, 3.4 + (i % 5) * .47, 2.16, i * 1.72, false);
    architecture.stone(16.2, -2.25, -20 + i * 2.75, 2.1, 2.85 + (i % 3) * .61, 2.0, i * 1.83, false);
    architecture.stone(-16.45, -2.65, -20 + i * 2.75, 2.1, 2.45 + (i % 4) * .58, 2.0, i * 2.12, false);
  }
  for (const [x, z, scale, yaw] of [[-13.4, 6.2, 1.39, .3], [13.85, 6.7, 1.42, -.2], [-13, -10.2, 1.12, -.45],
    [-8.2, -13.3, 1.33, .92], [-6.9, -17.6, 1.14, .83], [6.8, -17.9, 1.21, -.75], [15.5, -9.3, 1.55, .52]]) {
    architecture.snowDrift(x, z + .56, 2.8 * scale, 1.6 * scale, yaw);
    architecture.snowDrift(x - 1.08, z - .76, 1.15 * scale, 1.1 * scale, x);
    architecture.stone(x + .42, -.14, z - .36, 1.48 * scale, .72 * scale, 1.20 * scale, yaw);
    architecture.stone(x - .74, -.14, z + .59, .74 * scale, .47 * scale, .84 * scale, yaw + .81);
    architecture.pine(x, z, scale, yaw);
    obstacles.push({ x, z, r: scale * .99 });
  }
  for (let i = 0; i < 15; i++) {
    const angle = i * 2.42;
    const side = i % 3 === 0 ? -1 : 1;
    architecture.stone(side * (14.1 + i % 4 * .4), -.19, -16 + i * 1.91, .62 + i % 3 * .12, .34, .75, angle);
    architecture.snowDrift(side * 15.18, -17 + i * 2.02, 1.25 + i % 3 * .25, 1.62, angle);
  }
  for (const [x, z, w, d] of [[-9.5, 11.9, 3.6, .86], [9.0, 12.1, 3.3, .95], [-4.5, 12.5, 2.4, .88],
    [-7.8, .9, 1.24, .55], [8.4, 1.34, 1.15, .71], [5.15, -8.8, 1.32, .72], [-4.95, -9.07, 1.62, .76]]) {
    architecture.snowDrift(x, z, w, d, x);
  }
  architecture.finish();
  scene.add(root);

  const locations = [
    { id: 'sect-quests', x: -7.8, z: -1.45, radius: 2.55, label: '查看任务殿悬赏' },
    { id: 'sect-pavilion', x: 8.1, z: -1.35, radius: 2.55, label: '进入藏宝阁' },
    { id: 'sect-duel', x: 0, z: -14.8, radius: 3.2, label: '登演武台切磋' },
    { id: 'sect-cave', x: 8.2, z: -10.8, radius: 2.65, height: .95, label: '前往九曲洞府' },
  ];

  return {
    id: 'sect',
    name: '照雪剑宗',
    root,
    fogColor: 0x9eb3c8,
    spawn: { x: 0, z: 6.57 },
    bounds: { minX: -14.5, maxX: 14.5, minZ: -17.5, maxZ: 12.2 },
    obstacles,
    groundHeight(x, z) {
      if (Math.abs(x) < 5.57 && z < -9.39 && z > -17.01) return .57;
      if (Math.abs(x) > 2.13 || z > -8.28 || z < -9.4) return 0;
      return z < -8.98 ? .46 : z < -8.65 ? .32 : .17;
    },
    zoneAt(x, z) {
      if (z < -9 && x > 6.3) return '照雪剑宗 · 雪崖洞府';
      if (z < -8) return '照雪剑宗 · 演武台';
      if (x < -5.6) return '照雪剑宗 · 任务殿';
      if (x > 5.6) return '照雪剑宗 · 藏宝阁';
      if (z > 7.7) return '照雪剑宗 · 九州传送阵';
      return '照雪剑宗 · 问剑广场';
    },
    getInteractables(enemies, { factionId, storyGuide } = {}) {
      if (enemies > 0) return locations;
      const points = [...locations, {
        ...portal,
        label: storyGuide === 'outbound' ? '御剑前往寒灯山' : storyGuide === 'north' ? '御剑前往雪驿' : '打开山海舆图',
      }];
      if (storyGuide === 'arrival' || storyGuide === 'report') points.push({
        ...guide, label: storyGuide === 'arrival' ? '与接引弟子交谈' : '向接引弟子交线索',
      });
      if (factionId && factionId !== 'snow_sword') points.push({
        id: 'sect-rejoin', x: -1.55, z: -2.2, radius: 2.55, label: '重归照雪剑宗',
      });
      return points;
    },
    update(_dt, time) {
      for (const animate of animations) animate(time);
    },
    dispose() {
      disposeHierarchy(root);
    },
  };
}
