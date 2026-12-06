import * as THREE from 'three';
import {
  createCloudSeaBackdrop,
  createLanternStand,
  createNpcFigure,
  createTeleportArray,
  disposeHierarchy,
  makePlaqueTexture,
  makeRuneRingTexture,
} from './region-kit.js';
import { createSectArchitecture, makeCourtyardStone } from './sect-architecture.js';

export function createRegion(scene) {
  const root = new THREE.Group();
  root.name = '自建仙宗';
  const animations = [];
  const obstacles = [];
  const architecture = createSectArchitecture(root);
  animations.push(createCloudSeaBackdrop(root));

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 34),
    new THREE.MeshStandardMaterial({ map: makeCourtyardStone(), roughness: 0.84 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = -3.4;
  floor.receiveShadow = true;
  root.add(floor);

  const terrace = new THREE.Mesh(
    new THREE.BoxGeometry(34, 2.4, 34),
    new THREE.MeshStandardMaterial({ color: 0x4e6e72, roughness: 0.90 }),
  );
  terrace.position.set(0, -1.25, -3.4);
  root.add(terrace);

  // North Main Hall (传功主殿), West (灵药矿坊), East (炼器宝库)
  architecture.pavilion(0, -13.6, 0, '宗 门 主 殿', 9.2, 5.8);
  architecture.pavilion(-11.4, -2.2, 0.56, '灵 药 矿 坊', 6.8, 5.0);
  architecture.pavilion(11.4, -2.2, -0.56, '炼 器 宝 库', 6.8, 5.0, true);
  obstacles.push(
    { x: 0, z: -13.6, r: 3.8 },
    { x: -11.4, z: -2.2, r: 3.2 },
    { x: 11.4, z: -2.2, r: 3.2 },
  );

  // Dynamic Custom Sect Banner Plaque floating cleanly in front of Main Hall
  const bannerMat = new THREE.MeshBasicMaterial({
    map: makePlaqueTexture('凌 霄 剑 阁', '#182438', '#e5c17a', '#fff3d6'),
    toneMapped: false,
  });
  const bannerMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.05), bannerMat);
  bannerMesh.position.set(0, 4.95, -10.1);
  root.add(bannerMesh);

  // Center: 聚灵主脉大阵 (color adapts to custom banner tint!)
  const veinMat = new THREE.MeshBasicMaterial({
    map: makeRuneRingTexture('#9beeff'),
    color: 0x7ee0ff,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const veinRing = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 7.2), veinMat);
  veinRing.rotation.x = -Math.PI / 2;
  veinRing.position.set(0, 0.05, -2.2);
  root.add(veinRing);
  const veinCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.52, 0),
    new THREE.MeshBasicMaterial({ color: 0xb7f2ff, toneMapped: false }),
  );
  veinCore.position.set(0, 1.55, -2.2);
  root.add(veinCore);
  animations.push((time) => {
    veinRing.rotation.z = time * 0.28;
    veinCore.rotation.y = time * 1.1;
    veinCore.position.y = 1.55 + Math.sin(time * 2.4) * 0.16;
  });

  // South teleport array back to World Map / Sect
  animations.push(createTeleportArray(root, 0, 8.8, 0x99dcff));

  // Perimeter rails, pines, and lanterns
  architecture.edgeRail(13.2, 12.2, 8.8, 0);
  architecture.edgeRail(-12.2, 12.2, 11.2, 0);
  architecture.edgeRail(16.2, -2.8, 29.0, Math.PI / 2);
  architecture.edgeRail(-16.2, -2.8, 29.0, Math.PI / 2);
  architecture.edgeRail(0, -19.2, 32.2, 0);

  for (const [x, z, scale, yaw] of [
    [-13.4, 6.2, 1.32, 0.3], [13.6, 6.4, 1.35, -0.2],
    [-13.2, -11.5, 1.25, -0.4], [13.2, -11.5, 1.25, 0.45],
    [-8.0, -16.8, 1.15, 0.8], [8.0, -16.8, 1.15, -0.8],
  ]) {
    architecture.snowDrift(x, z + 0.5, 2.6 * scale, 1.5 * scale, yaw);
    architecture.pine(x, z, scale, yaw);
    obstacles.push({ x, z, r: scale * 0.95 });
  }
  for (const [lx, lz] of [[-4.5, 5.6], [4.5, 5.6], [-5.2, -7.8], [5.2, -7.8]]) {
    animations.push(createLanternStand(root, lx, lz, 0xffd18a));
    obstacles.push({ x: lx, z: lz, r: 0.25 });
  }
  architecture.finish();

  // Recruited disciples practicing on your courtyard (up to 6)
  const discipleSlots = [
    [-4.6, -5.2, 0.7], [4.6, -5.2, -0.7],
    [-5.8, 2.2, 0.9], [5.8, 2.2, -0.9],
    [-2.8, -8.4, 0.25], [2.8, -8.4, -0.25],
  ];
  const discipleNodes = discipleSlots.map(([x, z, rot], index) => {
    const holder = new THREE.Group();
    holder.visible = false;
    root.add(holder);
    const anim = createNpcFigure(holder, x, z, {
      robeColor: index % 2 === 0 ? 0xd8e6f4 : 0xe8dec9,
      trimColor: 0x4b6e9e,
      rotationY: rot,
      gesture: index < 2 ? 'practice' : 'greet',
    });
    animations.push((time) => {
      if (holder.visible) anim(time);
    });
    return holder;
  });

  scene.add(root);

  let currentName = '自建仙宗';
  let currentColor = '#7ee0ff';

  const interactables = [
    { id: 'own-sect-portal', x: 0, z: 8.8, radius: 2.8, height: 1.05, label: '开启山海大舆图 · 御剑出行' },
    { id: 'own-sect-vein', x: 0, z: -2.2, radius: 3.1, height: 1.65, label: '收取聚灵主脉灵石与灵药矿产' },
    { id: 'own-sect-hall', x: 0, z: -8.6, radius: 3.2, height: 2.35, label: '进入主殿 · 建设宗门与委派弟子' },
    { id: 'own-sect-treasury', x: 8.6, z: 0.4, radius: 3.1, height: 2.2, label: '进入炼器宝库 · 本命法宝与灵丹' },
    { id: 'own-sect-garden', x: -8.6, z: 0.4, radius: 3.1, height: 2.2, label: '查看灵药矿坊 · 升级与收采' },
  ];

  return {
    id: 'own-sect',
    get name() {
      return currentName;
    },
    root,
    fogColor: 0x94cdd4,
    spawn: { x: 0, z: 5.4 },
    bounds: { minX: -14.5, maxX: 14.5, minZ: -17.5, maxZ: 12.0 },
    obstacles,
    groundHeight: () => 0,
    zoneAt(x, z) {
      if (z < -7.5) return `${currentName} · 传功主殿`;
      if (x < -5.8) return `${currentName} · 灵药矿坊`;
      if (x > 5.8) return `${currentName} · 炼器宝库`;
      if (z > 6.5) return `${currentName} · 护山传送阵`;
      return `${currentName} · 聚灵主坪`;
    },
    syncOwnSect(view) {
      if (!view) return;
      if (view.name && view.name !== currentName) {
        currentName = view.name;
        const spaced = [...view.name].join(' ');
        const nextTex = makePlaqueTexture(spaced, '#182438', view.bannerColor || '#e5c17a', '#fff3d6');
        bannerMat.map?.dispose();
        bannerMat.map = nextTex;
        bannerMat.needsUpdate = true;
      }
      if (view.bannerColor && view.bannerColor !== currentColor) {
        currentColor = view.bannerColor;
        veinMat.color.set(currentColor);
        veinCore.material.color.set(currentColor);
      }
      const count = view.disciples?.length ?? 0;
      discipleNodes.forEach((node, idx) => {
        node.visible = idx < count;
      });
    },
    getInteractables: () => interactables,
    update(_dt, time) {
      for (const animate of animations) animate(time);
    },
    dispose() {
      disposeHierarchy(root);
    },
  };
}
