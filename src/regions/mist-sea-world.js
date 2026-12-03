import * as THREE from 'three';
import {
  createLanternStand,
  createTeleportArray,
  disposeHierarchy,
  makeRuneRingTexture,
  makeStoneFloorTexture,
} from './region-kit.js';
import { mistBeacons } from '../story/mist-sea-story.js';

export function createRegion(scene) {
  const root = new THREE.Group();
  root.name = '沉舟雾海';
  const animations = [];
  const obstacles = [];

  // Deep animated mist sea surface
  const seaMat = new THREE.MeshStandardMaterial({
    color: 0x10313d,
    emissive: 0x0a222b,
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.25,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(76, 76), seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, -0.32, -8);
  root.add(sea);

  const stoneTex = makeStoneFloorTexture('#243844', '#16252f', '#8dd3d0');
  const pierMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.86 });

  // South departure pier (z: -3.2 .. 12)
  const southPier = new THREE.Mesh(new THREE.BoxGeometry(22, 0.42, 15.2), pierMat);
  southPier.position.set(0, -0.21, 4.4);
  southPier.receiveShadow = true;
  root.add(southPier);

  // North shipwreck shoal (z: -24.5 .. -9.2)
  const northShoal = new THREE.Mesh(new THREE.BoxGeometry(28, 0.42, 15.3), pierMat);
  northShoal.position.set(0, -0.21, -16.85);
  northShoal.receiveShadow = true;
  root.add(northShoal);

  // Dynamic Frost Ice Bridge spanning z: -3.2 .. -9.2
  const bridgeMat = new THREE.MeshStandardMaterial({
    color: 0xa2eaff,
    emissive: 0x3b9cc9,
    emissiveIntensity: 0.55,
    transparent: true,
    opacity: 0.88,
    roughness: 0.22,
    flatShading: true,
  });
  const iceBridgeMesh = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.28, 6.4), bridgeMat);
  iceBridgeMesh.position.set(0, -0.1, -6.2);
  iceBridgeMesh.visible = false;
  root.add(iceBridgeMesh);

  // Teleport array on south pier
  animations.push(createTeleportArray(root, 0, 9.2, 0x8de8df));

  // Sunken wooden shipwreck hull & broken mast at north end
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x45352d, roughness: 0.9, flatShading: true });
  const hull = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.35, 3.6), woodMat);
  hull.position.set(0, 0.42, -22.2);
  hull.rotation.set(0.08, 0.14, -0.11);
  hull.castShadow = true;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 6.2, 6), woodMat);
  mast.position.set(-1.6, 3.0, -21.8);
  mast.rotation.z = 0.26;
  mast.castShadow = true;
  const helmSeal = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 7.6),
    new THREE.MeshBasicMaterial({
      map: makeRuneRingTexture('#9bece2'),
      color: 0x8de2d8,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  helmSeal.rotation.x = -Math.PI / 2;
  helmSeal.position.set(0, 0.05, -18.6);
  root.add(hull, mast, helmSeal);
  obstacles.push({ x: 0, z: -22.2, r: 2.3 });
  animations.push((time) => {
    helmSeal.rotation.z = time * 0.2;
    sea.position.y = -0.32 + Math.sin(time * 1.35) * 0.05;
  });

  // 3 Ancient Reef Beacons
  const beaconVisuals = new Map();
  for (const beacon of mistBeacons) {
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.52, 0.78, 1.85, 6),
      new THREE.MeshStandardMaterial({ color: 0x354854, roughness: 0.84, flatShading: true }),
    );
    pedestal.position.set(beacon.x, 0.92, beacon.z);
    pedestal.castShadow = true;
    const flameMat = new THREE.MeshBasicMaterial({ color: 0x5c7c88, toneMapped: false });
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), flameMat);
    flame.position.set(beacon.x, 2.25, beacon.z);
    const haloMat = new THREE.MeshBasicMaterial({ color: 0xffd796, transparent: true, opacity: 0.12, depthWrite: false });
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.04, 6, 32), haloMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(beacon.x, 2.2, beacon.z);
    root.add(pedestal, flame, halo);
    obstacles.push({ x: beacon.x, z: beacon.z, r: 0.72 });
    beaconVisuals.set(beacon.id, { flame, flameMat, halo, haloMat });
  }

  for (const [lx, lz] of [[-4.2, 5.2], [4.2, 5.2], [-3.2, -2.6], [3.2, -2.6]]) {
    animations.push(createLanternStand(root, lx, lz, 0xa8f0e4));
    obstacles.push({ x: lx, z: lz, r: 0.28 });
  }

  scene.add(root);

  let currentView = { iceBridge: false, lit: [], allLit: false, bossDefeated: false };

  return {
    id: 'mist-sea',
    name: '沉舟雾海',
    root,
    fogColor: 0x132c35,
    spawn: { x: 0, z: 6.2 },
    bounds: { minX: -12.8, maxX: 12.8, minZ: -21.2, maxZ: 11.4 },
    obstacles,
    groundHeight: () => 0,
    syncMistState(view) {
      currentView = view;
      iceBridgeMesh.visible = Boolean(view.iceBridge);
      for (const [id, vis] of beaconVisuals.entries()) {
        const isLit = view.lit.includes(id);
        vis.flameMat.color.setHex(isLit ? 0xffd792 : 0x536e7a);
        vis.haloMat.opacity = isLit ? 0.72 : 0.14;
      }
    },
    zoneAt(x, z) {
      if (z < -15.5) return '沉舟雾海 · 沉舟舵台';
      if (z < -9.2) return x < -4 ? '沉舟雾海 · 西礁残灯' : x > 4 ? '沉舟雾海 · 东礁风灯' : '沉舟雾海 · 雾礁北岸';
      if (z < -3.2) return '沉舟雾海 · 寒浪海沟';
      return '沉舟雾海 · 渡口南栈';
    },
    getInteractables(enemiesRemaining) {
      const list = [
        { id: 'mist-portal', x: 0, z: 9.2, radius: 3.2, label: '开启山海大舆图 · 御剑传送' },
      ];
      if (!currentView.iceBridge) {
        list.push({ id: 'mist-pier-hint', x: 0, z: -2.4, radius: 2.8, label: '查探寒浪海沟（以寒霜术法冻浪成桥，或按住 Shift 踏剑飞渡）' });
      }
      for (const beacon of mistBeacons) {
        if (!currentView.lit.includes(beacon.id)) {
          list.push({ id: `mist-beacon:${beacon.id}`, x: beacon.x, z: beacon.z, radius: 2.75, label: `点亮${beacon.name}` });
        }
      }
      if (currentView.allLit && !currentView.bossDefeated && !enemiesRemaining) {
        list.push({ id: 'mist-boss', x: 0, z: -18.4, radius: 3.4, label: '摇铃唤出沉舟渡人 · 沧溟' });
      }
      if (currentView.bossDefeated && !enemiesRemaining) {
        list.push({ id: 'mist-ledger', x: 0, z: -19.2, radius: 3.4, label: '启封沉舟名册 · 读许青砚海上残信' });
      }
      return list;
    },
    update(_dt, time) {
      for (const fn of animations) fn(time);
      for (const [id, vis] of beaconVisuals.entries()) {
        const isLit = currentView.lit.includes(id);
        vis.flame.rotation.y = time * (isLit ? 1.8 : 0.6);
        vis.flame.scale.setScalar(isLit ? 1.15 + Math.sin(time * 3.5) * 0.14 : 0.72);
        vis.halo.rotation.z = time * (isLit ? 0.9 : 0.2);
      }
    },
    dispose() {
      disposeHierarchy(root);
    },
  };
}
