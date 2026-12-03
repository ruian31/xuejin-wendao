import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createNorthPass, northGroundHeight } from './north-pass.js';
import { createTidePass, tideGroundHeight } from './tide-pass.js';

const TAU = Math.PI * 2;
const Y_AXIS = new THREE.Vector3(0, 1, 0);

function createRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function groundHeight(x, z) {
  const rise = THREE.MathUtils.smoothstep(Math.abs(x), 3, 15);
  const base = -.16 + Math.sin(z * .72 + x * .34) * .045 + Math.sin(x * .83 - z * .48) * .042
    + rise * (.45 + .24 * Math.sin(z * .37 + x * .29) + .2 * Math.cos(x * .73 + z * .23));
  return tideGroundHeight(x, z, northGroundHeight(x, z, base));
}

function textureFromCanvas(size, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  draw(canvas.getContext('2d'), size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createGround() {
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .91 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 terrainPosition;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n terrainPosition = position;',
    );
    shader.fragmentShader = `
      varying vec3 terrainPosition;
      float snowHash(vec2 p) {
        p = fract(p * vec2(.1031, .1099));
        p += dot(p, p.yx + 17.77);
        return fract((p.x + p.y) * p.x);
      }
      float snowNoise(vec2 p) {
        vec2 i=floor(p), f=fract(p);
        vec2 u=f*f*(3.0-2.0*f);
        return mix(mix(snowHash(i),snowHash(i+vec2(1,0)),u.x),mix(snowHash(i+vec2(0,1)),snowHash(i+vec2(1,1)),u.x),u.y);
      }
      vec2 stones(vec2 p) {
        vec2 cell = floor(p), f = fract(p);
        float nearPoint = 9.0, nextPoint = 9.0, stoneTint = .5;
        for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) {
          vec2 q = vec2(float(i),float(j));
          vec2 hash = vec2(snowHash(cell+q), snowHash(cell+q+21.3));
          vec2 d = q + .15 + hash*.7 - f;
          float v = dot(d,d);
          if(v < nearPoint) { nextPoint = nearPoint; nearPoint = v; stoneTint = hash.y; }
          else nextPoint = min(nextPoint,v);
        }
        return vec2(sqrt(nextPoint)-sqrt(nearPoint), stoneTint);
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec2 p = terrainPosition.xz;
      float drift = snowNoise(p*.37) * .56 + snowNoise(p*.84) * .28 + snowNoise(p*3.2) * .16;
      float powder = snowNoise(p*8.0) * .68 + snowNoise(p*26.0) * .32;
      float grit = snowHash(floor(p*43.0));
      vec2 gravel = stones(p*vec2(1.24,1.12)+vec2(snowNoise(p*2.0),snowNoise(p*1.9+32.0))*.13);
      float seams = smoothstep(.015,.073,gravel.x);
      float lane = exp(-pow(abs(p.x + sin(p.y*.24)*1.08)*.258, 2.0));
      float ritual = max(1.0-smoothstep(3.6,5.5,length(p-vec2(0,-3.0))),1.0-smoothstep(3.9,6.6,length(p-vec2(0,-18.0))));
      float exposed = smoothstep(.43,.70,drift*.71 + max(lane*.94,ritual)*.32 + powder*.08);
      vec3 ice = mix(vec3(.058,.096,.153),vec3(.29,.41,.54),drift*.74+powder*.26);
      vec3 coldStone = mix(vec3(.045,.070,.112),vec3(.24,.29,.35),gravel.y*.53+powder*.38);
      coldStone *= .53 + seams*.47;
      float wind = snowNoise(vec2(p.x*.68 + p.y*.34,p.y*2.9))*.35;
      vec3 newFall = mix(vec3(.21,.31,.44),vec3(.63,.75,.84),smoothstep(.26,.75,drift+wind*.27));
      vec3 surface = mix(mix(ice,newFall,smoothstep(.43,.71,drift+.1)),coldStone,exposed);
      float bank = smoothstep(5.0,14.0,abs(p.x));
      surface *= mix(.95,.61,bank);
      surface *= .92+grit*.13;
      float north = smoothstep(24.0,35.0,-p.y);
      float ash = snowNoise(p*.21)*.37 + snowNoise(p*.68)*.19 + wind*.22;
      surface = mix(surface,mix(surface*vec3(.84,.91,1.04),vec3(.22,.29,.42),ash),north*.81);
      float frostLine = abs(abs(p.y+41.0 - sin(p.x*.19)*.58 - sin(p.x*.41)*.13)-2.57);
      float shore = (1.0 - smoothstep(.15,.72,frostLine)) * smoothstep(2.77,4.1,abs(p.x));
      surface += vec3(.045,.084,.11)*shore;
      float tidal = smoothstep(62.2,71.3,-p.y);
      float salt = smoothstep(.48,.77,drift*.62 + powder*.38);
      float wash = snowNoise(p*vec2(.26,.48))*.51 + snowNoise(p*.89)*.33 + powder*.16;
      vec3 land = mix(vec3(.080,.151,.179),vec3(.29,.43,.45),wash*.78 + salt*.18);
      vec3 carved = mix(land*.65,land*1.35,seams*.68+powder*.22);
      float fracture = smoothstep(.38,.74,drift*.62+lane*.27+powder*.15);
      surface = mix(surface,mix(land,carved,fracture)*(.96+grit*.16),tidal*.93);
      diffuseColor.rgb *= surface;
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      roughnessFactor = mix(.72,.99,clamp(powder*.67+drift*.3,0.0,1.0));
    `);
  };
  material.customProgramCacheKey = () => 'xuejin-drift-and-bedrock';
  const ground = new THREE.Group();
  ground.name = '无遮挡时可见的冻土与石径';
  const rows = 7;
  const columns = 4;
  const depth = 176 / rows;
  const width = 116 / columns;
  const tangent = new THREE.Vector3();
  const delta = .31;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const geometry = new THREE.PlaneGeometry(width, depth, 140 / columns, 196 / rows);
      geometry.rotateX(-Math.PI / 2);
      geometry.translate(-58 + width * (column + .5), 0, -132 + depth * (row + .5));
      const { position, normal } = geometry.attributes;
      for (let vertex = 0; vertex < position.count; vertex++) {
        const x = position.getX(vertex);
        const z = position.getZ(vertex);
        position.setY(vertex, groundHeight(x, z));
        tangent.set(groundHeight(x - delta, z) - groundHeight(x + delta, z), delta * 2,
          groundHeight(x, z - delta) - groundHeight(x, z + delta)).normalize();
        normal.setXYZ(vertex, tangent.x, tangent.y, tangent.z);
      }
      const tile = new THREE.Mesh(geometry, material);
      tile.receiveShadow = true;
      ground.add(tile);
    }
  }
  return ground;
}

function coloredShell(geometry, palette, random, snowLine = null) {
  if (geometry.index) geometry = geometry.toNonIndexed();
  const position = geometry.attributes.position;
  const normal = geometry.attributes.normal;
  const colors = new Float32Array(position.count * 3);
  const stone = new THREE.Color();
  const tint = new THREE.Color();
  for (let i = 0; i < position.count; i += 3) {
    const face = random();
    for (let corner = 0; corner < 3; corner++) {
      const k = i + corner;
      const snowFactor = snowLine === null ? 0 : THREE.MathUtils.smoothstep(normal.getY(k) + random() * .20, snowLine, snowLine + .29);
      stone.copy(palette[0]).lerp(palette[1], face * .75 + random() * .25);
      if (snowFactor > 0) stone.lerp(tint.copy(palette[2]).multiplyScalar(.78 + face * .35), snowFactor);
      colors[k * 3] = stone.r;
      colors[k * 3 + 1] = stone.g;
      colors[k * 3 + 2] = stone.b;
    }
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

function makeRock(random, palette, snowLine) {
  const points = [];
  const sides = 12;
  const rings = [[-.36, .68], [-.14, 1], [.13, .86], [.40, .72], [.65, .43]];
  const angleOffset = random() * TAU;
  const perimeter = Array.from({ length: sides }, () => .72 + random() * .46);
  const leanX = (random() - .5) * .6;
  const leanZ = (random() - .5) * .57;
  for (let level = 0; level < rings.length; level++) {
    const [height, radius] = rings[level];
    for (let index = 0; index < sides; index++) {
      const angle = angleOffset + index * TAU / sides + (random() - .5) * .31;
      const r = radius * perimeter[index] * (.78 + random() * .39);
      points.push(new THREE.Vector3(Math.cos(angle) * r + leanX * level * .3, height + (random() - .5) * .32, Math.sin(angle) * r + leanZ * level * .3));
    }
  }
  const positions = [];
  const tri = (a, b, c) => positions.push(...a, ...b, ...c);
  for (let level = 0; level < rings.length - 1; level++) {
    for (let index = 0; index < sides; index++) {
      const next = (index + 1) % sides;
      const a = points[level * sides + index];
      const b = points[level * sides + next];
      const c = points[(level + 1) * sides + index];
      const d = points[(level + 1) * sides + next];
      tri(a, c, b);
      tri(b, c, d);
    }
  }
  const top = new THREE.Vector3(leanX, .64 + random() * .19, leanZ);
  const shoulder = (rings.length - 1) * sides;
  for (let i = 0; i < sides; i++) tri(points[shoulder + i], top, points[shoulder + (i + 1) % sides]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return coloredShell(geometry, palette, random, snowLine);
}

function createBatches(root) {
  const batches = new Map();
  const object = new THREE.Object3D();
  function queue(geometry, material, position, size, rotation, color = null, castShadow = false) {
    let rows = batches.get(geometry);
    if (!rows) {
      rows = { material, transforms: [], colors: [], castShadow };
      batches.set(geometry, rows);
    }
    object.position.set(...position);
    object.scale.set(...size);
    object.rotation.set(...rotation);
    object.updateMatrix();
    rows.transforms.push(object.matrix.clone());
    rows.colors.push(color);
  }
  function flush() {
    for (const [geometry, rows] of batches) {
      const mesh = new THREE.InstancedMesh(geometry, rows.material, rows.transforms.length);
      for (let i = 0; i < rows.transforms.length; i++) {
        mesh.setMatrixAt(i, rows.transforms[i]);
        if (rows.colors[i]) mesh.setColorAt(i, rows.colors[i]);
      }
      mesh.castShadow = rows.castShadow;
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      root.add(mesh);
    }
    batches.clear();
  }
  return { queue, flush };
}

function createSnowPine(random, barkPalette, branchesPalette) {
  const branches = [];
  const position = [];
  const color = [];
  const wood = (a, b, startWidth, endWidth) => {
    const axis = new THREE.Vector3().subVectors(b, a);
    const segment = new THREE.CylinderGeometry(endWidth, startWidth, axis.length(), 6, 1, false);
    segment.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y_AXIS, axis.normalize()));
    segment.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    branches.push(coloredShell(segment, barkPalette, random, .67));
  };
  const brush = (heel, angle, length, width, lift) => {
    const tip = heel.clone().add(new THREE.Vector3(Math.cos(angle) * length, lift, Math.sin(angle) * length));
    const ridge = heel.clone().lerp(tip, .39).add(new THREE.Vector3(0, width * .48, 0));
    const seam = heel.clone().lerp(tip, .53).add(new THREE.Vector3(0, -width * .09, 0));
    const right = seam.clone().add(new THREE.Vector3(-Math.sin(angle) * width, 0, Math.cos(angle) * width));
    const left = seam.clone().add(new THREE.Vector3(Math.sin(angle) * width * .88, -.02, -Math.cos(angle) * width * .88));
    const shaded = branchesPalette[0].clone().lerp(branchesPalette[1], random() * .62);
    const frosted = branchesPalette[1].clone().lerp(branchesPalette[2], random() * .38 + .56);
    const edge = branchesPalette[0].clone().lerp(branchesPalette[2], random() * .49 + .16);
    const triangle = (a, b, c, ca, cb, cc) => {
      position.push(...a, ...b, ...c);
      color.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cc.r, cc.g, cc.b);
    };
    triangle(heel, ridge, left, shaded, frosted, edge);
    triangle(left, ridge, tip, edge, frosted, edge);
    triangle(heel, right, ridge, shaded, edge, frosted);
    triangle(right, tip, ridge, edge, edge, frosted);
    triangle(heel, tip, left, shaded, edge, shaded);
    triangle(heel, right, tip, shaded, shaded, edge);
  };
  const spine = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(-.19, 1.52, .08), new THREE.Vector3(.12, 3.28, -.14), new THREE.Vector3(.26, 4.9, -.28), new THREE.Vector3(.25, 5.64, -.3)];
  for (let i = 0; i < spine.length - 1; i++) wood(spine[i], spine[i + 1], .2 - i * .042, .155 - i * .042);
  for (let i = 0; i < 6; i++) {
    const y = 1.04 + i * .71;
    const width = (1.78 - i * .228) * (.85 + random() * .28);
    const trunk = new THREE.Vector3(y > 2.8 ? .13 : -.12, y, -y * .047);
    const tierAngle = random() * TAU;
    const count = i < 3 ? 6 : 5;
    for (let j = 0; j < count; j++) {
      const angle = tierAngle + j * TAU / count + (random() - .5) * .31;
      const length = width * (.7 + random() * .46);
      const fork = trunk.clone().add(new THREE.Vector3(Math.cos(angle) * length * .52, -.19, Math.sin(angle) * length * .52));
      const tip = trunk.clone().add(new THREE.Vector3(Math.cos(angle) * length, -.08 + random() * .28, Math.sin(angle) * length));
      wood(trunk, fork, .053 - i * .005, .024 - i * .002);
      wood(fork, tip, .024 - i * .002, .006);
      brush(trunk.clone().lerp(fork, .35), angle, length * .91, length * .275, -.02 + random() * .32);
      brush(fork, angle - .6, length * .64, length * .16, -.12);
      brush(fork, angle + .65, length * .62, length * .16, -.12);
    }
  }
  for (let i = 0; i < 4; i++) brush(spine[4].clone().add(new THREE.Vector3(0, -.22, 0)), i * TAU / 4, .37, .15, -.35);
  const leaves = new THREE.BufferGeometry();
  leaves.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  leaves.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  leaves.computeVertexNormals();
  return { branches: mergeGeometries(branches.map((part) => { part.deleteAttribute('uv'); return part; })), leaves };
}

function makeIce(random) {
  const shape = new THREE.CylinderGeometry(0, 1, 1.9, 5, 1, false).toNonIndexed();
  const p = shape.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setXYZ(i, p.getX(i) * .48 + y * .17, y + .7, p.getZ(i) * .46 + .3 * y);
  }
  shape.computeVertexNormals();
  return coloredShell(shape, [0x193e54, 0x71b9db, 0xc2effa].map((h) => new THREE.Color(h)), random, .4);
}

function addRitual(root, x, z, radius, color, opacity, variant = 'shrine') {
  const ink = textureFromCanvas(1024, (ctx, size) => {
    const mid = size / 2;
    ctx.translate(mid, mid);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#ffffff';
    ctx.fillStyle = '#ffffff';
    const circle = (r, width, alpha) => {
      ctx.globalAlpha = alpha;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.stroke();
    };
    const polygon = (n, radius, rotation, width, opacity) => {
      ctx.globalAlpha = opacity;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const a = rotation + i * TAU / n;
        if (i === 0) ctx.moveTo(Math.cos(a) * radius, Math.sin(a) * radius);
        else ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
      }
      ctx.closePath();
      ctx.stroke();
    };
    const rune = (i) => {
      const y = -388;
      ctx.lineWidth = 4;
      ctx.globalAlpha = .59 + ((i * 7) % 9) / 31;
      ctx.beginPath();
      for (let row = 0; row < 3; row++) {
        if ((i >> row) & 1) {
          ctx.moveTo(-23, y + row * 13); ctx.lineTo(-5, y + row * 13);
          ctx.moveTo(5, y + row * 13); ctx.lineTo(23, y + row * 13);
        } else {
          ctx.moveTo(-23, y + row * 13); ctx.lineTo(23, y + row * 13);
        }
      }
      ctx.stroke();
    };
    circle(451, 2, .43);
    circle(428, 7, .86);
    circle(418, 2, .43);
    circle(335, 6, .80);
    circle(325, 2, .43);
    circle(259, 2, .20);
    circle(143, 2, .39);
    polygon(4, 330, Math.PI / 4, 4, .48);
    polygon(4, 330, 0, 5, .55);
    polygon(8, 292, Math.PI / 8, 2, .38);
    polygon(4, 129, Math.PI / 4, 4, .74);
    for (let i = 0; i < 64; i++) {
      ctx.save();
      ctx.rotate(i * TAU / 64);
      ctx.globalAlpha = i % 8 === 0 ? .95 : .39;
      ctx.lineWidth = i % 8 === 0 ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(0, -430);
      ctx.lineTo(0, i % 8 === 0 ? -475 : -440);
      ctx.stroke();
      if (i % 8 === 0) {
        rune(i / 8);
        polygon(4, 15, Math.PI / 4, 2, .8);
        ctx.globalAlpha = .72;
        ctx.beginPath();
        ctx.arc(0, -315, 7, 0, TAU);
        ctx.fill();
      }
      if (i % 8 === 4) {
        ctx.globalAlpha = .60;
        ctx.fillRect(-3, -376, 6, 6);
      }
      ctx.restore();
    }
    if (variant === 'arena') {
      polygon(3, 242, 0, 3, .42);
      polygon(3, 242, Math.PI, 3, .42);
    }
  });
  const size = radius * 2;
  const mat = new THREE.MeshBasicMaterial({ color, map: ink, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 });
  const disk = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  disk.rotation.x = -Math.PI / 2;
  disk.position.set(x, .025, z);
  disk.renderOrder = 1;
  root.add(disk);
  return disk;
}

function shadowAndGlowMap() {
  return textureFromCanvas(128, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(.2, 'rgba(255,255,255,.81)');
    g.addColorStop(.48, 'rgba(255,255,255,.29)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });
}

function groundGlow(root, texture, x, z, radius, color, opacity, dark = false) {
  const material = new THREE.MeshBasicMaterial({ map: texture, color, transparent: true, opacity, depthWrite: false, toneMapped: false, blending: dark ? THREE.NormalBlending : THREE.AdditiveBlending });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), material);
  glow.position.set(x, -.039, z);
  glow.rotation.x = -Math.PI / 2;
  glow.renderOrder = dark ? -1 : 0;
  root.add(glow);
  return glow;
}

function spiritGlow(root, texture, x, y, z, size, color, opacity) {
  const material = new THREE.SpriteMaterial({ map: texture, color, transparent: true, opacity, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(size, size, 1);
  sprite.position.set(x, y, z);
  root.add(sprite);
  return sprite;
}

function makeSnow(root, random) {
  const count = 1860;
  const positions = new Float32Array(count * 3);
  const styles = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions.set([(random() - .5) * 54, random() * 20, (random() - .5) * 95 - 21], i * 3);
    styles.set([random(), random(), random()], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('style', new THREE.BufferAttribute(styles, 3));
  const time = { value: 0 };
  const weight = { value: 1 };
  const material = new THREE.ShaderMaterial({
    uniforms: { time, weight, pixelRatio: { value: Math.min(window.devicePixelRatio ?? 1, 1.6) } },
    vertexShader: `
      attribute vec3 style;
      uniform float time;
      uniform float pixelRatio;
      uniform float weight;
      varying float alpha;
      varying float streak;
      void main() {
        vec3 flake = position;
        flake.y = mod(flake.y - time * (.28+style.y*.89), 20.0);
        flake.x = mod(flake.x + 29.0 + time*(.45+style.y*.62) + sin(time*.78+style.z*35.0)*1.05, 58.0)-29.0;
        flake.z += cos(time*.38+style.x*36.0)*1.64;
        float near = smoothstep(4.0, 15.0, flake.y);
        alpha = (.16+style.z*.51)*smoothstep(0.0,1.8,flake.y)*(1.0-smoothstep(18.5,20.0,flake.y))*weight;
        streak = near;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(flake,1.0);
        gl_PointSize = pixelRatio*(1.04+pow(style.x,3.1)*(2.7+near*4.6));
      }
    `,
    fragmentShader: `
      varying float alpha;
      varying float streak;
      void main() {
        vec2 p = gl_PointCoord - .5;
        float r = length(vec2((p.x+p.y*.37*streak)*mix(1.0,1.8,streak),p.y));
        float profile = (1.0-smoothstep(.06,.48,r)) * alpha;
        if (profile<.008) discard;
        gl_FragColor = vec4(.71,.86,1.0,profile);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const snow = new THREE.Points(geometry, material);
  snow.name = '风雪层';
  snow.frustumCulled = false;
  snow.renderOrder = 4;
  root.add(snow);
  return { time, weight };
}

function createLowMist(root, random) {
  const image = textureFromCanvas(256, (ctx, s) => {
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 72; i++) {
      const angle = random() * TAU;
      const distance = Math.sqrt(random()) * s * .32;
      const u = s / 2 + Math.cos(angle) * distance;
      const v = s / 2 + Math.sin(angle) * distance;
      const radius = (1 - distance / s) * (9 + random() * 32);
      const puff = ctx.createRadialGradient(u, v, 0, u, v, radius);
      puff.addColorStop(0, `rgba(255,255,255,${.096 + random() * .19})`);
      puff.addColorStop(.42, 'rgba(255,255,255,.10)');
      puff.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = puff;
      ctx.fillRect(0, 0, s, s);
    }
  });
  const bands = [];
  const geometry = new THREE.PlaneGeometry(1, 1);
  for (const [x, z, width, length, opacity] of [
    [-12, 8, 24, 7, .36], [8, 2, 19, 4, .35], [4, -7.9, 17, 3.8, .31],
    [-8, -12, 24, 3.7, .29], [9, -17, 26, 6, .36], [-14, -24, 26, 8, .36],
    [2, -34, 33, 9, .4], [-18, -40, 30, 13, .49], [20, -42, 28, 10, .48],
    [0, 14, 24, 4.2, .29], [-10, -2, 24, 2.6, .24], [15, 10, 22, 7, .26],
  ]) {
    const material = new THREE.MeshBasicMaterial({ map: image, color: 0x7dabcf, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
    const band = new THREE.Mesh(geometry, material);
    band.rotation.set(-Math.PI / 2, 0, .24);
    band.scale.set(width, length, 1);
    const y = -.02 + random() * .42;
    band.position.set(x, y, z);
    band.renderOrder = 2;
    root.add(band);
    bands.push({ band, x, z, y, phase: random() * TAU, opacity });
  }
  return bands;
}

function sculptStoneMaterial() {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 rockPosition;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n rockPosition = position;');
    shader.fragmentShader = `
      varying vec3 rockPosition;
      float stratumHash(vec3 p) {
        p = fract(p*.1527);
        p += dot(p, p.zyx+20.17);
        return fract((p.x+p.y)*p.z);
      }
      float stratumNoise(vec3 p) {
        vec3 i=floor(p), f=fract(p);
        f=f*f*(3.0-2.0*f);
        float a=mix(stratumHash(i),stratumHash(i+vec3(1,0,0)),f.x);
        float b=mix(stratumHash(i+vec3(0,1,0)),stratumHash(i+vec3(1,1,0)),f.x);
        float c=mix(stratumHash(i+vec3(0,0,1)),stratumHash(i+vec3(1,0,1)),f.x);
        float d=mix(stratumHash(i+vec3(0,1,1)),stratumHash(i+vec3(1,1,1)),f.x);
        return mix(mix(a,b,f.y),mix(c,d,f.y),f.z);
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 pRock = rockPosition;
      float erosion=stratumNoise(pRock*vec3(6.0,13.0,6.0));
      float bore=stratumNoise(pRock*14.0);
      float strata=abs(fract(pRock.y*7.4+pRock.x*.72+pRock.z*.61+erosion*.42)-.5);
      float layers=smoothstep(.017,.076,strata);
      float pebbles=stratumHash(floor(pRock*128.0));
      float chipped = smoothstep(.36,.61,stratumNoise(pRock*vec3(13.0,22.0,13.0))* .62 + erosion*.38);
      float fault = 1.0 - smoothstep(.014,.058,abs(fract(pRock.z*1.8+pRock.y + stratumNoise(pRock*9.0)*.43)-.50));
      diffuseColor.rgb *= (.58+erosion*.23+bore*.26+layers*.18+pebbles*.14) * (.73+chipped*.39) * (1.0-fault*.17);
    `);
  };
  material.customProgramCacheKey = () => 'xuejin-slate-veins';
  return material;
}

function addStone(root, geometry, material, x, y, z, size, rotation = [0, 0, 0], shadow = true) {
  const stone = new THREE.Mesh(geometry, material);
  stone.position.set(x, y, z);
  stone.scale.set(...size);
  stone.rotation.set(...rotation);
  stone.castShadow = shadow;
  stone.receiveShadow = true;
  root.add(stone);
  return stone;
}

function makeCrystal(segments = 6) {
  const rings = [[-.78, 0], [-.30, .58], [.28, 1], [1.02, 0]];
  const path = rings.map(([y, r]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(path, segments);
}

function makeBrazier(root, glowTexture, x, z, color, scale = 1) {
  const brazier = new THREE.Group();
  brazier.position.set(x, groundHeight(x, z), z);
  brazier.scale.setScalar(scale);
  root.add(brazier);
  const rough = new THREE.MeshStandardMaterial({ color: 0x20283a, roughness: .81 });
  const copper = new THREE.MeshStandardMaterial({ color: 0x5e4b41, roughness: .73, metalness: .25 });
  const basin = [new THREE.Vector2(.04, 0), new THREE.Vector2(.33, 0), new THREE.Vector2(.35, .12),
    new THREE.Vector2(.2, .20), new THREE.Vector2(.11, .57), new THREE.Vector2(.53, .73), new THREE.Vector2(.63, .95),
    new THREE.Vector2(.69, .98), new THREE.Vector2(.62, 1.08), new THREE.Vector2(.56, 1.08), new THREE.Vector2(.34, .78), new THREE.Vector2(.05, .71)];
  addStone(brazier, new THREE.LatheGeometry(basin, 8), rough, 0, 0, 0, [1, 1, 1]);
  for (const [radius, y, size] of [[.61, .98, .057], [.32, .075, .047], [.42, .75, .03]]) {
    addStone(brazier, new THREE.TorusGeometry(radius, size, 5, 8), copper, 0, y, 0, [1, 1, 1], [Math.PI / 2, 0, Math.PI / 8]);
  }
  const coreMaterial = new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const core = addStone(brazier, new THREE.IcosahedronGeometry(.18, 0), coreMaterial, 0, 1.1, 0, [1, 1.8, 1], [0, 0, 0], false);
  const glow = spiritGlow(brazier, glowTexture, 0, 1.25, 0, 2, color, .48);
  const outerGlow = spiritGlow(brazier, glowTexture, 0, 1.22, 0, 3.3, color, .19);
  groundGlow(root, glowTexture, x, z, 2.4 * scale, color, .17);
  return { core, glow, outerGlow };
}

function makeBeamMesh(root, x, z, color) {
  const geometry = new THREE.PlaneGeometry(3, 7.6);
  const material = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, intensity: { value: .17 }, tint: { value: new THREE.Color(color) } },
    vertexShader: 'varying vec2 p; void main() {p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: `
      uniform float time;
      uniform float intensity;
      uniform vec3 tint;
      varying vec2 p;
      void main() {
        float base = exp(-pow((p.x-.5)*(12.0+p.y*8.0),2.0));
        float broad = exp(-pow((p.x-.5)*7.0,2.0))*.24;
        float column = smoothstep(0.0,.12,p.y)*(1.0-smoothstep(.36,1.0,p.y));
        float ripple = .84+.16*sin(time*4.0-p.y*16.0);
        gl_FragColor=vec4(tint, (base+broad)*column*ripple*intensity);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const beam = new THREE.Group();
  beam.position.set(x, 3.61, z);
  for (let i = 0; i < 3; i++) {
    const sheet = new THREE.Mesh(geometry, material);
    sheet.rotation.y = i * Math.PI / 3;
    sheet.renderOrder = 3;
    beam.add(sheet);
  }
  root.add(beam);
  return material.uniforms;
}

function makeRoof(z, n, width, y, depth, tileColor, edgeColor, root) {
  const vertices = [];
  const tints = [];
  const random = createRandom(n * 73371);
  const tiles = new THREE.Color(tileColor);
  const lip = new THREE.Color(edgeColor);
  const apex = .72;
  for (const direction of [-1, 1]) {
    const rows = 6;
    for (let col = 0; col < n; col++) {
      const u0 = col / n * 2 - 1;
      const u1 = (col + 1) / n * 2 - 1;
      for (let row = 0; row < rows; row++) {
        const v0 = row / rows;
        const v1 = (row + 1) / rows;
        const lift = (u, v) => y + apex * Math.pow(1 - v, 2) + Math.pow(Math.abs(u), 5) * v * .58;
        const point = (u, v, ridge) => [u * width / 2, lift(u, v) + ridge, z + direction * v * depth / 2];
        const mid0 = point((u0 + u1) / 2, v0, .046);
        const mid1 = point((u0 + u1) / 2, v1, .046);
        const a = point(u0, v0, 0);
        const b = point(u1, v0, 0);
        const c = point(u0, v1, 0);
        const d = point(u1, v1, 0);
        const tone = tiles.clone().lerp(lip, random() * .26 + (row > 4 ? .24 : 0));
        const raised = tone.clone().lerp(lip, .20);
        const add = (v, tint) => { vertices.push(...v); tints.push(tint.r, tint.g, tint.b); };
        for (const [first, firstColor, second, secondColor, third, thirdColor] of [[a, tone, mid0, raised, c, tone], [c, tone, mid0, raised, mid1, raised], [mid0, raised, b, tone, mid1, raised], [mid1, raised, b, tone, d, tone]]) {
          add(first, firstColor);
          if (direction < 0) { add(second, secondColor); add(third, thirdColor); }
          else { add(third, thirdColor); add(second, secondColor); }
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(tints, 3));
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .8 });
  const roof = new THREE.Mesh(geometry, material);
  roof.castShadow = true;
  roof.receiveShadow = true;
  root.add(roof);
}

function makeMonumentGate(root, glowTexture, z) {
  const wood = new THREE.MeshStandardMaterial({ color: 0x46373a, roughness: .92 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x172633, roughness: .86 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x8e7050, roughness: .84, metalness: .17 });
  const beamGeometry = new THREE.BoxGeometry(1, 1, 1);
  const plinth = new THREE.CylinderGeometry(.54, .72, .36, 8);
  for (const side of [-1, 1]) {
    addStone(root, plinth, iron, side * 2.53, .19, z, [1, 1, 1]);
    addStone(root, beamGeometry, wood, side * 2.53, 2.35, z, [.53, 4.34, .54], [0, -.04 * side, -.073 * side]);
    addStone(root, beamGeometry, iron, side * 2.37, 1.17, z, [.57, .24, .59]);
    addStone(root, beamGeometry, iron, side * 2.53, 3.41, z, [.57, .20, .61]);
    addStone(root, beamGeometry, trim, side * 2.66, 3.97, z, [.61, .12, .61]);
    addStone(root, beamGeometry, wood, side * 1.64, 3.84, z, [.18, 1.38, .28], [0, 0, side * .68]);
    addStone(root, beamGeometry, iron, side * 1.4, 4.35, z, [.28, .57, .38]);
    spiritGlow(root, glowTexture, side * 2.55, 2.54, z + .52, 1.78, 0xe08a4c, .31);
    addStone(root, beamGeometry, new THREE.MeshBasicMaterial({ color: 0xd89152 }), side * 2.58, 2.6, z + .37, [.19, .31, .16], [0,.19,0], false);
  }
  addStone(root, beamGeometry, wood, 0, 4.28, z, [6.7, .29, .72]);
  addStone(root, beamGeometry, iron, 0, 4.52, z, [6.3, .20, .65]);
  addStone(root, beamGeometry, wood, 0, 4.84, z, [6.9, .25, .64]);
  makeRoof(z, 31, 8.5, 4.85, 2.42, 0x263546, 0x7896a9, root);
  makeRoof(z, 22, 5.8, 5.5, 1.25, 0x2b3645, 0x7793ae, root);
  addStone(root, beamGeometry, iron, 0, 4.16, z + .42, [1.16, .52, .12]);
  addStone(root, beamGeometry, trim, 0, 4.16, z + .49, [1.03, .36, .06]);
  const plaqueTexture = textureFromCanvas(256, (ctx, size) => {
    ctx.fillStyle = '#242334';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#bba281';
    ctx.lineWidth = 6;
    ctx.strokeRect(9, 18, size - 18, size - 36);
    ctx.font = 'bold 71px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#dcc69c';
    ctx.fillText('守山门', size / 2, size / 2);
  });
  const plaqueMaterial = new THREE.MeshBasicMaterial({ map: plaqueTexture });
  addStone(root, new THREE.PlaneGeometry(1.02, .34), plaqueMaterial, 0, 4.16, z + .53, [1, 1, 1], [0, 0, 0], false);
  const doors = [];
  const hinge = new THREE.MeshStandardMaterial({ color: 0x653f32, metalness: .22, roughness: .81 });
  const bolt = new THREE.SphereGeometry(.047,6,4);
  for (const s of [-1,1]) {
    const leaf = new THREE.Group();
    leaf.position.set(s * 2.16, .013, z - .06);
    root.add(leaf);
    for (let plank = 0; plank < 8; plank++) {
      const u = -s * (.125 + plank * .252);
      addStone(leaf, beamGeometry, plank % 3 === 0 ? wood : iron, u, 1.907, 0, [.243, 3.73, .19]);
    }
    for (const y of [.47, 1.83, 3.21]) {
      addStone(leaf, beamGeometry, wood, -s*1.005, y, .107, [2.12,.18,.119]);
      for (let i=0;i<3;i++) addStone(leaf, bolt, hinge, -s*(.23+i*.76),y,.202,[1,1,1],[0,0,0],false);
    }
    addStone(leaf, new THREE.TorusGeometry(.109,.022,6,16), trim, -s*1.74, 1.62, .217, [1,1,.58]);
    const parts = new Map();
    for (const piece of leaf.children) {
      if (!parts.has(piece.material)) parts.set(piece.material, []);
      parts.get(piece.material).push(piece);
    }
    leaf.clear();
    for (const [material, pieces] of parts) {
      const baked = pieces.map((piece) => {
        piece.updateMatrix();
        const geometry = piece.geometry.index ? piece.geometry.toNonIndexed() : piece.geometry.clone();
        return geometry.applyMatrix4(piece.matrix);
      });
      const mesh = new THREE.Mesh(mergeGeometries(baked), material);
      baked.forEach((geometry) => geometry.dispose());
      mesh.castShadow = pieces.some((piece) => piece.castShadow);
      mesh.receiveShadow = true;
      leaf.add(mesh);
    }
    doors.push({ leaf, sign: -s });
  }
  return { doors, glow: groundGlow(root, glowTexture, 0, z + .2, 4.2, 0xd69252, .04) };
}

function addRubbleAndPines(root, batch, obstacles, random, stoneGeometries, stoneMaterial, pineSets, foliageMaterial, iceGeometry, iceMaterial) {
  const stoneSeeds = [
    [-10.3, 11.2, 3.0, 3.0, 2.5], [-8.0, 10.7, 2.1, 2.4, 2.0], [-12.9, 11.5, 4.4, 6.6, 4.9],
    [-12.0, 4.0, 3.3, 4.6, 3.4], [-10.6, 3.2, 2.7, 2.7, 2.9], [-9.2, 4.7, 1.8, 1.9, 1.7],
    [-7.0, 1.6, 2.42, 2.75, 2.5], [-8.7, -3.9, 3.5, 4.0, 3.4], [-9.5, -7, 3.1, 3.9, 3.3],
    [-9.1, -11.7, 3.9, 4.8, 4.1], [-8.2, -15, 2.8, 3.1, 3.2], [-9.4, -22.4, 3.1, 5.3, 4.4],
    [-12.1, -26, 4.7, 5.7, 5.1], [-13.8, -33, 4.5, 4.9, 5.2], [-12.8, -37.7, 3.3, 4.7, 3.6],
    [9.6, 12.2, 3.2, 2.6, 3.1], [12.3, 9.8, 4.8, 5.2, 4.9], [10, 6.4, 2.8, 3.7, 3.2],
    [12.6, 1.7, 3.7, 6.5, 3.9], [9.6, -.4, 2.6, 3.1, 2.4], [8.9, -4.7, 2.53, 2.65, 3.0],
    [10.4, -10.1, 2.8, 3.2, 4.1], [11.2, -16.7, 3.5, 4.9, 4.2], [8.4, -20.3, 2.9, 3.0, 2.9],
    [9.8, -24.8, 3.7, 5.7, 4.3], [11.5, -29.3, 4.3, 5.0, 5.1], [17.2, -37.8, 5.5, 5.0, 5.8],
    [-20, 2, 7.8, 7.7, 6.5], [-20, -11, 7.2, 9.6, 6.8], [-20, -24, 7.9, 10.8, 7.4],
    [19, -3, 7.8, 8.7, 7.5], [21, -18, 8.7, 9.5, 7.7], [21, -34, 10.1, 10.8, 9.6],
    [26.2, -41, 5.7, 8.8, 7.3], [18.2, -47.4, 9.5, 11.2, 9.7], [-24.5, -48.4, 10.5, 8.3, 9.8],
  ];
  for (const [x, z, w, h, d] of stoneSeeds) {
    const geometry = stoneGeometries[Math.floor(random() * stoneGeometries.length)];
    const lift = groundHeight(x, z) + h * .09;
    batch.queue(geometry, stoneMaterial, [x, lift, z], [w, h, d], [(random() - .5) * .27, random() * TAU, (random() - .5) * .29], null, true);
    if (Math.abs(x) < 13 && z > -30) obstacles.push({ x, z, r: Math.min(w, d) * .63 });
    for (let j = 0; j < 5; j++) {
      const angle = random() * TAU;
      const r = (.88 + random() * .34) * Math.min(w, d);
      const xx = x + Math.cos(angle) * r;
      const zz = z + Math.sin(angle) * r;
      const s = .34 + random() * 1.34;
      batch.queue(stoneGeometries[j % stoneGeometries.length], stoneMaterial, [xx, groundHeight(xx, zz) + s * .20, zz], [s, s * (.55 + random() * .73), s * .88], [0, random() * TAU, 0]);
    }
  }
  for (let i = 0; i < 124; i++) {
    const z = -32 + random() * 50;
    const x = (random() > .5 ? 1 : -1) * (2.9 + random() * 8.9);
    const s = .09 + Math.pow(random(), 1.8) * .44;
    const geometry = stoneGeometries[Math.floor(random() * stoneGeometries.length)];
    batch.queue(geometry, stoneMaterial, [x, groundHeight(x, z) + .026, z], [s, s * .43, s * (.58 + random() * .6)], [0, random() * TAU, 0]);
  }
  for (const [x, z, n, radius] of [
    [-7.8, 11.4, 15, 2], [-10.7, 6.9, 15, 2], [-6.1, 5.1, 10, 1.2], [-7.4, -.3, 10, 1.45],
    [-8.1, -5.8, 12, 1.5], [-9.7, -24.2, 10, 1.9], [-6.8, -18.9, 10, 1.6], [-5.4, -11.2, 8, 1.3],
    [5.8, 10.4, 14, 1.8], [8.1, 4.0, 10, 1.28], [7.0, 1.0, 8, 1.5], [8.7, -8.7, 9, 1.1],
    [7.5, -13.5, 13, 1.8], [6.0, -23.2, 10, 1.3],
  ]) {
    for (let i = 0; i < n; i++) {
      const angle = random() * TAU;
      const r = random() * radius;
      const xx = x + Math.cos(angle) * r;
      const zz = z + Math.sin(angle) * r;
      const s = .18 + random() * .8;
      const shimmer = new THREE.Color().setRGB(.65 + random() * .35, .85 + random() * .17, .95 + random() * .1);
      batch.queue(iceGeometry, iceMaterial, [xx, groundHeight(xx, zz) + .035, zz], [s * .57, s, s * .57], [(random() - .5) * .61, random() * TAU, (random() - .5) * .65], shimmer);
    }
  }
  const trees = [
    [-9.4, 13.7, 1.38], [-12.7, 13.6, 1.36], [-13.1, 7.8, 1.07], [-8.0, 5.5, 1.12],
    [-11.9, 2.2, 1.28], [-8.8, -4.9, .97], [-10.6, -9.1, 1.20], [-7.1, -15.8, 1.18],
    [-10.7, -20.5, 1.25], [-13.7, -24.7, 1.38], [-7.7, -29.8, 1.17], [-11.9, -32.2, 1.26],
    [9.7, 11.5, 1.24], [13.0, 8.2, 1.32], [10.7, -.9, 1.33],
    [12.8, -3.5, 1.62], [10.4, -7.4, 1.03], [10.7, -12.3, .99], [8.5, -16.4, 1.16],
    [10.8, -21.7, 1.32], [14.3, -27.2, 1.30], [13.5, -33.7, 1.4], [-14.1, -6.2, 1.63],
    [-14.8, -14.9, 1.53], [14.5, -16.1, 1.26], [-17.8, -17.6, 1.72], [15.6, -26.4, 1.65],
  ];
  for (let i = 0; i < trees.length; i++) {
    const [x, z, size] = trees[i];
    const y = groundHeight(x, z) + (i % 3 === 0 ? .3 : 0);
    const pine = pineSets[i % pineSets.length];
    const position = [x, y, z];
    const volume = [size, size * (.94 + random() * .18), size];
    const rotation = [0, random() * TAU, (random() - .5) * .10];
    batch.queue(pine.branches, stoneMaterial, position, volume, rotation, null, true);
    batch.queue(pine.leaves, foliageMaterial, position, volume, rotation, null, true);
    if (Math.abs(x) < 11) obstacles.push({ x, z, r: .31 * size, flyover: size < .92 });
  }
}

function addOldPine(root, material, glowTexture, random, obstacles) {
  const treeX = 8.8;
  const treeZ = 5.3;
  const bark = [0x161f29, 0x443b40, 0x859da6].map((value) => new THREE.Color(value));
  const parts = [];
  const shaft = (coordinates, start, end) => {
    const steps = Math.max(7, coordinates.length * 3);
    const sides = 8;
    const path = new THREE.CatmullRomCurve3(coordinates.map((point) => new THREE.Vector3(...point)));
    const frame = path.computeFrenetFrames(steps, false);
    const points = [];
    const triangles = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = path.getPointAt(t);
      for (let j = 0; j < sides; j++) {
        const angle = j * TAU / sides;
        const irregular = .82 + .15 * Math.sin(j * 3.48 + t * 4.8) + .10 * Math.cos(t * 7 + j * 6.1);
        const radius = THREE.MathUtils.lerp(start, end, Math.pow(t, .72)) * irregular;
        points.push(p.clone().addScaledVector(frame.normals[i], Math.cos(angle) * radius).addScaledVector(frame.binormals[i], Math.sin(angle) * radius));
      }
    }
    for (let i = 0; i < steps; i++) {
      for (let j = 0; j < sides; j++) {
        const next = (j + 1) % sides;
        const a = points[i * sides + j];
        const b = points[i * sides + next];
        const c = points[(i + 1) * sides + j];
        const d = points[(i + 1) * sides + next];
        triangles.push(...a, ...b, ...c, ...b, ...d, ...c);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(triangles, 3));
    geometry.computeVertexNormals();
    parts.push(coloredShell(geometry, bark, random, .73));
  };
  shaft([[0, -.23, 0], [-.23, .9, .21], [-.34, 2.1, .1], [.32, 3.22, -.11], [.63, 4.35, -.57], [1.09, 5.47, -.92], [1.0, 6.22, -.88]], .67, .022);
  shaft([[-.28, 2.14, .11], [-1.3, 2.75, .38], [-2.26, 3.15, .27], [-3.3, 3.23, .38], [-3.85, 3.65, .29]], .29, .011);
  shaft([[-1.21, 2.68, .38], [-1.67, 3.58, .05], [-2.2, 4.34, -.17], [-2.87, 4.56, -.24]], .16, .011);
  shaft([[-2.1, 3.14, .3], [-2.34, 3.38, 1.13], [-2.97, 3.9, 1.73]], .108, .01);
  shaft([[-3.02, 3.19, .33], [-3.34, 3.07, -.25], [-3.83, 3.26, -.74]], .075, .006);
  shaft([[.17, 3.0, -.07], [1.05, 3.49, .71], [1.56, 3.93, 1.35], [2.25, 4.21, 1.32]], .19, .013);
  shaft([[.48, 3.94, -.41], [1.34, 4.26, -.31], [2.0, 4.69, -.64], [2.32, 5.14, -.91]], .18, .012);
  shaft([[.97, 5.07, -.77], [.41, 5.38, -1.25], [.16, 5.76, -1.51]], .101, .008);
  shaft([[-.18, .38, .12], [-.89, .3, .03], [-1.79, .14, -.13], [-2.64, .115, -.62], [-3.21, .01, -.73]], .28, .012);
  shaft([[0, .29, .08], [-.05, .23, 1], [-.39, .22, 1.65], [-1.14, .087, 2.31], [-1.49, .028, 3.05]], .33, .014);
  shaft([[.10, .38, -.12], [.75, .24, -.61], [1.48, .15, -.94], [2.14, .104, -1.51]], .37, .014);
  shaft([[-.95, .19, -.19], [-1.86, .073, -.72], [-2.51, .025, -1.41]], .13, .01);
  const y = groundHeight(treeX, treeZ);
  const deadwood = addStone(root, mergeGeometries(parts), material, treeX, y, treeZ, [1, 1, 1]);
  deadwood.name = '裂雪古松';
  groundGlow(root, glowTexture, treeX - 1.3, treeZ + .41, 3.1, 0x0b1220, .29, true);
  obstacles.push({ x: treeX, z: treeZ, r: .54 });
}

function addBuriedRoad(batch, random, rockGeometry, rockMaterial) {
  const treads = new THREE.Color(0xa2b2c4);
  for (let row = 0; row < 49; row++) {
    const z = 15.4 - row * .92;
    if (Math.abs(z + 3) < 4.2 || Math.abs(z + 18) < 4.5) continue;
    for (let col = -2; col <= 2; col++) {
      if (random() < .22 + Math.abs(col) * .14) continue;
      const x = col * .89 + (random() - .5) * .48 + Math.sin(z * .22) * .35;
      const depth = z + (random() - .5) * .38;
      const sz = .36 + random() * .43;
      const sy = .058 + random() * .105;
      const y = groundHeight(x, depth) - .013;
      batch.queue(rockGeometry[Math.floor(random() * rockGeometry.length)], rockMaterial,
        [x, y, depth], [sz, sy, sz * (.63 + random() * .64)], [0, random() * TAU, 0], treads);
    }
  }
}

function addReliquary(root, random, glowTexture, plainRock, material) {
  const altar = new THREE.Group();
  altar.position.z = -3;
  altar.name = '玄霜镇妖石';
  root.add(altar);
  const pedestal = new THREE.MeshStandardMaterial({ color: 0x29394b, roughness: .86 });
  const pedestalEdge = new THREE.MeshStandardMaterial({ color: 0x526477, roughness: .85 });
  addStone(altar, new THREE.CylinderGeometry(2.28, 2.51, .27, 12), pedestal, 0, 0, 0, [1, 1, 1], [0, Math.PI / 12, 0]);
  addStone(altar, new THREE.CylinderGeometry(2.05, 2.22, .14, 12), pedestalEdge, 0, .173, 0, [1, 1, 1], [0, Math.PI / 12, 0]);
  addStone(altar, new THREE.CylinderGeometry(1.72, 1.94, .17, 9), pedestal, -.04, .33, -.06, [1, 1, 1], [0, .39, 0]);
  for (let i = 0; i < 11; i++) {
    const angle = i * TAU / 11 + random() * .15;
    const radius = 1.77 + random() * .42;
    const size = .27 + random() * .23;
    addStone(altar, plainRock[i % plainRock.length], material, Math.cos(angle) * radius, .18, Math.sin(angle) * radius,
      [size, .14 + random() * .50, size * .69], [0, random() * TAU, 0], false);
  }
  const slabs = [
    [-1.03, .97, -.34, .99, 2.56, 1.19, -.21, .22, -.24],
    [.65, 1.05, -.45, 1.03, 2.99, 1.08, .36, -.37, .22],
    [-.41, 1.62, .25, .74, 1.57, .77, -.21, .81, -.16],
    [.03, .54, 1.05, 1.01, 1.11, .72, .30, .61, .18],
    [-1.15, .62, .78, .70, 1.43, .56, .32, .37, -.39],
    [1.23, .47, .65, .75, .97, .68, .29, -.42, .12],
    [1.52, 1.23, -.36, .64, 1.73, .76, -.24, -.49, .39],
    [-1.78, .71, -.34, .68, .94, .62, .51, -.37, -.28],
    [-.33, 1.57, -1.32, .73, 2.25, .76, -.24, .49, -.37],
  ];
  for (let i = 0; i < slabs.length; i++) {
    const [x, y, z, w, h, d, rx, ry, rz] = slabs[i];
    addStone(altar, plainRock[i % plainRock.length], material, x, y, z, [w, h, d], [rx, ry, rz]);
  }
  const dark = groundGlow(root, glowTexture, 0, -3, 5.41, 0x070c12, .61, true);
  dark.scale.y = .83;
  const pool = groundGlow(root, glowTexture, 0, -3, 6.25, 0x427ee1, .42);
  const skyStream = makeBeamMesh(root, .09, -2.55, 0x71c0ff);
  const glyphs = addRitual(root, 0, -3, 5.2, 0x91d4ff, .68);
  const heartMaterial = new THREE.MeshStandardMaterial({ color: 0x5289ba, roughness: .43, emissive: 0x6bb9ff, emissiveIntensity: 1.5, toneMapped: false });
  const heart = addStone(altar, makeCrystal(6), heartMaterial, .10, 2.32, .57, [.32, .74, .32], [0, .18, .12], false);
  const shine = spiritGlow(altar, glowTexture, .10, 2.34, .58, 3.8, 0x4caeff, .46);
  const broken = [];
  for (let i = 0; i < 12; i++) {
    const angle = random() * TAU;
    const radius = 1.48 + random() * 1.68;
    const height = .53 + random() * 2.83;
    const size = .07 + Math.pow(random(), 2) * .38;
    const mesh = addStone(altar, plainRock[i % plainRock.length], material, Math.cos(angle) * radius, height, Math.sin(angle) * radius,
      [size, size * (1.4 + random() * .7), size], [.34, angle, .51], false);
    broken.push({ mesh, height, radius, angle, spin: (random() - .5) * .8 });
  }
  return { glyphs, heart, shine, pool, skyStream, broken };
}

export function createWorld(scene) {
  const root = new THREE.Group();
  root.name = '照夜岭';
  scene.add(root);
  const random = createRandom(196741);
  const obstacles = [{ x: 0, z: -3, r: 1.72 }, { x: 6, z: -10, r: .55 }, { x: -2.53, z: -24, r: .55 }, { x: 2.53, z: -24, r: .55 }];
  root.add(createGround());
  const batch = createBatches(root);
  const rockMaterial = sculptStoneMaterial();
  const rock = [0x152037, 0x39475f, 0x819dab].map((hex) => new THREE.Color(hex));
  const altar = [0x171f2d, 0x35465b, 0x8194a8].map((hex) => new THREE.Color(hex));
  const husk = [0x212532, 0x384153, 0xa5bdca].map((hex) => new THREE.Color(hex));
  const canopy = [0x162938, 0x34515c, 0x95b4c4].map((hex) => new THREE.Color(hex));
  const geometrySets = Array.from({ length: 5 }, (_, i) => makeRock(createRandom(481 + 151 * i), rock, .62));
  const darkSets = Array.from({ length: 6 }, (_, i) => makeRock(createRandom(761 + 241 * i), altar, .76));
  const pineSets = [121, 428, 3316].map((value) => createSnowPine(createRandom(value), husk, canopy));
  const foliage = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .93 });
  const iceMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xb1cde6, roughness: .40, emissive: 0x468fcf, emissiveIntensity: .062 });
  addRubbleAndPines(root, batch, obstacles, random, geometrySets, rockMaterial, pineSets, foliage, makeIce(random), iceMaterial);
  addBuriedRoad(batch, random, geometrySets, rockMaterial);
  batch.flush();

  const glow = shadowAndGlowMap();
  for (const [x, z, radius] of [[-8, 10.7, 4.9], [8, 5, 3.2], [-7.6, 1.6, 3.2], [7, -7, 3.4], [-7, -12.5, 3.8], [-6.6, -20, 3]]) {
    groundGlow(root, glow, x, z, radius, 0x0a1321, .36, true);
  }
  addOldPine(root, rockMaterial, glow, random, obstacles);
  const relic = addReliquary(root, random, glow, darkSets, rockMaterial);
  const blueFlame = makeBrazier(root, glow, 6, -10, 0x8ef0eb, .92);
  const braziers = [
    makeBrazier(root, glow, -3.45, 5.94, 0xf0a359, .88),
    makeBrazier(root, glow, 3.56, 4.7, 0xf39a4d, .89),
    makeBrazier(root, glow, -5.18, -12.9, 0xd88e54, .77),
    makeBrazier(root, glow, 4.76, -16.52, 0xd88e54, .77),
    makeBrazier(root, glow, -3.38, -23.56, 0xeeb86d, .64),
    makeBrazier(root, glow, 3.54, -23.45, 0xeeb86d, .64),
    blueFlame,
  ];
  obstacles.push({x: -3.45, z: 5.94, r: .43}, {x: 3.56, z: 4.7, r: .43}, {x: -5.18, z: -12.9, r: .4}, {x: 4.76, z: -16.52, r: .4});
  const gate = makeMonumentGate(root, glow, -24);
  const updateNorth = createNorthPass(root, groundHeight, obstacles, glow);
  const arena = addRitual(root, 0, -18, 5.05, 0x7f9ede, .12, 'arena');
  const arenaGlow = groundGlow(root, glow, 0, -18, 6.5, 0x416fb7, .06);
  const frozenLight = new THREE.PointLight(0x5a9bee, 4.1, 8.2, 1.6);
  frozenLight.position.set(.23, 2.1, -1.5);
  root.add(frozenLight);
  const amber = new THREE.PointLight(0xef964c, 2.7, 5, 2);
  amber.position.set(-3.45, 1.34, 5.94);
  root.add(amber);
  const mist = createLowMist(root, random);
  const snow = makeSnow(root, random);
  let gateOpen = 0;
  let tide;

  function update(dt, time, phase, state) {
    const coastal = state?.chapter === 3 || phase.startsWith('tide-') || phase === 'complete';
    const farSide = coastal || phase === 'sect-report' || phase === 'crossing' || phase === 'echoes' || phase === 'rift' || phase === 'warden' || phase === 'resolve' || phase === 'win';
    snow.time.value = time;
    snow.weight.value = coastal ? .23 : farSide ? .67 : .91;
    const awake = phase === 'trial';
    const completed = farSide || phase === 'aftermath' || phase === 'boss' || phase === 'return';
    const wave = Math.sin(time * (awake ? 3.1 : 1.3));
    const ease = 1 - Math.exp(-Math.max(dt, 0) * 5.2);
    relic.glyphs.material.opacity = THREE.MathUtils.lerp(relic.glyphs.material.opacity, (awake ? .92 : completed ? .44 : .67) + wave * .08, ease);
    relic.glyphs.rotation.z += dt * (awake ? -.13 : -.027);
    relic.heart.rotation.y += dt * (awake ? 1.8 : .55);
    relic.heart.position.y = 2.4 + wave * .11;
    relic.shine.position.y = relic.heart.position.y;
    relic.shine.material.opacity = (awake ? .69 : .42) + wave * .076;
    relic.pool.material.opacity = (awake ? .54 : .32) + wave * .08;
    relic.skyStream.time.value = time;
    relic.skyStream.intensity.value = (awake ? .69 : .35) + wave * .043;
    frozenLight.intensity = (awake ? 6.0 : 3.35) + wave * .71;
    amber.intensity = 2.24 + Math.sin(time * 12.3) * .49 + Math.sin(time * 5.7) * .48;
    for (const { mesh, height, radius, angle, spin } of relic.broken) {
      const arc = angle + time * (awake ? .24 : .066);
      mesh.position.set(Math.cos(arc) * radius, height + Math.sin(angle * 4 + time * 1.8) * .17, Math.sin(arc) * radius);
      mesh.rotation.y += dt * spin;
    }
    for (let i = 0; i < braziers.length; i++) {
      const { core, glow, outerGlow } = braziers[i];
      core.scale.y = 1.5 + Math.sin(time * 9 + i * 8.4) * .33 + Math.sin(time * 16.4 + i * 2.3) * .18;
      core.rotateY(dt * (1.5 + i * .2));
      glow.material.opacity = .45 + Math.sin(time * 11.4 + i * 1.86) * .089;
      outerGlow.material.opacity = .17 + Math.sin(time * 4.77 + i * 2.91) * .037;
    }
    for (const { band, x, z, y, phase: offset, opacity } of mist) {
      band.position.set(x + Math.sin(time * .23 + offset) * 1.85, y + Math.sin(time * .41 + offset) * .094, z + Math.sin(time * .18 + offset * .67) * .7);
      band.material.opacity = opacity * (.78 + Math.sin(time * .45 + offset) * .22);
    }
    const boss = phase === 'boss';
    arena.material.opacity = THREE.MathUtils.lerp(arena.material.opacity, boss ? .59 : .14, ease);
    arena.material.color.setHex(boss ? 0xe68854 : 0x7f9ede);
    arenaGlow.material.opacity = THREE.MathUtils.lerp(arenaGlow.material.opacity, boss ? .38 : .075, ease);
    arenaGlow.material.color.setHex(boss ? 0x983c29 : 0x416fb7);
    const openRatio = 1 - Math.exp(-Math.max(dt, 0) * 3.7);
    gateOpen = !farSide ? 0 : THREE.MathUtils.lerp(gateOpen, 1, openRatio);
    for (const { leaf, sign } of gate.doors) leaf.rotation.y = sign * 1.46 * gateOpen;
    gate.glow.material.opacity = (phase === 'return' || farSide) ? .32 + wave * .069 : .06;
    updateNorth(dt, time, phase, state);
    if (coastal) {
      tide ??= createTidePass(root, groundHeight, obstacles, glow, {
        createBatches, makeRock, createRandom, textureFromCanvas, addStone, makeRoof, spiritGlow, groundGlow,
      });
      tide.coast.visible = true;
      tide.update(dt, time, phase, state);
    } else if (tide) {
      tide.coast.visible = false;
    }
  }

  return { root, obstacles, groundHeight, update };
}
