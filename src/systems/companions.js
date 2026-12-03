import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const companionSpecies = {
  fox: { id: 'fox', name: '踏雪灵狐', element: 'frost', color: 0xa3edff, summary: '踏雪循踪，以寒霜印记协助雪烬或寒雷连招。' },
  spirit: { id: 'spirit', name: '残灯剑灵', element: 'fire', color: 0xff9b60, summary: '提一盏旧灯引路，在交锋时洒下玄火印记。' },
  crane: { id: 'crane', name: '雷鸣小鹤', element: 'thunder', color: 0xcab6ff, summary: '循灵脉低翔，啄出一道惊雷印记。' },
};

const tau = Math.PI * 2;

function pivot(parent, x = 0, y = 0, z = 0) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);
  return group;
}

function matte(color, roughness = .76, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function illuminated(color) {
  return new THREE.MeshBasicMaterial({ color, toneMapped: false });
}

// Bake decoration by material inside each joint. Articulated limbs keep their own transforms.
function kit() {
  const sphere = new THREE.SphereGeometry(1, 10, 7);
  const stone = new THREE.IcosahedronGeometry(1, 0);
  const diamond = new THREE.OctahedronGeometry(1, 0);
  const rail = new THREE.BoxGeometry(1, 1, 1);
  const batches = new Map();
  const matrix = new THREE.Matrix4();
  const rotation = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const origin = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const reusable = new Set([sphere, stone, diamond, rail]);

  function part(group, geometry, material, position, size, angles = [0, 0, 0]) {
    const copy = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    if (!reusable.has(geometry)) geometry.dispose();
    copy.deleteAttribute('uv');
    rotation.setFromEuler(euler.set(...angles));
    copy.applyMatrix4(matrix.compose(origin.set(...position), rotation, scale.set(...size)));
    if (size[0] * size[1] * size[2] < 0) {
      for (const { array } of Object.values(copy.attributes)) {
        for (let triangle = 0; triangle < array.length; triangle += 9) {
          for (let axis = 0; axis < 3; axis++) {
            const second = triangle + 3 + axis;
            const third = triangle + 6 + axis;
            const value = array[second];
            array[second] = array[third];
            array[third] = value;
          }
        }
      }
    }
    if (!batches.has(group)) batches.set(group, new Map());
    const materials = batches.get(group);
    if (!materials.has(material)) materials.set(material, []);
    materials.get(material).push(copy);
  }

  function finish() {
    for (const [group, materials] of batches) {
      for (const [material, geometries] of materials) {
        const combined = geometries.length === 1 ? geometries[0] : mergeGeometries(geometries);
        group.add(new THREE.Mesh(combined, material));
        if (geometries.length > 1) geometries.forEach((geometry) => geometry.dispose());
      }
    }
    reusable.forEach((geometry) => geometry.dispose());
    batches.clear();
  }

  return { sphere, stone, diamond, rail, part, finish };
}

function plate(points, depth = .035) {
  const shape = new THREE.Shape();
  shape.moveTo(...points[0]);
  for (const point of points.slice(1)) shape.lineTo(...point);
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 });
}

function sections(rings, sides = 9) {
  const positions = [];
  const indices = [];
  rings.forEach(([z, y, x, width, height], row) => {
    for (let i = 0; i < sides; i++) {
      const angle = i / sides * tau;
      positions.push(x + Math.sin(angle) * width, y + Math.cos(angle) * height, z);
      if (row === rings.length - 1) continue;
      const a = row * sides + i;
      const b = row * sides + (i + 1) % sides;
      indices.push(a, a + sides, b, b, a + sides, b + sides);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function buildFox(root, { part, sphere, stone, diamond }) {
  const snow = matte(0xdceafa, .83);
  const ice = matte(0x90b5cd, .7);
  const navy = matte(0x3c516c, .82);
  const inside = matte(0x9885a3, .86);
  const glint = illuminated(0xb5f7ff);
  const body = pivot(root);
  const head = pivot(body, 0, .66, .46);
  const tail = pivot(body, 0, .58, -.54);
  part(body, sections([
    [-.69, .61, 0, .035, .05], [-.57, .61, 0, .25, .228], [-.22, .63, 0, .34, .27],
    [.18, .66, 0, .365, .285], [.47, .71, 0, .235, .26], [.61, .75, 0, .061, .098],
  ]), snow, [0, 0, 0], [1, 1, 1]);
  part(body, sphere, ice, [0, .75, -.26], [.285, .174, .43], [.19, 0, 0]);
  part(head, stone, snow, [0, .285, .12], [.39, .31, .43], [.06, .10, 0]);
  part(head, sphere, snow, [0, .15, .396], [.192, .123, .246]);
  part(head, stone, navy, [0, .158, .595], [.10, .08, .07]);
  part(head, diamond, glint, [0, .461, .387], [.066, .102, .018], [.41, 0, 0]);
  part(head, diamond, glint, [0, -.055, .248], [.077, .146, .051]);
  const legs = [];
  for (const side of [-1, 1]) {
    part(head, stone, ice, [side * .215, .14, .305], [.188, .145, .196], [0, side * .42, side * .27]);
    part(head, sphere, navy, [side * .183, .261, .399], [.109, .047, .039], [-.09, side * .59, side * .24]);
    part(head, diamond, glint, [side * .194, .275, .427], [.071, .022, .019], [0, side * .46, side * .23]);
    part(head, plate([[.05, 0], [.19, .48], [.37, .075], [.23, -.05]], .067), snow,
      [side * .113, .42, .117], [side, 1, 1], [-.18, side * .06, -side * .27]);
    part(head, plate([[.074, .025], [.186, .334], [.293, .063]], .009), inside,
      [side * .123, .464, .179], [side, 1, 1], [-.18, side * .06, -side * .27]);
    for (const z of [-.35, .28]) {
      const leg = pivot(body, side * .234, .50, z);
      part(leg, sphere, snow, [0, -.163, 0], [.117, .219, .14], [z < 0 ? .26 : -.13, 0, 0]);
      part(leg, sphere, navy, [0, -.383, .049], [.093, .111, .169]);
      legs.push({ leg, phase: side * Math.PI / 2 + (z > 0 ? Math.PI : 0) });
    }
  }
  part(tail, sections([
    [-1.33, .47, .14, .013, .014], [-1.05, .20, .105, .185, .17], [-.75, .088, .065, .25, .219],
    [-.37, .01, .016, .203, .187], [0, 0, 0, .113, .108], [.07, 0, 0, .035, .04],
  ], 11), snow, [0, 0, 0], [1, 1, 1]);
  part(tail, sections([
    [-1.36, .49, .14, .005, .008], [-1.16, .337, .122, .11, .124], [-.98, .178, .093, .209, .182], [-.83, .124, .074, .22, .195],
  ], 11), ice, [0, 0, 0], [1, 1, 1]);

  return (time, motion, alert) => {
    const gait = time * 13;
    body.position.y = .025 + Math.abs(Math.sin(gait)) * motion * .11;
    body.rotation.x = Math.sin(gait) * motion * .07;
    head.rotation.x = -.04 - alert * .13 + Math.sin(time * 3.1) * .054;
    head.rotation.y = Math.sin(time * 1.8) * (.15 - alert * .07);
    tail.rotation.y = Math.sin(time * 5) * (.27 + motion * .14);
    tail.rotation.x = Math.sin(time * 3 + 1.4) * .12;
    for (const { leg, phase } of legs) leg.rotation.x = Math.sin(gait + phase) * motion * .50;
  };
}

function buildSpirit(root, { part, sphere, diamond, rail }) {
  const silk = matte(0x60405a, .87);
  const thread = matte(0xa75447, .71);
  const bronze = matte(0xdca06a, .48, .35);
  const ash = matte(0x3b293f, .88);
  const orange = illuminated(0xffa461);
  const light = illuminated(0xffe0a1);
  const body = pivot(root, 0, .86, 0);
  const ember = pivot(body, 0, .075, .27);
  const banner = pivot(body, 0, -.20, -.095);
  part(body, sections([
    [-.44, .02, 0, .022, .025], [-.27, .19, 0, .205, .23], [-.075, .32, 0, .294, .292],
    [.13, .314, 0, .297, .264], [.23, .27, 0, .197, .171], [.3, .23, 0, .021, .024],
  ], 10), silk, [0, 0, 0], [1, 1, 1]);
  part(body, sphere, ash, [0, .23, .235], [.182, .181, .09]);
  part(body, diamond, orange, [0, .235, .326], [.066, .102, .031]);
  part(body, diamond, bronze, [0, .572, -.041], [.10, .117, .061], [0, 0, -.27]);
  part(ember, diamond, orange, [0, -.099, .12], [.26, .32, .207], [.14, .61, 0]);
  part(ember, diamond, light, [0, -.079, .191], [.152, .245, .132], [.16, .19, 0]);
  part(ember, sphere, bronze, [0, .141, .13], [.268, .075, .197]);
  part(ember, sphere, bronze, [0, -.336, .117], [.223, .065, .177]);
  for (const side of [-1, 1]) {
    part(ember, rail, bronze, [side * .17, -.084, .255], [.031, .468, .034], [0, 0, side * .13]);
    part(ember, rail, ash, [side * .239, -.084, .103], [.037, .456, .037], [0, 0, side * .22]);
    part(body, plate([[0, .06], [.295, .23], [.608, -.012], [.40, -.24], [.12, -.14]], .044), silk,
      [side * .10, .03, -.006], [side, 1, 1], [-.19, side * .24, side * .11]);
    part(body, plate([[.13, -.10], [.41, -.22], [.57, -.04], [.38, -.29]], .009), bronze,
      [side * .10, .03, .04], [side, 1, 1], [-.19, side * .24, side * .11]);
    part(banner, plate([[.015, .096], [.178, .12], [.309, -.49], [.234, -.65], [.136, -.48], [.14, -.36]], .043), thread,
      [side * .079, 0, -.08], [side, 1, 1], [side * .26, side * .16, -side * .24]);
    part(banner, diamond, orange, [side * .284, -.532, -.092], [.042, .09, .032], [0, 0, side * .32]);
  }
  return (time, motion, alert) => {
    body.position.y = .89 + Math.sin(time * 3.4) * .09 + alert * .14;
    body.rotation.x = motion * .19 + Math.sin(time * 2.1) * .06;
    body.rotation.z = Math.cos(time * 2.95) * .084;
    banner.rotation.x = -motion * .69 - Math.sin(time * 4.5) * .17;
    banner.rotation.z = Math.sin(time * 4.07) * .12;
    const pulse = 1 + alert * .21 + Math.sin(time * 11) * .035;
    ember.scale.set(pulse, pulse, pulse);
  };
}

function buildCrane(root, { part, sphere, stone, diamond }) {
  const porcelain = matte(0xe8effb, .62);
  const lilac = matte(0x9e9cd0, .71);
  const ink = matte(0x353956, .81);
  const red = matte(0xb96366, .72);
  const amber = matte(0xd19d67, .52);
  const spark = illuminated(0xd9c9ff);
  const body = pivot(root, 0, .97, 0);
  const head = pivot(body, 0, .13, .25);
  part(body, sphere, porcelain, [0, .03, -.036], [.246, .215, .467], [-.18, 0, 0]);
  part(body, stone, lilac, [0, -.107, .17], [.244, .117, .239], [0, 0, .2]);
  part(body, stone, ink, [0, .065, -.45], [.263, .089, .35], [.18, 0, 0]);
  part(head, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -.12, -.13), new THREE.Vector3(0, .11, -.04), new THREE.Vector3(0, .35, -.06),
    new THREE.Vector3(0, .53, .022), new THREE.Vector3(0, .51, .19),
  ]), 10, .087, 7), porcelain, [0, 0, 0], [1, 1, 1]);
  part(head, sphere, porcelain, [0, .536, .183], [.136, .137, .205]);
  part(head, stone, red, [0, .647, .145], [.104, .071, .141]);
  part(head, diamond, amber, [0, .505, .394], [.066, .071, .237], [.11, 0, 0]);
  const wings = [];
  for (const side of [-1, 1]) {
    part(head, diamond, ink, [side * .110, .578, .246], [.025, .032, .049], [0, side * .33, 0]);
    part(body, stone, amber, [side * .096, -.212, -.365], [.038, .057, .32], [.42, side * .10, 0]);
    const hinge = pivot(body, side * .146, .091, .05);
    part(hinge, plate([[0, -.29], [.38, -.44], [.95, -.35], [1.26, -.14], [.92, .02], [.57, .30], [.14, .22]], .042),
      porcelain, [0, 0, 0], [side, 1, 1], [-Math.PI / 2, 0, 0]);
    part(hinge, plate([[.38, -.27], [.93, -.337], [1.23, -.126], [.91, .08], [.67, .13], [.52, -.01]], .017),
      lilac, [0, .043, 0], [side, 1, 1], [-Math.PI / 2, 0, 0]);
    for (let feather = 0; feather < 5; feather++) {
      const x = .48 + feather * .16;
      part(hinge, plate([[x, -.04 + feather * .06], [x + .28, .37 - feather * .061], [x + .13, .509 - feather * .078], [x - .08, .14]], .017),
        feather < 2 ? lilac : ink, [0, -.009, 0], [side, 1, 1], [-Math.PI / 2, 0, 0]);
    }
    part(hinge, diamond, spark, [side * .69, .068, -.119], [.168, .023, .053], [0, side * .31, 0]);
    wings.push({ hinge, side });
  }
  return (time, motion, alert) => {
    const wingBeat = Math.sin(time * (5.4 + motion * 1.1));
    body.position.y = .86 + wingBeat * .105 + alert * .17;
    body.rotation.x = -.07 + motion * .14;
    head.rotation.y = .17 * Math.cos(time * 1.58);
    head.rotation.x = -.05 + Math.sin(time * 2.6) * .08;
    for (const { hinge, side } of wings) {
      hinge.rotation.z = side * (.15 + wingBeat * (.38 + motion * .22));
      hinge.rotation.y = side * (motion * .18 + Math.cos(time * 5.7) * .13);
    }
  };
}

const builders = { fox: buildFox, spirit: buildSpirit, crane: buildCrane };
const elevations = { fox: .025, spirit: .06, crane: .10 };
const sockets = { fox: .86, spirit: 1.13, crane: 1.27 };
const trailColors = { fox: 0x70def6, spirit: 0xff803e, crane: 0xba99ff };

function discShadow() {
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 uvHere; void main(){uvHere=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 uvHere;
      void main(){
        float edge=length((uvHere-.5)*2.);
        gl_FragColor=vec4(.025,.021,.042,(1.-smoothstep(.16,1.,edge))*.36);
      }`,
  });
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 1.65), material);
  disc.rotation.x = -Math.PI / 2;
  return disc;
}

export function createCompanionVisual(scene, getGroundHeight) {
  const follower = new THREE.Group();
  follower.name = '伴生灵宠';
  const shadow = discShadow();
  const signalMaterial = new THREE.MeshBasicMaterial({ color: 0xecd7a6, transparent: true, opacity: .62, depthWrite: false, toneMapped: false });
  const signal = new THREE.Mesh(new THREE.RingGeometry(.54, .61, 40), signalMaterial);
  signal.rotation.x = -Math.PI / 2;
  const attention = new THREE.Mesh(new THREE.OctahedronGeometry(.17), signalMaterial);
  const traceMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: .89, depthWrite: false, toneMapped: false });
  const trailShapes = {
    fox: new THREE.OctahedronGeometry(1), spirit: new THREE.IcosahedronGeometry(1), crane: new THREE.TetrahedronGeometry(1),
  };
  const trail = new THREE.InstancedMesh(trailShapes.fox, traceMaterial, 6);
  trail.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  trail.frustumCulled = false;
  const dummy = new THREE.Object3D();
  const target = new THREE.Vector3();
  const side = new THREE.Vector3();
  const movement = new THREE.Vector3();
  const from = new THREE.Vector3();
  const to = new THREE.Vector3();
  const lastPlayer = new THREE.Vector3();
  const arcAcross = new THREE.Vector3();
  const models = new Map();
  const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let active;
  let id;
  let initialized = false;
  let flightAge = Infinity;
  let animationTime = 0;
  let primaryPose = 0;
  scene.add(follower, shadow, signal, trail);
  follower.add(attention);

  function hide() {
    initialized = false;
    follower.visible = shadow.visible = trail.visible = signal.visible = attention.visible = false;
    flightAge = Infinity;
  }

  function equip(selected) {
    if (selected === id) return;
    if (active) active.root.visible = false;
    id = Object.hasOwn(builders, selected) ? selected : null;
    active = null;
    hide();
    if (!id) return;
    if (!models.has(id)) {
      const root = pivot(follower);
      root.name = companionSpecies[id].name;
      const pieces = kit();
      const pose = builders[id](root, pieces);
      pieces.finish();
      models.set(id, { root, pose });
    }
    active = models.get(id);
    active.root.visible = true;
    trail.geometry = trailShapes[id];
    traceMaterial.color.setHex(trailColors[id]);
  }

  function strike(point) {
    if (!active || !initialized || !point || !Number.isFinite(point.x) || !Number.isFinite(point.z)) return;
    from.copy(follower.position);
    from.y += sockets[id];
    to.set(point.x, (Number.isFinite(point.y) ? point.y : getGroundHeight(point.x, point.z)) + .54, point.z);
    arcAcross.set(from.z - to.z, 0, to.x - from.x).normalize();
    flightAge = 0;
  }

  function updateTrail(dt, still) {
    flightAge += dt;
    const duration = id === 'crane' ? .20 : .37;
    const phase = Math.min(1, flightAge / duration);
    trail.visible = flightAge <= duration + .15;
    if (!trail.visible) return;
    traceMaterial.opacity = .92 * (1 - Math.max(0, (flightAge - duration) / .15));
    trail.count = still ? 1 : 6;
    for (let i = 0; i < trail.count; i++) {
      const t = Math.max(0, phase - i * .082);
      dummy.position.lerpVectors(from, to, t);
      if (!still) {
        const angle = Math.sin(t * Math.PI);
        dummy.position.y += angle * (id === 'fox' ? .26 : .51);
        if (id === 'crane') dummy.position.addScaledVector(arcAcross, angle * Math.sin(t * 27) * .30);
      }
      const width = .155 * (1 - i / trail.count * .77) * (1 + Math.max(0, phase - .8) * 2);
      dummy.scale.set(width, width * (id === 'crane' ? 2.4 : id === 'fox' ? 1.27 : .76), width);
      dummy.rotation.set(.5 + t, t * 6 + i * .7, id === 'fox' ? .1 : -.49);
      dummy.updateMatrix();
      trail.setMatrixAt(i, dummy.matrix);
    }
    trail.instanceMatrix.needsUpdate = true;
  }

  function update(dt, time, player, heading, hint, moving = 0) {
    if (!active) return;
    const still = reducedMotion?.matches ?? false;
    const motion = Math.max(0, Math.min(1, moving || 0));
    const step = Math.max(0, Math.min(.12, dt));
    if (!still && Number.isFinite(time)) animationTime = time;
    side.set(-heading.z, 0, heading.x).normalize();
    target.copy(player).addScaledVector(heading, -(1.01 + .48 * motion));
    target.addScaledVector(side, 1.47 + Math.sin(animationTime * 2.31) * .24 * (1 - motion));
    target.y = getGroundHeight(target.x, target.z) + elevations[id];

    const snap = !initialized || lastPlayer.distanceToSquared(player) > 83 || follower.position.distanceToSquared(target) > 105;
    if (snap) {
      follower.position.copy(target);
      flightAge = Infinity;
    } else {
      follower.position.lerp(target, 1 - Math.exp(-step * (5.1 + motion * 2.0)));
    }
    lastPlayer.copy(player);
    movement.copy(target).sub(follower.position);
    const looks = movement.x * movement.x + movement.z * movement.z > .075 ? movement : heading;
    const yaw = Math.atan2(looks.x, looks.z);
    if (snap) follower.rotation.y = yaw;
    else follower.rotation.y += Math.atan2(Math.sin(yaw - follower.rotation.y), Math.cos(yaw - follower.rotation.y)) * (1 - Math.exp(-step * 12));
    initialized = follower.visible = shadow.visible = true;
    shadow.position.set(follower.position.x, getGroundHeight(follower.position.x, follower.position.z) + .029, follower.position.z);
    shadow.scale.setScalar(id === 'fox' ? 1 : .78);

    const noticed = Boolean(hint && Number.isFinite(hint.x) && Number.isFinite(hint.z));
    primaryPose += (Number(noticed) - primaryPose) * (snap ? 1 : 1 - Math.exp(-step * 7));
    active.pose(animationTime, still ? 0 : motion, primaryPose);
    signal.visible = attention.visible = noticed;
    if (noticed) {
      signal.position.set(hint.x, getGroundHeight(hint.x, hint.z) + .047, hint.z);
      signal.scale.setScalar(1.07 + .19 * Math.sin(animationTime * 5));
      attention.position.set(0, sockets[id] + .54 + Math.sin(animationTime * 5) * .08, 0);
      attention.rotation.y = animationTime * 1.8;
      signalMaterial.opacity = .63 + Math.sin(animationTime * 5) * .14;
    }
    updateTrail(step, still);
  }

  hide();
  return { equip, update, strike, hide, get position() { return follower.position; } };
}
