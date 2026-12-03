import * as THREE from 'three';

export function createStoneDrops(scene, groundHeight, collect) {
  const root = new THREE.Group();
  const geometry = new THREE.OctahedronGeometry(.23);
  const material = new THREE.MeshStandardMaterial({ color: 0xffd39a, emissive: 0xe0903d, emissiveIntensity: .7, roughness: .37 });
  const drops = [];
  scene.add(root);

  function take(index, companion) {
    const [drop] = drops.splice(index, 1);
    drop.mesh.removeFromParent();
    collect(drop, companion);
  }

  return {
    put(point, value) {
      if (drops.length >= 14) take(0, false);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(point.x, groundHeight(point.x, point.z) + .46, point.z);
      const drop = { mesh, point: mesh.position.clone(), value };
      root.add(mesh);
      drops.push(drop);
    },
    update(time, player, companion, nearby) {
      for (let index = drops.length - 1; index >= 0; index--) {
        const drop = drops[index];
        const byPlayer = drop.point.distanceToSquared(player) < 1.45 ** 2;
        const byCompanion = companion && drop.point.distanceToSquared(companion) < nearby ** 2;
        if (byPlayer || byCompanion) take(index, Boolean(byCompanion && !byPlayer));
        else {
          drop.mesh.rotation.set(time + index, time * 1.6 + index, 0);
          drop.mesh.position.y = drop.point.y + Math.sin(time * 3.3 + index) * .12;
        }
      }
    },
    clear() {
      drops.length = 0;
      root.clear();
    },
    get count() { return drops.length; },
  };
}
