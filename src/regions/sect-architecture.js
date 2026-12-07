import * as THREE from 'three';
import { makeCanvasTexture, makePlaqueTexture } from './region-kit.js';
import { observatory, sectOutline } from './sect-layout.js';

export function makeCourtyardStone() {
  const texture = makeCanvasTexture(512, 512, (ctx, size) => {
    let seed = 9313;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    ctx.fillStyle = '#5c7566';
    ctx.fillRect(0, 0, size, size);
    const palette = ['#c7d4c6', '#bccbc0', '#d1dcd0', '#b4c6bc', '#c3d2c7', '#cdd9cb'];
    for (let row = 0; row < 8; row++) {
      for (let col = -1; col < 8; col++) {
        const x = col * 64 + (row % 2 ? 32 : 0);
        const y = row * 64;
        ctx.fillStyle = palette[Math.floor(random() * palette.length)];
        ctx.fillRect(x + 1, y + 1, 62, 62);
        ctx.fillStyle = '#f2edd94c';
        ctx.fillRect(x + 2, y + 2, 60, 1);
        ctx.fillStyle = '#3b574845';
        ctx.fillRect(x + 4, y + 61, 58, 1);
      }
    }
    for (let i = 0; i < 6200; i++) {
      ctx.fillStyle = i % 2 ? '#3e614e1a' : '#f5efd926';
      ctx.fillRect(random() * size, random() * size, 1 + random() * 3, 1 + random() * 2);
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3.3, 3.6);
  texture.anisotropy = 4;
  return texture;
}

export function createSectTerrace(root) {
  function laySurface(points, material, height = 0) {
    const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)));
    const geometry = new THREE.ShapeGeometry(shape);
    const uv = geometry.attributes.uv;
    const position = geometry.attributes.position;
    for (let index = 0; index < uv.count; index++) uv.setXY(index, position.getX(index) / 26, position.getY(index) / 26);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = height;
    mesh.receiveShadow = true;
    root.add(mesh);
  }

  laySurface(sectOutline, new THREE.MeshStandardMaterial({ color: 0x68867b, roughness: .93 }));
  const stone = makeCourtyardStone();
  const main = new THREE.MeshStandardMaterial({ map: stone, color: 0xd1ddd2, roughness: .86 });
  const west = new THREE.MeshStandardMaterial({ map: stone, color: 0xb8c5a6, roughness: .92 });
  const east = new THREE.MeshStandardMaterial({ map: stone, color: 0x9ebfbb, roughness: .91 });
  const north = new THREE.MeshStandardMaterial({ map: stone, color: 0xb4c4ad, roughness: .9 });
  // A continuous stone spine with a broad forecourt and room to pass either side of the arena.
  laySurface([[-6.8, 17.8], [6.8, 17.8], [10.4, 13.9], [8, 8.8], [12.8, 5], [13.8, 0],
    [10.2, -7.1], [6.6, -8.7], [6.6, -17.8], [5.25, -25.7], [-6.2, -25.7], [-6.85, -17.8],
    [-6.6, -8.7], [-10.4, -7.1], [-13.3, -2.2], [-13, 4.4], [-8.2, 8.7], [-10.6, 13.4]], main, .015);
  laySurface([[-12.9, 10.7], [-8.1, 9.8], [-8, 7.6], [-15.1, 7], [-17, 2.4], [-15.7, -4.2],
    [-12, -5.5], [-12.8, -7.9], [-17, -7.2], [-20.8, -9.2], [-23.2, -5.7], [-23.7, 4], [-21, 8.4]], west, .019);
  laySurface([[8.7, 11.5], [16.6, 10.6], [22.8, 7.2], [23.8, 1.2], [23.2, -10.4], [20.1, -13.7],
    [17.3, -12.6], [20.5, -6.2], [20.4, -2.3], [18.2, -1.7], [16.1, -4], [11, -4.4], [12.1, 1.8], [9, 8.5]], east, .02);
  laySurface([[-19.4, -8.2], [-15.5, -6.8], [-14.4, -12.5], [-16.9, -16.7], [-15.7, -20.8],
    [-12.8, -22.9], [-7.2, -24.1], [-4.9, -20.1], [-6.9, -18.6], [-11.8, -19.7], [-13.4, -16.45], [-12.1, -12.6], [-13.6, -8.8], [-15.2, -7]], north, .022);
  laySurface([[5.4, -8.9], [11.6, -10], [15.1, -8.7], [18.2, -12.8], [19.9, -17.8], [16.4, -23.8],
    [11.1, -26.8], [6.4, -26.7], [5.1, -20.8], [8.3, -19.1], [11.4, -20.2], [14.9, -18.9], [13.45, -14.6],
    [9.7, -13.2], [6.0, -12.5]], north, .024);

  const walls = [];
  const colors = [];
  const shades = [0x35595c, 0x3b6265, 0x446c6a, 0x527776].map((hex) => new THREE.Color(hex));
  for (const [index, [x, z]] of sectOutline.entries()) {
    const [nextX, nextZ] = sectOutline[(index + 1) % sectOutline.length];
    const y = -2.8 - .9 * Math.sin(index * 1.88);
    const lowerA = [x * .9, y, (z + 4) * .89 - 4];
    const lowerB = [nextX * .9, -2.8 - .9 * Math.sin((index + 1) % sectOutline.length * 1.88), (nextZ + 4) * .89 - 4];
    for (const [triangle, shade] of [
      [[[x, 0, z], [nextX, 0, nextZ], lowerB], shades[index % shades.length]],
      [[[x, 0, z], lowerB, lowerA], shades[(index + 2) % shades.length]],
      [[lowerA, lowerB, [0, -9.6, -4]], shades[(index + 1) % shades.length]],
    ]) {
      for (const vertex of triangle) {
        walls.push(...vertex);
        colors.push(shade.r, shade.g, shade.b);
      }
    }
  }
  const cliffs = new THREE.BufferGeometry();
  cliffs.setAttribute('position', new THREE.Float32BufferAttribute(walls, 3));
  cliffs.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  cliffs.computeVertexNormals();
  const cliffMesh = new THREE.Mesh(cliffs, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .93 }));
  cliffMesh.receiveShadow = true;
  root.add(cliffMesh);

  const stepStone = new THREE.MeshStandardMaterial({ color: 0x91aaa1, roughness: .82 });
  for (const [index, [radius, height]] of observatory.steps.entries()) {
    const base = observatory.steps[index - 1]?.[1] ?? 0;
    const step = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius + .13, height - base, 24), stepStone);
    step.position.set(observatory.x, (height + base) / 2, observatory.z);
    step.receiveShadow = true;
    root.add(step);
  }
}

export function createSectArchitecture(root) {
  const staticRoot = new THREE.Group();
  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const rockGeometry = new THREE.IcosahedronGeometry(1, 1);
  const canopyGeometry = new THREE.DodecahedronGeometry(1, 0);
  const groundMark = new THREE.PlaneGeometry(1, 1);
  groundMark.rotateX(-Math.PI / 2);
  const material = (color) => new THREE.MeshStandardMaterial({ color, roughness: .85, flatShading: true });
  const granite = material(0x5b7375);
  const coping = material(0xcdd8cc);
  const wood = material(0x7c3c2c);
  const trim = material(0x4c2b21);
  const planks = material(0xb88f62);
  const backWall = material(0xe4decf);
  const steel = material(0x235c63);
  const mossLawn = material(0x529968);
  const pines = material(0x2a7652);
  const pineBright = material(0x4ba171);
  const rocks = material(0x3f6170);
  const paper = material(0xebd8b0);
  const enamel = material(0x3b8e8c);
  const brass = material(0xd8b163);
  const ochre = material(0xb78a42);
  const ink = material(0x253a42);
  const clay = material(0xac6555);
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

    const tileColors = [0x1e5a63, 0x266b70, 0x1a4e57, 0x2e7573, 0x215d64];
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
          if (row === 0 && col % 2 === 0) {
            face([point(u, a, side, .03), point(v, a, side, .03), point(v, a + .04, side, .03), point(u, a + .04, side, .03)], 0xd8b56c);
          }
        }
        if (side === 1) {
          face([point(-1, a, -1), point(-1, a, 1), point(-1, b, 1), point(-1, b, -1)], 0x2c6a6d);
          face([point(1, a, 1), point(1, a, -1), point(1, b, -1), point(1, b, 1)], 0x2c6a6d);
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
    box(parent, brass, 0, eavesY + 1.80, 0, width * .86, .06, .14);
    for (const sign of [-1, 1]) {
      box(parent, brass, sign * width * .49, eavesY + 1.84, 0, .29, .28, .23);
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
    box(parent, brass, 0, 1.74, 0, 1.82, .045, .18);
    box(parent, wood, 1.05, 1.02, 0, .12, 2.04, .12);
    box(parent, wood, .98, 1.98, 0, .53, .09, .12);
    lantern(parent, 1.21, 1.53, .02, .72);
  }

  function edgeRail(x, z, span, yaw) {
    const parent = group(x, z, yaw);
    const spaces = Math.round(span / 1.57);
    for (let i = 0; i <= spaces; i++) {
      const px = span * (i / spaces - .5);
      box(parent, coping, px, .45, 0, .29, .90, .29);
      box(parent, brass, px, .95, 0, .34, .12, .34);
    }
    box(parent, coping, 0, .57, 0, span, .15, .15);
    box(parent, coping, 0, .24, 0, span, .13, .15);
  }

  function stone(x, y, z, sx, sy, sz, angle, frosted = true) {
    prop(staticRoot, rockGeometry, rocks, x, y, z, sx, sy, sz, angle, angle * .19);
    if (frosted) prop(staticRoot, canopyGeometry, mossLawn, x - .05 * sx, y + .55 * sy, z,
      .87 * sx, .34 * sy, .86 * sz, angle, angle * .13);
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
      prop(parent, canopyGeometry, pines, px * scale, py * scale, pz * scale, radius * scale, .39 * scale, .74 * radius * scale, py);
      prop(parent, canopyGeometry, pineBright, px * scale - .06, (py + .22) * scale, pz * scale, .80 * radius * scale, .24 * scale, .62 * radius * scale, py);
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
        mesh.castShadow = surface !== glow && surface !== mossLawn && geometry !== groundMark;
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
      const patches = new THREE.Mesh(geometry, mossLawn);
      patches.receiveShadow = true;
      root.add(patches);
    }
    root.add(staticRoot);
  }

  return {
    pavilion, noticeBoard, stone, snowDrift, pine, edgeRail, arena, finish,
    details: { group, box, prop, roof, lantern, materials: {
      granite, coping, wood, trim, planks, backWall, steel, mossLawn, pines, pineBright, rocks, paper, enamel, brass, ochre, ink, clay, glow,
    } },
  };
}
