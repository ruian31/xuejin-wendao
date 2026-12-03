import * as THREE from 'three';
import {
  createLanternStand,
  createNpcFigure,
  createTeleportArray,
  disposeHierarchy,
  makeRuneRingTexture,
} from './region-kit.js';
import { createSectArchitecture, makeCourtyardStone } from './sect-architecture.js';

const guide = { id: 'sect-guide', x: .45, z: .75, radius: 3.05, height: 2.45 };
const notice = { id: 'sect-notice', x: 2.05, z: .25, radius: 2.25, height: 1.85 };
const portal = { id: 'sect-portal', x: 0, z: 9.35, radius: 2.55, height: 1.05 };
const marketPortal = { id: 'sect-market', x: 5.2, z: 8.85, radius: 2.45, height: 1.05 };
const towerPortal = { id: 'sect-tower', x: -9.4, z: -11.6, radius: 2.65, height: 1.05 };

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

  // West: 任务殿, East-South: 藏宝阁 (shifted south so 雪崖洞府 portal stays visually unobstructed), NE: 雪崖洞府
  architecture.pavilion(-11.8, -2.0, .70, '任务殿');
  architecture.pavilion(11.6, .8, -.44, '藏宝阁', 7.8, 5.7, true);
  architecture.pavilion(11.9, -15.0, -Math.PI * .22, '雪崖洞府', 4.9, 4.2);
  obstacles.push({ x: -11.8, z: -2.0, r: 3.4 }, { x: 11.6, z: .8, r: 3.4 }, { x: 11.9, z: -15.0, r: 2.5 });

  // Central guide disciple & notice board
  architecture.noticeBoard(1.85, .10);
  obstacles.push({ x: 2.15, z: .1, r: .68 });
  animations.push(createNpcFigure(root, guide.x, guide.z, { robeColor: 0x48667e, trimColor: 0xa1b4c2, hasSword: false, gesture: 'greet' }));
  obstacles.push({ x: guide.x, z: guide.z, r: .51 });

  // Align hall attendants & triggers directly in front of each pavilion's front steps
  const questSpot = { x: -8.65, z: 1.45 };
  const pavilionSpot = { x: 9.55, z: 4.55 };
  animations.push(createNpcFigure(root, questSpot.x, questSpot.z, { robeColor: 0xbecdd8, trimColor: 0x4b6e9e, rotationY: .70, gesture: 'greet' }));
  animations.push(createNpcFigure(root, pavilionSpot.x, pavilionSpot.z, { robeColor: 0xe3dccd, trimColor: 0x74543e, rotationY: -.44, hasSword: false, gesture: 'greet' }));
  obstacles.push({ x: questSpot.x, z: questSpot.z, r: .46 }, { x: pavilionSpot.x, z: pavilionSpot.z, r: .46 });

  // Distinct color-coded Teleport Arrays around the 2.5D plaza
  // South center: Cyan-Blue 九州出征阵
  animations.push(createTeleportArray(root, portal.x, portal.z, 0x8fe8fe));
  // Northeast: Emerald-Jade 九曲洞府阵
  animations.push(createTeleportArray(root, 8.4, -11.6, 0x6cecc0));
  // Northwest: Violet-Gold 问剑雪塔引路阵
  animations.push(createTeleportArray(root, towerPortal.x, towerPortal.z, 0xc4a4ff));
  // South-east: Warm Amber 云津坊市驿阵 (turns crimson on Blood Moon)
  animations.push(createTeleportArray(root, marketPortal.x, marketPortal.z, 0xffbd70));

  // North elevated Arena (演武台)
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

  // Lantern stands including distinctive portal beacon lamps
  for (const [x, z, tint] of [
    [-4.2, 6.0, 0xffcb87],
    [3.2, 6.2, 0xffcb87],
    [-6.0, -8.2, 0xcab6ff],
    [5.9, -8.2, 0x8ef2d1],
    [7.9, 9.8, 0xffa85c],
  ]) {
    animations.push(createLanternStand(root, x, z, tint));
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
  for (const [x, z, scale, yaw] of [[-13.4, 6.2, 1.39, .3], [14.2, 8.4, 1.32, -.2], [-13.4, -10.0, 1.12, -.45],
    [-8.2, -16.4, 1.24, .92], [-6.9, -17.6, 1.14, .83], [6.8, -17.9, 1.21, -.75], [15.5, -9.3, 1.55, .52]]) {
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
  for (const [x, z, w, d] of [[-9.5, 11.9, 3.6, .86], [9.8, 12.1, 3.1, .95], [-4.5, 12.5, 2.4, .88],
    [-7.8, .9, 1.24, .55], [8.4, 3.3, 1.15, .71], [5.15, -8.8, 1.32, .72], [-4.95, -9.07, 1.62, .76]]) {
    architecture.snowDrift(x, z, w, d, x);
  }
  architecture.finish();
  scene.add(root);

  const locations = [
    { id: 'sect-quests', x: questSpot.x, z: questSpot.z, radius: 3.1, height: 2.35, label: '查看任务殿悬赏' },
    { id: 'sect-pavilion', x: pavilionSpot.x, z: pavilionSpot.z, radius: 3.15, height: 2.35, label: '进入藏宝阁（炼丹 / 铸剑 / 功法）' },
    { id: 'sect-duel', x: 0, z: -14.8, radius: 3.2, height: 2.35, label: '登演武台切磋同门' },
    { id: 'sect-cave', x: 8.4, z: -11.6, radius: 2.8, height: 1.05, label: '前往九曲洞府（药园 / 聚灵）' },
    { ...towerPortal, label: '踏阵入问剑雪塔（肉鸽爬塔）' },
    { ...notice, label: '查看宗门告示（异象 / 天象）' },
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
      if (z < -9 && x > 5.8) return '照雪剑宗 · 雪崖洞府';
      if (z < -9 && x < -6.2) return '照雪剑宗 · 问剑雪塔阵';
      if (z < -8) return '照雪剑宗 · 演武台';
      if (x < -5.8) return '照雪剑宗 · 任务殿';
      if (x > 6.2 && z < 7.0) return '照雪剑宗 · 藏宝阁';
      if (z > 6.8 && x > 3.0) return '照雪剑宗 · 云津坊市驿';
      if (z > 7.5) return '照雪剑宗 · 九州传送阵';
      return '照雪剑宗 · 问剑广场';
    },
    getInteractables(enemies, { factionId, storyGuide, marketNight, nextStoryLabel } = {}) {
      if (enemies > 0) return locations;
      const points = [
        ...locations,
        {
          ...portal,
          label: storyGuide === 'outbound' ? '御剑前往寒灯山'
            : storyGuide === 'north' ? '御剑前往雪驿'
              : nextStoryLabel ? `九州传送阵 · ${nextStoryLabel}` : '打开山海舆图',
        },
        {
          ...marketPortal,
          label: marketNight ? '赴云津坊市（血月仙楼夜拍中！）' : '赴云津坊市（交易 / 拍卖）',
        },
        {
          ...guide,
          label: storyGuide === 'arrival' ? '与接引弟子交谈'
            : storyGuide === 'report' ? '向接引弟子交线索'
              : '向接引弟子请教去处',
        },
      ];
      if (factionId && factionId !== 'snow_sword') points.push({
        id: 'sect-rejoin', x: -1.55, z: -2.2, radius: 2.55, height: 1.9, label: '重归照雪剑宗',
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
