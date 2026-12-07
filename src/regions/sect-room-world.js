import * as THREE from 'three';
import { createLandmarkSign, createLanternStand, createNpcFigure, createTeleportArray, disposeHierarchy, makePlaqueTexture,
  makeRuneRingTexture, makeStoneFloorTexture } from './region-kit.js';

const palettes = {
  amber: { fog: 0x29262d, floor: '#665750', seam: '#3c3536', paving: '#ab8f6e', wall: 0x6c5651, trim: 0xb99a71, fabric: 0x893d3c, accent: 0xffd998 },
  jade: { fog: 0x345455, floor: '#576c64', seam: '#354b49', paving: '#9aa899', wall: 0x617a6d, trim: 0xa8b8a4, fabric: 0x435d54, accent: 0x99f5d4 },
};

export function createRegion(scene, { room }) {
  const root = new THREE.Group();
  root.name = room.name;
  const zone = `青冥剑宗 · ${room.name}`;
  const palette = palettes[room.palette];
  const [width, depth] = room.size;
  const halfX = width / 2;
  const halfZ = depth / 2;
  const spawn = { x: 0, z: halfZ - 3.75 };
  const exit = { id: 'sect-room-exit', x: 0, z: halfZ - 1.15, radius: 1.55, height: 1.0, label: '返回大厅' };
  const animations = [];
  const obstacles = [];
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const prism = new THREE.CylinderGeometry(1, 1, 1, 12);
  const faceted = new THREE.IcosahedronGeometry(1, 0);
  const surface = (color) => new THREE.MeshStandardMaterial({ color, roughness: .83, flatShading: true });
  const mat = {
    wall: surface(palette.wall), trim: surface(palette.trim), wood: surface(0x654338), dark: surface(0x372b2b),
    paper: surface(0xf0dfb2), cloth: surface(palette.fabric), stone: surface(0x7c8584), moss: surface(0x47846c), pale: surface(0x7bab80),
    gold: surface(0xb49557), glow: new THREE.MeshBasicMaterial({ color: palette.accent }),
  };
  const instances = new Map();
  const transform = new THREE.Object3D();

  function part(geometry, material, x, y, z, sx, sy, sz, yaw = 0, tilt = 0) {
    if (!instances.has(material)) instances.set(material, new Map());
    const shapes = instances.get(material);
    if (!shapes.has(geometry)) shapes.set(geometry, []);
    transform.position.set(x, y, z);
    transform.scale.set(sx, sy, sz);
    transform.rotation.set(0, yaw, tilt);
    transform.updateMatrix();
    shapes.get(geometry).push(transform.matrix.clone());
  }
  const box = (material, ...transform) => part(cube, material, ...transform);
  const round = (material, ...transform) => part(prism, material, ...transform);
  function plaque(title, x, z, y = 1.43, scale = 1) {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.12 * scale, .66 * scale), new THREE.MeshBasicMaterial({
      map: makePlaqueTexture(title, '#2b2929', '#c3a878', '#f5e7c3'), side: THREE.DoubleSide,
    }));
    sign.position.set(x, y, z);
    sign.rotation.x = -.22;
    root.add(sign);
  }

  const flooring = makeStoneFloorTexture(palette.floor, palette.seam, palette.paving);
  flooring.repeat.set(width / 8.4, depth / 8.4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(width + .65, depth + .65), new THREE.MeshStandardMaterial({ map: flooring, roughness: .85 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);
  box(mat.wall, 0, -.69, 0, width + .68, 1.33, depth + .68);
  box(mat.cloth, 0, .014, .45, room.outdoor ? 2.7 : 3.2, .027, depth - 3.6);
  for (const side of [-1, 1]) {
    box(mat.trim, side * (room.outdoor ? 1.42 : 1.68), .03, .45, .08, .044, depth - 3.52);
    box(mat.wall, side * (halfX + .13), room.outdoor ? .34 : .59, 0, .37, room.outdoor ? .68 : 1.18, depth + .6);
    box(mat.trim, side * (halfX + .14), room.outdoor ? .72 : 1.22, 0, .45, .12, depth + .6);
    for (const z of [-halfZ + 1.45, 0, halfZ - 2.05]) {
      box(mat.stone, side * halfX, .18, z, .69, .36, .68);
      box(mat.wood, side * halfX, room.outdoor ? .70 : 1.49, z, .28, room.outdoor ? 1.35 : 2.75, .30);
    }
  }
  if (room.outdoor) {
    box(mat.wall, 0, .34, -halfZ, width + .46, .68, .37);
    box(mat.trim, 0, .72, -halfZ, width + .52, .13, .45);
    for (const [index, x] of [-halfX - 5, -halfX + .4, halfX - 1.1, halfX + 5.2].entries()) {
      part(faceted, mat.wall, x, -1.8, -halfZ - 5.5 - index % 2, 3.6, 5.8 - index % 3 * .8, 3.65, index * .33);
      part(faceted, mat.moss, x, 2.15, -halfZ - 5.5 - index % 2, 2.65, 2.1, 2.9, index * .33);
    }
  } else {
    box(mat.wall, 0, 1.55, -halfZ, width + .60, 3.10, .40);
    box(mat.dark, 0, 3.18, -halfZ, width + .65, .26, .58);
    box(mat.trim, 0, 3.03, -halfZ + .26, width + .47, .075, .12);
    for (const x of [-halfX + 1.23, -halfX * .39, halfX * .39, halfX - 1.23]) {
      box(mat.wood, x, 1.56, -halfZ + .40, .32, 3.1, .34);
      box(mat.trim, x, 2.81, -halfZ + .48, .42, .18, .48);
      animations.push(createLanternStand(root, x, -halfZ + 1.05, palette.accent));
    }
    plaque(room.name, 0, -halfZ + .54, 2.71, 1.39);
  }
  for (const side of [-1, 1]) {
    box(mat.stone, side * 1.12, .19, exit.z, .49, .38, .54);
    box(mat.wood, side * 1.12, 1.11, exit.z, .19, 1.97, .21);
    box(mat.glow, side * 1.12, 1.94, exit.z + .08, .18, .20, .18);
    obstacles.push({ x: side * 1.12, z: exit.z, r: .22 });
  }
  box(mat.wood, 0, 2.17, exit.z, 2.68, .18, .36);
  plaque('回大厅', 0, exit.z + .22, 2.20, .63);

  function furnish(model, x, z, scale = 1, station) {
    const b = (material, px, y, pz, sx, sy, sz, yaw) => box(material, x + px * scale, y * scale, z + pz * scale, sx * scale, sy * scale, sz * scale, yaw);
    switch (model) {
      case 'board':
        for (const side of [-1, 1]) b(mat.wood, side * 1.14, .93, 0, .18, 1.86, .22);
        b(mat.dark, 0, 1.44, 0, 2.53, .99, .18);
        for (const index of [-1, 0, 1]) b(mat.paper, index * .58, 1.39, .109, .38, .62 - Math.abs(index) * .11, .035, index * .07);
        b(mat.trim, 0, 1.97, .03, 2.68, .135, .42);
        b(mat.stone, 0, .10, 0, 2.78, .20, .63);
        for (const dx of [-.82, 0, .82]) obstacles.push({ x: x + dx * scale, z, r: .33 * scale });
        break;
      case 'shelf':
        b(mat.dark, 0, 1.13, 0, 2.45, 2.26, .32);
        for (const y of [.50, 1.04, 1.59, 2.14]) {
          b(mat.wood, 0, y, .22, 2.46, .11, .72);
          for (let s = -3; s <= 3; s++) b(s % 2 === 0 ? mat.paper : mat.cloth, s * .31, y + .18, .30, .20, .27, .28);
        }
        obstacles.push({ x, z, r: .62 * scale });
        break;
      case 'table': case 'herbs':
        b(mat.wood, 0, .68, 0, 1.81, .14, .91);
        for (const side of [-1, 1]) b(mat.dark, side * .69, .31, 0, .15, .68, .66);
        for (const side of [-1, 1]) {
          if (model === 'herbs') part(faceted, side > 0 ? mat.pale : mat.moss, x + side * .4 * scale, .79 * scale, z, .34 * scale, .11 * scale, .27 * scale, side);
          else b(side > 0 ? mat.paper : mat.gold, side * .42, .80, .14, .33, .095, .29);
        }
        obstacles.push({ x, z, r: .43 * scale });
        break;
      case 'array':
        animations.push(createTeleportArray(root, x, z, palette.accent));
        break;
      case 'meditation': {
        round(mat.stone, x, .11, z, 2.47, .22, 2.47);
        round(mat.cloth, x, .27, z, .64, .16, .59);
        const rune = new THREE.Mesh(new THREE.PlaneGeometry(4.45, 4.45), new THREE.MeshBasicMaterial({
          map: makeRuneRingTexture('#baf6e2'), color: palette.accent, transparent: true, opacity: .55, depthWrite: false,
        }));
        rune.rotation.x = -Math.PI / 2;
        rune.position.set(x, .23, z);
        root.add(rune);
        break;
      }
      case 'shrine':
        b(mat.stone, 0, .1, 0, 1.7, .20, 1.31);
        b(mat.wall, 0, .35, 0, 1.25, .48, .82);
        part(faceted, mat.glow, x, .76, z, .29, .22, .25);
        obstacles.push({ x, z, r: .46 * scale });
        break;
      case 'pine':
        b(mat.wood, 0, 1.05, 0, .22, 2.1, .25);
        for (const [px,y,pz,s] of [[.7,1.8,.08,.8],[-.64,2.1,-.01,.85],[0,2.65,-.1,.69],[.19,3.12,.1,.45]]) {
          part(faceted, y > 2.6 ? mat.pale : mat.moss, x + px * scale, y * scale, z + pz * scale, s * scale, .46 * scale, scale * s * .84, y);
        }
        obstacles.push({ x, z, r: .55 * scale });
        break;
      case 'stone':
        part(faceted, mat.stone, x, scale * .32, z, scale * .94, scale * .56, scale * .68, x + z);
        obstacles.push({ x, z, r: .61 * scale });
        break;
      case 'crate':
        b(mat.wood, 0, .35, 0, .88, .7, .72, -.16);
        b(mat.trim, 0, .72, 0, .98, .10, .80, -.16);
        obstacles.push({ x, z, r: .38 * scale });
        break;
    }
    if (station) {
      const height = model === 'board' ? 2.52 : 1.56;
      animations.push(createLandmarkSign(root, x, height, z + .36, station.name, station.caption ?? '近前交互', '#e2d3a7', { range: 14, scale: .82 }));
    }
  }

  for (const [model, x, z, scale] of room.decor ?? []) furnish(model, x, z, scale);
  for (const station of room.stations) furnish(station.model, station.x, station.z, station.scale, station);
  for (const person of room.people ?? []) {
    animations.push(createNpcFigure(root, person.x, person.z, { robeColor: person.color, trimColor: palette.trim, gesture: 'greet' }));
    obstacles.push({ x: person.x, z: person.z, r: .38 });
  }
  for (const [material, shapes] of instances) {
    for (const [geometry, matrices] of shapes) {
      const mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
      matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
      mesh.castShadow = material !== mat.glow;
      mesh.receiveShadow = true;
      root.add(mesh);
    }
  }
  const points = room.stations.map((station) => ({ radius: 1.78, height: 1.1, label: station.name, ...station }));
  const dais = room.stations.find(({ model }) => model === 'meditation');
  scene.add(root);
  return {
    id: room.id, name: room.name, room, root, spawn, obstacles, fogColor: palette.fog,
    bounds: { minX: -halfX + .36, maxX: halfX - .36, minZ: -halfZ + .47, maxZ: halfZ - .39 },
    groundHeight: (x, z) => dais && (x - dais.x) ** 2 + (z - dais.z) ** 2 < 2.42 ** 2 ? .22 : 0,
    zoneAt: () => zone,
    getInteractables: () => [exit, ...points],
    update(_dt, time, player) { for (const animate of animations) animate(time, player); },
    dispose() { disposeHierarchy(root); },
  };
}
