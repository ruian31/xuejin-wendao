import * as THREE from 'three';
import { createNpcFigure, createTeleportArray, disposeHierarchy, makeCanvasTexture, makePlaqueTexture, makeRuneRingTexture } from './region-kit.js';

const tau = Math.PI * 2;
const factions = {
  danxia: {
    name: '丹霞赤焰谷', hallSign: '丹 霞 赤 焰 谷', sideSign: '凝 丹 殿',
    fog: 0x3c2934, rockColors: [0x63404a, 0x774e4e, 0x553845, 0x995850],
    floor: '#62505c', shade: '#402d3a', flakes: '#d7926b', slate: 0x76606a,
    tile: '#763b43', tileEdge: '#d19b73', beam: 0x773e3f, gold: 0xdfab70,
    lamp: 0xffb775, vein: 0xef8550, cloth: 0x9c5355,
    spawn: { x: 0, z: 8 }, portal: [0, 11.05], join: [0, -9.55], pavilion: [6.08, -4.15],
    main: { x: 0, z: -13.65, width: 8.2, depth: 4.45, height: 3.6 },
    annex: { x: 7.12, z: -6.88, width: 4.6, depth: 3.08, height: 2.67, rotation: -.29 },
  },
  leiyin: {
    name: '九霄雷音阁', hallSign: '九 霄 雷 音 閣', sideSign: '刻 符 臺',
    fog: 0x25293e, rockColors: [0x3b4458, 0x5b657b, 0x333c54, 0x6d7385],
    floor: '#4a536b', shade: '#28334a', flakes: '#a3b4cb', slate: 0x59657a,
    tile: '#343849', tileEdge: '#c5ad7d', beam: 0x494155, gold: 0xc8af7b,
    lamp: 0xd7c4ff, vein: 0xb2baff, cloth: 0x74749c,
    spawn: { x: 0, z: 8.4 }, portal: [0, 11.15], join: [1.05, -9.95], pavilion: [-5.90, -4.25],
    main: { x: 1.05, z: -14.42, width: 6.5, depth: 4.4, height: 3.4 },
    annex: { x: -6.86, z: -6.90, width: 4.45, depth: 3.31, height: 2.67, rotation: .30 },
  },
};

function randomFrom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function material(color, roughness = .83, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function glowing(color, opacity = 1) {
  return new THREE.MeshBasicMaterial({ color, opacity, transparent: opacity < 1, depthWrite: opacity === 1, toneMapped: false });
}

function at(parent, x, y, z) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);
  return group;
}

function mesh(parent, geometry, surface, x = 0, y = 0, z = 0) {
  const item = new THREE.Mesh(geometry, surface);
  item.position.set(x, y, z);
  parent.add(item);
  return item;
}

function batch(parent, geometry, surface, poses, shadows = false) {
  const instances = new THREE.InstancedMesh(geometry, surface, poses.length);
  const matrix = new THREE.Object3D();
  const color = new THREE.Color();
  poses.forEach(([x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, tint], i) => {
    matrix.position.set(x, y, z);
    matrix.rotation.set(rx, ry, rz);
    matrix.scale.set(sx, sy, sz);
    matrix.updateMatrix();
    instances.setMatrixAt(i, matrix.matrix);
    if (tint !== undefined) instances.setColorAt(i, color.setHex(tint));
  });
  instances.castShadow = shadows;
  instances.receiveShadow = true;
  parent.add(instances);
  return instances;
}

function sign(root, label, palette, x, y, z, width, height = .59) {
  const texture = makePlaqueTexture(label, palette.shade, palette.tileEdge, '#f3e3bd');
  return mesh(root, new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }), x, y, z);
}

function terrainTexture(palette, thunder) {
  return makeCanvasTexture(768, 768, (ctx, w, h) => {
    const random = randomFrom(thunder ? 5909 : 8252);
    ctx.fillStyle = palette.floor;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 130; i++) {
      const x = random() * w, y = random() * h, radius = 27 + random() * 186;
      const glaze = ctx.createRadialGradient(x, y, 0, x, y, radius);
      glaze.addColorStop(0, i % 3 ? `${palette.shade}a2` : `${palette.flakes}64`);
      glaze.addColorStop(1, `${palette.shade}00`);
      ctx.fillStyle = glaze;
      ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
    }
    for (let i = 0; i < 165; i++) {
      const x = random() * w, y = random() * h, slope = random() * 30 - 7;
      ctx.strokeStyle = i % 5 ? `${palette.shade}72` : `${palette.flakes}68`;
      ctx.lineWidth = .9 + random() * 2.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 13, y + slope * .4);
      ctx.lineTo(x + 23 + random() * 22, y + slope);
      ctx.lineTo(x + 50, y + slope * .69);
      ctx.stroke();
    }
    for (let i = 0; i < 6900; i++) {
      ctx.fillStyle = i % 3 ? `${palette.flakes}30` : `${palette.shade}73`;
      const grain = .38 + random() * 3.2;
      ctx.fillRect(random() * w, random() * h, grain * 1.67, grain * .72);
    }
  });
}

function rockShape() {
  const geometry = new THREE.IcosahedronGeometry(1, 1);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const chip = Math.sin(x * 10.7 + y * 6.3 + z * 5.4) * .126 + Math.cos(z * 12.3 - y * 17.3) * .082;
    position.setXYZ(i, x * (1 + chip) + y * .10, y * (1 + chip * .62), z * (1 + chip));
  }
  geometry.computeVertexNormals();
  return geometry;
}

function buildTerrain(root, kit, palette, floor, thunder) {
  const geometry = new THREE.PlaneGeometry(42, 44, 47, 49);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, 0, -2.75);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) position.setY(i, floor(position.getX(i), position.getZ(i)));
  geometry.computeVertexNormals();
  mesh(root, geometry, new THREE.MeshStandardMaterial({ map: terrainTexture(palette, thunder), roughness: .94 })).receiveShadow = true;
  const random = randomFrom(thunder ? 1865 : 7145);
  const cliff = [], chips = [], strata = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 15; i++) {
      const z = -20 + i * 2.43;
      const x = side * (11.7 + random() * 2.46);
      const sheltered = Math.abs(z) < 3;
      const height = thunder ? 2.7 + random() * 4.2 : 1.3 + random() * 3.1;
      const accent = palette.rockColors[(i + (side === 1 ? 1 : 0)) % 4];
      cliff.push([x, floor(x, z) + height * .18 - 1.65, z, 1.75 + random() * 2.4, height, 1.86 + random() * 2.22,
        random() * .46 - .2, random() * tau, side * (thunder ? -.32 : .50), accent]);
      if (!sheltered || side < 0) {
        const px = x - side * (1.03 + random() * .67);
        chips.push([px, floor(px, z + 1.25) + .27, z + 1.25, .65 + random() * 1.23, .62 + random(), .61 + random() * .46,
          random(), random() * tau, side * .14, accent]);
      }
      if (!thunder && i % 2 === 0) {
        for (let j = 0; j < 3; j++) strata.push([x + side * .18, height * (.41 + j * .17), z + j * .15, 2.29, .14 + j * .075, 1.85,
          .17, -.09, -side * .33, palette.rockColors[(i + j + 1) % 4]]);
      }
      if (thunder && i < 13) {
        const px = x + side * (3.2 + random() * 3.12);
        cliff.push([px, height * .87 - 1.59, z - .72, 1.39 + random() * 1.48, height * 1.24, 2.08,
          .11, random() * tau, -side * .22, palette.rockColors[(i + 2) % 4]]);
      }
    }
  }
  for (let i = 0; i < 11; i++) {
    const x = (i - 5) * 2.43;
    const z = -20.6 - random() * 2.14;
    const height = (thunder ? 3.9 : 3.12) + random() * 3.31;
    cliff.push([x, height * .36 + .29, z, 2.39, height, 2.18, .21, random() * tau, random() * .47 - .23, palette.rockColors[i % 4]]);
  }
  const stone = material(0xffffff, .95);
  stone.flatShading = true;
  batch(root, kit.rock, stone, [...cliff, ...chips], true);
  if (strata.length) batch(root, kit.rock, stone, strata);

  const path = [];
  for (let i = 0; i < 25; i++) {
    const z = 11.65 - i * .91;
    const center = thunder ? Math.sin((z + .7) * .19) * 1.08 : Math.sin(z * .38) * .31;
    for (let j = -1; j <= 1; j++) {
      const x = center + j * .76 + (random() - .5) * .13;
      path.push([x, floor(x, z) + .079, z, .64 + random() * .18, .095 + random() * .045, .53 + random() * .14,
        .027 + random() * .05, (random() - .5) * .49, -.018, [0x7c7489, 0x8f8c99, 0x9a8b91][(i + j + 3) % 3]]);
    }
  }
  batch(root, kit.tile, material(0xffffff, .90), path);
}

function roofTileTexture(palette) {
  return makeCanvasTexture(384, 256, (ctx, w, h) => {
    const random = randomFrom(936);
    ctx.fillStyle = palette.tile;
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 11) {
      const ridge = ctx.createLinearGradient(x, 0, x + 10, 0);
      ridge.addColorStop(0, `${palette.shade}c4`);
      ridge.addColorStop(.42, `${palette.tileEdge}43`);
      ridge.addColorStop(1, `${palette.shade}3f`);
      ctx.fillStyle = ridge;
      ctx.fillRect(x, 0, 10, h);
      for (let z = 0; z < h; z += 19) {
        const offset = (x % 2) * 8 + (random() - .5) * 4;
        ctx.strokeStyle = `${palette.shade}90`;
        ctx.beginPath();
        ctx.moveTo(x, z + offset);
        ctx.quadraticCurveTo(x + 5, z + 3 + offset, x + 11, z + offset);
        ctx.stroke();
      }
    }
  });
}

function roofPoint(x, slope, signZ, width, depth, rise) {
  const corner = Math.pow(Math.abs(x), 6) * slope * slope;
  return [x * width * (.87 + .13 * slope), rise * (1 - Math.pow(slope, .76)) + corner * .57 + slope ** 6 * .168,
    signZ * (slope * depth + corner * .23)];
}

function createRoof(root, tile, width, depth, height, rise, trim) {
  const along = 16, across = 7;
  const positions = [], uv = [], indices = [];
  for (const side of [-1, 1]) {
    const start = positions.length / 3;
    for (let row = 0; row <= across; row++) {
      for (let column = 0; column <= along; column++) {
        positions.push(...roofPoint(column / along * 2 - 1, row / across, side, width, depth, rise));
        uv.push(column / along, row / across);
        if (row === across || column === along) continue;
        const a = start + row * (along + 1) + column;
        const b = a + along + 1;
        if (side === 1) indices.push(a, b, a + 1, a + 1, b, b + 1);
        else indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    const tips = Array.from({ length: 13 }, (_, i) => new THREE.Vector3(...roofPoint(i / 6 - 1, 1, side, width, depth, rise)));
    mesh(root, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tips), 24, .041, 5, false), trim, 0, height - .012, 0);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const roof = mesh(root, geometry, tile, 0, height, 0);
  roof.castShadow = true;
  roof.receiveShadow = true;
}

function buildHall(root, kit, palette, floor, spec, label, tall = false) {
  const { x, z, width, depth, height, rotation = 0 } = spec;
  const y = floor(x, z);
  const base = at(root, x, y, z);
  base.rotation.y = rotation;
  base.name = label.replaceAll(' ', '');
  const trim = kit.gold;
  const shell = kit.beam;
  const recess = kit.wall;
  const stone = kit.stone;
  const foot = [], pillars = [], rails = [], screens = [];
  foot.push([0, .19, 0, width + .86, .44, depth + .83], [0, .075, depth / 2 + .72, width * .59, .17, 1.21]);
  rails.push([0, height + .20, 0, width + .55, .16, depth + .40], [0, .43, depth / 2 + .43, width + .46, .079, .068]);
  screens.push([0, 1.51, -depth * .36, width - .70, 2.18, .27]);
  for (const side of [-1, 1]) {
    screens.push([side * width * .43, 1.64, -.36, .19, 2.54, depth * .71]);
    rails.push([side * width * .49, height, .19, .22, .17, depth * .98]);
    for (const end of [-1, 1]) {
      pillars.push([side * width * .43, (height + .26) / 2, end * depth * .47, .252, height - .07, .247]);
      foot.push([side * width * .43, .49, end * depth * .47, .69, .28, .67]);
      rails.push([side * width * .43, height - .24, end * depth * .47, .64, .27, .55]);
    }
    for (const j of [-1, 0, 1]) {
      const px = side * (width * .30 + j * .31);
      rails.push([px, 1.91, -depth * .20, .071, 1.33, .083]);
      rails.push([px, 2.65, -depth * .20, .13, .06, .089]);
    }
  }
  const narrow = z > -10;
  const lacquer = narrow ? palette.cloth : palette.beam;
  for (const side of [-1, 1]) {
    const x = side * (width * .316);
    const stamp = mesh(base, kit.box, material(lacquer, .92), x, height - .955, depth * .44);
    stamp.scale.set(.46, 1.31, .057);
    const mark = mesh(base, kit.leaf, glowing(palette.lamp, .68), x, height - .86, depth * .453);
    mark.scale.set(.116, .156, .044);
  }
  batch(base, kit.box, stone, foot, true);
  batch(base, kit.pillar, shell, pillars, true);
  batch(base, kit.box, recess, screens, true);
  batch(base, kit.box, trim, rails);
  createRoof(base, kit.tileMat, width * .57, depth * .67, height + .18, tall ? .97 : 1.21, trim);
  if (tall) {
    const loft = mesh(base, kit.box, shell, 0, height + .95, 0);
    loft.scale.set(width * .60, 1.31, depth * .61);
    loft.castShadow = true;
    createRoof(base, kit.tileMat, width * .402, depth * .51, height + 1.63, 1.03, trim);
  } else {
    const ridge = mesh(base, kit.box, trim, 0, height + 1.42, 0);
    ridge.scale.set(width * .66, .081, .11);
  }
  sign(base, label, palette, 0, height - .34, depth * .469 + .21, narrow ? 2.24 : 3.89, narrow ? .57 : .68);
}

function makeCrest(root, kit, palette, x, y, z, size, thunder) {
  const crest = at(root, x, y, z);
  const body = mesh(crest, new THREE.CylinderGeometry(size, size * 1.19, .215, thunder ? 6 : 10), kit.stone, 0, .10, 0);
  body.castShadow = true;
  const seal = mesh(crest, new THREE.PlaneGeometry(size * 1.88, size * 1.88), new THREE.MeshBasicMaterial({
    map: makeRuneRingTexture('#ffecce'), color: palette.lamp, opacity: .79, transparent: true, depthWrite: false, toneMapped: false,
  }), 0, .232, 0);
  seal.rotation.x = -Math.PI / 2;
  const pylon = mesh(crest, kit.rock, kit.beam, 0, 1.08, 0);
  pylon.scale.set(size * .33, 1.12, size * .37);
  const ember = mesh(crest, kit.leaf, glowing(palette.vein, .90), 0, 2.13, 0);
  ember.scale.set(size * .17, thunder ? .53 : .35, size * .17);
  return (time) => {
    ember.position.y = 2.13 + Math.sin(time * 2.06 + x) * .12;
    ember.rotation.y = time * .79 + z * .21;
    seal.rotation.z = (thunder ? 1 : -1) * time * .165;
  };
}

function createLamps(root, kit, palette, floor, locations, thunder) {
  const supports = [], posts = [], caps = [], paper = [];
  const lantern = glowing(palette.lamp, .79);
  for (const [x, z] of locations) {
    const y = floor(x, z);
    supports.push([x, y + .12, z, .57, .27, .57]);
    posts.push([x, y + .52, z, .145, 1.04, .145]);
    caps.push([x, y + 1.29, z, .38, .28, .38, 0, Math.PI / 4]);
    paper.push([x, y + 1.045, z, .225, .31, .225, 0, thunder ? .31 : -.29]);
  }
  batch(root, kit.box, kit.stone, supports);
  batch(root, kit.pillar, kit.beam, posts);
  batch(root, kit.cap, kit.tileMat, caps);
  batch(root, kit.box, lantern, paper);
  return (time) => { lantern.opacity = .76 + Math.sin(time * 2.14) * .11; };
}

function valleyFire(root, kit, palette, floor) {
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-9.5, 0, 10), new THREE.Vector3(-7.6, 0, 5.6), new THREE.Vector3(-8.15, 0, .79),
    new THREE.Vector3(-8.84, 0, -3.1), new THREE.Vector3(-6.45, 0, -8.6), new THREE.Vector3(-5.31, 0, -12.65),
  ]);
  const hot = new THREE.PlaneGeometry(1.8, 1, 1, 36);
  const positions = hot.attributes.position;
  const side = new THREE.Vector3(), point = new THREE.Vector3();
  for (let i = 0; i < positions.count; i++) {
    const t = positions.getY(i) + .5;
    path.getPoint(t, point);
    const tangent = path.getTangent(t);
    side.set(-tangent.z, 0, tangent.x).multiplyScalar(positions.getX(i) * (.71 + t * .65));
    point.add(side);
    positions.setXYZ(i, point.x, floor(point.x, point.z) + .026, point.z);
  }
  const clock = { value: 0 };
  const melt = new THREE.ShaderMaterial({
    uniforms: { clock }, side: THREE.DoubleSide, depthWrite: false, transparent: true,
    vertexShader: 'varying vec2 river; void main(){river=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float clock; varying vec2 river;
      void main(){
        float u=river.x-.5, v=river.y;
        float toward=abs(u+.085*sin(v*28.)+.038*sin(v*45.));
        float bank=(1.-smoothstep(.19,.47,toward))*smoothstep(0.,.12,v)*smoothstep(0.,.13,1.-v);
        float ripples=pow(.5+.5*sin(v*91.+clock*5.+3.*sin(v*58.)-16.*u),8.);
        float root=pow(.6+.4*sin(v*123.+21.*u-2.5*clock),3.);
        vec3 warm=mix(vec3(.18,.04,.10),vec3(1.,.30,.14),bank*(.2+.56*ripples+.21*root));
        gl_FragColor=vec4(warm,bank*.94);
        #include <colorspace_fragment>
      }
    `,
  });
  mesh(root, hot, melt);
  const brazier = at(root, -5.91, floor(-5.91, -7.45), -7.45);
  const basin = new THREE.LatheGeometry([
    new THREE.Vector2(.28, 0), new THREE.Vector2(.66, .08), new THREE.Vector2(.63, .49), new THREE.Vector2(.87, .74),
    new THREE.Vector2(.96, .98), new THREE.Vector2(.85, .99), new THREE.Vector2(.74, .76), new THREE.Vector2(0, .62),
  ], 18);
  mesh(brazier, basin, kit.beam).castShadow = true;
  const rim = mesh(brazier, new THREE.TorusGeometry(.89, .056, 6, 31), kit.gold, 0, .971, 0);
  rim.rotation.x = Math.PI / 2;
  const glow = mesh(brazier, kit.leaf, glowing(0xffc179, .88), 0, 1.33, 0);
  glow.scale.set(.48, .72, .47);
  const light = new THREE.PointLight(palette.lamp, 12.53, 7.2, 2);
  light.position.set(0, 1.57, 0);
  brazier.add(light);
  const embers = new THREE.InstancedMesh(kit.leaf, glowing(0xf8945b, .75), 25);
  embers.frustumCulled = false;
  embers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(embers);
  const particle = new THREE.Object3D();
  return (time) => {
    clock.value = time;
    glow.rotation.y = time * 1.41;
    glow.scale.y = .71 + Math.sin(time * 4.73) * .09;
    light.intensity = 12.4 + Math.sin(time * 5.13) * 1.35;
    for (let i = 0; i < embers.count; i++) {
      const t = ((time * (.17 + i % 4 * .014) + i / embers.count) % 1 + 1) % 1;
      path.getPoint((i + .5) / embers.count, point);
      const float = Math.sin(t * Math.PI) * .067;
      particle.position.set(point.x + Math.sin(time * 1.41 + i) * (.23 + t * .43), floor(point.x, point.z) + .11 + t * 2.2, point.z + t * .91);
      particle.scale.set(float, float * (1 + t), float * .73);
      particle.rotation.set(t * 2.03, i * .73, .29);
      particle.updateMatrix();
      embers.setMatrixAt(i, particle.matrix);
    }
    embers.instanceMatrix.needsUpdate = true;
  };
}

function thunderPlatform(root, kit, palette, floor) {
  const x = 6.03, z = -4.41;
  const perch = at(root, x, floor(x, z), z);
  const platform = mesh(perch, new THREE.CylinderGeometry(2.03, 2.17, .31, 8), kit.stone, 0, .133, 0);
  platform.castShadow = true;
  const nodes = [], stems = [];
  for (let i = 0; i < 6; i++) {
    const angle = i / 6 * tau + .18;
    const ax = Math.sin(angle) * 1.39, az = Math.cos(angle) * 1.39;
    stems.push([ax, .58, az, .21, .83, .21, .18 * Math.sin(angle), angle, .21 * Math.cos(angle)]);
    nodes.push([ax, 1.07, az, .14, .223, .14, -.19, angle, .29]);
  }
  batch(perch, kit.pillar, kit.gold, stems);
  batch(perch, kit.leaf, glowing(palette.lamp, .86), nodes);
  const circle = mesh(perch, new THREE.PlaneGeometry(3.45, 3.45), new THREE.MeshBasicMaterial({
    map: makeRuneRingTexture('#dfd9ff'), color: palette.vein, transparent: true, opacity: .85, depthWrite: false, toneMapped: false,
  }), 0, .316, 0);
  circle.rotation.x = -Math.PI / 2;
  const bolt = new THREE.Shape();
  bolt.moveTo(.10, 1);
  bolt.lineTo(-.30, .10);
  bolt.lineTo(.03, .16);
  bolt.lineTo(-.118, -.64);
  bolt.lineTo(.41, .23);
  bolt.lineTo(.08, .14);
  bolt.closePath();
  const crystal = mesh(perch, new THREE.ExtrudeGeometry(bolt, { depth: .11, bevelEnabled: false, steps: 1 }), glowing(0xc6caff, .86), 0, 1.83, .01);
  const orbit = mesh(perch, new THREE.TorusGeometry(1.08, .03, 5, 33), glowing(0xb0a8ff, .56), 0, 1.36, 0);
  orbit.rotation.x = Math.PI / 2;
  const random = randomFrom(291);
  const cloudTexture = makeCanvasTexture(128, 64, (ctx, w, h) => {
    for (let i = 0; i < 14; i++) {
      const x = w * (.22 + random() * .55), y = h * (.30 + random() * .38), radius = 10 + random() * 31;
      const mist = ctx.createRadialGradient(x, y, 0, x, y, radius);
      mist.addColorStop(0, i % 4 ? '#acbad974' : '#d8cdf15f');
      mist.addColorStop(1, '#acbad900');
      ctx.fillStyle = mist;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
  });
  const shadows = [-1, 1].map((side) => {
    const cloud = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTexture, transparent: true, opacity: .73, depthWrite: false }));
    cloud.position.set(side * 15.7, 1.48 + side * .82, -12.37 + side * 1.56);
    cloud.scale.set(18.8, 5.13, 1);
    root.add(cloud);
    return cloud;
  });
  return (time) => {
    const surge = Math.pow(Math.max(0, Math.sin(time * 1.10)), 10);
    crystal.position.y = 1.77 + Math.sin(time * 3.19) * .16;
    crystal.rotation.y = time * .77;
    crystal.material.opacity = .82 + surge * .18;
    orbit.rotation.y = time * .21;
    orbit.material.opacity = .49 + surge * .28;
    circle.rotation.z = time * -.17;
    shadows[0].position.z = -13.9 + Math.sin(time * .16) * 2.18;
    shadows[1].position.z = -11.48 + Math.sin(time * .13 + 1.2) * 1.85;
  };
}

export function createFactionRegion(scene, factionId) {
  if (!Object.hasOwn(factions, factionId)) throw new RangeError(`未知宗门：${factionId}`);
  const palette = factions[factionId];
  const thunder = factionId === 'leiyin';
  const root = new THREE.Group();
  root.name = palette.name;
  const groundHeight = (x, z) => {
    const terrace = thunder ? THREE.MathUtils.smoothstep(-z, -1, 12) * .86 : THREE.MathUtils.smoothstep(-z, 1, 14) * .47;
    const edge = Math.max(0, Math.abs(x) - 10.14);
    const slopes = thunder ? -Math.min(6.8, edge * edge * .36) : -Math.min(2.4, edge * .38);
    return terrace + Math.sin(x * .73 + z * .47) * .087 + Math.cos(z * .68 - x * .35) * .070 + slopes;
  };
  const kit = {
    box: new THREE.BoxGeometry(1, 1, 1), pillar: new THREE.CylinderGeometry(.53, .68, 1, 7), rock: rockShape(),
    cap: new THREE.ConeGeometry(1, 1, 4), leaf: new THREE.OctahedronGeometry(1, 0), tile: new THREE.BoxGeometry(1, 1, 1),
    stone: material(palette.slate, .91), gold: material(palette.gold, .61, .34), beam: material(palette.beam, .76),
    wall: material(thunder ? 0x272c40 : 0x422c37, .83),
    tileMat: new THREE.MeshStandardMaterial({ map: roofTileTexture(palette), roughness: .78, flatShading: true }),
  };
  buildTerrain(root, kit, palette, groundHeight, thunder);
  buildHall(root, kit, palette, groundHeight, palette.main, palette.hallSign, thunder);
  buildHall(root, kit, palette, groundHeight, palette.annex, palette.sideSign);
  const animate = [];
  const zones = {
    foyer: thunder ? '问雷阶' : '丹霞石径', hall: thunder ? '拜阁天座' : '赤焰内殿',
    annex: thunder ? '刻符台' : '凝丹殿', area: thunder ? '引雷天坛' : '真火流脉',
  };
  const people = [
    [...palette.join, thunder ? 0xc2bdde : 0xdfb197, thunder ? 0xae8dad : 0xe49a71],
    [...palette.pavilion, thunder ? 0xaaadcd : 0xd09180, thunder ? 0xb9a890 : 0xdcb583],
  ];
  const obstacles = [
    ...people.map(([x, z]) => ({ x, z, r: .41 })),
    { x: palette.annex.x, z: palette.annex.z, r: 1.97 },
    { x: palette.main.x - 2.10, z: palette.main.z + .66, r: 1.67 },
    { x: palette.main.x + 2.10, z: palette.main.z + .66, r: 1.67 },
    thunder ? { x: 6.03, z: -4.41, r: 1.73 } : { x: -5.91, z: -7.45, r: .95 },
    { x: -3.04, z: -6.85, r: .63 }, { x: 3.51, z: -6.87, r: .63 },
  ];
  for (const [x, z, robeColor, trimColor] of people) {
    const attendant = at(root, x, groundHeight(x, z), z);
    animate.push(createNpcFigure(attendant, 0, 0, { robeColor, trimColor, rotationY: .15, hasSword: thunder }));
  }
  const [px, pz] = palette.portal;
  animate.push(createTeleportArray(at(root, px, groundHeight(px, pz), pz), 0, 0, palette.lamp));
  animate.push(createLamps(root, kit, palette, groundHeight, [[-3.02, 6.2], [3.04, 6.2], [-3.24, -.33], [3.36, -.33]], thunder));
  for (const [x, z] of [[-3.04, -6.85], [3.51, -6.87]]) {
    animate.push(makeCrest(root, kit, palette, x, groundHeight(x, z), z, .87, thunder));
  }
  animate.push(thunder ? thunderPlatform(root, kit, palette, groundHeight) : valleyFire(root, kit, palette, groundHeight));
  scene.add(root);
  const reduce = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const interactions = [
    { id: 'faction-portal', x: px, z: pz, radius: 2.28, label: '开启山海大舆图 · 驭剑离开' },
    { id: 'faction-join', x: palette.join[0], z: palette.join[1], radius: 2.45, label: thunder ? '拜会雷音阁掌律 · 参悟符雷' : '拜会赤焰谷执炉 · 参悟丹火' },
    { id: 'faction-pavilion', x: palette.pavilion[0], z: palette.pavilion[1], radius: 2.48, label: thunder ? '开启刻符台 · 丹符与功法' : '开启凝丹殿 · 炼丹铸剑' },
  ];
  return {
    id: factionId,
    name: palette.name,
    root,
    fogColor: palette.fog,
    spawn: palette.spawn,
    bounds: { minX: -10.68, maxX: 10.68, minZ: -15.24, maxZ: 13.38 },
    obstacles,
    groundHeight,
    zoneAt(x, z) {
      if (z > 9.05) return `${palette.name} · 遁光台`;
      if (z < -7.95) return `${palette.name} · ${zones.hall}`;
      if (z < -1.55 && (thunder ? x < -4 : x > 4)) return `${palette.name} · ${zones.annex}`;
      if ((thunder ? x > 4.5 : x < -4.5)) return `${palette.name} · ${zones.area}`;
      return `${palette.name} · ${zones.foyer}`;
    },
    getInteractables: () => interactions,
    update(_dt, time) {
      const clock = reduce?.matches ? 0 : time;
      for (const update of animate) update(clock);
    },
    dispose() { disposeHierarchy(root); },
  };
}
