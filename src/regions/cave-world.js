import * as THREE from 'three';
import { createTeleportArray, disposeHierarchy, makeCanvasTexture, makePlaqueTexture, makeRuneRingTexture } from './region-kit.js';

const portal = { id: 'cave-portal', x: 0, z: 8.15, radius: 1.96, label: '返回宗门大厅', linkRegion: 'sect' };
const plots = [
  { id: 'plot-1', x: -6.35, z: 3.05, name: '一畦' },
  { id: 'plot-2', x: -6.9, z: -.85, name: '二畦' },
  { id: 'plot-3', x: -6.35, z: -4.75, name: '三畦' },
];
const forge = { id: 'cave-forge', x: 5.7, z: -3.65, radius: 2.65, label: '生火开炉 · 炼丹与锻剑' };
const display = { id: 'cave-inspect', x: 5.25, z: -8.45, radius: 2.7, label: '端详藏器壁 · 飞剑与三件法宝' };
const meditate = { id: 'cave-meditate', x: -1.55, z: -9.15, radius: 2.8, label: '踏上聚灵台 · 打坐观脉' };

const veinColors = [0x85cbdd, 0xf6c47d, 0xc5adff];
const produce = {
  frost: { stem: 0x41665e, leaf: 0x83cfbc, blossom: 0xc4efff },
  ember: { stem: 0x6b7956, leaf: 0x9a905d, blossom: 0xe48458 },
  thunder: { stem: 0x63648c, leaf: 0x9b90c4, blossom: 0xbbacff },
};

const tau = Math.PI * 2;

function randomFrom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function groundHeight(x, z) {
  return .065 * Math.cos(x * .66 + z * .27) + .048 * Math.sin(z * .76 - x * .22);
}

function at(parent, x, y, z) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);
  return group;
}

function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const item = new THREE.Mesh(geometry, material);
  item.position.set(x, y, z);
  parent.add(item);
  return item;
}

function surface(color, roughness = .78, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function emit(color, opacity = 1) {
  return new THREE.MeshBasicMaterial({ color, opacity, transparent: opacity < 1, depthWrite: opacity === 1, toneMapped: false });
}

function baked(parent, geometry, material, rows, shadow = false) {
  const batch = new THREE.InstancedMesh(geometry, material, rows.length);
  const copy = new THREE.Object3D();
  const tint = new THREE.Color();
  for (const [i, [x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, color]] of rows.entries()) {
    copy.position.set(x, y, z);
    copy.rotation.set(rx, ry, rz);
    copy.scale.set(sx, sy, sz);
    copy.updateMatrix();
    batch.setMatrixAt(i, copy.matrix);
    if (Number.isFinite(color)) batch.setColorAt(i, tint.setHex(color));
  }
  batch.castShadow = shadow;
  batch.receiveShadow = true;
  parent.add(batch);
  return batch;
}

function groundTexture() {
  return makeCanvasTexture(768, 768, (ctx, w, h) => {
    const random = randomFrom(4865);
    ctx.fillStyle = '#383b49';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 114; i++) {
      const x = random() * w, y = random() * h, size = 30 + random() * 190;
      const shade = ctx.createRadialGradient(x, y, 0, x, y, size);
      shade.addColorStop(0, ['#2438529d', '#67686772', '#84674a62'][i % 3]);
      shade.addColorStop(1, '#29384300');
      ctx.fillStyle = shade;
      ctx.fillRect(x - size, y - size, size * 2, size * 2);
    }
    for (let i = 0; i < 2500; i++) {
      ctx.fillStyle = i % 3 ? '#aab8c12a' : '#211f3270';
      const edge = .8 + random() * 3.5;
      ctx.fillRect(random() * w, random() * h, edge * 1.4, edge);
    }
    for (let row = 0; row < 20; row++) {
      for (let lane = -1; lane <= 1; lane++) {
        const x = w * .495 + lane * 37 + (row % 2) * 6 + random() * 9;
        const y = row * 39 + (lane % 2) * 13;
        ctx.beginPath();
        ctx.moveTo(x - 16, y + 4);
        ctx.lineTo(x + 14, y - 3);
        ctx.lineTo(x + 21, y + 26);
        ctx.lineTo(x + 3, y + 34);
        ctx.lineTo(x - 21, y + 26);
        ctx.closePath();
        ctx.fillStyle = ['#737c8688', '#7c777b74', '#4453627b'][Math.floor(random() * 3)];
        ctx.fill();
        ctx.strokeStyle = '#272d414f';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    for (let i = 0; i < 100; i++) {
      const x = random() * w, y = random() * h;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 10 + random() * 27, y + 5);
      ctx.lineTo(x + 39, y - 8 - random() * 13);
      ctx.strokeStyle = i % 4 ? '#13182b59' : '#a8dddf46';
      ctx.lineWidth = .8 + random() * 2;
      ctx.stroke();
    }
  });
}

function soilTexture() {
  return makeCanvasTexture(256, 192, (ctx, w, h) => {
    const random = randomFrom(9284);
    ctx.fillStyle = '#483b36';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) {
      ctx.fillStyle = i % 4 === 0 ? '#bd9c7448' : '#261e295f';
      const width = .5 + random() * 3;
      ctx.fillRect(random() * w, random() * h, width * 1.6, width);
    }
    for (let y = 34; y < h; y += 48) {
      ctx.strokeStyle = '#2b2524b9';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(3, y);
      ctx.bezierCurveTo(w * .33, y - 18, w * .69, y + 21, w - 3, y + 3);
      ctx.stroke();
    }
  });
}

function addFloor(root) {
  const geometry = new THREE.PlaneGeometry(29, 28, 38, 37);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, 0, -1.6);
  const vertices = geometry.attributes.position;
  for (let i = 0; i < vertices.count; i++) vertices.setY(i, groundHeight(vertices.getX(i), vertices.getZ(i)));
  geometry.computeVertexNormals();
  const floor = mesh(root, geometry, new THREE.MeshStandardMaterial({ map: groundTexture(), roughness: .91 }));
  floor.receiveShadow = true;
}

function cliffShape() {
  const geometry = new THREE.IcosahedronGeometry(1, 1);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const flake = Math.sin(x * 10.3 - y * 6.6 + z * 4.5) * .15 + Math.cos(z * 12.4 + y * 8.3) * .09;
    position.setXYZ(i, x * (1 + flake * .86) + y * .11, y * (1 + flake), z * (1 + flake * .92));
  }
  geometry.computeVertexNormals();
  return geometry;
}

function createCliffs(root, shapes) {
  const random = randomFrom(7617);
  const cliffColors = [0x353f50, 0x4a5567, 0x293447, 0x556373];
  const walls = [];
  const ledges = [];
  const prisms = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      const z = -13 + i * 2.07;
      const x = side * (10.8 + random() * 1.8);
      const y = 1.0 + random() * 1.5;
      walls.push([x, -1.28 + y * .82, z, 1.45 + random() * 1.12, y + 1.12, 1.91 + random() * .64, .19, random() * tau, side * .105, cliffColors[i % 4]]);
      if (i >= 4 && side === 1) continue;
      ledges.push([x - side * .60, y + 1, z - .55, 1.21, .83 + random(), 2.03, -.27, random() * tau, side * -.35, cliffColors[(i + 1) % 4]]);
      for (let j = 0; j < 3; j++) {
        const height = .42 + random() * 1.27;
        prisms.push([x - side * (1.19 + random() * .6), groundHeight(x, z) + height * .35, z + (j - 1) * .57,
          .15 + j * .066, height, .24, .29 - j * .30, random() * tau, side * .39]);
      }
    }
  }
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * 1.84;
    const height = 2.10 + random() * 2.42;
    walls.push([x, height * .70, -14.35 - random() * 1.24, 1.70, height, 1.98, (i % 2 ? .08 : -.09), random() * tau, random() * .45, cliffColors[(i + 2) % 4]]);
    ledges.push([x, height + 1.73, -12.82, .94 + random() * .72, 1.45, 2.24, -.44, random() * tau, .18, cliffColors[i % 4]]);
    const length = .65 + random() * 1.77;
    prisms.push([x, 3.65 + random() * 1.9, -12.4 + random() * .6, .27 + random() * .14, length, .41, Math.PI, random() * tau, -.43 + random() * .86]);
  }
  const granite = surface(0xffffff, .94);
  granite.flatShading = true;
  const relief = cliffShape();
  baked(root, relief, granite, walls, true);
  baked(root, relief, granite, ledges, true);
  const crystal = new THREE.MeshStandardMaterial({ color: 0x84afc1, emissive: 0x2b6496, emissiveIntensity: .37, roughness: .48, metalness: .17, flatShading: true });
  baked(root, shapes.crystal, crystal, prisms);
  return crystal;
}

function createStream(root, shapes, stone) {
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.18, .06, 7.36), new THREE.Vector3(-4.0, .09, 3.67), new THREE.Vector3(-4.6, .085, .43),
    new THREE.Vector3(-4.32, .065, -3.54), new THREE.Vector3(-4.7, .06, -7.6),
  ]);
  const ribbon = new THREE.TubeGeometry(path, 38, .27, 5, false);
  const points = ribbon.attributes.position;
  for (let i = 0; i < points.count; i++) points.setY(i, groundHeight(points.getX(i), points.getZ(i)) + points.getY(i) * .005 + .035);
  const travel = { value: 0 };
  const tint = { value: new THREE.Color(veinColors[0]) };
  const material = new THREE.ShaderMaterial({
    uniforms: { travel, tint }, depthWrite: false, transparent: true, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 flow; void main(){flow=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float travel; uniform vec3 tint; varying vec2 flow;
      void main(){
        float wave=pow(.5+.5*sin(126.*flow.x-7.*travel+3.*sin(66.*flow.x)),9.);
        float bank=smoothstep(0.,.19,flow.y)*smoothstep(0.,.19,1.-flow.y);
        gl_FragColor=vec4(mix(vec3(.075,.14,.207),tint,.34+.44*wave),(.51+.18*wave)*bank);
        #include <colorspace_fragment>
      }
    `,
  });
  const water = mesh(root, ribbon, material);
  water.renderOrder = 1;
  const crossings = [];
  for (const [i, z] of [4.3, .48, -3.38, -7.18].entries()) {
    const x = path.getPoint([.20, .47, .72, .97][i]).x;
    for (let j = 0; j < 3; j++) crossings.push([x + (j - 1) * .46, groundHeight(x, z) + .076, z - (j - 1) * .12, .61, .135, .49, .03, -.19 - j * .11, .035]);
  }
  baked(root, shapes.rock, stone, crossings);
  return (time, rank) => {
    travel.value = time;
    tint.value.setHex(veinColors[rank]);
  };
}

function sign(root, label, x, y, z, width, height = .51) {
  return mesh(root, new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: makePlaqueTexture(label, '#1a2536', '#ab916a', '#f4e6bf') }), x, y, z);
}

function createPlant(root, species, shapes, seed) {
  const palette = produce[species];
  const random = randomFrom(seed);
  const stalks = [], leaves = [], flowers = [];
  for (let i = 0; i < 6; i++) {
    const x = (i % 3 - 1) * .61 + (random() - .5) * .16;
    const z = (i < 3 ? -.44 : .44) + (random() - .5) * .29;
    const side = i % 2 ? 1 : -1;
    const height = .56 + random() * .29;
    const turn = random() * tau;
    stalks.push([x, height * .43, z, .043, height * .90, .043, .16 * side, 0, -.14 * side]);
    for (let k = 0; k < 3; k++) {
      const angle = turn + k * 2.21;
      leaves.push([x + Math.sin(angle) * .11, .21 + k * .16, z + Math.cos(angle) * .089,
        .102 + k * .012, .234 - k * .031, .043, Math.cos(angle) * .76, angle, Math.sin(angle) * -.62]);
    }
    const tipX = x + side * .046;
    for (let p = 0; p < 5; p++) {
      const angle = turn + p * tau / 5;
      const width = species === 'ember' ? .101 : .074;
      const length = species === 'frost' ? .192 : .136;
      flowers.push([tipX + Math.cos(angle) * .087, height + Math.sin(p * 1.24) * .028, z + Math.sin(angle) * .095,
        width, length, .052, Math.sin(angle) * .97, angle, Math.cos(angle) * -.97]);
    }
    if (species === 'thunder') flowers.push([tipX + side * .11, height + .17, z - .09, .069, .144, .065, .38, turn, .44 * side]);
  }
  baked(root, shapes.pole, surface(palette.stem), stalks);
  baked(root, shapes.leaf, surface(palette.leaf, .62), leaves);
  const flower = new THREE.MeshStandardMaterial({ color: palette.blossom, emissive: palette.blossom, emissiveIntensity: .20, roughness: .51 });
  const flowersMesh = baked(root, species === 'ember' ? shapes.leaf : shapes.crystal, flower, flowers);
  return (growth, ripe) => {
    flowersMesh.visible = growth > .54;
    flower.emissiveIntensity = ripe ? .32 : .075;
  };
}

function createGarden(root, shapes, stone, trim) {
  const soil = new THREE.MeshStandardMaterial({ map: soilTexture(), roughness: .98 });
  const boxes = [], trimRows = [];
  const animations = [];
  plots.forEach(({ x, z, name }, i) => {
    const y = groundHeight(x, z);
    const bed = at(root, x, y, z);
    const ground = mesh(bed, new THREE.PlaneGeometry(2.63, 2.3), soil, 0, .193, 0);
    ground.rotation.x = -Math.PI / 2;
    const foliage = at(bed, 0, .211, 0);
    const varieties = Object.fromEntries(Object.keys(produce).map((species, index) => {
      const variant = at(foliage, 0, 0, 0);
      variant.visible = false;
      return [species, { variant, grow: createPlant(variant, species, shapes, 1729 + index * 21 + i * 19) }];
    }));
    boxes.push([x, y + .08, z, 2.89, .21, 2.49]);
    for (const side of [-1, 1]) {
      boxes.push([x + side * 1.36, y + .213, z, .15, .16, 2.55], [x, y + .213, z + side * 1.19, 2.86, .16, .16]);
      for (const end of [-1, 1]) trimRows.push([x + side * 1.34, y + .31, z + end * 1.17, .22, .024, .25]);
    }
    sign(bed, name, .96, .392, .95, .70, .29).rotation.x = -.28;
    const glowMaterial = emit(0xf3c477, .56);
    const growthGlyph = mesh(bed, new THREE.RingGeometry(.41, .445, 29), glowMaterial, 0, .222, 0);
    growthGlyph.rotation.x = -Math.PI / 2;
    const glimmer = mesh(bed, shapes.crystal, glowMaterial, 0, .72, 0);
    glimmer.scale.set(.095, .141, .095);
    growthGlyph.visible = glimmer.visible = false;
    let selected = null;
    animations.push((time, plot) => {
      const id = plot?.cropId;
      const next = Object.hasOwn(varieties, id) ? id : null;
      if (selected !== next) {
        if (selected) varieties[selected].variant.visible = false;
        if (next) varieties[next].variant.visible = true;
        selected = next;
      }
      growthGlyph.visible = glimmer.visible = Boolean(plot?.ready && next);
      if (!next) return;
      const window = Math.max(1, (plot.readyAt ?? 1) - (plot.plantedAt ?? 0));
      const growth = plot?.ready ? 1 : THREE.MathUtils.clamp(1 - (plot.remainingMs ?? window) / window, 0, 1);
      const scale = .33 + .67 * growth;
      foliage.scale.set(.72 + scale * .28, scale, .72 + scale * .28);
      foliage.rotation.z = Math.sin(time * .9 + i * 1.6) * .024;
      varieties[next].grow(growth, plot?.ready);
      glimmer.position.y = .93 + Math.sin(time * 2.5 + i) * .11;
      glimmer.rotation.y = time * 2.21;
      glowMaterial.opacity = .61 + Math.sin(time * 2.83 + i) * .16;
    });
  });
  baked(root, shapes.box, stone, boxes);
  baked(root, shapes.box, trim, trimRows);
  return animations;
}

function createFurnace(root, shapes, bronze, stone) {
  const { x, z } = forge;
  const y = groundHeight(x, z);
  const pedestal = at(root, x, y, z);
  pedestal.name = '真火丹炉';
  const iron = surface(0x424454, .52, .58);
  const coal = surface(0x5b352e, .92, .13);
  mesh(pedestal, new THREE.CylinderGeometry(1.49, 1.65, .17, 9), stone, 0, .086, 0);
  const body = new THREE.LatheGeometry([
    new THREE.Vector2(.32, .29), new THREE.Vector2(.48, .34), new THREE.Vector2(.69, .48), new THREE.Vector2(.83, .63),
    new THREE.Vector2(.86, .80), new THREE.Vector2(.79, 1.02), new THREE.Vector2(.70, 1.06), new THREE.Vector2(.64, 1.005),
    new THREE.Vector2(.68, .77), new THREE.Vector2(.45, .49),
  ], 17);
  mesh(pedestal, body, iron).castShadow = true;
  mesh(pedestal, new THREE.CylinderGeometry(.66, .61, .10, 16), coal, 0, .63, 0);
  const band = mesh(pedestal, new THREE.TorusGeometry(.81, .044, 5, 32), bronze, 0, .853, 0);
  band.rotation.x = Math.PI / 2;
  const feet = [], ears = [];
  for (let i = 0; i < 5; i++) {
    const angle = i * tau / 5;
    feet.push([Math.cos(angle) * .62, .24, Math.sin(angle) * .62, .125, .40, .15, .18, angle, -.22]);
    ears.push([Math.cos(angle + .4) * .865, .67, Math.sin(angle + .4) * .865, .13, .168, .14, .18, angle - .4, .14]);
  }
  baked(pedestal, shapes.box, iron, feet);
  baked(pedestal, shapes.crystal, bronze, ears);
  const atlas = makeCanvasTexture(128, 192, (ctx) => {
    ctx.translate(64, 139);
    const gradient = ctx.createLinearGradient(0, 16, 0, -116);
    gradient.addColorStop(0, '#fff6cb');
    gradient.addColorStop(.27, '#ffd47d');
    gradient.addColorStop(.65, '#e67e4257');
    gradient.addColorStop(1, '#cf501e00');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(-39, 17);
    ctx.bezierCurveTo(-70, -18, -12, -46, -21, -113);
    ctx.bezierCurveTo(32, -76, 13, -55, 46, -69);
    ctx.bezierCurveTo(65, -17, 27, -11, 40, 17);
    ctx.closePath();
    ctx.fill();
  });
  const fire = new THREE.Sprite(new THREE.SpriteMaterial({ map: atlas, transparent: true, depthWrite: false, toneMapped: false }));
  fire.position.set(0, 1.37, 0);
  fire.scale.set(1.49, 2.16, 1);
  pedestal.add(fire);
  const warmth = new THREE.PointLight(0xffa56c, 8.8, 6.95, 2);
  warmth.position.set(0, 1.47, .21);
  pedestal.add(warmth);
  const rest = at(root, x + 2.44, groundHeight(x + 2.44, z + .78), z + .78);
  mesh(rest, shapes.box, stone, 0, .38, 0).scale.set(1.74, .71, 1.39);
  const jars = [
    [-.44, .85, .25, .23, .38, .25], [.39, .90, -.31, .36, .42, .36], [.21, .83, .42, .18, .27, .18],
  ];
  baked(rest, shapes.rock, surface(0x59847b, .51, .20), jars);
  baked(rest, shapes.box, bronze, jars.map(([a, b, c, sx, sy, sz]) => [a, b + sy * .54, c, sx * .64, .054, sz * .65]));
  sign(rest, '丹 炉', 0, .55, .716, .95, .31);
  return (time) => {
    const flicker = Math.sin(time * 8.1) + .42 * Math.sin(time * 14.1 + .8);
    fire.scale.y = 2.24 + .15 * flicker;
    fire.scale.x = 1.51 - .076 * flicker;
    fire.material.rotation = Math.sin(time * 4.1) * .095;
    warmth.intensity = 9.1 + flicker * .53;
  };
}

function createSword(parent, shapes, bronze, tier) {
  const metals = [0x8798ac, 0x89c4d8, 0xc7b5ff, 0xf0cea1];
  const traces = [0xabcce7, 0x9be8f9, 0xc8afff, 0xffdab1];
  const weapon = at(parent, 0, 2.33, .21);
  const blade = new THREE.Shape();
  const broad = .19 + tier * .032;
  blade.moveTo(-1.46, 0);
  blade.lineTo(-.77, broad * .82);
  blade.lineTo(.895, broad);
  blade.lineTo(1.26, broad * .45);
  blade.lineTo(1.26, -broad * .45);
  blade.lineTo(.895, -broad);
  blade.lineTo(-.77, -broad * .82);
  blade.closePath();
  const profile = new THREE.ExtrudeGeometry(blade, { depth: .058, bevelThickness: .046, bevelSize: .043, bevelEnabled: true, bevelSegments: 1, steps: 1 });
  mesh(weapon, profile, surface(metals[tier], .41, .38), -.43, 0, .071);
  mesh(weapon, shapes.box, emit(traces[tier], .79), -.49, 0, .16).scale.set(1.83, .024 + tier * .012, .032);
  mesh(weapon, shapes.box, bronze, .74, 0, .11).scale.set(.17, .69 + tier * .10, .18);
  mesh(weapon, shapes.pole, surface(0x403748, .88), 1.13, 0, .096).rotation.z = Math.PI / 2;
  weapon.children.at(-1).scale.set(.072, .72, .085);
  mesh(weapon, shapes.crystal, bronze, 1.51, 0, .11).scale.set(.106, .126, .10);
  if (tier >= 2) mesh(weapon, shapes.crystal, emit(traces[tier], .90), .56, 0, .183).scale.set(.103, .112, .031);
  return weapon;
}

function createDisplay(root, shapes, bronze, stone) {
  const cabinet = at(root, display.x, groundHeight(display.x, -10.55), -10.55);
  cabinet.name = '问剑藏器壁';
  const lacquer = surface(0x4b353d, .64);
  const recess = surface(0x28293a, .78);
  baked(cabinet, shapes.box, lacquer, [
    [0, .42, 0, 6.56, .82, .98], [0, 2.26, -.246, 6.42, 2.87, .42],
    [-3.10, 1.84, .08, .32, 3.24, .69], [3.10, 1.84, .08, .32, 3.24, .69],
    [0, 3.32, .07, 6.65, .24, .86], [0, 1.61, .207, 6.24, .125, .71],
  ]);
  mesh(cabinet, shapes.box, recess, 0, 2.44, .031).scale.set(5.81, 1.24, .065);
  baked(cabinet, shapes.box, bronze, [
    [0, 3.39, .48, 6.75, .069, .10], [-3.13, 1.94, .434, .12, 2.87, .038], [3.13, 1.94, .434, .12, 2.87, .038],
    [-1.02, 2.18, .30, .069, .44, .37], [1.02, 2.18, .30, .069, .44, .37],
  ]);
  sign(cabinet, '問 劍 藏 器', 0, 3.10, .47, 2.77, .52);
  const swords = Array.from({ length: 4 }, (_, tier) => {
    const sword = createSword(cabinet, shapes, bronze, tier);
    sword.visible = tier === 0;
    return sword;
  });
  const pads = [];
  for (const [i, label] of ['鎮 魂 鈴', '雪 驛 故 燈', '澄 潮 鏡'].entries()) {
    const x = (i - 1) * 1.91;
    pads.push([x, .864, .40, 1.31, .15, .78]);
    sign(cabinet, label, x, .712, .525, 1.14, .278);
  }
  baked(cabinet, shapes.box, stone, pads);
  const bell = at(cabinet, -1.91, .935, .42);
  const bellSurface = new THREE.LatheGeometry([
    new THREE.Vector2(.314, .06), new THREE.Vector2(.314, .102), new THREE.Vector2(.242, .153),
    new THREE.Vector2(.204, .325), new THREE.Vector2(.158, .393), new THREE.Vector2(.057, .461), new THREE.Vector2(0, .461),
  ], 14);
  mesh(bell, bellSurface, bronze);
  mesh(bell, new THREE.TorusGeometry(.087, .025, 5, 15), bronze, 0, .488, 0);
  const lantern = at(cabinet, 0, .95, .39);
  const ember = mesh(lantern, shapes.box, emit(0xffd484), 0, .289, 0);
  ember.scale.set(.36, .44, .29);
  const cage = [];
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) cage.push([a * .206, .279, b * .16, .048, .51, .046]);
    cage.push([0, .289 + a * .267, 0, .48, .074, .397], [0, .24 + a * .085, .164, .44, .024, .030]);
  }
  baked(lantern, shapes.box, lacquer, cage);
  mesh(lantern, new THREE.TorusGeometry(.107, .022, 5, 14), bronze, 0, .612, 0);
  const mirror = at(cabinet, 1.91, .94, .43);
  const ring = mesh(mirror, new THREE.TorusGeometry(.283, .047, 6, 29), bronze, 0, .411, .014);
  ring.rotation.z = .14;
  mesh(mirror, new THREE.CircleGeometry(.276, 28), surface(0x99c6d1, .28, .63), 0, .411, .023);
  mesh(mirror, shapes.box, bronze, 0, .101, .016).scale.set(.085, .20, .097);
  const gleam = mesh(mirror, shapes.crystal, emit(0xb7e1ed, .67), .091, .5, .039);
  gleam.scale.set(.055, .099, .013);
  return (time, status = {}) => {
    const tier = Math.max(0, Math.min(3, Number.isInteger(status.swordTier) ? status.swordTier : 0));
    for (const [i, sword] of swords.entries()) sword.visible = tier === i;
    bell.visible = Boolean(status.bell);
    lantern.visible = Boolean(status.lantern);
    mirror.visible = Boolean(status.mirror);
    gleam.scale.y = .081 + .02 * Math.cos(time * 2.2);
  };
}

function createMeditation(root, shapes, bronze, stone) {
  const { x, z } = meditate;
  const stand = at(root, x, groundHeight(x, z), z);
  stand.name = '聚灵台';
  const cushion = surface(0x8d6658, .95);
  const seam = surface(0xdec19a, .9);
  mesh(stand, new THREE.CylinderGeometry(2.03, 2.22, .18, 10), stone, 0, .065, 0);
  const runes = new THREE.MeshBasicMaterial({ map: makeRuneRingTexture('#e7f9ff'), color: veinColors[0], transparent: true,
    opacity: .77, depthWrite: false, toneMapped: false });
  const glyph = mesh(stand, new THREE.PlaneGeometry(3.86, 3.86), runes, 0, .184, 0);
  glyph.rotation.x = -Math.PI / 2;
  const seat = mesh(stand, new THREE.CylinderGeometry(.58, .63, .171, 14), cushion, 0, .262, -.31);
  seat.scale.z = .89;
  const hem = mesh(stand, new THREE.TorusGeometry(.557, .022, 5, 27), seam, 0, .351, -.31);
  hem.rotation.x = Math.PI / 2;
  hem.scale.y = .89;
  const columns = [], slate = [], crystals = [];
  for (const side of [-1, 1]) {
    columns.push([side * 1.39, .91, -.91, .45, 1.61, .50, .13, .38 + side * .18, side * -.13]);
    slate.push([side * 1.39, 1.69, -.91, .32, .19, .362, .15, .52, 0]);
    crystals.push([side * 1.39, 1.93, -.91, .21, .405, .201, -.20, side * .63, side * .14]);
  }
  baked(stand, shapes.rock, stone, columns);
  baked(stand, shapes.box, bronze, slate);
  const vein = emit(veinColors[0], .76);
  baked(stand, shapes.crystal, vein, crystals);
  const aura = new THREE.PointLight(veinColors[0], 5.7, 7.1, 2);
  aura.position.set(0, 1.52, -.69);
  stand.add(aura);
  sign(stand, '聚 靈 台', 0, 1.18, -1.27, 1.71, .48);
  return (time, rank) => {
    glyph.rotation.z = time * -.14;
    runes.color.setHex(veinColors[rank]);
    runes.opacity = .69 + Math.sin(time * 1.71) * .15;
    vein.color.copy(runes.color);
    vein.opacity = .76 + Math.sin(time * 1.28 + .21) * .1;
    aura.color.copy(vein.color);
  };
}

export function createRegion(scene) {
  const root = new THREE.Group();
  root.name = '雪崖洞府';
  const shapes = {
    box: new THREE.BoxGeometry(1, 1, 1), pole: new THREE.CylinderGeometry(.44, .58, 1, 6), rock: new THREE.IcosahedronGeometry(1, 1),
    crystal: new THREE.ConeGeometry(.68, 1.52, 5), leaf: new THREE.OctahedronGeometry(1, 0),
  };
  const stone = surface(0x535968, .88);
  const bronze = surface(0xbc996f, .58, .41);
  const trim = surface(0x95866f, .86);
  addFloor(root);
  const prism = createCliffs(root, shapes);
  const runStream = createStream(root, shapes, stone);
  const growGarden = createGarden(root, shapes, stone, trim);
  const kindle = createFurnace(root, shapes, bronze, stone);
  const displayTreasures = createDisplay(root, shapes, bronze, stone);
  const breathe = createMeditation(root, shapes, bronze, stone);
  const ring = createTeleportArray(root, portal.x, portal.z, 0x9ae0eb);
  scene.add(root);

  const obstacles = [
    ...plots.flatMap(({ x, z }) => [-.73, .73].map((offset) => ({ x: x + offset, z, r: .95 }))),
    { x: forge.x, z: forge.z, r: 1.09 }, { x: forge.x + 2.44, z: forge.z + .78, r: .72 },
    ...[-2.43, 0, 2.43].map((offset) => ({ x: display.x + offset, z: -10.59, r: .94 })),
    ...[-1.39, 1.39].map((offset) => ({ x: meditate.x + offset, z: meditate.z - .91, r: .58 })),
  ];
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let latest;
  let decoration = '';

  return {
    id: 'cave',
    name: root.name,
    root,
    fogColor: 0x202638,
    spawn: { x: 0, z: 6 },
    bounds: { minX: -10.1, maxX: 10.1, minZ: -12.6, maxZ: 9.9 },
    obstacles,
    groundHeight,
    zoneAt(x, z) {
      if (z > 6.7) return '雪崖洞府 · 遁光归阵';
      if (x < -4.55 && z > -6.8) return '雪崖洞府 · 崖下药田';
      if (x > 2.63 && z < -7.25) return '雪崖洞府 · 飞剑藏器壁';
      if (x > 3.0 && z < -.95) return '雪崖洞府 · 真火丹炉';
      if (z < -6.85) return '雪崖洞府 · 观脉聚灵台';
      return '雪崖洞府 · 寒泉石径';
    },
    getInteractables() {
      return [portal, forge, display, meditate, ...plots.map(({ id, name, x, z }) => {
        const current = latest?.plots?.find((plot) => plot.id === id);
        const label = current?.ready ? `收获${name} · ${current.crop?.name ?? '灵药'}`
          : current?.cropId ? `查看${name} · ${current.crop?.name ?? '灵药'}生长中` : `在${name}播种 · 药园灵田`;
        return { id: `cave-plot:${id}`, x, z, radius: 2.37, label };
      })];
    },
    update(_dt, time, _player, state = {}) {
      latest = state.caveView ?? latest;
      const room = state.caveDisplay;
      const rank = THREE.MathUtils.clamp(Math.trunc(Number(latest?.rank?.id ?? latest?.rank?.level ?? 1)) - 1 || 0, 0, 2);
      const tick = reduced?.matches ? 0 : time;
      prism.emissive.setHex(veinColors[rank]).multiplyScalar(.45);
      prism.emissiveIntensity = .38 + .095 * Math.sin(tick * 1.26);
      runStream(tick, rank);
      for (const [index, animate] of growGarden.entries()) animate(tick, latest?.plots?.find((plot) => plot.id === plots[index].id));
      kindle(tick);
      breathe(tick, rank);
      ring(tick);
      const key = `${room?.swordTier ?? 0}:${Boolean(room?.bell)}:${Boolean(room?.lantern)}:${Boolean(room?.mirror)}`;
      if (key !== decoration) {
        decoration = key;
        displayTreasures(tick, room);
      }
    },
    dispose() { disposeHierarchy(root); },
  };
}
