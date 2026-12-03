import * as THREE from 'three';
import { createLanternStand, disposeHierarchy, makeCanvasTexture, makePlaqueTexture } from './region-kit.js';

const lootPoint = { id: 'ambush-loot', x: 0, z: -4, radius: 2.45, label: '打开鸦九遗落的储物袋' };
const exitPoint = { id: 'ambush-continue', x: 0, z: -11.7, radius: 2.8, label: '穿过黑松隘 · 继续前往寒霜妖林' };
const none = [];
const tau = Math.PI * 2;

function seeded() {
  let value = 39811;
  return () => {
    value = (Math.imul(1664525, value) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function groundHeight(x, z) {
  const shelf = Math.max(0, Math.abs(x) - 8.95);
  const end = Math.max(0, Math.abs(z + 2.6) - 13.5);
  return -Math.min(4.8, shelf * shelf * .16 + end * .38) + Math.cos(x * .8 + z * .23) * .057 + Math.sin(z * .59) * .04;
}

function roadTexture() {
  return makeCanvasTexture(640, 768, (ctx, w, h) => {
    const random = seeded();
    ctx.fillStyle = '#243247';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 130; i++) {
      const x = random() * w, y = random() * h, radius = 21 + random() * 142;
      const snow = ctx.createRadialGradient(x, y, 0, x, y, radius);
      snow.addColorStop(0, i % 3 === 0 ? '#a4b5c38c' : '#1c253290');
      snow.addColorStop(1, '#8295b300');
      ctx.fillStyle = snow;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    for (let row = 0; row < 23; row++) {
      const y = row * 36 - 12;
      const center = w / 2 + Math.sin(row * .35) * 16;
      const width = 165 - Math.min(36, Math.abs(row - 14) * 2.25);
      for (let column = -3; column <= 3; column++) {
        const x = center + column * width * .307 + (row % 2 ? 8 : 0) + random() * 10;
        const span = 23 + random() * 27, height = 16 + random() * 13;
        ctx.fillStyle = ['#5c607257', '#71798b45', '#3d425553', '#60687759'][(row + column + 6) % 4];
        ctx.strokeStyle = '#151e2b67';
        ctx.lineWidth = .95 + random() * 1.1;
        ctx.beginPath();
        ctx.moveTo(x - span * .53, y + 5 * random());
        ctx.lineTo(x + span * .41, y - 3 + 7 * random());
        ctx.lineTo(x + span * .5, y + height * .8);
        ctx.lineTo(x + span * .27, y + height);
        ctx.lineTo(x - span * .46, y + height * .91);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#b6ccde47';
        ctx.lineWidth = .76;
        ctx.beginPath();
        ctx.moveTo(x - span * .4, y + height * .7);
        ctx.lineTo(x + span * .38, y + height * .79);
        ctx.stroke();
      }
    }
    for (let i = 0; i < 75; i++) {
      const x = random() * w, y = random() * h, radius = 13 + random() * 102;
      const powder = ctx.createRadialGradient(x, y, 0, x, y, radius);
      powder.addColorStop(0, i % 3 ? '#bac6d068' : '#d1d7e681');
      powder.addColorStop(1, '#9db0c600');
      ctx.fillStyle = powder;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-.66);
      ctx.scale(1, .32 + random() * .3);
      ctx.translate(-x, -y);
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      ctx.restore();
    }
    ctx.strokeStyle = '#263044b9';
    for (const [x, y, length] of [[168, 340, 82], [495, 471, 111], [251, 620, 66], [406, 125, 88]]) {
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + length * .45, y - 12);
      ctx.lineTo(x + length * .70, y + 11);
      ctx.lineTo(x + length, y + 15);
      ctx.stroke();
      ctx.lineWidth = .92;
      ctx.beginPath();
      ctx.moveTo(x + length * .45, y - 12);
      ctx.lineTo(x + length * .72, y - 32);
      ctx.stroke();
    }
    for (let i = 0; i < 7800; i++) {
      const radius = .4 + random() * 2.1;
      ctx.fillStyle = i % 4 ? '#d7dfef19' : '#1a253e43';
      ctx.fillRect(random() * w, random() * h, radius, radius * .53);
    }
  });
}

function createRoad(root) {
  const road = new THREE.PlaneGeometry(31, 35, 42, 44);
  road.rotateX(-Math.PI / 2);
  road.translate(0, 0, -2.5);
  const positions = road.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    positions.setY(i, groundHeight(positions.getX(i), positions.getZ(i)));
  }
  road.computeVertexNormals();
  const floor = new THREE.Mesh(road, new THREE.MeshStandardMaterial({ map: roadTexture(), roughness: .91, flatShading: true }));
  floor.receiveShadow = true;
  root.add(floor);
}

function createCliffs(root, obstacles) {
  const face = new THREE.IcosahedronGeometry(1, 1);
  const positions = face.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
    const ripple = Math.sin(x * 11 + y * 4 + z * 6) * .105 + Math.cos(z * 13 + y * 12) * .075;
    positions.setXYZ(i, x * (1 + ripple), y * (1 + ripple * .86), z * (1 + ripple));
  }
  face.computeVertexNormals();
  const cliff = new THREE.InstancedMesh(face, new THREE.MeshStandardMaterial({ roughness: .94, flatShading: true }), 50);
  cliff.castShadow = true;
  cliff.receiveShadow = true;
  const snow = new THREE.InstancedMesh(face, new THREE.MeshStandardMaterial({ roughness: .96, flatShading: true }), 32);
  snow.receiveShadow = true;
  const random = seeded(), matrix = new THREE.Object3D(), tone = new THREE.Color();
  let cliffCount = 0, snowCount = 0;
  const shades = [0x303953, 0x495468, 0x252d43, 0x3d475e];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 18; i++) {
      const z = -18 + i * 1.9 - random() * .6;
      const deep = (i % 5 === 1 || i % 5 === 2);
      const x = side * (9.75 + random() * 2.85 + (deep ? 1.25 : 0));
      const height = 1.25 + random() * 2.9;
      matrix.position.set(x, groundHeight(x, z) - .77 + height * .39, z);
      matrix.rotation.set(.22 * (random() - .5), random() * tau, side * (-.18 + random() * .35));
      matrix.scale.set(.85 + random() * 1.42, height, 1.36 + random() * 1.5);
      matrix.updateMatrix();
      cliff.setMatrixAt(cliffCount, matrix.matrix);
      cliff.setColorAt(cliffCount++, tone.setHex(shades[i % shades.length]).multiplyScalar(.88 + random() * .18));
      if (i % 3 !== 0) {
        matrix.position.y += height * .63;
        matrix.scale.multiply(new THREE.Vector3(.71, .36, .74));
        matrix.updateMatrix();
        snow.setMatrixAt(snowCount, matrix.matrix);
        snow.setColorAt(snowCount++, tone.setHex(i % 2 ? 0x99a9b9 : 0x7c91a7));
      }
    }
    for (const [x, z, size] of [[7.7, 7.4, .77], [7.3, 1.25, .68], [8.2, -9.6, .82]]) {
      const lx = x * side;
      matrix.position.set(lx, groundHeight(lx, z) + size * .31, z);
      matrix.rotation.set(.3, random() * tau, side * .18);
      matrix.scale.set(size * 1.3, size, size * .73);
      matrix.updateMatrix();
      cliff.setMatrixAt(cliffCount, matrix.matrix);
      cliff.setColorAt(cliffCount++, tone.setHex(0x4e5870));
      obstacles.push({ x: lx, z, r: size * .89 });
    }
  }
  cliff.count = cliffCount;
  snow.count = snowCount;
  root.add(cliff, snow);
}

function place(root, geometry, material, x, y, z) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(x, y, z);
  root.add(object);
  return object;
}

function createRoadside(root) {
  const timber = new THREE.MeshStandardMaterial({ color: 0x333037, roughness: .95, flatShading: true });
  const needle = new THREE.MeshStandardMaterial({ color: 0x354a55, roughness: .97, flatShading: true });
  const snowDust = new THREE.MeshStandardMaterial({ color: 0x8897aa, roughness: .93, flatShading: true });
  const trunkGeometry = new THREE.CylinderGeometry(.071, .20, 1, 6);
  const branchGeometry = new THREE.ConeGeometry(1, 1, 6);
  for (const [x, z, scale] of [[-8.9, 1.6, .95], [-9.8, -8.4, 1.25], [-7.45, -12.2, .95], [9.1, 1.6, 1.17], [8.85, -10.1, 1.32], [10.9, -13.7, .90]]) {
    const surface = groundHeight(x, z);
    const stem = place(root, trunkGeometry, timber, x, surface + scale * 1.65, z);
    stem.scale.set(1, 3.3 * scale, 1);
    stem.rotation.z = Math.sign(x) * .112;
    for (let level = 0; level < 3; level++) {
      const y = surface + (1.63 + level * .62) * scale;
      const shoot = place(root, branchGeometry, needle, x - Math.sign(x) * .11 * (level + 1), y, z + level * .095);
      shoot.scale.set((1.17 - level * .252) * scale, (1.46 - level * .08) * scale, (.74 - level * .12) * scale);
      shoot.rotation.set(.09, x * .74 + level * .69, Math.sign(x) * .22);
      if (level === 1) {
        const frost = place(root, branchGeometry, snowDust, shoot.position.x - .08, y + .24 * scale, shoot.position.z);
        frost.scale.set(.76 * scale, 1.16 * scale, .48 * scale);
        frost.rotation.copy(shoot.rotation);
      }
    }
  }

  const lightMap = makeCanvasTexture(96, 96, (ctx, size) => {
    const radius = size * .5;
    const falloff = ctx.createRadialGradient(radius, radius, 0, radius, radius, radius);
    falloff.addColorStop(0, '#ffcc7dbb');
    falloff.addColorStop(.38, '#ec985b66');
    falloff.addColorStop(1, '#c6461d00');
    ctx.fillStyle = falloff;
    ctx.fillRect(0, 0, size, size);
  });
  const spillMaterial = new THREE.MeshBasicMaterial({map:lightMap, transparent:true, opacity:.63, blending:THREE.AdditiveBlending, depthWrite:false});
  const plane = new THREE.PlaneGeometry(2.55, 2.55);
  for (const [x, z] of [[-4.85, 3.63], [5.6, 4.4], [-4.6, -9], [4.9, -8.8]]) {
    const pool = place(root, plane, spillMaterial, x, groundHeight(x, z) + .02, z);
    pool.rotation.x = -Math.PI / 2;
  }
}

function createPass(root, obstacles) {
  const stone = new THREE.MeshStandardMaterial({ color: 0x344055, roughness: .89, flatShading: true });
  const iron = new THREE.MeshStandardMaterial({ color: 0x7c5e57, roughness: .66, metalness: .4 });
  const archZ = -13;
  const column = new THREE.CylinderGeometry(.44, .64, 3.6, 5);
  const capital = new THREE.BoxGeometry(1.13, .25, 1);
  for (const x of [-2.72, 2.72]) {
    const post = place(root, column, stone, x, 1.76, archZ);
    post.rotation.z = x * .019;
    post.castShadow = true;
    place(root, capital, iron, x, 3.37, archZ);
    obstacles.push({ x, z: archZ, r: .57 });
  }
  const lintel = place(root, new THREE.BoxGeometry(6.57, .39, .98), stone, 0, 3.73, archZ);
  lintel.castShadow = true;
  const crown = place(root, new THREE.BoxGeometry(7.17, .087, 1.18), iron, 0, 3.98, archZ);
  crown.castShadow = true;
  const plaque = makePlaqueTexture('黑 松 隘', '#282a3a', '#b48764', '#ecd8bc');
  place(root, new THREE.PlaneGeometry(2.64, .76), new THREE.MeshBasicMaterial({ map: plaque, side: THREE.DoubleSide }), 0, 3.5, archZ + .56);

  const locked = new THREE.Group();
  locked.name = '黑松隘封锁';
  const links = new THREE.InstancedMesh(new THREE.TorusGeometry(.135, .024, 5, 12), iron, 38);
  const matrix = new THREE.Object3D();
  for (let i = 0; i < links.count; i++) {
    const t = (i % 19) / 18;
    matrix.position.set(THREE.MathUtils.lerp(-2.5, 2.5, t), 1.45 + Math.sin(t * Math.PI) * -.43 + (i < 19 ? .4 : -.26), archZ + .48);
    matrix.rotation.set(i % 2 ? 0 : Math.PI / 2, 0, 0);
    matrix.scale.set(1.24, .77, 1);
    matrix.updateMatrix();
    links.setMatrixAt(i, matrix.matrix);
  }
  locked.add(links);
  root.add(locked);
  return locked;
}

function createBag(root) {
  const bag = new THREE.Group();
  bag.name = '鸦九遗落的储物袋';
  bag.position.set(lootPoint.x, groundHeight(lootPoint.x, lootPoint.z), lootPoint.z);
  const cloth = new THREE.MeshStandardMaterial({ color: 0x693949, roughness: .95, flatShading: true });
  const string = new THREE.MeshStandardMaterial({ color: 0xd2aa6d, emissive: 0x453319, emissiveIntensity: .48 });
  const sack = place(bag, new THREE.SphereGeometry(.27, 8, 6), cloth, 0, .35, 0);
  sack.scale.set(1.25, 1.05, .88);
  const knot = place(bag, new THREE.ConeGeometry(.22, .24, 7, 1, true), cloth, 0, .61, 0);
  knot.rotation.z = .23;
  const tie = place(bag, new THREE.TorusGeometry(.127, .022, 6, 17), string, 0, .545, 0);
  tie.rotation.x = Math.PI / 2;
  const tag = place(bag, new THREE.PlaneGeometry(.09, .27), new THREE.MeshBasicMaterial({ color: 0xffdb96, side: THREE.DoubleSide }), .14, .45, .19);
  tag.rotation.z = .23;
  const glow = place(bag, new THREE.TorusGeometry(.57, .025, 7, 32), new THREE.MeshBasicMaterial({ color: 0xe9b87e, transparent: true, opacity: .75, depthWrite: false }), 0, .10, 0);
  glow.rotation.x = Math.PI / 2;
  const goldDust = place(bag, new THREE.TorusGeometry(.79, .015, 5, 32), new THREE.MeshBasicMaterial({color:0xe6d4a8, transparent:true, opacity:.35, depthWrite:false}), 0, .05, 0);
  goldDust.rotation.x = Math.PI / 2;
  const mote = place(bag, new THREE.OctahedronGeometry(.105, 0), new THREE.MeshBasicMaterial({ color: 0xffd599, toneMapped: false }), 0, 1.3, 0);
  bag.visible = false;
  root.add(bag);
  return (time, visible) => {
    bag.visible = visible;
    if (!visible) return;
    mote.position.y = 1.17 + Math.sin(time * 2.65) * .2;
    mote.rotation.y = time * 1.2;
    glow.material.opacity = .58 + Math.sin(time * 2.6) * .21;
    goldDust.material.opacity = .34 + Math.sin(time * 1.95) * .16;
    goldDust.scale.setScalar(1 + Math.sin(time * 1.95) * .07);
  };
}

function createSnow(root) {
  const random = seeded(), coordinates = new Float32Array(100 * 3);
  for (let offset = 0; offset < coordinates.length; offset += 3) {
    coordinates[offset] = (random() - .5) * 31;
    coordinates[offset + 1] = random() * 7;
    coordinates[offset + 2] = random() * 35 - 21;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(coordinates, 3));
  const phase = { value: 0 };
  const snow = new THREE.Points(geometry, new THREE.ShaderMaterial({
    uniforms: { phase }, transparent: true, depthWrite: false,
    vertexShader: `uniform float phase;
      void main() {
        vec3 p = position;
        p.x = mod(p.x + 15.5 + phase * 1.1, 31.) - 15.5;
        p.y = mod(p.y - phase * (.62 + fract(position.z * .32) * .35), 7.);
        p.z += sin(phase + position.y) * .74;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
        gl_PointSize = 2. + fract(position.x) * 2.;
      }`,
    fragmentShader: `void main() {
        float grain = 1. - smoothstep(.12, .49, distance(gl_PointCoord, vec2(.5)));
        gl_FragColor = vec4(.75, .89, 1., grain * .55);
      }`,
  }));
  snow.frustumCulled = false;
  root.add(snow);
  return (time, frozen) => { phase.value = frozen ? 0 : time; };
}

export function createRegion(scene) {
  const root = new THREE.Group();
  root.name = '黑松截道';
  const obstacles = [];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  createRoad(root);
  createCliffs(root, obstacles);
  createRoadside(root);
  const blockedGate = createPass(root, obstacles);
  const updateBag = createBag(root);
  const updateSnow = createSnow(root);
  const lanterns = [];
  for (const [x, z, color] of [[-4.8, 3.7, 0xe2a577], [5.6, 4.4, 0xd5b089], [-4.6, -9, 0xfc9a64], [4.9, -8.8, 0xffa776]]) {
    lanterns.push(createLanternStand(root, x, z, color));
    obstacles.push({ x, z, r: .29 });
  }
  let stage = 'fight';
  scene.add(root);

  return {
    id: 'black-road', name: '黑松截道', root,
    fogColor: 0x202637,
    spawn: { x: 0, z: 6.5 },
    bounds: { minX: -9, maxX: 9, minZ: -14, maxZ: 10 },
    obstacles,
    groundHeight,
    zoneAt(_x, z) { return z < -9 ? '黑松截道 · 林口关隘' : '黑松截道 · 雪崖旧径'; },
    setAmbushStage(next) {
      if (['fight', 'loot', 'cleared'].includes(next)) stage = next;
      blockedGate.visible = stage !== 'cleared';
      updateBag(0, stage === 'loot');
    },
    getInteractables: () => stage === 'loot' ? [lootPoint] : stage === 'cleared' ? [exitPoint] : none,
    update(_dt, time) {
      const animate = reducedMotion.matches ? 0 : time;
      for (const lantern of lanterns) lantern(animate);
      updateBag(animate, stage === 'loot');
      updateSnow(animate, reducedMotion.matches);
    },
    dispose() { disposeHierarchy(root); },
  };
}
