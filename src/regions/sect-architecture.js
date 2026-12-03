import * as THREE from 'three';
import { makeCanvasTexture, makePlaqueTexture } from './region-kit.js';

export function makeCourtyardStone() {
  const texture = makeCanvasTexture(512, 512, (ctx, size) => {
    let seed = 9313;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    ctx.fillStyle = '#665f5c';
    ctx.fillRect(0, 0, size, size);
    const palette = ['#a4a09a', '#96938e', '#9f9b95', '#8c9094', '#9b9793', '#a7a3a0'];
    for (let row = 0; row < 8; row++) {
      for (let col = -1; col < 8; col++) {
        const x = col * 64 + (row % 2 ? 32 : 0);
        const y = row * 64;
        ctx.fillStyle = palette[Math.floor(random() * palette.length)];
        ctx.fillRect(x + 1, y + 1, 62, 62);
        ctx.fillStyle = '#dcd5c440';
        ctx.fillRect(x + 2, y + 2, 60, 1);
        ctx.fillStyle = '#46485045';
        ctx.fillRect(x + 4, y + 61, 58, 1);
      }
    }
    for (let i = 0; i < 6200; i++) {
      ctx.fillStyle = i % 2 ? '#4f4b4819' : '#e9e2d322';
      ctx.fillRect(random() * size, random() * size, 1 + random() * 3, 1 + random() * 2);
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3.3, 3.6);
  texture.anisotropy = 4;
  return texture;
}

export function createSectArchitecture(root) {
  const staticRoot = new THREE.Group();
  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const rockGeometry = new THREE.IcosahedronGeometry(1, 1);
  const canopyGeometry = new THREE.DodecahedronGeometry(1, 0);
  const groundMark = new THREE.PlaneGeometry(1, 1);
  groundMark.rotateX(-Math.PI / 2);
  const material = (color) => new THREE.MeshStandardMaterial({ color, roughness: .85, flatShading: true });
  const granite = material(0x666c77);
  const coping = material(0x9999a0);
  const wood = material(0x704a34);
  const trim = material(0x44352c);
  const planks = material(0x9a7a60);
  const backWall = material(0x7f6d5f);
  const steel = material(0x485163);
  const snow = material(0xdbe6f0);
  const pines = material(0x4a5f4d);
  const rocks = material(0x535e70);
  const paper = material(0xd3ba93);
  const enamel = material(0x508594);
  const brass = material(0xbc965d);
  const glow = new THREE.MeshStandardMaterial({ color: 0xffd699, emissive: 0xffac53, emissiveIntensity: .78 });
  const groundFeather = makeCanvasTexture(64, 64, (ctx) => {
    const fade = ctx.createRadialGradient(32, 32, 5, 32, 32, 31);
    fade.addColorStop(0, '#ffffffbf');
    fade.addColorStop(.5, '#ffffff80');
    fade.addColorStop(1, '#ffffff00');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 64, 64);
  });
  const contact = new THREE.MeshBasicMaterial({ map: groundFeather, color: 0x3e4350, transparent: true, opacity: .49, depthWrite: false });
  const lightPool = new THREE.MeshBasicMaterial({ map: groundFeather, color: 0xffca85, transparent: true, opacity: .31, depthWrite: false });
  const tileMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: THREE.DoubleSide });
  const batches = new Map();
  const drifts = [];

  function prop(parent, geometry, surface, x, y, z, width, height, depth, yaw = 0, tilt = 0) {
    const item = new THREE.Object3D();
    item.position.set(x, y, z);
    item.scale.set(width, height, depth);
    item.rotation.set(tilt, yaw, 0);
    parent.add(item);
    if (!batches.has(surface)) batches.set(surface, new Map());
    const shapes = batches.get(surface);
    if (!shapes.has(geometry)) shapes.set(geometry, []);
    shapes.get(geometry).push(item);
    return item;
  }

  function box(parent, surface, x, y, z, width, height, depth, yaw = 0, tilt = 0) {
    return prop(parent, boxGeometry, surface, x, y, z, width, height, depth, yaw, tilt);
  }

  function group(x, z, yaw = 0) {
    const object = new THREE.Group();
    object.position.set(x, 0, z);
    object.rotation.y = yaw;
    staticRoot.add(object);
    return object;
  }

  function lantern(parent, x, y, z, size = .77) {
    box(parent, trim, x, y + .51 * size, z, .11 * size, .32 * size, .11 * size);
    box(parent, steel, x, y + .33 * size, z, .58 * size, .14 * size, .52 * size);
    box(parent, glow, x, y, z, .42 * size, .52 * size, .38 * size);
    box(parent, trim, x, y - .31 * size, z, .55 * size, .11 * size, .49 * size);
    for (const dx of [-.22, .22]) {
      box(parent, wood, x + dx * size, y, z + .19 * size, .045 * size, .51 * size, .05 * size);
    }
  }

  function roof(parent, width, depth, eavesY) {
    const vertices = [];
    const colors = [];
    const colored = new THREE.Color();
    const pitches = [0, .19, .4, .62, .82, 1];
    function point(u, t, side, rise = 0) {
      return [u * width * (.55 - .085 * t), eavesY + 1.67 * t ** 1.48 + .26 * Math.abs(u) ** 6 * (1 - t) + rise, side * depth * .61 * (1 - t)];
    }
    function face(points, color) {
      colored.set(color);
      for (const index of [0, 1, 2, 0, 2, 3]) {
        vertices.push(...points[index]);
        colors.push(colored.r, colored.g, colored.b);
      }
    }

    const tileColors = [0x384754, 0x424e59, 0x3a4653, 0x475563, 0x34424e];
    const columns = Math.ceil(width / .32);
    for (const side of [-1, 1]) {
      for (let row = 0; row < pitches.length - 1; row++) {
        const a = pitches[row];
        const b = pitches[row + 1];
        for (let col = 0; col < columns; col++) {
          const u = -1 + 2 * col / columns;
          const v = -1 + 2 * (col + 1) / columns;
          const color = tileColors[(col + (col % 3) * 2 + row * 3) % tileColors.length];
          face([point(u, a, side), point(v, a, side), point(v, b, side), point(u, b, side)], color);
          if ((row === 0 && (Math.sin(col * .35) > -.15 || col > columns - 4)) || (row === 2 && col > 3 && col < 11 && side === 1)) {
            const drift = (value) => a + (b - a) * (.48 + .24 * Math.sin(value * .71));
            face([point(u, a, side, .05), point(v, a, side, .05), point(v, drift(col + 1), side, .05), point(u, drift(col), side, .05)], 0xdce7ef);
          }
        }
        if (side === 1) {
          face([point(-1, a, -1), point(-1, a, 1), point(-1, b, 1), point(-1, b, -1)], 0x455462);
          face([point(1, a, 1), point(1, a, -1), point(1, b, -1), point(1, b, 1)], 0x455462);
        }
      }
      box(parent, trim, 0, eavesY - .05, side * depth * .60, width * 1.08, .14, .16);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, tileMaterial);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    box(parent, steel, 0, eavesY + 1.69, 0, width, .18, .22);
    box(parent, snow, -width * .18, eavesY + 1.79, .01, width * .54, .04, .16);
    for (const sign of [-1, 1]) {
      box(parent, steel, sign * width * .49, eavesY + 1.80, 0, .29, .25, .23);
    }
  }

  function pavilion(x, z, yaw, title, width = 7.5, depth = 5.5, shop = false) {
    const parent = group(x, z, yaw);
    const front = depth * .5;
    prop(parent, groundMark, contact, -.30, .010, -.19, width + 3.4, 1, depth + 4.1);
    box(parent, granite, 0, .23, 0, width + .5, .46, depth + .5);
    box(parent, coping, 0, .45, 0, width + .52, .14, depth + .52);
    box(parent, planks, 0, .535, 0, width + .25, .05, depth + .2);
    for (let step = 0; step < 3; step++) {
      box(parent, coping, 0, .085 * (step + 1), front + 1.08 - step * .33, width * .73, .17 * (step + 1), .44);
    }
    box(parent, backWall, 0, 1.89, -front + .24, width * .93, 2.74, .18);
    for (const xSign of [-1, 1]) {
      for (const zSign of [-1, 1]) {
        const px = xSign * (width * .5 - .41);
        const pz = zSign * (front - .35);
        box(parent, granite, px, .65, pz, .5, .23, .5);
        box(parent, wood, px, 1.96, pz, .27, 2.55, .27);
        box(parent, trim, px, 3.14, pz, .56, .30, .50);
      }
      box(parent, wood, xSign * (width * .5 - .4), 3.40, 0, .28, .33, depth + .2);
      box(parent, backWall, xSign * (width * .5 - .35), 1.61, -front * .55, .15, 2.1, depth * .42);
      lantern(parent, xSign * width * .31, 2.54, front - .04);
      prop(parent, groundMark, lightPool, xSign * width * .29, .57, front - .34, 2.8, 1, 2.7);
      for (let rail = 0; rail < 6; rail++) {
        const railX = xSign * (.48 + rail * .24);
        box(parent, wood, railX, 2.03, -front + .39, .055, 1.78, .08);
      }
    }
    box(parent, wood, 0, 3.40, front - .31, width + .18, .37, .30);
    box(parent, trim, 0, 3.18, front - .10, width * .91, .13, .16);
    for (let level = 0; level < 3; level++) {
      box(parent, wood, 0, .84 + level * .53, -front + .70, width * .78, .10, .50);
      for (let col = 0; col < 10; col++) {
        const itemHeight = .12 + (col + level * 3) % 5 * .05;
        box(parent, col % 4 === 0 ? enamel : col % 3 === 0 ? paper : planks,
          (col - 4.5) * width * .073, .91 + level * .53 + itemHeight * .5, -front + .70,
          .16 + col % 3 * .06, itemHeight, .19);
      }
    }
    box(parent, wood, 0, .94, front * .40, width * .53, .85, .64);
    box(parent, planks, 0, 1.40, front * .40, width * .58, .11, .79);
    if (shop) box(parent, enamel, 0, 1.15, front * .40 + .34, width * .16, .51, .045);
    else box(parent, paper, -.45, 1.47, front * .40, .73, .022, .36);

    roof(parent, width, depth, 3.64);
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(2.68, .78),
      new THREE.MeshBasicMaterial({ map: makePlaqueTexture(title, '#583b2c', '#b99668', '#f5dba7'), side: THREE.DoubleSide }));
    plaque.position.set(0, 3.51, front + .81);
    plaque.rotation.x = -.58;
    parent.add(plaque);
    for (const side of [-1, 1]) box(parent, trim, side * 1.07, 3.57, front + .61, .11, .16, .59);
    return parent;
  }

  function noticeBoard(x, z) {
    const parent = group(x, z, -.20);
    prop(parent, groundMark, contact, -.25, .014, -.29, 2.9, 1, 1.78);
    prop(parent, groundMark, lightPool, 1.05, .019, .25, 3.2, 1, 3.2);
    for (const side of [-1, 1]) box(parent, wood, side * .66, .83, 0, .14, 1.66, .15);
    box(parent, planks, 0, 1.18, 0, 1.59, .78, .13);
    for (const offset of [-.44, -.01, .41]) {
      box(parent, paper, offset, 1.16, .075, .32, .51, .02);
      for (let line = 0; line < 4; line++) {
        box(parent, trim, offset, 1.29 - line * .075, .089, .22 - (line % 2) * .04, .012, .004);
      }
    }
    box(parent, steel, 0, 1.66, 0, 1.91, .13, .64);
    box(parent, snow, -.23, 1.74, -.04, 1.23, .045, .51);
    box(parent, wood, 1.05, 1.02, 0, .12, 2.04, .12);
    box(parent, wood, .98, 1.98, 0, .53, .09, .12);
    lantern(parent, 1.21, 1.53, .02, .72);
  }

  function edgeRail(x, z, span, yaw) {
    const parent = group(x, z, yaw);
    const spaces = Math.round(span / 1.57);
    for (let i = 0; i <= spaces; i++) {
      const px = span * (i / spaces - .5);
      box(parent, granite, px, .45, 0, .29, .90, .29);
      box(parent, snow, px, .93, 0, .37, .14, .36);
    }
    box(parent, coping, 0, .57, 0, span, .15, .15);
    box(parent, coping, 0, .24, 0, span, .13, .15);
  }

  function stone(x, y, z, sx, sy, sz, angle, frosted = true) {
    prop(staticRoot, rockGeometry, rocks, x, y, z, sx, sy, sz, angle, angle * .19);
    if (frosted) prop(staticRoot, canopyGeometry, snow, x - .05 * sx, y + .55 * sy, z,
      .87 * sx, .36 * sy, .86 * sz, angle, angle * .13);
  }

  function snowDrift(x, z, width, depth, seed) {
    const rim = Array.from({ length: 10 }, (_, i) => {
      const angle = i * Math.PI / 5;
      const r = .78 + .18 * Math.sin(i * 2.4 + seed);
      return [x + width * Math.cos(angle) * r, .009 + .005 * Math.sin(i + seed), z + depth * Math.sin(angle) * r];
    });
    for (let i = 0; i < rim.length; i++) drifts.push(x, .065, z, ...rim[(i + 1) % rim.length], ...rim[i]);
  }

  function pine(x, z, scale, yaw) {
    const parent = group(x, z, yaw);
    prop(parent, groundMark, contact, -.39 * scale, .012, -.18 * scale, 3.6 * scale, 1, 2.9 * scale);
    box(parent, wood, 0, 1.15 * scale, 0, .29 * scale, 2.3 * scale, .29 * scale);
    for (const [px, py, pz, radius] of [[.94, 1.73, .1, .98], [-.75, 2.13, .06, 1.1], [.36, 2.03, .67, .64],
      [.58, 2.63, -.12, .98], [-.40, 2.56, -.61, .65], [-.25, 3.03, .03, .92], [.04, 3.57, -.11, .62]]) {
      prop(parent, canopyGeometry, pines, px * scale, py * scale, pz * scale, radius * scale, .37 * scale, .70 * radius * scale, py);
      prop(parent, canopyGeometry, snow, px * scale - .06, (py + .23) * scale, pz * scale, .82 * radius * scale, .24 * scale, .63 * radius * scale, py);
    }
  }

  function arena(x, z) {
    const parent = group(x, z);
    box(parent, granite, 0, .24, 0, 11.1, .48, 7.6);
    box(parent, trim, 0, .48, 0, 11.2, .15, 7.68);
    for (let i = 0; i < 25; i++) {
      const deckX = (i - 12) * .444;
      box(parent, planks, deckX, .545, 0, .422, .055, 7.6);
    }
    for (let step = 0; step < 3; step++) {
      box(parent, coping, 0, .095 * (step + 1), 4.70 - step * .33, 4.15, .19 * (step + 1), .46);
    }
    for (const side of [-1, 1]) {
      for (const postZ of [-3.5, -.8, 2.1]) {
        box(parent, wood, side * 5.3, 1.01, postZ, .19, .89, .19);
      }
      box(parent, wood, side * 5.3, 1.23, -.70, .13, .13, 5.95);
      box(parent, wood, side * 5.3, .82, -.70, .12, .10, 5.95);
      box(parent, wood, side * 5.55, 1.54, 1.64, .16, 1.95, .16);
      box(parent, enamel, side * 5.55, 1.67, 1.74, .65, .99, .055);
      box(parent, brass, side * 5.55, 2.17, 1.75, .78, .08, .07);
    }
  }

  function finish() {
    staticRoot.updateMatrixWorld(true);
    const geometries = new Set([boxGeometry, rockGeometry, canopyGeometry, groundMark]);
    for (const [surface, shapes] of batches) {
      for (const [geometry, placements] of shapes) {
        const mesh = new THREE.InstancedMesh(geometry, surface, placements.length);
        placements.forEach((item, index) => {
          mesh.setMatrixAt(index, item.matrixWorld);
          item.removeFromParent();
        });
        mesh.instanceMatrix.needsUpdate = true;
        mesh.castShadow = surface !== glow && surface !== snow && geometry !== groundMark;
        mesh.receiveShadow = surface !== glow && geometry !== groundMark;
        mesh.computeBoundingSphere();
        root.add(mesh);
        geometries.delete(geometry);
      }
    }
    for (const geometry of geometries) geometry.dispose();
    if (drifts.length) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(drifts, 3));
      geometry.computeVertexNormals();
      const patches = new THREE.Mesh(geometry, snow);
      patches.receiveShadow = true;
      root.add(patches);
    }
    root.add(staticRoot);
  }

  return { pavilion, noticeBoard, stone, snowDrift, pine, edgeRail, arena, finish };
}
