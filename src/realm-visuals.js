import * as THREE from 'three';

const stages = [
  { silk: 0x8ed4db, blade: 0xbbe9f7, glow: 0x9bc7e6, mix: 0, swords: 0, lift: 0 },
  { silk: 0x9fdfc6, blade: 0xb2f4dc, glow: 0x7bc8b6, mix: .19, swords: 0, lift: 0 },
  { silk: 0xe6ad71, blade: 0xffd18e, glow: 0xf2b35f, mix: .43, swords: 2, lift: .04 },
  { silk: 0xaac6f6, blade: 0xd7d0ff, glow: 0xa18feb, mix: .45, swords: 5, lift: .20 },
  { silk: 0xc3f4df, blade: 0xe5fff2, glow: 0x97e5cf, mix: .49, swords: 7, lift: .30 },
];
const fullTurn = 2 * Math.PI;
const stripSteps = 14;
const bladeUp = new THREE.Vector3(0, 1, 0);

function createSpectralBlade() {
  const positions = [];
  const colors = [];
  const edge = new THREE.Color(0xffffff);
  const spine = new THREE.Color(0xaec0d2);
  const guard = new THREE.Color(0xd6ac73);
  const grip = new THREE.Color(0x4d667f);
  const add = (a, b, c, first, second = first, third = first) => {
    positions.push(...a, ...b, ...c);
    colors.push(first.r, first.g, first.b, second.r, second.g, second.b, third.r, third.g, third.b);
  };
  const shape = [
    [-.09, .12, 0], [-.13, .29, 0], [-.083, .68, 0], [-.049, .91, 0],
    [0, 1.16, 0], [.049, .91, 0], [.083, .68, 0], [.13, .29, 0], [.09, .12, 0],
  ];
  for (const face of [-1, 1]) {
    for (let i = 0; i < shape.length; i++) {
      add(shape[i], shape[(i + 1) % shape.length], [0, .43, face * .039], edge, edge, spine);
    }
    const z = face * .023;
    for (const side of [-1, 1]) {
      add([0, .05, z], [side * .1, .083, z], [side * .205, .174, z], guard);
      add([0, .05, z], [side * .205, .174, z], [side * .044, .141, z], guard, edge, spine);
      add([0, .06, z], [side * .039, .026, z], [side * .029, -.192, z], grip);
      add([0, .06, z], [side * .029, -.192, z], [0, -.206, z], grip);
      add([0, -.155, z], [side * .055, -.205, z], [0, -.278, z], guard, edge, spine);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

function engravedArcs(bands, facingUp) {
  const positions = [];
  for (const { radius, width, start, span, ticks, tapered } of bands) {
    const step = span / ticks;
    for (let i = 0; i < ticks; i++) {
      const a = start + i * step;
      const b = a + step;
      const wa = width * (tapered ? .22 + .78 * Math.sin(i / ticks * Math.PI) : 1);
      const wb = width * (tapered ? .22 + .78 * Math.sin((i + 1) / ticks * Math.PI) : 1);
      const point = (angle, ring) => facingUp
        ? [Math.cos(angle) * ring, 0, Math.sin(angle) * ring]
        : [Math.cos(angle) * ring, Math.sin(angle) * ring, 0];
      const outerA = point(a, radius + wa);
      const innerA = point(a, radius - wa);
      const outerB = point(b, radius + wb);
      const innerB = point(b, radius - wb);
      positions.push(...outerA, ...innerA, ...outerB, ...outerB, ...innerA, ...innerB);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

function markings(radius, amount) {
  return Array.from({ length: amount }, (_, i) => ({
    radius: radius + (i % 3 ? 0 : .025), width: i % 3 ? .012 : .034,
    start: i * fullTurn / amount, span: .023, ticks: 1,
  }));
}

function createSilk() {
  const indices = [];
  const colors = [];
  for (let strip = 0; strip < 2; strip++) {
    for (let i = 0; i <= stripSteps; i++) {
      const brightness = 1 - (i / stripSteps) ** 2 * .51;
      colors.push(brightness, brightness, brightness, brightness * .64, brightness * .73, brightness * .82, brightness, brightness, brightness);
      if (i === stripSteps) continue;
      const v = (strip * (stripSteps + 1) + i) * 3;
      indices.push(v, v + 3, v + 1, v + 1, v + 3, v + 4, v + 1, v + 4, v + 2, v + 2, v + 4, v + 5);
    }
  }
  const geometry = new THREE.BufferGeometry();
  const positions = new THREE.BufferAttribute(new Float32Array(colors.length), 3);
  geometry.setAttribute('position', positions.setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, vertexColors: true, toneMapped: false });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = '剑穗';
  mesh.frustumCulled = false;
  return { mesh, positions };
}

function bladeInlays() {
  const points = [];
  for (const face of [-1, 1]) {
    const z = .030 * face;
    const tip = [0, 1.23, z];
    points.push(
      -.063, .264, z, -.071, .28, z, -.037, .917, z,
      -.063, .264, z, -.037, .917, z, -.028, .911, z,
      -.037, .917, z, ...tip, -.028, .911, z,
      .066, .27, z, .075, .279, z, .043, .91, z,
      .066, .27, z, .043, .91, z, .032, .911, z,
      .043, .91, z, .032, .911, z, ...tip,
      -.026, .242, z, .026, .242, z, .020, .703, z,
      -.026, .242, z, .020, .703, z, -.020, .703, z,
      -.020, .703, z, .020, .703, z, .009, 1.034, z,
      -.020, .703, z, .009, 1.034, z, -.009, 1.034, z,
      -.009, 1.034, z, .009, 1.034, z, 0, 1.181, z,
    );
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  return geometry;
}

export function createRealmVisuals(heroObject, { rig, reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') } = {}) {
  const hover = new THREE.Group();
  const aura = new THREE.Group();
  const body = rig?.body;
  const sword = rig?.sword;
  hover.name = '御剑浮身';
  aura.name = '境界光仪';
  heroObject.add(hover, aura);
  if (body?.parent === heroObject) hover.add(body);

  const silk = createSilk();
  heroObject.add(silk.mesh);
  const floorInk = new THREE.Mesh(engravedArcs([
    { radius: .92, width: .031, start: .17, span: 1.72, ticks: 24, tapered: true },
    { radius: .92, width: .031, start: Math.PI + .17, span: 1.72, ticks: 24, tapered: true },
    { radius: .79, width: .009, start: -.13, span: 2.36, ticks: 32, tapered: true },
    { radius: .79, width: .009, start: Math.PI - .13, span: 2.36, ticks: 32, tapered: true },
    ...markings(1.045, 24),
  ], true), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, toneMapped: false }));
  floorInk.name = '足下剑痕';
  floorInk.position.y = .103;
  aura.add(floorInk);

  const crown = new THREE.Mesh(engravedArcs([
    { radius: 1.14, width: .032, start: .29, span: 2.61, ticks: 42, tapered: true },
    { radius: 1.20, width: .015, start: 3.39, span: 2.16, ticks: 35, tapered: true },
    { radius: 1.29, width: .011, start: .07, span: 3.02, ticks: 49, tapered: true },
    ...markings(1.37, 32),
  ], false), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, toneMapped: false, opacity: .58 }));
  crown.name = '化神悬月';
  aura.add(crown);

  const spectralGeometry = createSpectralBlade();
  const flightMaterial = new THREE.MeshBasicMaterial({
    side: THREE.DoubleSide, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, opacity: .88,
  });
  const swords = new THREE.InstancedMesh(spectralGeometry, flightMaterial, stages.at(-1).swords);
  swords.name = '随身飞剑';
  swords.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  swords.frustumCulled = false;
  aura.add(swords);
  const mount = new THREE.Mesh(spectralGeometry, flightMaterial.clone());
  mount.name = '踏雪剑';
  mount.rotation.x = -Math.PI / 2;
  mount.position.z = .62;
  mount.scale.set(1.42, 1.2, 1.15);
  aura.add(mount);

  const inlay = new THREE.Mesh(bladeInlays(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }));
  inlay.name = '剑锋灵纹';
  sword?.add(inlay);
  const anchor = new THREE.Vector3();
  const aim = new THREE.Vector3();
  const copy = new THREE.Object3D();
  const bladeColor = new THREE.Color();
  const adjustedColor = new THREE.Color();
  let lastRank = -1;

  function update(rank, time, moving = 0, dead = false, flight = 0) {
    const level = Number.isInteger(rank) && rank >= 0 && rank < stages.length ? rank : 0;
    const appearance = stages[level];
    const staticMotion = reducedMotion?.matches;
    const motion = staticMotion ? 0 : time;
    const speed = THREE.MathUtils.clamp(moving, 0, 1);
    const idleLift = appearance.lift * (1 + Math.sin(motion * 2.25) * .105 + speed * .13);
    hover.position.y = dead ? 0 : THREE.MathUtils.lerp(idleLift, .62, flight);
    aura.visible = !dead && level >= 1;
    silk.mesh.visible = !dead && Boolean(sword);
    inlay.visible = !dead && level >= 1;
    if (dead) return;
    if (lastRank !== level) {
      lastRank = level;
      silk.mesh.material.color.setHex(appearance.silk);
      inlay.material.color.setHex(appearance.blade);
      floorInk.material.color.setHex(appearance.glow);
      crown.material.color.setHex(appearance.glow);
      mount.material.color.setHex(appearance.blade);
      swords.count = appearance.swords;
      for (let i = 0; i < appearance.swords; i++) {
        const accent = level === 4 && i % 3 === 0 ? 0xffd598 : appearance.blade;
        swords.setColorAt(i, bladeColor.setHex(accent).multiplyScalar(i % 2 ? .78 : 1));
      }
      if (swords.instanceColor) swords.instanceColor.needsUpdate = true;
    }

    if (sword) {
      sword.localToWorld(anchor.set(-.012, -.162, -.008));
      heroObject.worldToLocal(anchor);
      const positions = silk.positions;
      for (let strip = 0; strip < 2; strip++) {
        const side = strip ? 1 : -1;
        for (let i = 0; i <= stripSteps; i++) {
          const t = i / stripSteps;
          const billow = Math.sin(motion * (4.7 + strip * .6) - t * 6.4 + strip) * t;
          const x = anchor.x + t * (.085 + level * .041) * side + billow * (.042 + level * .026);
          const y = Math.max(.13, anchor.y - t * (.35 + level * .052) + t * speed * .24 + billow * .082);
          const z = anchor.z - t * (.33 + speed * .61 + level * .13) * (strip ? .82 : 1);
          const width = Math.max(.0015, ((.018 + level * .009) * Math.pow(1 - t, .63)) * (.58 + Math.sin(t * Math.PI) * .78));
          const vertex = (strip * (stripSteps + 1) + i) * 3;
          positions.setXYZ(vertex, x - width, y, z);
          positions.setXYZ(vertex + 1, x, y + width * .11, z - width * .36 * side);
          positions.setXYZ(vertex + 2, x + width, y + width * .31 * side, z);
        }
      }
      positions.needsUpdate = true;
    }

    floorInk.material.opacity = level > 2 ? .46 : .37;
    floorInk.rotation.y = motion * .31;
    floorInk.scale.setScalar(1 + .18 * (level - 1));
    crown.visible = level === 4;
    crown.position.set(0, 1.43 + hover.position.y, -.65);
    crown.rotation.set(.27, Math.sin(motion * .49) * .19, -.29 + Math.sin(motion * .7) * .12);
    mount.visible = level >= 3 && flight < .1;
    mount.position.y = hover.position.y * .50;
    mount.material.opacity = .41 + .22 * speed;
    for (let i = 0; i < appearance.swords; i++) {
      const ring = level >= 3 && i % 2;
      const angle = motion * (ring ? -.68 : .62) + i * fullTurn / appearance.swords + .62;
      const radius = (ring ? 1.54 : 1.25) + (level === 4 ? .25 : 0);
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius * .86;
      copy.position.set(x, .57 + hover.position.y + Math.cos(angle * 2 + i) * .22 + (ring ? .29 : 0), z);
      aim.set(x * .48, 1.15, z * .48 + .30).normalize();
      copy.quaternion.setFromUnitVectors(bladeUp, aim);
      copy.scale.setScalar(ring ? .72 : .88);
      copy.updateMatrix();
      swords.setMatrixAt(i, copy.matrix);
    }
    if (appearance.swords) swords.instanceMatrix.needsUpdate = true;
  }

  update(0, 0);
  return {
    update,
    tint(baseColor, rank) {
      const stage = stages[rank];
      return stage?.mix ? adjustedColor.set(baseColor).lerp(bladeColor.setHex(stage.blade), stage.mix).getHex() : baseColor;
    },
  };
}
