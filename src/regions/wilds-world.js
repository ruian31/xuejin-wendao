import * as THREE from 'three';
import {
  createEmeraldPine,
  createLanternStand,
  createTeleportArray,
  disposeHierarchy,
  makeCanvasTexture,
  makeRuneRingTexture,
  makeStoneFloorTexture,
} from './region-kit.js';

const foxTrail = { id: 'wilds-companion', x: 7.1, z: -8.9, radius: 2.25, label: '查看雪中狐迹 · 以回春丹救助灵狐' };

function createFoxTrail(root) {
  const group = new THREE.Group();
  group.name = '雪中灵狐的足迹';
  const paw = makeCanvasTexture(128, 128, (ctx) => {
    ctx.translate(64, 63);
    const shade = ctx.createRadialGradient(0, 0, 5, 0, 0, 57);
    shade.addColorStop(0, '#bae9f247');
    shade.addColorStop(1, '#88d7ff00');
    ctx.fillStyle = shade;
    ctx.fillRect(-64, -64, 128, 128);
    ctx.fillStyle = '#202e55ba';
    ctx.strokeStyle = '#b1eef7c4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.bezierCurveTo(-12, -8, -23, 17, -12, 22);
    ctx.quadraticCurveTo(0, 18, 13, 22);
    ctx.bezierCurveTo(25, 18, 9, -8, 0, -8);
    ctx.fill();
    ctx.stroke();
    for (const [x, y, angle] of [[-20, -14, -.8], [-8, -26, -.4], [8, -27, .37], [23, -16, .65]]) {
      ctx.beginPath();
      ctx.ellipse(x, y, 4, 6.6, angle, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  });
  const track = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(.59, .59),
    new THREE.MeshBasicMaterial({ map: paw, transparent: true, depthWrite: false, opacity: .88 }),
    7,
  );
  const transform = new THREE.Object3D();
  for (let i = 0; i < track.count; i++) {
    const t = i / (track.count - 1);
    const x = THREE.MathUtils.lerp(4.65, foxTrail.x, t) + (i % 2 ? -.15 : .1);
    transform.position.set(x, .038 + i * .001, THREE.MathUtils.lerp(-5.75, foxTrail.z, t));
    transform.rotation.set(-Math.PI / 2, 0, -.55 + Math.sin(i * 2.4) * .13);
    transform.updateMatrix();
    track.setMatrixAt(i, transform.matrix);
  }
  const ember = new THREE.Mesh(new THREE.OctahedronGeometry(.125, 0), new THREE.MeshBasicMaterial({ color: 0xadddf9, toneMapped: false }));
  ember.position.set(foxTrail.x, .34, foxTrail.z);
  group.add(track, ember);
  root.add(group);
  return (time, ready) => {
    group.visible = ready;
    if (!ready) return;
    ember.position.y = .43 + Math.sin(time * 1.95) * .13;
    ember.rotation.y = time * .83;
  };
}

function createHarvestNode(root, x, z, kind) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const isHerb = kind === 'herb';
  const mat = new THREE.MeshStandardMaterial({
    color: isHerb ? 0x7ef0d6 : 0xa5c8ff,
    emissive: isHerb ? 0x2d8a78 : 0x3b63a8,
    emissiveIntensity: 0.72,
    roughness: 0.32,
    flatShading: true,
  });
  const base = new THREE.Mesh(
    new THREE.DodecahedronGeometry(isHerb ? 0.34 : 0.56, 0),
    new THREE.MeshStandardMaterial({ color: 0x34475e, roughness: 0.85, flatShading: true }),
  );
  base.position.y = 0.2;
  group.add(base);

  const clusters = [];
  for (let i = 0; i < (isHerb ? 4 : 3); i++) {
    const a = (i / (isHerb ? 4 : 3)) * Math.PI * 2;
    const mesh = new THREE.Mesh(
      isHerb ? new THREE.ConeGeometry(0.16, 0.75, 5) : new THREE.OctahedronGeometry(0.32, 0),
      mat,
    );
    mesh.position.set(Math.cos(a) * 0.24, isHerb ? 0.55 : 0.65 + i * 0.08, Math.sin(a) * 0.24);
    mesh.rotation.set(Math.sin(a) * 0.28, a, -Math.cos(a) * 0.28);
    group.add(mesh);
    clusters.push(mesh);
  }
  root.add(group);
  return {
    group,
    update(time, ready) {
      group.visible = ready;
      if (!ready) return;
      for (const [i, mesh] of clusters.entries()) {
        mesh.position.y = (isHerb ? 0.56 : 0.65) + Math.sin(time * 2.5 + i + x) * 0.08;
      }
    },
  };
}

export function createRegion(scene) {
  const root = new THREE.Group();
  root.name = '寒霜妖林';
  const animations = [];
  const obstacles = [];

  const floorTex = makeStoneFloorTexture('#1f3b35', '#132724', '#86ebb8');
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(52, 56),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.9 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  // South teleport array
  animations.push(createTeleportArray(root, 0, 11.2, 0x8ad6ff));

  // North demon lord altar
  const altar = new THREE.Mesh(
    new THREE.CylinderGeometry(3.8, 4.4, 0.36, 12),
    new THREE.MeshStandardMaterial({ color: 0x3b4159, roughness: 0.84, flatShading: true }),
  );
  altar.position.set(0, 0.18, -16.5);
  const altarSeal = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 7.2),
    new THREE.MeshBasicMaterial({
      map: makeRuneRingTexture('#f0a28f'),
      color: 0xffa685,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  altarSeal.rotation.x = -Math.PI / 2;
  altarSeal.position.set(0, 0.39, -16.5);
  root.add(altar, altarSeal);
  animations.push((time) => {
    altarSeal.rotation.z = time * 0.22;
  });

  // Harvestable herbs & iron veins
  const resources = [
    { id: 'wilds-herb-1', x: -8.5, z: 3.5, kind: 'herb', label: '采集寒霜灵草', respawnAt: 0 },
    { id: 'wilds-herb-2', x: 8.8, z: 2.2, kind: 'herb', label: '采集寒霜灵草', respawnAt: 0 },
    { id: 'wilds-herb-3', x: -9.8, z: -8.6, kind: 'herb', label: '采集寒霜灵草', respawnAt: 0 },
    { id: 'wilds-herb-4', x: 10.2, z: -7.8, kind: 'herb', label: '采集寒霜灵草', respawnAt: 0 },
    { id: 'wilds-iron-1', x: -11.5, z: -2.4, kind: 'iron', label: '开采寒铁灵矿脉', respawnAt: 0 },
    { id: 'wilds-iron-2', x: 11.2, z: -13.4, kind: 'iron', label: '开采寒铁灵矿脉', respawnAt: 0 },
  ].map((node) => ({ ...node, visual: createHarvestNode(root, node.x, node.z, node.kind) }));
  const updateFoxTrail = createFoxTrail(root);

  // Lush emerald spirit pines (幽翠灵林 biome)
  const pineCoords = [
    [-14, 9, 1.3], [14, 9, 1.25], [-14.5, -1, 1.35], [14.8, -1.5, 1.2],
    [-13.5, -13, 1.4], [14.2, -16, 1.3], [-6.2, 6.2, 1.0], [6.5, 6.4, 1.05],
    [-5.8, -4.5, 0.95], [5.8, -5.2, 1.0],
  ];
  for (const [px, pz, s] of pineCoords) {
    createEmeraldPine(root, px, pz, s);
    obstacles.push({ x: px, z: pz, r: 0.78 * s });
  }
  for (const [lx, lz] of [[-3.5, 8.2], [3.5, 8.2], [-4.5, -13.5], [4.5, -13.5]]) {
    animations.push(createLanternStand(root, lx, lz, 0x8ef5c8));
    obstacles.push({ x: lx, z: lz, r: 0.28 });
  }

  scene.add(root);

  let localClock = 0;
  let foxOwned = false;

  return {
    id: 'mist-reef',
    name: '幽翠灵林',
    root,
    fogColor: 0x173632,
    spawn: { x: 0, z: 7.5 },
    bounds: { minX: -15.5, maxX: 15.5, minZ: -20.5, maxZ: 14.5 },
    obstacles,
    groundHeight: () => 0,
    zoneAt(x, z) {
      if (z < -12) return '幽翠灵林 · 妖王古坛';
      if (x < -6.5) return '幽翠灵林 · 西麓灵矿谷';
      if (x > 6.5) return '幽翠灵林 · 东坡灵草坪';
      return '幽翠灵林 · 古松猎场';
    },
    harvest(id) {
      const target = resources.find((item) => item.id === id);
      if (!target || target.respawnAt > localClock) return null;
      target.respawnAt = localClock + 22;
      return target;
    },
    getInteractables(enemiesRemaining, { foxOwned: ownsFox = foxOwned } = {}) {
      const list = [
        { id: 'wilds-portal', x: 0, z: 11.2, radius: 3.2, label: '开启山海大舆图 · 御剑传送' },
      ];
      for (const node of resources) {
        if (node.respawnAt <= localClock) {
          list.push({ id: node.id, x: node.x, z: node.z, radius: 2.35, label: node.label });
        }
      }
      if (!ownsFox) list.push(foxTrail);
      if (!enemiesRemaining) {
        list.push({ id: 'wilds-boss', x: 0, z: -16.5, radius: 3.4, label: '惊动妖王古坛（斩妖王夺寒铁与灵石）' });
      }
      return list;
    },
    update(dt, time, _player, state = {}) {
      localClock += dt;
      if (typeof state.foxOwned === 'boolean') foxOwned = state.foxOwned;
      for (const fn of animations) fn(time);
      for (const node of resources) node.visual.update(time, node.respawnAt <= localClock);
      updateFoxTrail(time, !foxOwned);
    },
    dispose() {
      disposeHierarchy(root);
    },
  };
}
