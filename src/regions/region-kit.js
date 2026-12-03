import * as THREE from 'three';

const tau = Math.PI * 2;

export function makeCanvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function makeStoneFloorTexture(baseHex, veinHex, accentHex) {
  const tex = makeCanvasTexture(512, 512, (ctx, w) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, w);
    let seed = 4321;
    const rand = () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    ctx.strokeStyle = veinHex;
    ctx.lineWidth = 2;
    const step = 64;
    for (let y = 0; y < w; y += step) {
      for (let x = 0; x < w; x += step) {
        const offset = (y / step) % 2 ? step * 0.5 : 0;
        ctx.strokeRect((x + offset) % w, y, step, step);
      }
    }
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = i % 3 === 0 ? accentHex : veinHex;
      ctx.globalAlpha = 0.08 + rand() * 0.12;
      const size = 1 + rand() * 3.5;
      ctx.fillRect(rand() * w, rand() * w, size, size);
    }
    ctx.globalAlpha = 1;
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 7);
  tex.anisotropy = 4;
  return tex;
}

export function makeRuneRingTexture(colorHex = '#e9d29a') {
  return makeCanvasTexture(256, 256, (ctx) => {
    ctx.translate(128, 128);
    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 2;
    for (const r of [42, 78, 106, 114]) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, tau);
      ctx.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 82, Math.sin(a) * 82);
      ctx.lineTo(Math.cos(a) * 102, Math.sin(a) * 102);
      ctx.stroke();
    }
    for (const shift of [0, Math.PI / 3]) {
      ctx.save();
      ctx.rotate(shift);
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i / 3 - 0.25) * tau;
        ctx.lineTo(Math.cos(a) * 76, Math.sin(a) * 76);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
  });
}

export function makePlaqueTexture(text, bg = '#1d1b29', border = '#d8b77e', fg = '#f7e7c4') {
  return makeCanvasTexture(256, 80, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = border;
    ctx.lineWidth = 4;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 34px "Kaiti SC", "STKaiti", "Songti SC", serif';
    ctx.fillText(text, w / 2, h / 2 + 2);
  });
}

export function createTeleportArray(root, x, z, color = 0x99dcff) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const dais = new THREE.Mesh(
    new THREE.CylinderGeometry(2.65, 3.05, 0.24, 16),
    new THREE.MeshStandardMaterial({ color: 0x3b4961, roughness: 0.82, flatShading: true }),
  );
  dais.position.y = 0.12;
  dais.receiveShadow = true;
  const runeMat = new THREE.MeshBasicMaterial({
    map: makeRuneRingTexture('#b8ecff'),
    color,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const rune = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 4.8), runeMat);
  rune.rotation.x = -Math.PI / 2;
  rune.position.y = 0.26;
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(2.35, 0.045, 6, 48),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false }),
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 0.55;
  group.add(dais, rune, halo);
  root.add(group);
  return (time) => {
    rune.rotation.z = time * 0.28;
    halo.position.y = 0.52 + Math.sin(time * 2.1) * 0.14;
    halo.rotation.z = -time * 0.45;
    runeMat.opacity = 0.72 + Math.sin(time * 2.4) * 0.16;
  };
}

export function createPavilion(root, x, z, title, {
  roofColor = 0x263852,
  pillarColor = 0x5c3e35,
  accentColor = 0xe8c488,
  width = 5.4,
  depth = 4.2,
  height = 3.8,
  rotationY = 0,
} = {}) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;

  const baseMat = new THREE.MeshStandardMaterial({ color: 0x45536b, roughness: 0.86, flatShading: true });
  const pillarMat = new THREE.MeshStandardMaterial({ color: pillarColor, roughness: 0.74, metalness: 0.12 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x1e2b3e, roughness: 0.88 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.72, flatShading: true });
  const trimMat = new THREE.MeshStandardMaterial({ color: accentColor, emissive: accentColor, emissiveIntensity: 0.22, roughness: 0.5, metalness: 0.35 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(width + 0.8, 0.44, depth + 0.8), baseMat);
  base.position.y = 0.22;
  base.receiveShadow = true;
  group.add(base);

  const wall = new THREE.Mesh(new THREE.BoxGeometry(width - 0.6, height - 0.4, depth - 0.6), wallMat);
  wall.position.y = height * 0.5 + 0.2;
  wall.castShadow = true;
  wall.receiveShadow = true;
  group.add(wall);

  const pillarGeo = new THREE.CylinderGeometry(0.16, 0.18, height, 8);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pillar = new THREE.Mesh(pillarGeo, pillarMat);
      pillar.position.set(sx * (width * 0.46), height * 0.5 + 0.22, sz * (depth * 0.46));
      pillar.castShadow = true;
      group.add(pillar);
    }
  }

  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(width, depth) * 0.78, 1.9, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = height + 1.05;
  roof.castShadow = true;
  group.add(roof);

  const ridge = new THREE.Mesh(new THREE.BoxGeometry(width * 0.55, 0.16, 0.18), trimMat);
  ridge.position.y = height + 1.95;
  group.add(ridge);

  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 0.82),
    new THREE.MeshBasicMaterial({ map: makePlaqueTexture(title), side: THREE.DoubleSide }),
  );
  plaque.position.set(0, height - 0.25, depth * 0.49 + 0.08);
  group.add(plaque);

  root.add(group);
  return group;
}

export function createLanternStand(root, x, z, color = 0xffc67c) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.16, 2.35, 6),
    new THREE.MeshStandardMaterial({ color: 0x3b4454, roughness: 0.84 }),
  );
  post.position.y = 1.18;
  post.castShadow = true;
  const cap = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 0.34, 4),
    new THREE.MeshStandardMaterial({ color: 0x263245, roughness: 0.76, flatShading: true }),
  );
  cap.position.y = 2.48;
  cap.rotation.y = Math.PI / 4;
  const flameMat = new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), flameMat);
  flame.position.y = 2.15;
  group.add(post, cap, flame);
  root.add(group);
  return (time) => {
    flame.rotation.y = time * 1.1 + x;
    flame.scale.setScalar(0.92 + Math.sin(time * 3.4 + x + z) * 0.11);
  };
}

export function createNpcFigure(root, x, z, {
  robeColor = 0xd4e2ec,
  trimColor = 0x5c8ab5,
  rotationY = 0,
  hasSword = true,
  gesture,
} = {}) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;

  const robeMat = new THREE.MeshStandardMaterial({ color: robeColor, roughness: 0.78, flatShading: true });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.65, flatShading: true });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xedd5be, roughness: 0.75 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1b202b, roughness: 0.82 });

  const body = new THREE.Group();
  const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.16, 7), robeMat);
  skirt.position.y = 0.58;
  skirt.castShadow = true;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.55, 7), trimMat);
  torso.position.y = 1.15;
  torso.castShadow = true;
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.21, 1), skinMat);
  head.position.y = 1.62;
  const bun = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.24, 6), hairMat);
  bun.position.set(0, 1.82, -0.04);
  body.add(skirt, torso, head, bun);

  const sleeves = [];
  if (gesture) {
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(.251, .271, .125, 8), trimMat);
    belt.position.y = .94;
    body.add(belt);
    for (const side of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(side * .235, 1.36, .035);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(.102, .147, .40, 7), robeMat);
      sleeve.position.y = -.184;
      const hand = new THREE.Mesh(new THREE.IcosahedronGeometry(.077, 0), skinMat);
      hand.position.y = -.391;
      arm.add(sleeve, hand);
      arm.rotation.set(-.58, 0, -side * .53);
      body.add(arm);
      sleeves.push(arm);
    }
  }

  if (hasSword) {
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 1.35, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xb7e7ff, emissive: 0x3b7aa8, emissiveIntensity: 0.45, metalness: 0.5, roughness: 0.25 }),
    );
    if (gesture === 'practice') {
      blade.position.set(.015, -.52, .39);
      blade.rotation.x = Math.PI * .49;
      sleeves[1].add(blade);
    } else {
      blade.position.set(0.12, 1.25, -0.26);
      blade.rotation.z = -0.34;
      body.add(blade);
    }
  }
  group.add(body);
  root.add(group);
  return (time) => {
    body.position.y = Math.sin(time * 2.1 + x) * 0.035;
    if (gesture === 'practice') {
      const swing = Math.sin(time * 1.75 + x);
      sleeves[0].rotation.set(-.6, 0, -.76 + swing * .29);
      sleeves[1].rotation.set(-.9 + swing * .53, swing * .71, .64);
      body.rotation.y = .28 * swing;
    }
  };
}

export function createSnowPine(root, x, z, scale = 1) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16 * scale, 0.25 * scale, 1.2 * scale, 6),
    new THREE.MeshStandardMaterial({ color: 0x3a2e2a, roughness: 0.9 }),
  );
  trunk.position.y = 0.6 * scale;
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x6f8fa8, roughness: 0.85, flatShading: true });
  const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.35 * scale, 2.2 * scale, 6), leafMat);
  c1.position.y = 1.8 * scale;
  c1.castShadow = true;
  const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.95 * scale, 1.9 * scale, 6), leafMat);
  c2.position.y = 3.0 * scale;
  c2.castShadow = true;
  group.add(trunk, c1, c2);
  root.add(group);
}

export function disposeHierarchy(root) {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  root.traverse((obj) => {
    if (obj.isInstancedMesh) obj.dispose();
    if (obj.geometry) geometries.add(obj.geometry);
    if (obj.material) {
      const list = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of list) {
        materials.add(mat);
        if (mat.map) textures.add(mat.map);
      }
    }
  });
  for (const tex of textures) tex.dispose();
  for (const mat of materials) mat.dispose();
  for (const geo of geometries) geo.dispose();
}
