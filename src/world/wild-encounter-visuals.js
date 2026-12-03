import * as THREE from 'three';
import { disposeHierarchy, makeCanvasTexture } from '../regions/region-kit.js';

const tau = Math.PI * 2;

function matte(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: .88, flatShading: true, ...extra });
}

function light(color, opacity = 1) {
  return new THREE.MeshBasicMaterial({ color, toneMapped: false, transparent: opacity < 1, opacity, depthWrite: opacity === 1 });
}

function put(root, geometry, material, position, scale = [1, 1, 1], rotation = [0, 0, 0]) {
  const part = new THREE.Mesh(geometry, material);
  part.position.set(...position);
  part.scale.set(...scale);
  part.rotation.set(...rotation);
  root.add(part);
  return part;
}

function pool(root, kit, color, size, height = .024) {
  const map = makeCanvasTexture(128, 128, (ctx) => {
    const fade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    fade.addColorStop(0, `${color}ac`);
    fade.addColorStop(.47, `${color}43`);
    fade.addColorStop(1, `${color}00`);
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 128, 128);
  });
  return put(root, kit.panel, new THREE.MeshBasicMaterial({
    map, transparent: true, opacity: .61, blending: THREE.AdditiveBlending, depthWrite: false,
  }), [0, height, 0], [size, size, 1], [-Math.PI / 2, 0, 0]);
}

function cairn(root, kit) {
  const weathered = matte(0x556376), cold = matte(0x8aa0ab), edge = matte(0x314653);
  const steel = matte(0x8facb8, { metalness: .62, roughness: .4, emissive: 0x355365, emissiveIntensity: .32 });
  const bronze = matte(0xc49e70, { metalness: .42, roughness: .48 });
  for (const [x, z, w] of [[-.49, .51, .53], [.64, .18, .63], [-.63, -.24, .51], [.11, -.54, .54], [.34, .47, .49]]) {
    put(root, kit.stone, weathered, [x, .16, z], [w, .3, w * .74], [z * .38, x * 2, x * .21]);
    put(root, kit.stone, cold, [x + .05, .27, z - .035], [w * .76, .2, w * .57], [z * .38, x * 2, x * .21]);
  }
  const grave = put(root, kit.stone, edge, [-.15, .58, -.1], [.94, 1.33, .55], [.10, -.25, -.34]);
  grave.castShadow = true;
  const cut = makeCanvasTexture(64, 120, (ctx, width, height) => {
    ctx.strokeStyle = '#a7c3ce';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(8, height - 11);
    ctx.quadraticCurveTo(30, 41, 52, 9);
    ctx.moveTo(14, height - 38);
    ctx.lineTo(50, 32);
    ctx.moveTo(19, height - 26);
    ctx.lineTo(50, 56);
    ctx.stroke();
  });
  put(root, kit.panel, new THREE.MeshBasicMaterial({ map: cut, transparent: true, depthWrite: false, side: THREE.DoubleSide }), [-.26, .58, .18], [.37, .67, 1], [.11, -.17, -.34]);
  const blade = new THREE.Group();
  blade.position.set(.68, .15, .13);
  blade.rotation.set(.16, -.22, -.49);
  root.add(blade);
  put(blade, kit.shard, steel, [0, .29, 0], [.16, .75, .063]);
  put(blade, kit.box, steel, [0, .48, 0], [.104, .44, .047]);
  put(blade, kit.box, bronze, [0, .72, 0], [.35, .07, .12], [.13, -.2, 0]);
  put(blade, kit.stem, edge, [0, .86, 0], [.071, .31, .071]);
  put(blade, kit.stone, bronze, [0, 1.016, 0], [.10, .11, .08]);
  const mote = put(root, kit.shard, light(0xc3ecf5, .71), [-.12, 1.15, -.10], [.09, .26, .09]);
  return (time) => { mote.position.y = 1.18 + Math.sin(time * 1.8) * .12; mote.rotation.y = time * .61; };
}

function injuredTraveler(root, kit) {
  const coat = matte(0x435f61), sash = matte(0x944f47), boot = matte(0x343649), warm = matte(0xc9b3a1), tiedHair = matte(0x2a303b);
  const pack = matte(0x776953), dyedLinen = matte(0xb19270), stone = matte(0x556474);
  const seat = put(root, kit.stone, stone, [-.38, .23, -.39], [1.22, .69, .76], [.08, -.27, -.24]);
  seat.castShadow = true;
  const figure = new THREE.Group();
  figure.rotation.y = -.28;
  root.add(figure);
  put(figure, kit.stone, coat, [0, .38, -.06], [.83, .58, .81], [.13, .12, -.3]);
  put(figure, kit.oval, boot, [.20, .16, .60], [.22, .19, .36], [0, -.14, -.28]);
  put(figure, kit.oval, boot, [-.31, .16, .35], [.22, .22, .36], [0, -.3, .15]);
  put(figure, kit.oval, coat, [.23, .46, .27], [.34, .62, .54], [.9, .06, -.13]);
  const torso = new THREE.Group();
  torso.position.set(-.13, .46, -.09);
  torso.rotation.set(.18, -.13, -.22);
  figure.add(torso);
  put(torso, kit.oval, coat, [0, .36, 0], [.53, .70, .43]);
  put(torso, kit.stem, sash, [0, .15, .005], [.55, .10, .46], [.12, 0, 0]);
  put(torso, kit.oval, dyedLinen, [0, .61, .06], [.51, .17, .40], [.12, 0, .32]);
  put(torso, kit.oval, sash, [.19, .48, .21], [.15, .40, .07], [.08, .22, .20]);
  put(torso, kit.oval, warm, [0, .80, .043], [.37, .43, .33], [.26, 0, -.14]);
  put(torso, kit.oval, tiedHair, [-.019, .91, -.024], [.38, .26, .34], [.15, .1, .16]);
  put(torso, kit.oval, tiedHair, [-.047, 1.036, -.10], [.17, .22, .18]);
  put(torso, kit.oval, coat, [.30, .34, .086], [.20, .55, .24], [.78, .15, .63]);
  put(torso, kit.oval, coat, [-.30, .30, .14], [.20, .50, .24], [.5, -.25, -.56]);
  put(torso, kit.oval, warm, [.21, .10, .263], [.14, .15, .19]);
  put(torso, kit.oval, warm, [-.36, .065, .31], [.13, .15, .18]);
  put(figure, kit.stem, pack, [-.77, .67, .20], [.056, 1.25, .056], [.19, .14, .31]);
  put(figure, kit.oval, pack, [.57, .25, -.13], [.46, .49, .44], [.26, .35, 0]);
  put(figure, kit.stem, dyedLinen, [.57, .44, -.13], [.42, .11, .40], [.26, .35, 0]);
  return (time) => { torso.rotation.x = .18 + Math.sin(time * 2.08) * .037; };
}

function meteor(root, kit) {
  const scorched = matte(0x38404e), molten = matte(0xb35843, { emissive: 0xdc5833, emissiveIntensity: .58, roughness: .6 });
  const ferric = matte(0x6f5759, { emissive: 0x62352e, emissiveIntensity: .44, roughness: .47 });
  const steel = light(0xffa45e, .85);
  const fallout = pool(root, kit, '#d66847', 3.4);
  const heart = put(root, kit.stone, ferric, [0, .63, 0], [1.16, 1.35, .84], [.31, .2, -.30]);
  heart.castShadow = true;
  for (let i = 0; i < 7; i++) {
    const angle = tau * i / 7, radius = .62 + (i % 3) * .10;
    const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
    put(root, kit.stone, i % 2 ? scorched : ferric, [x, .20, z], [.40 + (i % 3) * .10, .37, .45], [x, angle, z]);
  }
  for (const [x, y, z, tilt] of [[-.29, .80, .43, -.31], [0, .54, .51, -.61], [.36, .71, .37, .61], [.43, .92, -.12, -.50]]) {
    put(root, kit.shard, molten, [x, y, z], [.14, .52, .13], [0, x * 2, tilt]);
  }
  const embers = Array.from({ length: 4 }, () => put(root, kit.shard, steel, [0, 0, 0], [.067, .16, .057]));
  return (time) => {
    fallout.material.opacity = .49 + Math.sin(time * 2.5) * .17;
    molten.emissiveIntensity = .58 + Math.sin(time * 2.5) * .18;
    for (const [i, ember] of embers.entries()) {
      const phase = (time * .42 + i * .31) % 1;
      const angle = time * .63 + i * 2.71;
      ember.position.set(Math.sin(angle) * phase, .49 + phase * 1.56, Math.cos(angle) * phase);
      ember.scale.setScalar(.074 * (1 - phase * .72));
    }
  };
}

function herb(root, kit) {
  const soil = matte(0x384d51), frost = matte(0x8ba8a8);
  const leaf = matte(0x4b9d88, { emissive: 0x419c88, emissiveIntensity: .37, roughness: .6, side: THREE.DoubleSide });
  const blossom = matte(0xb3e6ce, { emissive: 0x91cdb5, emissiveIntensity: .35, side: THREE.DoubleSide });
  const halo = pool(root, kit, '#65bb9d', 2.85);
  const plant = new THREE.Group();
  put(root, kit.stone, soil, [0, .21, 0], [1.13, .42, .92]);
  put(root, kit.stone, frost, [-.36, .30, .22], [.51, .28, .47]);
  root.add(plant);
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(-.35, .4, .04, 1);
  shape.quadraticCurveTo(.42, .42, 0, 0);
  const petal = new THREE.ShapeGeometry(shape, 10);
  const foliage = new THREE.InstancedMesh(petal, leaf, 18);
  const flowers = new THREE.InstancedMesh(petal, blossom, 18);
  const joint = new THREE.Object3D();
  const form = new THREE.Object3D();
  plant.add(foliage, flowers);
  for (const [index, [x, z]] of [[0, -.05], [-.26, .20], [.32, .14]].entries()) {
    const height = [1.30, .91, 1.04][index];
    const stem = put(plant, kit.stem, leaf, [x, height * .54, z], [.046, height, .043]);
    stem.rotation.z = z * .64;
    for (let k = 0; k < 6; k++) {
      const angle = k * tau / 6 + index * .78;
      const slot = index * 6 + k;
      joint.position.set(x, .39 + .077 * k, z);
      joint.rotation.y = angle;
      joint.updateMatrix();
      form.scale.set(.55, .66, 1);
      form.rotation.set(.89, 0, .10);
      form.updateMatrix();
      foliage.setMatrixAt(slot, joint.matrix.multiply(form.matrix));
      joint.position.y = height;
      joint.updateMatrix();
      form.scale.set(.37, .42, 1);
      form.rotation.set(1.07, 0, 0);
      form.updateMatrix();
      flowers.setMatrixAt(slot, joint.matrix.multiply(form.matrix));
    }
    put(plant, kit.shard, light(0xd7ffe9), [x, height + .085, z], [.105, .24, .105], [.09, z, -.13]);
  }
  return (time) => { plant.rotation.z = Math.sin(time * 1.34) * .053; halo.material.opacity = .60 + Math.sin(time * 2.2) * .15; };
}

function buriedCache(root, kit) {
  const snow = matte(0x859dad), rootSoil = matte(0x546775), wood = matte(0x6d4941), gold = matte(0xaf8d5c, { metalness: .42, roughness: .56 });
  const chest = new THREE.Group();
  chest.position.set(0, .17, 0);
  chest.rotation.set(-.07, -.35, -.11);
  root.add(chest);
  put(root, kit.stone, rootSoil, [-.19, .14, -.08], [1.12, .32, .96]);
  put(root, kit.stone, snow, [-.43, .29, .2], [.86, .26, .63], [0, .26, .08]);
  put(chest, kit.box, wood, [0, .2, 0], [.97, .45, .66]);
  put(chest, kit.box, wood, [0, .44, -.01], [1.03, .12, .71]);
  for (const x of [-.31, .31]) {
    put(chest, kit.box, gold, [x, .50, -.007], [.088, .019, .72]);
    put(chest, kit.box, gold, [x, .29, .344], [.088, .38, .027]);
  }
  put(chest, kit.box, gold, [0, .315, .352], [.20, .15, .034]);
  put(chest, kit.shard, light(0xffd791), [0, .31, .38], [.061, .084, .033]);
  const clue = put(root, kit.shard, light(0xfce4a0, .87), [.05, 1.18, -.15], [.10, .23, .08]);
  return (time) => { clue.position.y = 1.18 + Math.sin(time * 2.08) * .12; clue.rotation.y = time * .65; };
}

const builders = { remains: cairn, traveler: injuredTraveler, metal: meteor, herb, stash: buriedCache };

function newKit() {
  return {
    box: new THREE.BoxGeometry(), panel: new THREE.PlaneGeometry(),
    stone: new THREE.DodecahedronGeometry(.63, 0), oval: new THREE.SphereGeometry(.5, 8, 6),
    shard: new THREE.OctahedronGeometry(.5, 0), stem: new THREE.CylinderGeometry(.44, .5, 1, 6),
  };
}

export function createWildEncounterVisuals(scene, groundHeight) {
  const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const visuals = new Map();
  let root;
  let kit;

  return {
    sync(nodes) {
      for (const { group } of visuals.values()) group.visible = false;
      for (const node of nodes) {
        if (!Object.hasOwn(builders, node.kind)) continue;
        let visual = visuals.get(node.kind);
        if (!visual) {
          if (!root) {
            root = new THREE.Group();
            root.name = '野外奇遇';
            kit = newKit();
            scene.add(root);
          }
          const group = new THREE.Group();
          visual = { group, animate: builders[node.kind](group, kit) };
          visuals.set(node.kind, visual);
          root.add(group);
        }
        visual.group.name = node.name;
        visual.group.position.set(node.x, groundHeight(node.x, node.z), node.z);
        visual.group.visible = true;
      }
    },
    update(_dt, time) {
      for (const { group, animate } of visuals.values()) {
        if (group.visible) animate(reducedMotion?.matches ? 0 : time);
      }
    },
    clear() {
      if (!root) return;
      root.removeFromParent();
      disposeHierarchy(root);
      root = undefined;
      kit = undefined;
      visuals.clear();
    },
  };
}
