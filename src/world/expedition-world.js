import * as THREE from 'three';
import { expeditionSites, mirrorCache } from '../systems/expeditions.js';

export const expeditionOriginZ = 88;

const tau = Math.PI * 2;
const signs = {
  trial: {
    title: '荒 燈 試 劍', shade: '#2c1e21', clay: '#635050', grain: '#b7836b',
    rock: 0x655359, edge: 0x4b434f, metal: 0xb47c55, light: 0xff985f, core: 0xffe2b2,
  },
  mirror: {
    title: '鏡 雪 洞', shade: '#172d40', clay: '#3f6276', grain: '#94c2dc',
    rock: 0x3c6175, edge: 0x375469, metal: 0x749ca9, light: 0x7fd9ff, core: 0xceffff,
  },
  star: {
    title: '星 隕 天 階', shade: '#292740', clay: '#565371', grain: '#a190b8',
    rock: 0x5d546e, edge: 0x47415c, metal: 0xbf9a68, light: 0xbca3ff, core: 0xffe0a8,
  },
  tower: {
    title: '問 劍 雪 塔', shade: '#232335', clay: '#52586c', grain: '#9ea3b3',
    rock: 0x575a72, edge: 0x464760, metal: 0xbb8b61, light: 0xaab7ff, core: 0xffe0a8,
  },
  breakthrough: {
    title: '渡 劫 雷 臺', shade: '#1f1f36', clay: '#464a66', grain: '#a89fd4',
    rock: 0x4c4c6b, edge: 0x3b3b57, metal: 0xd0a86e, light: 0xc2abff, core: 0xffe8b2,
  },
};

function randomFrom(seed) {
  let value = seed;
  return () => {
    value = (Math.imul(1664525, value) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function floorTexture(palette, id) {
  const random = randomFrom(871);
  const texture = canvasTexture(768, 768, (ctx, width) => {
    ctx.fillStyle = palette.clay;
    ctx.fillRect(0, 0, width, width);
    for (let i = 0; i < 160; i++) {
      const x = random() * width;
      const z = random() * width;
      const radius = 6 + random() * 190;
      const offsetsX = x < radius ? [x, x + width] : x > width - radius ? [x, x - width] : [x];
      const offsetsZ = z < radius ? [z, z + width] : z > width - radius ? [z, z - width] : [z];
      for (const a of offsetsX) for (const b of offsetsZ) {
        const fog = ctx.createRadialGradient(a, b, 0, a, b, radius);
        fog.addColorStop(0, i % 4 === 0 ? `${palette.grain}5b` : `${palette.shade}55`);
        fog.addColorStop(1, `${palette.shade}00`);
        ctx.fillStyle = fog;
        ctx.fillRect(a - radius, b - radius, radius * 2, radius * 2);
      }
    }
    for (let i = 0; i < 9300; i++) {
      const size = .5 + random() * 2.1;
      ctx.fillStyle = i % 4 === 0 ? `${palette.grain}48` : `${palette.shade}30`;
      ctx.fillRect(random() * width, random() * width, size, size * .63);
    }
    for (let i = 0; i < 43; i++) {
      const x = random() * width;
      const y = random() * width;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 9, y - 2);
      ctx.lineTo(x + 32 + random() * 44, y - 14 - random() * 19);
      ctx.lineTo(x + 92, y - 31);
      ctx.strokeStyle = id === 'mirror' ? `${palette.grain}85` : `${palette.shade}92`;
      ctx.lineWidth = 1 + random() * 2;
      ctx.stroke();
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2.6, 3.4);
  texture.anisotropy = 4;
  return texture;
}

function sealTexture() {
  return canvasTexture(256, 256, (ctx) => {
    ctx.translate(128, 128);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    for (const radius of [36, 77, 104, 111]) {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, tau);
      ctx.stroke();
    }
    for (let i = 0; i < 12; i++) {
      ctx.save();
      ctx.rotate(tau * i / 12);
      ctx.beginPath();
      ctx.moveTo(0, -99);
      ctx.lineTo(7, -90);
      ctx.lineTo(0, -81);
      ctx.lineTo(-7, -90);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
    for (const angle of [0, Math.PI / 3]) {
      ctx.rotate(angle);
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i / 3 - .25) * tau;
        ctx.lineTo(Math.cos(a) * 76, Math.sin(a) * 76);
      }
      ctx.closePath();
      ctx.stroke();
    }
  });
}

function haloTexture() {
  return canvasTexture(128, 128, (ctx) => {
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, '#fff');
    gradient.addColorStop(.21, '#ffffffaa');
    gradient.addColorStop(.58, '#ffffff22');
    gradient.addColorStop(1, '#ffffff00');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
  });
}

function crystalGeometry() {
  const vertices = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * tau;
    vertices.push(Math.cos(a), -.13, Math.sin(a));
  }
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * tau;
    vertices.push(Math.cos(a) * .77, .62 + Math.sin(a + .6) * .14, Math.sin(a) * .77);
  }
  vertices.push(-.19, 1.11, .12);
  const faces = [];
  for (let i = 0; i < 6; i++) {
    const next = (i + 1) % 6;
    faces.push(i, i + 6, next, next, i + 6, next + 6, i + 6, 12, next + 6);
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  shape.setIndex(faces);
  const faceted = shape.toNonIndexed();
  shape.dispose();
  faceted.computeVertexNormals();
  return faceted;
}

function mesh(root, geometry, material, x, y, z) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(x, y, z);
  root.add(object);
  return object;
}

function batches(root, geometry, material, transforms) {
  const object = new THREE.InstancedMesh(geometry, material, transforms.length);
  const pose = new THREE.Object3D();
  const tint = new THREE.Color();
  transforms.forEach(([x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, value = 1], index) => {
    pose.position.set(x, y, z);
    pose.scale.set(w, h, d);
    pose.rotation.set(rx, ry, rz);
    pose.updateMatrix();
    object.setMatrixAt(index, pose.matrix);
    object.setColorAt(index, tint.setRGB(value, value, value));
  });
  object.computeBoundingSphere();
  object.receiveShadow = true;
  root.add(object);
  return object;
}

function flagstone() {
  const outline = new THREE.Shape();
  [[-.56,-.32],[-.34,-.54],[.39,-.45],[.51,-.22],[.39,.49],[-.37,.46],[-.53,.22]].forEach(([x, z], index) => {
    if (index === 0) outline.moveTo(x, z);
    else outline.lineTo(x, z);
  });
  const stone = new THREE.ExtrudeGeometry(outline, { depth: .4, bevelEnabled: true, bevelThickness: .14, bevelSize: .032, bevelSegments: 1 });
  stone.rotateX(-Math.PI / 2);
  stone.translate(0, -.20, 0);
  stone.scale(1, 1.47, 1);
  return stone;
}

function quarryRock(color) {
  const material = new THREE.MeshStandardMaterial({ color, roughness: .83, flatShading: true });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 geode;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ngeode=position;');
    shader.fragmentShader = `varying vec3 geode;
      float stoneGrain(vec3 p){
        vec3 q = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float s = dot(q, vec3(1.0,57.0,37.0));
        vec4 a = fract(sin(s + vec4(0.0,1.0,57.0,58.0)) * 43758.5453);
        vec4 b = fract(sin(s + vec4(37.0,38.0,94.0,95.0)) * 43758.5453);
        vec4 c = mix(a, b, f.z);
        return mix(mix(c.x,c.y,f.x),mix(c.z,c.w,f.x),f.y);
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float stoneCloud = stoneGrain(geode*vec3(3.1,6.4,3.8));
      float stoneSeams = pow(0.5+0.5*sin(geode.y*22.0+geode.x*8.1+stoneCloud*4.5),13.0);
      float stoneDetail = stoneGrain(geode*27.0);
      diffuseColor.rgb *= 0.73 + stoneCloud*0.35 + stoneDetail*0.26 + stoneSeams*0.21;
    `);
  };
  material.customProgramCacheKey = () => 'expedition-quarry-v1';
  return material;
}

function inlay(root, kit, material, x, z, width, depth, y) {
  const plane = mesh(root, kit.panel, material, x, y, z);
  plane.rotation.x = -Math.PI / 2;
  plane.scale.set(width, depth, 1);
  return plane;
}

function etchedFloor(root, id, kit, palette) {
  const floor = new THREE.MeshStandardMaterial({ map: floorTexture(palette, id), roughness: id === 'mirror' ? .68 : .92 });
  const plane = inlay(root, kit, floor, 0, -3.7, 49, 47, -.032);
  plane.receiveShadow = true;
  const ruins = [];
  const random = randomFrom(1452);
  for (let i = 0; i < 82; i++) {
    const x = (random() - .5) * 34;
    const z = -20 + random() * 32;
    const distance = Math.abs(x);
    if (id === 'trial' && (distance < 7 && z > -12)) continue;
    if (id === 'mirror' && distance < 8 && i % 3) continue;
    if (id === 'star' && (distance > 3.4 && distance < 8)) continue;
    ruins.push([x, -.075, z, .38 + random() * 1.72, .14 + random() * .05, .41 + random() * .81, 0, random() * .69, 0, .46 + random() * .46]);
  }
  batches(root, kit.paving, quarryRock(palette.rock), ruins);
}

function perimeter(root, id, kit, palette) {
  const random = randomFrom(id === 'trial' ? 719 : 408);
  const borders = [];
  const shards = [];
  const rear = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 15; i++) {
      const z = -20 + i * 2.05;
      const x = side * (12.2 + random() * 2.05);
      const lower = id === 'star' && i % 3 ? .32 : 1;
      const height = lower * (.55 + random() * 1.55 + (z < -6 ? 1.72 : 0) + (side === -1 ? .82 : 0));
      borders.push([x, height * .28 - .08, z, 1.4 + random() * 1.9, height, 1.26 + random() * 1.54, .12, random() * tau, -.12 * side, .53 + random() * .43]);
      if (id === 'mirror') {
        for (let j = 0; j < 3; j++) {
          const tilt = (random() - .5) * .78;
          shards.push([x - side * (1.05 + random() * 1.02), .08, z + (random() - .5) * 2, .19 + random() * .31, .66 + random() * 1.52, .2 + random() * .39, tilt, random() * tau, tilt, .45 + random() * .55]);
        }
      }
    }
  }
  for (let i = 0; i < 15; i++) {
    const x = (i - 7) * 2.65;
    const tall = (id === 'mirror' ? 4.1 : 2.5) + random() * 3 + Math.abs(x) * .13;
    rear.push([x, tall * .38, -22 - random() * 2.5, 1.6 + random() * 1.8, tall, 2.2 + random(), (random() - .5) * .35, random() * tau, (random() - .5) * .31, .41 + random() * .35]);
  }
  const material = quarryRock(palette.rock);
  batches(root, kit.rock, material, borders).castShadow = true;
  batches(root, kit.rock, material, rear);
  if (shards.length) batches(root, kit.crystal, new THREE.MeshStandardMaterial({ color: palette.light, emissive: 0x276994, emissiveIntensity: .56, metalness: .16, roughness: .34 }), shards);
}

function bronzePortal(root, kit, palette, x, z, large = false) {
  const stone = new THREE.MeshStandardMaterial({ color: palette.edge, roughness: .91 });
  const bronze = new THREE.MeshStandardMaterial({ color: palette.metal, roughness: .48, metalness: .26 });
  const pillars = [];
  const metalwork = [];
  const height = large ? 3.5 : 2.68;
  for (const side of [-1, 1]) {
    const post = x + side * 1.95;
    pillars.push([post, .12, z, 1.05, .26, 1.05], [post, .31, z, .83, .19, .82], [post, height * .5, z, .52, height, .61]);
    pillars.push([x + side * 1.65, height + .36, z, 1.91, .19, .66, 0, 0, side * .14]);
    metalwork.push([post, height - .12, z, .65, .18, .73], [post, .52, z, .66, .16, .74], [post, height * .6, z + .322, .24, .82, .04]);
  }
  pillars.push([x, height + .08, z, 4.8, .39, .70], [x, height + .37, z, 4.1, .12, .60]);
  metalwork.push([x, height + .37, z + .29, 3.8, .09, .05], [x, height - .12, z + .29, 4.2, .09, .05]);
  batches(root, kit.box, stone, pillars).castShadow = true;
  batches(root, kit.box, bronze, metalwork);

  const plaque = canvasTexture(384, 86, (ctx, w, h) => {
    ctx.fillStyle = palette.shade;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = palette.grain;
    ctx.lineWidth = 3;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.fillStyle = '#f3dfbe';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 38px "Noto Serif CJK SC", "Songti SC", serif';
    ctx.fillText(palette.title, w * .5, h * .52);
  });
  const board = mesh(root, kit.panel, new THREE.MeshBasicMaterial({ map: plaque }), x, height - .33, z + .38);
  board.scale.set(1.65, .39, 1);
}

function seal(root, kit, palette, x, z, radius, index, shape = 'seal') {
  const cold = 0x546477;
  const metal = new THREE.MeshStandardMaterial({ color: shape === 'ring' ? palette.edge : palette.metal, metalness: .20, roughness: .74 });
  const glyph = new THREE.MeshBasicMaterial({ map: kit.seal, color: palette.light, transparent: true, depthWrite: false, opacity: .87, polygonOffset: true, polygonOffsetFactor: -1 });
  const halo = new THREE.MeshBasicMaterial({ map: kit.halo, color: palette.light, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .55 });
  const glow = inlay(root, kit, halo, x, z, radius * 2.4, radius * 2.4, .016);
  const marking = inlay(root, kit, glyph, x, z, radius * 2, radius * 2, .023);
  const slab = mesh(root, kit.disk, metal, x, -.045, z);
  slab.scale.set(radius * .94, .11, radius * .94);
  const coreMaterial = new THREE.MeshStandardMaterial({ color: palette.light, emissive: palette.light, emissiveIntensity: .68, metalness: .14, roughness: .39 });
  const core = shape === 'ring' ? null : mesh(root, kit.crystal, coreMaterial, x, .12, z - .29);
  if (core) core.scale.set(.23, .7, .23);
  return (age, run) => {
    const achieved = run?.seals >= index + 1 || run?.complete;
    glyph.color.setHex(achieved ? palette.core : palette.light);
    glyph.opacity = achieved ? .47 : .89;
    marking.rotation.z = age * .045 * (index % 2 ? 1 : -1);
    glow.material.opacity = (shape === 'ring' ? .19 : achieved ? .22 : .56) + Math.sin(age * 1.8 + index) * .09;
    if (core) {
      core.position.y = .24 + Math.sin(age * 1.4 + index) * .11;
      core.rotation.y = age * .5 + index;
      coreMaterial.color.setHex(achieved ? palette.core : palette.light);
      coreMaterial.emissive.setHex(achieved ? palette.core : cold);
    }
  };
}

function lantern(root, kit, palette, x, z, height, ageOffset = 0) {
  const iron = new THREE.MeshStandardMaterial({ color: palette.edge, roughness: .72, metalness: .18 });
  const metal = new THREE.MeshStandardMaterial({ color: palette.metal, roughness: .50, metalness: .24 });
  const glass = new THREE.MeshStandardMaterial({ color: palette.core, emissive: palette.light, emissiveIntensity: 1.75, roughness: .65 });
  const top = height + .46;
  const blocks = [[x, .10, z, .73, .21, .73], [x, .22, z, .5, .14, .5], [x, height / 2, z, .22, height, .22], [x, height, z, .55, .11, .55], [x, top, z, .60, .13, .60]];
  const cage = [];
  for (const dx of [-.19, .19]) for (const dz of [-.19, .19]) cage.push([x + dx, height + .21, z + dz, .041, .44, .041]);
  batches(root, kit.box, iron, blocks);
  batches(root, kit.box, metal, cage);
  const roof = mesh(root, kit.roof, metal, x, top + .12, z);
  roof.rotation.y = Math.PI / 4;
  const flame = mesh(root, kit.crystal, glass, x, height + .05, z);
  flame.scale.set(.10, .37, .10);
  const bloom = new THREE.Sprite(new THREE.SpriteMaterial({ map: kit.halo, color: palette.light, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .73 }));
  bloom.scale.set(1.72, 1.72, 1);
  bloom.position.set(x, height + .21, z);
  root.add(bloom);
  const light = new THREE.MeshBasicMaterial({ map: kit.halo, color: palette.light, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: .58 });
  inlay(root, kit, light, x, z, 3.8, 3.8, .009);
  return (age) => {
    const flicker = Math.cos(age * 4.1 + ageOffset) * .17 + Math.sin(age * 8.6 + ageOffset) * .08;
    bloom.material.opacity = .72 + flicker;
    glass.emissiveIntensity = 1.7 + flicker;
    light.opacity = .52 + flicker;
  };
}

function airMotes(root, kit, palette, id) {
  const random = randomFrom(55);
  const positions = [];
  for (let i = 0; i < 110; i++) {
    positions.push(-15 + random() * 30, .18 + random() * 5, -23 + random() * 35);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const cloud = new THREE.Points(geo, new THREE.PointsMaterial({
    color: palette.light, map: kit.halo, size: id === 'trial' ? .12 : .17,
    transparent: true, opacity: .65, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  root.add(cloud);
  return (age) => {
    cloud.position.x = Math.sin(age * .21) * .68;
    cloud.position.y = Math.cos(age * .44) * .24;
    cloud.rotation.y = Math.sin(age * .15) * .075;
  };
}

function buriedCache(root, kit, x, z) {
  const wood = new THREE.MeshStandardMaterial({ color: 0x344450, roughness: .87 });
  const metal = new THREE.MeshStandardMaterial({ color: 0xb79a70, metalness: .32, roughness: .51 });
  const seam = new THREE.MeshStandardMaterial({ color: 0x79caed, emissive: 0x6baec5, emissiveIntensity: .52, roughness: .66 });
  const crate = new THREE.Group();
  crate.position.set(x, 0, z);
  crate.rotation.y = -.34;
  root.add(crate);
  const box = mesh(crate, kit.box, wood, 0, .19, 0);
  box.scale.set(.89, .36, .62);
  const lid = new THREE.Group();
  lid.position.set(0, .34, -.31);
  crate.add(lid);
  const cap = mesh(lid, kit.box, wood, 0, .045, .31);
  cap.scale.set(.88, .12, .65);
  const lock = mesh(lid, kit.box, seam, 0, -.032, .65);
  lock.scale.set(.13, .17, .035);
  const bands = [-.31, .31].flatMap((side) => [[side, .057, .31, .075, .144, .66], [side,.01,.645,.077,.15,.034]]);
  batches(lid, kit.box, metal, bands);
  const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: kit.halo, color: 0xbcdcde, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .35 }));
  glint.position.set(0, .43, .36);
  glint.scale.set(.96, .96, 1);
  crate.add(glint);
  return (age, run) => {
    lid.rotation.x = run?.cache ? -1.02 : 0;
    glint.material.opacity = run?.cache ? .08 : .30 + Math.sin(age * 2.3) * .12;
  };
}

function trialRoom(root, kit, palette) {
  const stone = new THREE.MeshStandardMaterial({ color: 0x80666a, roughness: .93, flatShading: true });
  const trim = new THREE.MeshStandardMaterial({ color: palette.metal, roughness: .73, metalness: .13 });
  const slabs = [];
  const cuts = [];
  const random = randomFrom(498);
  for (let i = 0; i < 28; i++) {
    const angle = i / 28 * tau;
    const x = Math.sin(angle) * 6.25;
    const z = -4 + Math.cos(angle) * 6.25;
    slabs.push([x, -.045, z, 1.30, .15, .49, 0, angle, 0, .45 + random() * .25]);
    if (i % 2 === 0) cuts.push([x * .93, .03, -4 + (z + 4) * .93, .13, .026, .33, 0, angle]);
  }
  batches(root, kit.box, stone, slabs);
  batches(root, kit.box, trim, cuts);
  const scabbards = [];
  const blades = [];
  const grips = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const x = side * (9.6 + random() * 1.04);
      const z = -8.1 + i * 1.54;
      const lean = (random() - .5) * .57;
      scabbards.push([x, .03, z, .37, .18, .46, 0, random() * tau]);
      blades.push([x, .59, z, .11, 1.17, .05, .19, 0, lean, .68 + random() * .26]);
      grips.push([x - Math.sin(lean) * .60, 1.16, z + .12, .31, .054, .072, .19, 0, lean]);
    }
  }
  batches(root, kit.paving, stone, scabbards);
  batches(root, kit.box, new THREE.MeshStandardMaterial({color: 0x9299a2, metalness: .47, roughness: .4}), blades);
  batches(root, kit.box, trim, grips);
  bronzePortal(root, kit, palette, 0, -16.2, true);
  return [seal(root, kit, palette, 0, -4, 5.8, 2, 'ring'), ...[[-7.7, 2], [7.5, 1], [-8.3, -10.3], [8.3, -9.3], [-3.6, -14.7], [3.6, -14.7]].map(([x, z], i) => lantern(root, kit, palette, x, z, i < 2 ? .76 : 1.08, i))];
}

function mirrorRoom(root, kit, palette) {
  const crystal = new THREE.MeshStandardMaterial({ color: 0x6dd2ee, emissive: 0x214d69, emissiveIntensity: .66, metalness: .31, roughness: .37 });
  const shards = [];
  const shelves = [[-8.4, 3.3], [8.5, -2.4], [-8.6, -9.5], [-3.55, -14.9], [4.3, -15.8]];
  const random = randomFrom(503);
  for (const [x, z] of shelves) {
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * tau;
      const spread = .38 + random() * .76;
      shards.push([x + Math.cos(a) * spread, -.09, z + Math.sin(a) * spread, .19 + random() * .36, .55 + (1 + random()) * spread, .21 + random() * .31, Math.cos(a) * .35, random() * tau, Math.sin(a) * .37, .53 + random() * .47]);
    }
  }
  batches(root, kit.crystal, crystal, shards).castShadow = true;
  bronzePortal(root, kit, palette, 0, -16.5, true);
  const portal = mesh(root, new THREE.TorusGeometry(1.46, .029, 5, 64), new THREE.MeshBasicMaterial({ color: palette.light, transparent: true, opacity: .42 }), 0, 1.65, -16.2);
  const hues = { frost: palette.light, fire: 0xff985f, thunder: 0xbfa3ff };
  const frames = expeditionSites.mirror.map(({ x, z, element }, index) => {
    const shade = element ? { ...palette, light: hues[element] } : palette;
    return seal(root, kit, shade, x, z, element ? 1.09 : 1.47, index);
  });
  frames.push((age, run) => {
    portal.material.opacity = run?.seals >= 3 ? .92 : .31 + Math.sin(age * 2.7) * .09;
    portal.rotation.z = age * .3;
  });
  frames.push(buriedCache(root, kit, mirrorCache.x, mirrorCache.z));
  return frames;
}

function towerRoom(root, kit, palette) {
  const props = trialRoom(root, kit, palette);
  const rafters = new THREE.MeshStandardMaterial({color: 0x555470, roughness: .8, metalness: .22});
  const strokes = new THREE.MeshBasicMaterial({color: palette.light, transparent: true, depthWrite: false, opacity: .55});
  const beam = new THREE.TorusGeometry(1.8, .027, 5, 72);
  const ring = mesh(root, beam, strokes, 0, 4.7, -15.85);
  const blades = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const y = 1.1 + i * 1.08, x = side * (3.55 - i * .30);
      mesh(root, kit.box, rafters, x, y, -16.14).scale.set(.24, 2.15, .36);
      const blade = mesh(root, kit.crystal, strokes, x * .56, y, -15.9);
      blade.scale.set(.17, .68, .1);
      blades.push([blade, y]);
    }
  }
  props.push((time, run) => {
    const champion = run?.floor % 5 === 0;
    const cadence = champion ? 2.3 : 1.15;
    const hue = champion ? 0xffa772 : palette.light;
    strokes.color.setHex(hue);
    strokes.opacity = .46 + .26 * Math.cos(time * cadence);
    ring.rotation.z = time * .24;
    for (const [i, [blade, y]] of blades.entries()) {
      blade.position.y = y + Math.sin(time * cadence + i * 1.2) * .27;
      blade.rotation.y = time * (.37 + .12 * (i % 2));
      blade.rotation.z = (i < 4 ? -.26 : .26) + Math.sin(i + time * .9) * .14;
    }
  });
  return props;
}

function starRoom(root, kit, palette) {
  const paver = new THREE.MeshStandardMaterial({ color: 0x8b7c8c, roughness: .93, flatShading: true });
  const metal = new THREE.MeshStandardMaterial({ color: palette.metal, roughness: .67, metalness: .24 });
  const random = randomFrom(334);
  const pavement = [];
  const marks = [];
  const trail = [[0, 7], ...expeditionSites.star.map(({ x, z }) => [x, z])];
  for (let i = 1; i < trail.length; i++) {
    const [x0, z0] = trail[i - 1];
    const [x1, z1] = trail[i];
    const angle = Math.atan2(x1 - x0, z1 - z0);
    const length = Math.hypot(x1 - x0, z1 - z0);
    const steps = Math.round(length / .65);
    for (let j = 0; j < steps; j++) {
      const x = THREE.MathUtils.lerp(x0, x1, j / steps);
      const z = THREE.MathUtils.lerp(z0, z1, j / steps);
      pavement.push([x, -.07, z, 1.33 + random() * .37, .15 + random() * .02, .41 + random() * .23, 0, angle, 0, .44 + random() * .49]);
      if (j % 3 === 0) marks.push([x, .017, z, .15, .014, .15, 0, angle + .78, 0, .67 + random() * .32]);
    }
  }
  batches(root, kit.paving, paver, pavement);
  batches(root, kit.box, metal, marks);
  const foundations = [];
  const towers = [];
  const ribs = [];
  for (const side of [-1, 1]) {
    for (const z of [-13.8, -8.7, -3.8, 3.5]) {
      const x = side * (10.63 + random() * .23);
      const height = .85 + random() * 2.2;
      const tilt = (random() - .5) * .35;
      foundations.push([x, .03, z, 1.23, .38, 1.29, 0, .59]);
      towers.push([x, height * .43, z, .66, height, .70, .06, .59, tilt, .64 + random() * .29]);
      ribs.push([x - tilt * height * .41, height * .85, z, .83, .13, .87, .06, .59, tilt]);
    }
  }
  batches(root, kit.paving, paver, foundations);
  batches(root, kit.paving, quarryRock(palette.rock), towers).castShadow = true;
  batches(root, kit.paving, metal, ribs);
  bronzePortal(root, kit, palette, 0, -16.4);
  return [
    ...trail.slice(1).map(([x, z], index) => seal(root, kit, palette, x, z, index === 2 ? 1.46 : 1.08, index)),
    ...[[-8.5, 1.5], [8.5, -6.7], [-4, -15.8], [4.1, -15.8]].map(([x, z], index) => lantern(root, kit, palette, x, z, .94, index)),
  ];
}

function breakthroughRoom(root, kit, palette) {
  const props = trialRoom(root, kit, palette);
  const bronze = new THREE.MeshStandardMaterial({ color: palette.metal, roughness: .52, metalness: .42 });
  const arcMat = new THREE.MeshBasicMaterial({ color: palette.light, transparent: true, depthWrite: false, opacity: .62 });
  const crown = mesh(root, new THREE.TorusGeometry(4.4, .048, 6, 84), arcMat, 0, 5.2, -3.5);
  crown.rotation.x = Math.PI / 2;
  const innerRing = mesh(root, new THREE.TorusGeometry(2.6, .035, 6, 64), arcMat.clone(), 0, 5.6, -3.5);
  innerRing.rotation.x = Math.PI / 2;
  const pylons = [];
  for (const [x, z] of [[-7.2, 2.5], [7.2, 2.5], [-7.2, -10.2], [7.2, -10.2]]) {
    mesh(root, kit.disk, bronze, x, .15, z).scale.set(.68, .3, .68);
    const spire = mesh(root, kit.crystal, bronze, x, 1.35, z);
    spire.scale.set(.34, 2.2, .34);
    const crystal = mesh(root, kit.crystal, arcMat.clone(), x, 3.1, z);
    crystal.scale.set(.26, .82, .26);
    pylons.push([crystal, x * .19 + z * .11]);
  }
  props.push((time, run) => {
    const progress = run?.duration ? Math.min(1, (run.elapsed || 0) / run.duration) : 0;
    const speed = .55 + progress * 1.4;
    crown.rotation.z = time * speed;
    innerRing.rotation.z = -time * (speed * 1.35);
    arcMat.opacity = .44 + progress * .34 + Math.sin(time * (2.8 + progress * 3)) * .12;
    innerRing.material.color.setHex(progress > .7 ? 0xffe29c : palette.light);
    innerRing.material.opacity = .38 + progress * .42;
    for (const [crystal, phase] of pylons) {
      crystal.position.y = 3.05 + Math.sin(time * 2.4 + phase) * .22;
      crystal.rotation.y = time * 1.1 + phase;
      crystal.material.opacity = .45 + progress * .38;
    }
  });
  return props;
}

export function createExpeditionWorld(scene) {
  let kit;
  let active;
  let age = 0;
  const rooms = new Map();
  const builders = { trial: trialRoom, mirror: mirrorRoom, star: starRoom, tower: towerRoom, breakthrough: breakthroughRoom };
  const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

  function build(id) {
    kit ??= {
      panel: new THREE.PlaneGeometry(1, 1), box: new THREE.BoxGeometry(1, 1, 1),
      rock: new THREE.IcosahedronGeometry(1, 1), crystal: crystalGeometry(), paving: flagstone(),
      roof: new THREE.ConeGeometry(.49, .26, 4), disk: new THREE.CylinderGeometry(1, 1, 1, 24),
      seal: sealTexture(), halo: haloTexture(),
    };
    const root = new THREE.Group();
    const palette = signs[id];
    root.name = palette.title;
    root.position.z = expeditionOriginZ;
    etchedFloor(root, id, kit, palette);
    perimeter(root, id, kit, palette);
    const animations = builders[id](root, kit, palette);
    animations.push(airMotes(root, kit, palette, id));
    scene.add(root);
    return { root, animations };
  }

  return {
    open(id) {
      if (!Object.hasOwn(builders, id)) return;
      if (active) active.root.visible = false;
      if (!rooms.has(id)) rooms.set(id, build(id));
      active = rooms.get(id);
      active.root.visible = true;
      age = 0;
    },
    close() {
      if (active) active.root.visible = false;
      active = null;
    },
    update(dt, run) {
      if (!active) return;
      if (!reducedMotion?.matches) age += dt;
      for (const animate of active.animations) animate(age, run);
    },
  };
}
