import * as THREE from 'three';
import { createLandmarkSign, createLanternStand, createNpcFigure, createTeleportArray, disposeHierarchy, makePlaqueTexture,
  makeRuneRingTexture, makeStoneFloorTexture } from './region-kit.js';
import { furnishRoomLandmark, observatorySteps } from './sect-room-landmarks.js';

const palettes = {
  amber: { fog: 0x29262d, floor: '#665750', seam: '#3c3536', paving: '#ab8f6e', wall: 0x6c5651, trim: 0xb99a71, fabric: 0x893d3c, accent: 0xffd998 },
  jade: { fog: 0x345455, floor: '#576c64', seam: '#354b49', paving: '#9aa899', wall: 0x617a6d, trim: 0xa8b8a4, fabric: 0x435d54, accent: 0x99f5d4 },
  plum: { fog: 0x2c2840, floor: '#524a61', seam: '#302e43', paving: '#a2889d', wall: 0x5f536a, trim: 0xb7a28f, fabric: 0x6e385c, accent: 0xffb9d8 },
  slate: { fog: 0x303a4c, floor: '#5b6877', seam: '#364452', paving: '#9aafbb', wall: 0x5a687c, trim: 0xacbac2, fabric: 0x384857, accent: 0xd2e9ff },
  ember: { fog: 0x3b2a2b, floor: '#70584e', seam: '#4a3b3b', paving: '#a78165', wall: 0x76554b, trim: 0xd2a37d, fabric: 0x9b573e, accent: 0xffaf73 },
  water: { fog: 0x294653, floor: '#536b70', seam: '#324950', paving: '#97a9ac', wall: 0x526f77, trim: 0xb3cece, fabric: 0x456b70, accent: 0x8ef2fc },
  moss: { fog: 0x344d47, floor: '#617369', seam: '#384b41', paving: '#a4a683', wall: 0x687969, trim: 0xb6bb91, fabric: 0x536d50, accent: 0xe0edb5 },
  autumn: { fog: 0x574746, floor: '#7d6d58', seam: '#514834', paving: '#bc9d67', wall: 0x746354, trim: 0xd3ad74, fabric: 0x926746, accent: 0xffdfa1 },
  night: { fog: 0x232b46, floor: '#535e77', seam: '#323951', paving: '#8d9dad', wall: 0x59657e, trim: 0x9da9bf, fabric: 0x3a4d73, accent: 0xbae5ff },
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
    gold: surface(0xb49557), glaze: surface(0x47888f), glow: new THREE.MeshBasicMaterial({ color: palette.accent }),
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
    const prop = (geometry, material, px, y, pz, sx, sy, sz, yaw, tilt) =>
      part(geometry, material, x + px * scale, y * scale, z + pz * scale, sx * scale, sy * scale, sz * scale, yaw, tilt);
    const b = (...args) => prop(cube, ...args);
    const disk = (material, y, radius, height) => prop(prism, material, 0, y, 0, radius, height, radius);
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
      case 'monolith':
        b(mat.stone, 0, .17, 0, 2.04, .34, 1.23);
        b(mat.wall, 0, 1.27, 0, 1.47, 2.14, .34);
        b(mat.trim, 0, 2.33, 0, 1.58, .28, .51);
        for (let line = 0; line < 5; line++) b(mat.gold, 0, 1.78 - line * .22, .18, line % 2 ? .69 : .82, .035, .022);
        obstacles.push({ x, z, r: .69 * scale });
        break;
      case 'swords':
        b(mat.dark, 0, .18, 0, 2.52, .36, .88);
        b(mat.wood, 0, .94, -.22, 2.27, 1.28, .15);
        for (const index of [-1, 0, 1]) {
          b(mat.glow, index * .57, 1.01, -.1, .10, 1.08, .056, index * .15);
          b(mat.gold, index * .57, 1.46, -.075, .31, .085, .094);
          b(mat.dark, index * .57, 1.62, -.063, .13, .29, .12);
        }
        obstacles.push({ x, z, r: .68 * scale });
        break;
      case 'furnace':
        disk(mat.stone, .12, .99, .23);
        for (const side of [-1, 1]) b(mat.dark, side * .42, .44, 0, .15, .62, .16);
        disk(mat.gold, .91, .72, .66);
        disk(mat.dark, 1.2, .77, .14);
        disk(mat.glow, 1.29, .55, .08);
        part(faceted, mat.glow, x, 1.41 * scale, z, .27 * scale, .26 * scale, .25 * scale);
        obstacles.push({ x, z, r: .70 * scale });
        break;
      case 'anvil':
        b(mat.wood, 0, .34, 0, .99, .67, .68);
        b(mat.dark, 0, .72, 0, .62, .19, .49);
        b(mat.stone, 0, .91, 0, 1.29, .19, .62, .14);
        b(mat.gold, -.42, 1.03, .15, .42, .068, .095, -.17);
        obstacles.push({ x, z, r: .50 * scale });
        break;
      case 'charms':
        b(mat.wood, 0, .42, 0, 1.7, .76, .8);
        b(mat.trim, 0, .81, 0, 1.84, .14, .94);
        round(mat.wood, x - .46 * scale, 1.07 * scale, z, .28 * scale, .44 * scale, .28 * scale);
        for (const index of [-2, -1, 0, 1, 2]) {
          const at = x - .46 * scale + index * .073 * scale;
          part(cube, mat.gold, at, (1.30 + Math.abs(index) * .055) * scale, z, .045 * scale, .33 * scale, .044 * scale, .08, index * .13);
          b(mat.paper, .14 + (index + 2) * .095, .902, .05, .10, .02, .31, index * .08);
        }
        obstacles.push({ x, z, r: .48 * scale });
        break;
      case 'pool':
        disk(mat.stone, .05, 1.0, .10);
        disk(mat.glaze, .055, .91, .095);
        {
          const ripple = new THREE.Mesh(new THREE.RingGeometry(.39 * scale, .44 * scale, 24), new THREE.MeshBasicMaterial({
            color: palette.accent, transparent: true, opacity: .26, side: THREE.DoubleSide, depthWrite: false,
          }));
          ripple.rotation.x = -Math.PI / 2;
          ripple.position.set(x, .095 * scale, z);
          root.add(ripple);
          animations.push((time) => {
            const ripplePhase = (time * .4) % 1;
            ripple.scale.setScalar(.47 + ripplePhase * 1.44);
            ripple.material.opacity = .36 * (1 - ripplePhase);
          });
        }
        obstacles.push({ x, z, r: .88 * scale });
        break;
      case 'pier':
        for (let step = -4; step <= 4; step++) b(mat.wood, 0, .07, step * .23, 1.73, .13, .21);
        b(mat.trim, -.84, .16, -.08, .13, .30, 2.04);
        b(mat.trim, .84, .16, -.08, .13, .30, 2.04);
        b(mat.gold, .42, .19, -.72, .09, .10, .95, -.37);
        break;
      case 'bench':
        b(mat.wood, 0, .49, 0, 1.82, .12, .42);
        for (const side of [-1, 1]) b(mat.stone, side * .65, .25, 0, .19, .46, .35);
        obstacles.push({ x, z, r: .45 * scale });
        break;
      case 'ring':
        disk(mat.wall, .017, 1, .033);
        disk(mat.cloth, .035, .87, .018);
        for (let peg = 0; peg < 8; peg++) b(mat.trim, Math.cos(peg * Math.PI / 4) * .95, .065, Math.sin(peg * Math.PI / 4) * .95, .064, .041, .064);
        break;
      case 'dummy':
        b(mat.stone, 0, .12, 0, .67, .24, .63);
        b(mat.wood, 0, .83, 0, .2, 1.56, .23);
        b(mat.trim, 0, 1.33, 0, .94, .13, .23);
        b(mat.cloth, 0, 1.04, 0, .48, .51, .36);
        obstacles.push({ x, z, r: .3 * scale });
        break;
      default:
        if (!furnishRoomLandmark(model, {
          box: b, disc: disk, round: (...args) => prop(prism, ...args), facet: (...args) => prop(faceted, ...args),
          obstacle: (r, dx = 0, dz = 0) => obstacles.push({ x: x + dx * scale, z: z + dz * scale, r: r * scale }),
          materials: mat,
        })) throw new Error(`Unknown sect room prop: ${model}`);
    }
    if (station) {
      const height = model === 'board' || model === 'stars' ? 2.52 : 1.56;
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
  const dais = room.stations.find(({ model }) => model === 'meditation' || model === 'stars');
  const steps = dais?.model === 'stars' ? observatorySteps : [[2.42, .22]];
  scene.add(root);
  return {
    id: room.id, name: room.name, room, root, spawn, obstacles, fogColor: palette.fog,
    bounds: { minX: -halfX + .36, maxX: halfX - .36, minZ: -halfZ + .47, maxZ: halfZ - .39 },
    groundHeight(x, z) {
      if (!dais) return 0;
      const scale = dais.scale ?? 1;
      const distance = Math.hypot(x - dais.x, z - dais.z);
      for (let index = steps.length - 1; index >= 0; index--) {
        const [radius, height] = steps[index];
        if (distance < radius * scale) return height * scale;
      }
      return 0;
    },
    zoneAt: () => zone,
    getInteractables: () => [exit, ...points],
    update(_dt, time, player) { for (const animate of animations) animate(time, player); },
    dispose() { disposeHierarchy(root); },
  };
}
