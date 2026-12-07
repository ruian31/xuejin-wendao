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

export function createEmeraldPine(root, x, z, scale = 1) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16 * scale, 0.26 * scale, 1.35 * scale, 6),
    new THREE.MeshStandardMaterial({ color: 0x5c3e2c, roughness: 0.9 }),
  );
  trunk.position.y = 0.68 * scale;
  const darkLeaf = new THREE.MeshStandardMaterial({ color: 0x22684b, roughness: 0.82, flatShading: true });
  const brightLeaf = new THREE.MeshStandardMaterial({ color: 0x3a946a, roughness: 0.78, flatShading: true });
  const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.42 * scale, 2.1 * scale, 7), darkLeaf);
  c1.position.y = 1.9 * scale;
  c1.castShadow = true;
  const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.05 * scale, 1.85 * scale, 7), brightLeaf);
  c2.position.y = 3.1 * scale;
  c2.castShadow = true;
  const c3 = new THREE.Mesh(new THREE.ConeGeometry(0.65 * scale, 1.25 * scale, 6), brightLeaf);
  c3.position.y = 4.05 * scale;
  group.add(trunk, c1, c2, c3);
  root.add(group);
}

export function createMapleTree(root, x, z, scale = 1) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15 * scale, 0.25 * scale, 1.55 * scale, 6),
    new THREE.MeshStandardMaterial({ color: 0x4f3428, roughness: 0.88 }),
  );
  trunk.position.y = 0.78 * scale;
  const crimson = new THREE.MeshStandardMaterial({ color: 0xc44332, roughness: 0.76, flatShading: true });
  const amber = new THREE.MeshStandardMaterial({ color: 0xe6813e, roughness: 0.74, flatShading: true });
  const gold = new THREE.MeshStandardMaterial({ color: 0xf4b653, roughness: 0.72, flatShading: true });
  const geo = new THREE.DodecahedronGeometry(1, 0);
  for (const [cx, cy, cz, rx, ry, rz, mat] of [
    [0, 2.35, 0, 1.35, 0.82, 1.28, crimson],
    [0.72, 2.68, 0.34, 0.92, 0.62, 0.88, amber],
    [-0.68, 2.52, -0.28, 0.96, 0.64, 0.90, amber],
    [0.12, 3.15, -0.08, 0.84, 0.56, 0.82, gold],
  ]) {
    const crown = new THREE.Mesh(geo, mat);
    crown.position.set(cx * scale, cy * scale, cz * scale);
    crown.scale.set(rx * scale, ry * scale, rz * scale);
    crown.castShadow = true;
    group.add(crown);
  }
  group.add(trunk);
  root.add(group);
}

export function createCloudSeaBackdrop(root) {
  const backdrop = new THREE.Group();
  backdrop.name = '青绿云海远山';

  // Stylized mineral-blue & malachite-green distant floating peaks (《千里江山图》 palette)
  const peakBaseMat = new THREE.MeshStandardMaterial({ color: 0x2c6473, roughness: 0.86, flatShading: true });
  const peakTopMat = new THREE.MeshStandardMaterial({ color: 0x4fa682, roughness: 0.78, flatShading: true });
  const peakGoldMat = new THREE.MeshStandardMaterial({ color: 0xd6c48a, roughness: 0.74, flatShading: true });
  const peakSpecs = [
    [-34, -34, 15.5, 9.2], [-18, -42, 19.0, 11.4], [0, -45, 22.5, 13.0],
    [20, -41, 18.2, 10.6], [36, -32, 16.0, 9.5], [-40, -10, 13.8, 8.6],
    [40, -10, 14.5, 8.8], [-37, 16, 12.2, 7.6], [38, 15, 12.8, 8.0],
    [0, -35, 11.0, 6.4],
  ];
  const floatPeaks = [];
  for (let i = 0; i < peakSpecs.length; i++) {
    const [px, pz, h, r] = peakSpecs[i];
    const peak = new THREE.Group();
    peak.position.set(px, -8.5 + (i % 3) * 1.1, pz);
    const lower = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), peakBaseMat);
    lower.position.y = h * 0.5;
    const upper = new THREE.Mesh(new THREE.ConeGeometry(r * 0.62, h * 0.58, 7), i % 4 === 0 ? peakGoldMat : peakTopMat);
    upper.position.y = h * 0.74;
    const under = new THREE.Mesh(new THREE.ConeGeometry(r * 0.55, h * 0.42, 6), peakBaseMat);
    under.rotation.x = Math.PI;
    under.position.y = -h * 0.2;
    peak.add(lower, upper, under);
    backdrop.add(peak);
    floatPeaks.push({ peak, baseY: peak.position.y, phase: i * 0.9 });
  }

  // Drifting white-jade cloud sea banks ringing the floating mountain terrace
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xeef9f7,
    emissive: 0x8cc9cf,
    emissiveIntensity: 0.22,
    roughness: 0.92,
    transparent: true,
    opacity: 0.84,
    flatShading: true,
  });
  const cloudGeo = new THREE.DodecahedronGeometry(1, 1);
  const clouds = [];
  for (let i = 0; i < 26; i++) {
    const angle = (i / 26) * Math.PI * 2;
    const dist = 20.5 + (i % 4) * 4.4;
    const mesh = new THREE.Mesh(cloudGeo, cloudMat);
    const sx = 3.8 + (i % 5) * 1.3;
    const sy = 0.85 + (i % 3) * 0.32;
    const sz = 2.6 + (i % 4) * 0.95;
    mesh.scale.set(sx, sy, sz);
    const cx = Math.cos(angle) * dist;
    const cz = Math.sin(angle) * dist - 3.2;
    const cy = -3.4 + (i % 3) * 0.75;
    mesh.position.set(cx, cy, cz);
    backdrop.add(mesh);
    clouds.push({ mesh, cx, cy, cz, phase: i * 0.7, speed: 0.18 + (i % 4) * 0.05 });
  }

  // Gently ascending jade & gold spirit motes across the plaza (replaces winter snow vibe!)
  const moteCount = 54;
  const motePositions = new Float32Array(moteCount * 3);
  const moteSeeds = [];
  for (let i = 0; i < moteCount; i++) {
    const mx = ((i * 73.1) % 34) - 17;
    const my = ((i * 19.7) % 9.5) + 0.4;
    const mz = ((i * 53.3) % 34) - 19;
    motePositions[i * 3] = mx;
    motePositions[i * 3 + 1] = my;
    motePositions[i * 3 + 2] = mz;
    moteSeeds.push({ x: mx, y: my, z: mz, speed: 0.32 + (i % 5) * 0.09, phase: i * 1.3 });
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xc9fff0,
    size: 0.24,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  backdrop.add(motes);

  root.add(backdrop);
  return (time) => {
    for (const c of clouds) {
      c.mesh.position.x = c.cx + Math.sin(time * c.speed + c.phase) * 1.8;
      c.mesh.position.y = c.cy + Math.cos(time * c.speed * 0.8 + c.phase) * 0.26;
    }
    for (const p of floatPeaks) {
      p.peak.position.y = p.baseY + Math.sin(time * 0.35 + p.phase) * 0.38;
    }
    const pos = moteGeo.attributes.position;
    for (let i = 0; i < moteCount; i++) {
      const s = moteSeeds[i];
      const y = ((s.y + time * s.speed) % 10.2) + 0.3;
      const x = s.x + Math.sin(time * 0.85 + s.phase) * 0.45;
      pos.setXYZ(i, x, y, s.z);
    }
    pos.needsUpdate = true;
  };
}

export function createLandmarkSign(root, x, y, z, title, subtitle, accent = '#8ef5d4', { scale = 1, range = Infinity, hideInside = 0 } = {}) {
  const tex = makeCanvasTexture(320, 116, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // Pill card backdrop
    const r = 18;
    ctx.beginPath();
    ctx.moveTo(r + 6, 8);
    ctx.lineTo(w - r - 6, 8);
    ctx.quadraticCurveTo(w - 6, 8, w - 6, r + 8);
    ctx.lineTo(w - 6, h - r - 14);
    ctx.quadraticCurveTo(w - 6, h - 14, w - r - 6, h - 14);
    ctx.lineTo(w / 2 + 12, h - 14);
    ctx.lineTo(w / 2, h - 2);
    ctx.lineTo(w / 2 - 12, h - 14);
    ctx.lineTo(r + 6, h - 14);
    ctx.quadraticCurveTo(6, h - 14, 6, h - r - 14);
    ctx.lineTo(6, r + 8);
    ctx.quadraticCurveTo(6, 8, r + 6, 8);
    ctx.closePath();

    const bg = ctx.createLinearGradient(0, 8, 0, h - 14);
    bg.addColorStop(0, 'rgba(13, 33, 38, 0.90)');
    bg.addColorStop(1, 'rgba(9, 22, 28, 0.92)');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = accent;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff5dc';
    ctx.font = '700 32px "STKaiti", "Kaiti SC", "Noto Serif SC", serif';
    ctx.fillText(title, w / 2, 42);

    ctx.fillStyle = accent;
    ctx.font = '600 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(subtitle, w / 2, 78);
  });
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.position.set(x, y, z);
  sprite.scale.set(2.85 * scale, 1.04 * scale, 1);
  sprite.renderOrder = 10;
  root.add(sprite);
  const phase = (x * 0.37 + z * 0.51);
  return (time, player) => {
    if (player) {
      const distance = (player.x - x) ** 2 + (player.z - z) ** 2;
      sprite.visible = distance >= hideInside ** 2 && distance < range ** 2;
    }
    sprite.position.y = y + Math.sin(time * 2.0 + phase) * 0.08;
  };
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
