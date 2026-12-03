import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildSaltKeeper, buildTideGuardian, buildTideSentinel } from './tide-actors.js';

const sphere = new THREE.SphereGeometry(1, 12, 8);
const stone = new THREE.IcosahedronGeometry(1, 0);
const beveledStone = new THREE.IcosahedronGeometry(1, 1);
const elements = {
  frost: new THREE.Color('#9ef8ff'),
  fire: new THREE.Color('#ff8d55'),
  thunder: new THREE.Color('#c4a9ff'),
};
const hitLight = new THREE.Color('#ffbb9c');
const matteBatch = new THREE.MeshStandardMaterial({ roughness: .79, side: THREE.DoubleSide, vertexColors: true });
const enamelBatch = new THREE.MeshStandardMaterial({ roughness: .43, metalness: .33, side: THREE.DoubleSide, vertexColors: true });

function painted(color, roughness = 0.8, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, side: THREE.DoubleSide });
}

function glow(color) {
  return new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, toneMapped: false });
}

function pivot(parent, x = 0, y = 0, z = 0) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);
  return group;
}

function model(parent, geometry, material, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.rotation.set(rx, ry, rz);
  parent.add(mesh);
  return mesh;
}

// Elliptical sections with individually authored centers provide cloth folds and curved horns.
function sections(rows, sides = 10, folds = 0) {
  const vertices = [];
  const triangles = [];
  for (let row = 0; row < rows.length; row++) {
    const [y, x, z, width, depth] = rows[row];
    for (let index = 0; index < sides; index++) {
      const angle = index / sides * Math.PI * 2;
      const fold = 1 + folds * Math.cos(angle * 5 + row * 0.69);
      vertices.push(x + Math.cos(angle) * width * fold, y, z + Math.sin(angle) * depth * fold);
      if (row === 0) continue;
      const a = (row - 1) * sides + index;
      const b = (row - 1) * sides + (index + 1) % sides;
      triangles.push(a, a + sides, b, b, a + sides, b + sides);
    }
  }
  const last = (rows.length - 1) * sides;
  for (let index = 1; index < sides - 1; index++) {
    triangles.push(0, index, index + 1, last, last + index + 1, last + index);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  return geometry;
}

function thread(parent, points, width, material, segments = 9) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  return model(parent, new THREE.TubeGeometry(curve, segments, width, 4, false), material, 0, 0, 0);
}

function cloth(parent, points, material) {
  const vertices = points.flat();
  const triangles = [];
  for (let index = 0; index < points.length - 2; index += 2) {
    triangles.push(index, index + 1, index + 2, index + 1, index + 3, index + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  return model(parent, geometry, material, 0, 0, 0);
}

function plate(parent, points, depth, material, x, y, z, rz = 0) {
  const shape = new THREE.Shape();
  points.forEach(([px, py], index) => index === 0 ? shape.moveTo(px, py) : shape.lineTo(px, py));
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelSegments: 1, steps: 1, bevelSize: depth * 0.25, bevelThickness: depth * 0.24,
  });
  return model(parent, geometry, material, x, y, z, 1, 1, 1, 0, 0, rz);
}

// Joint-local vertex colors let cloth and stone details share a draw while the joints stay articulated.
function batch(group) {
  const byMaterial = new Map();
  for (const child of [...group.children]) {
    if (child.isGroup) {
      batch(child);
      continue;
    }
    if (!child.isMesh) continue;
    child.updateMatrix();
    const geometry = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
    geometry.deleteAttribute('uv');
    geometry.clearGroups();
    geometry.applyMatrix4(child.matrix);
    let material = child.material;
    if (material.isMeshStandardMaterial) {
      const colors = new Float32Array(geometry.attributes.position.count * 3);
      for (let index = 0; index < colors.length; index += 3) material.color.toArray(colors, index);
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      material = material.metalness >= .15 ? enamelBatch : matteBatch;
    }
    if (!byMaterial.has(material)) byMaterial.set(material, []);
    byMaterial.get(material).push(geometry);
    group.remove(child);
    if (![sphere, stone, beveledStone].includes(child.geometry)) child.geometry.dispose();
  }
  for (const [material, parts] of byMaterial) {
    const mesh = new THREE.Mesh(parts.length === 1 ? parts[0] : mergeGeometries(parts), material);
    mesh.castShadow = material.isMeshStandardMaterial;
    group.add(mesh);
    if (parts.length > 1) parts.forEach(part => part.dispose());
  }
}

function ease(current, target, dt, rate = 18) {
  return THREE.MathUtils.lerp(current, target, 1 - Math.exp(-rate * dt));
}

export function createHero() {
  const object = new THREE.Group();
  object.name = '白衣剑修';
  const body = pivot(object);
  const ivory = painted('#e4dbc4');
  const moon = painted('#97c4d0');
  const dark = painted('#263e51');
  const midnight = painted('#111b27');
  const skin = painted('#cfa58d');
  const gilt = painted('#bba376', 0.36, 0.55);
  const enamel = painted('#345a72', 0.36, 0.5);
  const energy = glow(elements.frost);
  const bladeWhite = glow('#e1fbff');

  model(body, sections([
    [1.03, 0, 0, .185, .124], [1.14, 0, -.012, .172, .13],
    [1.35, 0, .005, .22, .13], [1.48, 0, -.01, .237, .115], [1.59, 0, 0, .138, .087],
  ], 14, .032), ivory, 0, 0, 0);
  model(body, sections([
    [1.045, 0, 0, .198, .143], [1.13, 0, 0, .179, .141],
  ], 12), dark, 0, 0, 0);
  plate(body, [[-.073, 0], [0, .068], [.073, 0], [0, -.053]], .014, gilt, .012, 1.08, .143);
  model(body, stone, energy, .012, 1.08, .166, .031, .031, .013);
  thread(body, [[-.129, 1.573, .078], [-.096, 1.49, .123], [.025, 1.366, .137], [.151, 1.26, .092]], .027, dark);
  thread(body, [[.126, 1.575, .075], [.105, 1.497, .114], [-.021, 1.384, .141], [-.138, 1.207, .103]], .034, moon);
  thread(body, [[.126, 1.574, .083], [.105, 1.497, .144], [-.021, 1.384, .174], [-.138, 1.207, .128]], .007, gilt);
  thread(body, [[-.147, 1.15, .099], [.014, 1.138, .147], [.166, 1.122, .082]], .009, gilt);
  thread(body, [[-.185, 1.052, .069], [.0, 1.044, .147], [.186, 1.061, .061]], .008, moon);

  const head = pivot(body, 0, 1.67, .013);
  model(head, sphere, skin, 0, .044, 0, .13, .17, .126);
  model(head, sphere, midnight, 0, .115, -.035, .145, .139, .141);
  model(head, sphere, midnight, 0, .201, -.11, .1, .077, .096, .27);
  model(head, stone, gilt, .028, .212, -.155, .132, .012, .02, -.12, .15, -.13);
  model(head, sphere, dark, -.079, .081, .09, .05, .104, .04, -.05, .12, -.29);
  model(head, sphere, midnight, .08, .095, .082, .058, .097, .056, .02, -.13, -.37);
  for (const side of [-1, 1]) {
    model(head, sphere, skin, side * .123, .017, -.01, .031, .049, .035);
    model(head, sphere, midnight, side * .05, .032, .115, .025, .006, .009);
  }
  const ponytail = pivot(head, 0, .172, -.145);
  thread(ponytail, [[0, .01, 0], [.028, -.076, -.048], [.055, -.19, -.11], [.02, -.33, -.13]], .041, midnight);
  thread(ponytail, [[.011, -.126, -.06], [-.02, -.225, -.12], [-.043, -.365, -.139]], .018, dark);
  model(ponytail, sphere, gilt, .013, -.026, -.031, .047, .023, .04, -.3, 0, -.2);

  const coatTails = [];
  const scarf = pivot(body, 0, 1.54, -.095);
  model(body, sections([[1.45, 0, -.009, .141, .083], [1.51, 0, -.003, .142, .108], [1.592, 0, -.013, .128, .093]], 12), moon, 0, 0, 0);
  for (const side of [-1, 1]) {
    const tail = pivot(body, side * .073, 1.045, 0);
    const panels = [
      [-.09, 0, -.045], [.09, 0, -.081], [-.15 * side, -.26, -.1], [.158 * side, -.26, -.134],
      [-.26 * side, -.57, -.21], [.21 * side, -.6, -.15], [-.247 * side, -.83, -.20], [.148 * side, -.748, -.22],
    ];
    if (side === -1) {
      panels[0][0] = .09;
      panels[1][0] = -.09;
    }
    cloth(tail, panels, ivory);
    for (const seam of [0, 1]) {
      thread(tail, panels.filter((_, index) => index % 2 === seam), .012, seam === 0 ? moon : dark);
    }
    const front = pivot(body, side * .096, 1.052, .08);
    cloth(front, [
      [-.081, 0, .028], [.081, 0, .026], [-.11, -.24, .069], [.11, -.24, .074],
      [-.142, -.46, .044], [.12, -.52, .109], [-.132, -.69, .05], [.15, -.775, .068],
    ], side === 1 ? moon : ivory);
    thread(front, [[-.081, 0, .031], [-.11, -.24, .072], [-.142, -.46, .046], [-.132, -.69, .053]], .009, gilt);
    coatTails.push({ tail, front, side });
    const trailing = side === 1 ? 1 : .84;
    cloth(scarf, [
      [side * .024, .024, -.01], [side * .093, .073, -.011],
      [side * .122, -.08, -.21 * trailing], [side * .234, -.039, -.24 * trailing],
      [side * .19, -.093, -.43 * trailing], [side * .33, -.075, -.46 * trailing],
      [side * .369, -.194, -.65 * trailing], [side * .398, -.15, -.62 * trailing],
    ], side === 1 ? moon : dark);
  }

  const legs = [-1, 1].map(side => {
    const hip = pivot(body, side * .108, .99, .01);
    model(hip, sphere, dark, 0, -.211, -.015, .077, .265, .074);
    const knee = pivot(hip, 0, -.459);
    model(knee, sections([
      [-.463, 0, .031, .065, .069], [-.338, 0, .018, .069, .07],
      [-.139, 0, 0, .076, .078], [.017, 0, 0, .078, .072],
    ], 9), midnight, 0, 0, 0);
    model(knee, sphere, midnight, 0, -.456, .052, .079, .073, .138);
    thread(knee, [[-.052, -.22, .034], [0, -.235, .076], [.061, -.208, .043]], .01, gilt, 4);
    return { hip, knee };
  });
  const arms = [-1, 1].map(side => {
    const shoulder = pivot(body, side * .216, 1.444, .003);
    model(shoulder, sphere, moon, side * .014, -.058, -.018, .11, .13, .128, 0, 0, -.2 * side);
    model(shoulder, sections([
      [-.225, side * .024, .01, .078, .081], [-.113, side * .011, 0, .098, .102], [.036, 0, 0, .092, .094],
    ], 10, .06), ivory, 0, 0, 0);
    const elbow = pivot(shoulder, side * .02, -.221, .01);
    model(elbow, sections([
      [-.242, 0, .014, .08, .078], [-.217, 0, .008, .092, .092], [-.117, 0, -.01, .13, .122], [.026, 0, 0, .077, .067],
    ], 12, .065), ivory, 0, 0, 0);
    model(elbow, sections([[-.254, 0, .014, .08, .078], [-.224, 0, .013, .087, .083]], 12), dark, 0, 0, 0);
    model(elbow, sections([[-.245, 0, .014, .084, .082], [-.235, 0, .013, .088, .083]], 12), gilt, 0, 0, 0);
    model(elbow, sphere, skin, 0, -.278, .015, .053, .064, .05);
    return { shoulder, elbow };
  });

  const sword = pivot(arms[1].elbow, .017, -.278, .032);
  model(sword, new THREE.CylinderGeometry(.024, .026, .23, 8), midnight, 0, .023, 0);
  model(sword, stone, gilt, 0, -.118, 0, .052, .06, .034);
  plate(sword, [[-.152, -.022], [-.157, .042], [-.064, .027], [0, .061], [.065, .027], [.151, .043], [.143, -.023], [0, -.007]], .026, gilt, 0, .139, -.015);
  plate(sword, [[-.059, 0], [-.068, .124], [-.045, .73], [-.025, .902], [0, 1.047], [.032, .891], [.055, .701], [.066, .128], [.056, 0]], .016, enamel, 0, .181, -.008);
  // Both blade faces remain visible when the camera follows behind the sword cultivator.
  for (const face of [-1, 1]) {
    cloth(sword, [[-.026, .202, .018 * face], [.025, .202, .018 * face], [-.021, .552, .018 * face], [.019, .563, .018 * face], [-.011, .995, .018 * face], [.01, .995, .018 * face], [0, 1.19, .017 * face], [0, 1.2, .017 * face]], energy);
  }
  thread(sword, [[-.066, .249, 0], [-.061, .62, 0], [-.043, .94, 0], [0, 1.23, 0], [.045, .957, 0], [.057, .64, 0], [.071, .249, 0]], .01, bladeWhite, 19);
  const charm = pivot(sword, 0, -.116);
  thread(charm, [[0, 0, 0], [-.055, -.073, -.035], [-.079, -.165, -.028]], .009, gilt, 6);
  model(charm, stone, energy, -.078, -.174, -.028, .021, .039, .022, 0, 0, -.19);

  batch(object);
  let stride = 0;
  function update(dt, time, pose) {
    const { moving = 0, attack = 0, dash = 0, skill = 0, hit = 0, dead = false, combo = 0, element = 'frost' } = pose;
    stride += dt * (5 + moving * 8);
    const step = Math.sin(stride) * moving;
    const sweep = attack > 0 ? Math.sin(Math.PI * attack) : 0;
    const cast = skill > 0 ? Math.sin(Math.PI * skill) : 0;
    body.position.y = ease(body.position.y, -dash * .16 + hit * .025 + Math.abs(step) * .036 + Math.sin(time * 3.4) * .014, dt);
    body.rotation.x = ease(body.rotation.x, moving * .12 + dash * .49 - hit * .26 - cast * .14, dt);
    body.rotation.z = ease(body.rotation.z, dead ? -1.37 : step * .067 - sweep * .12, dt);
    body.position.x = ease(body.position.x, dead ? .34 : 0, dt);
    body.position.y = dead ? ease(body.position.y, -.14, dt, 6) : body.position.y;
    head.rotation.x = -body.rotation.x * .62 - cast * .14;
    scarf.rotation.x = -.43 - moving * .42 - dash * .34 + Math.sin(time * 4.7) * .2;
    scarf.rotation.y = Math.sin(time * 3.1) * .19 + step * .18;
    ponytail.rotation.x = -moving * .75 + Math.sin(time * 5.4) * .18;
    ponytail.rotation.z = step * .19 + Math.sin(time * 3.1) * .15;
    for (const [index, leg] of legs.entries()) {
      const cycle = index === 0 ? step : -step;
      leg.hip.rotation.x = cycle * .63 - dash * .23;
      leg.knee.rotation.x = Math.max(0, -cycle) * .76 + dash * .14;
    }
    coatTails.forEach(({ tail, front, side }) => {
      tail.rotation.x = -.13 - moving * .46 - dash * .72 + Math.sin(time * 4.5 + side) * .11;
      tail.rotation.z = side * (.08 + moving * .16) + step * .16;
      front.rotation.x = side * step * .49 - dash * .54;
      front.rotation.z = -side * .08 + step * .09;
    });
    arms[0].shoulder.rotation.set(step * .48 - cast * 1.68 + dash * .3, -.2, -.14 - cast * .3);
    arms[0].elbow.rotation.x = -.28 - cast * .29;
    const strikeDirection = combo % 3 === 2 ? -1 : 1;
    arms[1].shoulder.rotation.set(-.23 - step * .29 - sweep * 1.13 - cast * 1.28 + dash * .83, (.51 - attack * 1.84) * sweep * strikeDirection, .24 + sweep * .57 + cast * .31);
    arms[1].elbow.rotation.x = -.27 - sweep * .65 - cast * .35;
    sword.rotation.set(1.11 - sweep * 1.48 - cast * 1.15, sweep * .44 * strikeDirection, -.92 + sweep * 1.82 * strikeDirection - dash * .57);
    charm.rotation.x = Math.sin(time * 8 + step) * .32 + moving * .47;
    energy.color.copy(elements[element] ?? elements.frost).lerp(hitLight, hit * .7);
  }
  update(1, 0, {});
  function dispose() {
    const personalMaterials = new Set();
    object.traverse((mesh) => {
      if (!mesh.isMesh) return;
      mesh.geometry.dispose();
      if (mesh.material !== matteBatch && mesh.material !== enamelBatch) personalMaterials.add(mesh.material);
    });
    for (const material of personalMaterials) material.dispose();
  }
  return { object, update, dispose, visualRig: { body, sword } };
}

function buildBeast(object, warm) {
  const body = pivot(object);
  const hide = painted(warm ? '#482a2c' : '#2c475d');
  const fur = painted(warm ? '#a54e3b' : '#688a9a');
  const armor = painted(warm ? '#261c25' : '#27364d');
  const frost = painted(warm ? '#9d5d43' : '#a0bfcd', .57, .16);
  const accents = glow(warm ? '#ff742e' : '#76efff');
  const accentsColor = accents.color.clone();
  const ivory = painted(warm ? '#dac1ac' : '#dbe8e4');
  const beef = warm ? 1.17 : 1;
  const height = warm ? .86 : 1;
  const sharp = warm ? 1.08 : 1;
  model(body, beveledStone, hide, 0, .815 * height, -.11, .461 * beef, .37 * height, .717 * sharp, -.16);
  model(body, beveledStone, fur, 0, .865 * height, .29, .392 * beef, .392 * height, .413, .33);
  model(body, beveledStone, armor, 0, .729 * height, -.459, .348 * beef, .249 * height, .37, -.16);
  model(body, beveledStone, fur, 0, .638 * height, .457, .29 * beef, .284 * height, .32, .24);
  for (const side of [-1, 1]) {
    for (let index = 0; index < 5; index++) {
      const shift = Math.sin(index * 1.6 + side * .13);
      const z = .37 - index * .224;
      model(body, stone, index % 2 === 0 ? armor : fur, side * (.286 + shift * .04) * beef, (.92 + shift * .073) * height, z, .214, .173, .272, index * .065, side * .19, -.3 * side);
      if (index < 4) {
        model(body, stone, frost, side * (.211 + shift * .021), (1.15 + shift * .073) * height, z, .112, (warm ? .21 : .154) - index * .017, .122, -.54, side * .12, -.53 * side);
        thread(body, [[side * .38 * beef, (1.045 + shift * .073) * height, z + .064], [side * .394 * beef, (.98 + shift * .073) * height, z + .011], [side * .402 * beef, (.997 + shift * .073) * height, z - .076]], warm ? .016 : .011, accents, 5);
      }
    }
  }
  for (let index = 0; index < 5; index++) {
    model(body, stone, index % 2 === 0 ? frost : armor, 0, (1.211 - index * .038) * height, .33 - index * .214, .122 * beef, (warm ? .31 : .208) - index * .018, .178, -.58);
  }

  const head = pivot(body, 0, 1.005 * height, .552);
  model(head, beveledStone, fur, 0, .063, .145, .30 * beef, .257, .345, -.17);
  model(head, stone, armor, 0, .136, .251, .278 * beef, .166, .268, -.13);
  model(head, beveledStone, hide, 0, -.039, .401, .185 * beef, .136, .247 * sharp, .14);
  model(head, stone, armor, 0, -.003, .611 * sharp, .136 * beef, .088, .081, .25);
  const jaw = pivot(head, 0, -.138, .182);
  model(jaw, beveledStone, armor, 0, 0, .198, .17 * beef, .062, .252);
  for (const side of [-1, 1]) {
    model(head, beveledStone, frost, side * .207 * beef, .019, .221, .122, .15, .206, .39, side * .66, side * -.2);
    model(head, stone, hide, side * .199 * beef, .109, .393, .103, .065, .054, -.24, side * .4, -.28 * side);
    model(head, stone, accents, side * .205 * beef, .102, .429, .073, .022, .021, 0, side * .51, -.28 * side);
    if (warm) {
      model(head, sections([[0, 0, 0, .08, .08], [.157, 0, .015, .064, .055], [.267, .073 * side, .001, .045, .038], [.33, .114 * side, -.033, .001, .001]], 7), ivory, side * .168, -.128, .434, 1, 1, 1, -.76, 0, -.22 * side);
      model(head, stone, armor, side * .199, .259, .014, .103, .163, .12, -.39, 0, -.52 * side);
    } else {
      model(head, sections([[0, 0, 0, .107, .09], [.15, 0, -.032, .075, .058], [.304, .05 * side, -.065, .003, .003]], 5), fur, side * .182, .185, .105, 1, 1, 1, -.18, 0, -.29 * side);
      plate(head, [[-.043, 0], [.041, .02], [.016 * side, .167]], .012, armor, side * .198, .236, .157, -.29 * side);
      model(head, stone, ivory, side * .107, -.147, .465, .021, .073, .022, -.15);
    }
  }

  const tail = pivot(body, 0, .869 * height, -.638);
  const tailTip = pivot(tail, .016, -.105, -.26);
  model(tail, beveledStone, hide, .013, -.052, -.13, .125 * beef, .116, .236, -.37);
  model(tailTip, beveledStone, fur, .05, -.09, -.151, .105, .086, .22, -.49, -.37);
  model(tailTip, stone, warm ? accents : frost, .11, -.169, -.287, .089, .11, .154, -.57, -.39);

  const legs = [];
  for (const front of [true, false]) {
    for (const side of [-1, 1]) {
      const hip = pivot(body, side * (front ? .282 : .27) * beef, (front ? .82 : .692) * height, front ? .387 : -.52);
      model(hip, beveledStone, front ? hide : fur, side * .022, -.155, front ? -.007 : -.054, front ? .133 : .159, (front ? .237 : .214) * height, front ? .142 : .193, front ? -.09 : .37);
      model(hip, stone, armor, side * .081, -.116, .038, .117, .179 * height, .132, -.08, 0, -.18 * side);
      const knee = pivot(hip, side * .015, -.33 * height, front ? -.038 : .015);
      model(knee, beveledStone, hide, 0, -.199 * height, -.038, .087, .231 * height, .084, front ? .16 : -.22);
      model(knee, stone, frost, side * .024, -.074 * height, .016, .089, .112, .103, .14);
      model(knee, beveledStone, armor, 0, -.429 * height, .012, .123 * beef, .078, .144, .13);
      for (let toe = -1; toe <= 1; toe++) {
        model(knee, stone, warm ? ivory : frost, toe * .058, -.442 * height, .14, .027, .026, .049, .3);
      }
      legs.push({ hip, knee, front, side });
    }
  }
  let gait = warm ? 1.2 : 0;
  return (dt, time, pose) => {
    const { moving = 0, attack = 0, skill = 0, hit = 0, dead = false } = pose;
    gait += dt * (4 + moving * (warm ? 8 : 11));
    const chomp = attack > 0 ? Math.sin(attack * Math.PI) : 0;
    const charge = skill > 0 ? Math.sin(skill * Math.PI) : 0;
    const wave = Math.sin(gait);
    body.position.y = ease(body.position.y, Math.abs(wave) * moving * .051 - charge * .134 + chomp * .1 - (dead ? .12 : 0), dt);
    body.rotation.x = ease(body.rotation.x, chomp * .38 - hit * .22 - charge * .21, dt);
    body.rotation.z = ease(body.rotation.z, dead ? 1.36 : wave * moving * .049 + hit * .19, dt, dead ? 6 : 16);
    body.position.x = ease(body.position.x, dead ? -.26 : 0, dt);
    head.rotation.x = .03 + Math.sin(time * 4) * .067 - chomp * .31 + charge * .2;
    head.rotation.z = wave * moving * .093 + hit * .15;
    jaw.rotation.x = chomp * .57 + charge * .31 + (1 + Math.sin(time * 3)) * .058;
    tail.rotation.y = Math.sin(time * 6) * (.33 + moving * .26);
    tail.rotation.x = -.16 + Math.sin(time * 5) * .16 + charge * .53;
    tailTip.rotation.y = Math.sin(time * 6 - 1.7) * .43;
    legs.forEach(({ hip, knee, front, side }) => {
      const sign = front ? side : -side;
      const cycle = sign * wave * moving;
      hip.rotation.x = cycle * .58 + (front ? -chomp * .55 : charge * .21);
      knee.rotation.x = Math.max(0, -cycle) * .57 + (front ? chomp * .21 : .19);
    });
    accents.color.copy(accentsColor).lerp(hitLight, Math.min(1, hit * .8 + charge * .49));
  };
}

function buildGuardian(object) {
  const body = pivot(object);
  const slate = painted('#344459');
  const ink = painted('#172738');
  const pale = painted('#68899c', .67, .09);
  const armor = painted('#45727d', .4, .31);
  const frost = painted('#b1dce7', .35, .19);
  const brass = painted('#b7925b', .47, .5);
  const blade = glow('#91edff');
  const glint = glow('#ecfaff');
  const restColor = blade.color.clone();

  model(body, beveledStone, ink, 0, 1.63, .004, .553, .413, .379, -.03);
  model(body, beveledStone, slate, .02, 2.282, .008, .755, .633, .457, .055, -.12);
  model(body, stone, pale, 0, 2.365, .207, .754, .457, .36, -.13, .21);
  plate(body, [[-.49, .21], [-.34, .373], [0, .294], [.37, .379], [.502, .19], [.26, -.183], [0, -.322], [-.29, -.148]], .139, armor, 0, 2.44, .324);
  plate(body, [[-.19, .04], [0, .247], [.19, .04], [0, -.204]], .061, brass, 0, 2.423, .506);
  model(body, stone, blade, 0, 2.462, .58, .117, .159, .086, .06, 0, .04);
  model(body, stone, glint, .012, 2.476, .634, .036, .091, .036, .2, .49);
  plate(body, [[-.327, .142], [0, .226], [.348, .159], [.393, -.007], [0, -.095], [-.39, -.005]], .117, armor, 0, 1.685, .262);

  for (const side of [-1, 1]) {
    for (let index = 0; index < 3; index++) {
      model(body, stone, index % 2 ? armor : slate, side * (.412 + .036 * index), 2.03 - index * .134, .27, .217, .137, .19, 0, side * .26, side * .32);
    }
    thread(body, [[side * .06, 2.257, .513], [side * .18, 2.142, .498], [side * .341, 2.198, .482], [side * .435, 2.003, .384]], .019, blade, 8);
    thread(body, [[side * .32, 2.619, .487], [side * .399, 2.587, .491], [side * .431, 2.497, .451]], .018, brass, 5);
  }

  const head = pivot(body, 0, 2.857, .052);
  model(head, beveledStone, slate, 0, .19, 0, .379, .389, .316, -.05);
  model(head, stone, frost, 0, .213, .172, .298, .273, .219, .11, .14);
  plate(head, [[-.239, .264], [0, .345], [.239, .264], [.187, .009], [.08, -.136], [-.081, -.136], [-.187, .009]], .109, armor, 0, .08, .248);
  model(head, stone, ink, 0, .158, .368, .218, .126, .062, .02);
  model(head, stone, blade, 0, .292, .363, .044, .096, .044, -.09, .1, .06);
  for (const side of [-1, 1]) {
    model(head, sphere, blade, .098 * side, .169, .424, .086, .025, .037, 0, 0, .27 * side);
    model(head, stone, pale, side * .204, -.003, .241, .103, .213, .122, -.23, 0, -.31 * side);
    model(head, sections([
      [0, 0, 0, .144, .121], [.151, side * .125, -.033, .141, .118], [.322, side * .207, -.047, .132, .113],
      [.52, side * .302, -.082, .079, .063], [.66, side * .282, -.12, .044, .042], [.79, side * .237, -.082, .004, .003],
    ], 7, .108), side === 1 ? frost : pale, side * .243, .314, -.021, 1, 1, 1, -.22);
    model(head, stone, brass, side * .389, .448, -.034, .142, .071, .141, -.23, 0, -.65 * side);
  }

  const mantle = pivot(body, 0, 2.646, -.33);
  for (const side of [-1, 1]) {
    cloth(mantle, [
      [0, 0, 0], [side * .45, .095, -.016], [side * .07, -.39, -.225], [side * .482, -.42, -.117],
      [side * .14, -.782, -.348], [side * .592, -.858, -.242], [side * .271, -1.329, -.26], [side * .453, -1.284, -.19],
    ], ink);
    thread(mantle, [[side * .45, .095, -.016], [side * .482, -.42, -.117], [side * .592, -.858, -.242], [side * .453, -1.284, -.19]], .018, armor);
    thread(mantle, [[side * .214, -.221, -.185], [side * .343, -.35, -.191], [side * .339, -.574, -.286], [side * .29, -.803, -.334]], .012, brass);
  }
  const limbs = [-1, 1].map(side => {
    const shoulder = pivot(body, side * .635, 2.523, -.008);
    const extra = side === 1 ? 1.16 : 1;
    model(shoulder, beveledStone, slate, side * .151, -.248, .01, .307 * extra, .451, .281, .1, side * .6, side * .21);
    model(shoulder, stone, armor, side * .152, .125, .066, .445 * extra, .293, .354, .13, side * .64, -.21 * side);
    model(shoulder, stone, pale, side * .343, .234, -.025, .329 * extra, .35, .326, .34, side * .63, -.48 * side);
    for (let index = 0; index < 3; index++) {
      model(shoulder, stone, index === 1 ? frost : pale, side * (.314 + index * .102), .391 - index * .043, -.009 - index * .071, .114, (.23 - index * .041) * extra, .125, -.218, side * .42, -.66 * side);
    }
    thread(shoulder, [[side * .092, .138, .328], [side * .263, .146, .342], [side * .287, .04, .334], [side * .373, -.143, .26]], .02, blade);
    const elbow = pivot(shoulder, side * .178, -.532, .018);
    model(elbow, beveledStone, ink, 0, -.226, 0, .252, .359, .263, -.11, 0, -.073 * side);
    model(elbow, stone, slate, side * .13, -.216, .091, .238, .334, .251, .29, .08 * side, .05);
    model(elbow, stone, armor, side * .169, -.317, .12, .212, .207, .225, .33, .22 * side);
    thread(elbow, [[side * .203, -.027, .229], [side * .14, -.154, .303], [side * .183, -.263, .323], [side * .058, -.389, .305]], .019, frost);
    const hand = pivot(elbow, side * .004, -.496, .02);
    model(hand, beveledStone, slate, 0, -.13, .056, .224, .221, .198, .18);
    for (let finger = -1; finger <= 1; finger++) {
      model(hand, sections([
        [-.372 + Math.abs(finger) * .035, finger * .1, .18, .003, .003],
        [-.306, finger * .125, .169, .047, .034], [-.18, finger * .105, .107, .067, .057],
      ], 6), finger === 0 ? frost : pale, 0, 0, 0);
    }
    const hip = pivot(body, side * .356, 1.59, 0);
    model(hip, beveledStone, ink, 0, -.275, -.025, .277, .431, .241, 0, 0, .16 * side);
    model(hip, stone, slate, side * .099, -.34, .086, .271, .446, .29, .16, side * .33, -.12 * side);
    model(hip, stone, armor, side * .13, -.446, .173, .20, .24, .2, -.12);
    const knee = pivot(hip, side * .097, -.668, .015);
    model(knee, beveledStone, slate, 0, -.312, -.001, .226, .423, .248, -.148, side * .25);
    model(knee, stone, armor, side * .108, -.153, .157, .172, .285, .211, .076, -.07 * side);
    model(knee, beveledStone, pale, 0, -.718, .103, .281, .205, .367, .001, .11 * side);
    plate(knee, [[-.153, .11], [.133, .105], [.195, 0], [0, -.092], [-.2, 0]], .091, slate, 0, -.69, .342);
    return { shoulder, elbow, hand, hip, knee, side };
  });
  let cadence = .24;
  return (dt, time, pose) => {
    const { moving = 0, attack = 0, skill = 0, hit = 0, dead = false, combo = 0 } = pose;
    cadence += dt * (2.8 + moving * 5.2);
    const stride = Math.sin(cadence) * moving;
    const strike = attack > 0 ? Math.sin(attack * Math.PI) : 0;
    const buildup = skill > 0 ? Math.sin(skill * Math.PI) : combo > 0 && combo % 3 === 0 ? strike : 0;
    body.position.y = ease(body.position.y, Math.abs(stride) * .118 + Math.sin(time * 2.2) * .034 - buildup * .21 - (dead ? .52 : 0), dt);
    body.rotation.x = ease(body.rotation.x, moving * .126 + strike * .37 - hit * .19 - buildup * .23, dt);
    body.rotation.z = ease(body.rotation.z, dead ? -1.39 : stride * .064 + strike * .15, dt, dead ? 4 : 15);
    body.position.x = ease(body.position.x, dead ? .54 : 0, dt, 6);
    head.rotation.x = -.141 + Math.sin(time * 2.2) * .055 - buildup * .21 + hit * .21;
    head.rotation.y = stride * .14 - strike * .19;
    mantle.rotation.x = -.236 - moving * .45 + Math.sin(time * 3.25) * .14;
    mantle.rotation.z = stride * .16;
    limbs.forEach(({ shoulder, elbow, hand, hip, knee, side }) => {
      const step = side * stride;
      shoulder.rotation.set(.051 + step * .3 - strike * (side === 1 ? 1.99 : .82) - buildup * .75, side * .34 * strike, side * (.18 + strike * .68 + buildup * .48));
      elbow.rotation.x = -.13 - strike * .46 - buildup * .62;
      hand.rotation.x = -.11 + Math.sin(time * 3.3 + side) * .105 + strike * .25;
      hip.rotation.x = step * .49 + buildup * .23;
      knee.rotation.x = Math.max(0, -step) * .63;
    });
    blade.color.copy(restColor).lerp(hitLight, hit * .79).multiplyScalar(1 + buildup * .74 + strike * .35);
  };
}

function buildWarden(object) {
  const body = pivot(object, 0, 0.19);
  const robe = painted('#2b2943', .83);
  const blueInk = painted('#27304c', .76);
  const lining = painted('#5f5278', .7);
  const silver = painted('#b4c2cf', .39, .29);
  const bronze = painted('#ae805e', .43, .43);
  const porcelain = painted('#ddd3c8', .41);
  const light = glow('#c7a8ff');
  const fire = glow('#ffce8c');
  const cold = light.color.clone();
  const warm = fire.color.clone();

  model(body, sections([
    [.85, 0, -.04, .39, .25], [1.2, 0, -.01, .52, .29], [1.72, 0, 0, .42, .27],
    [2.08, 0, 0, .63, .35], [2.51, 0, .014, .73, .33], [2.75, 0, -.01, .43, .25],
  ], 16, .076), robe, 0, 0, 0);
  plate(body, [[-.49,.23],[-.21,.35],[0,.26],[.21,.35],[.49,.23],[.20,-.26],[0,-.41],[-.20,-.26]],
    .095, blueInk, 0, 2.37, .28);
  for (const sign of [-1, 1]) {
    thread(body, [[0,1.95,.38],[sign*.24,2.24,.40],[sign*.28,2.46,.41],[sign*.53,2.59,.37]], .019, bronze);
    thread(body, [[sign*.11,2.06,.417],[sign*.22,2.21,.433],[sign*.18,2.38,.44]], .012, light);
  }
  plate(body, [[-.44,.055],[0,.13],[.44,.055],[.38,-.12],[0,-.16],[-.38,-.12]], .10, bronze, 0, 1.75, .24);
  model(body, stone, fire, .02, 1.72, .40, .091, .133, .052, 0, .4, .1);

  const head = pivot(body, 0, 2.65, -.018);
  model(head, sections([
    [-.07,0,.01,.24,.24],[.08,0,-.008,.39,.29],[.38,0,-.042,.368,.29],
    [.56,0,-.068,.24,.22],[.68,0,-.115,.095,.109],[.73,.025,-.136,.01,.016],
  ], 13, .071), blueInk, 0, 0, 0);
  plate(head, [[-.233,.295],[0,.375],[.22,.295],[.20,.077],[.116,-.106],[0,-.22],[-.115,-.106],[-.20,.077]],
    .059, porcelain, 0, .185, .26);
  plate(head, [[-.197,.08],[-.045,.04],[0,.11],[.060,.046],[.177,.095],[.133,-.025],[.035,-.043],[-.135,-.043]],
    .016, blueInk, 0, .25, .315);
  for (const sign of [-1, 1]) {
    model(head, sphere, light, sign*.093, .265, .352, .051, .013, .019, 0, 0, sign*.15);
    thread(head, [[sign*.21,.518,.21],[sign*.32,.34,.247],[sign*.28,.105,.249],[sign*.17,-.02,.259]], .018, bronze);
    thread(head, [[sign*.152,.174,.331],[sign*.11,.12,.339],[sign*.086,.082,.340]], .0075, lining);
  }
  model(head, stone, fire, 0, .485, .324, .038, .066, .019);

  const skirt = [];
  for (let i = 0; i < 7; i++) {
    const angle = (i - 3) * .73;
    const strip = pivot(body, Math.sin(angle)*.36, 1.79, Math.cos(angle)*.28);
    strip.rotation.y = angle;
    cloth(strip, [
      [-.155, .03, 0], [.15, .03, 0], [-.21,-.47,.12],[.21,-.47,.095],
      [-.22,-1.04,.21],[.18,-.94,.225],[-.14,-1.64,.36],[.11,-1.37,.46],
    ], i % 3 === 0 ? lining : robe);
    thread(strip, [[-.147,.03,.008],[-.207,-.47,.127],[-.213,-1.04,.222],[-.14,-1.64,.36]], .013, i%2 ? silver : bronze);
    thread(strip, [[.101,.02,.015],[.08,-.37,.12],[-.012,-.75,.21],[-.046,-1.13,.31]], .009, i%2 ? lining : light);
    skirt.push(strip);
  }

  const arms = [-1,1].map((sign) => {
    const shoulder = pivot(body, sign*.51, 2.51, -.03);
    model(shoulder, beveledStone, blueInk, sign*.137, -.28, 0, .255, .459, .238, -.05, 0, sign*.20);
    plate(shoulder, [[-.26,.02],[-.075,.22],[.190,.167],[.273,-.04],[.100,-.22],[-.174,-.189]],
      .089, silver, sign*.12, .04, .15, -.17*sign);
    thread(shoulder, [[sign*.013,.174,.21],[sign*.248,.16,.218],[sign*.303,.024,.164]], .015, bronze);
    const forearm = pivot(shoulder, sign*.155, -.59, .021);
    model(forearm, sections([
      [-.53,0,.015,.112,.109],[-.43,0,0,.225,.218],[-.19,0,-.02,.169,.169],[.016,0,0,.135,.129],
    ], 10,.1), lining, 0, 0, 0);
    model(forearm, sphere, porcelain, .01, -.608, .02, .08, .153, .072, 0, 0, .19*sign);
    model(forearm, sections([[-.5,0,0,.14,.134],[-.445,0,0,.172,.151],[-.39,0,0,.139,.128]], 10),
      bronze, 0, 0, 0);
    return { shoulder, forearm, sign };
  });

  const mystic = pivot(arms[0].forearm, .01, -.74, .05);
  thread(mystic, [[0,.071,0],[.075,-.065,.013],[.024,-.20,.01]], .014, bronze);
  const lantern = pivot(mystic, .025,-.27,.03);
  model(lantern, beveledStone, fire, 0, -.177, 0, .153, .211, .151, -.12, .24);
  for (let i=0;i<6;i++) {
    const a = i * Math.PI / 3;
    const x = Math.cos(a);
    const z = Math.sin(a);
    thread(lantern, [[x*.089,.04,z*.089],[x*.218,-.105,z*.218],[x*.196,-.302,z*.196],[x*.094,-.408,z*.094]],
      .023, bronze);
  }
  model(lantern, sections([[-.47,0,0,.018,.018],[-.42,0,0,.105,.105],[-.38,0,0,.156,.156]], 8), silver, 0, 0, 0);
  model(lantern, sections([[-.013,0,0,.169,.169],[.017,0,0,.131,.131],[.104,0,0,.045,.045]], 8), silver, 0, 0, 0);
  const blade = pivot(arms[1].forearm, .025, -.61, .02);
  thread(blade, [[0,-.87,0],[0,-.42,0],[0,.47,.008],[0,.91,.01]], .037, bronze);
  for (const sign of [-1,1]) {
    thread(blade, [[0,-.67,.008],[sign*.204,-.85,.01],[sign*.168,-1.10,.008],[0,-1.29,-.014]], .022, light);
  }
  model(blade, stone, silver, 0, -.95, 0, .083, .26, .067, 0, .38);

  const emblems = [];
  for (let i=0;i<5;i++) {
    const shelf = pivot(body, Math.cos(i*1.34)*(.77+i*.07), 2.43 + (i%2)*.64, -.44+Math.sin(i*1.28)*.29);
    plate(shelf, [[-.067,.16],[.061,.14],[.075,-.17],[.01,-.239],[-.069,-.153]], .008, bronze, 0,0,0);
    thread(shelf, [[-.03,.09,.022],[.025,.047,.025],[.013,-.052,.025],[-.027,-.113,.025]], .009, fire, 5);
    emblems.push({ shelf, y:shelf.position.y, x:shelf.position.x });
  }

  return (dt, time, pose) => {
    const { moving = 0, attack = 0, hit = 0, dead = false, combo = 0 } = pose;
    const wind = attack > 0 && attack < .51 ? attack*2.18 : 0;
    const swing = attack >= .51 ? Math.sin((attack-.51)*Math.PI*1.75)*.94 + .12 : 0;
    const tide = Math.sin(time*3.1);
    body.position.y = ease(body.position.y, (dead ? -.26 : .215) + .055*tide + moving*.11 + wind*.16, dt, 10);
    body.position.x = ease(body.position.x, dead ? .44 : 0, dt, 7);
    body.rotation.x = ease(body.rotation.x, moving*.11 + swing*.33 - wind*.15 - hit*.22, dt);
    body.rotation.z = ease(body.rotation.z, dead ? -1.29 : (wind*.10 - swing*.24 + (combo % 2 ? -.045 : .045)), dt, dead?4:14);
    head.rotation.y = .079*Math.sin(time*2.3) + .26*wind - .25*swing;
    head.rotation.x = -0.10 - wind*.21 + swing*.19 + hit*.18;
    skirt.forEach((strip,i) => {
      strip.rotation.x = ease(strip.rotation.x, (.12+moving*.34)*Math.sin(time*3.8-i*.67) - moving*.29 - wind*.2 + swing*.47, dt, 12);
      strip.rotation.z = ease(strip.rotation.z, (.09+wind*.2)*Math.sin(time*2-i) + swing*(i-3)*.052, dt);
    });
    for (const { shoulder, forearm, sign } of arms) {
      shoulder.rotation.x = -.37 - wind*(sign === 1 ? 1.84 : .95) + swing*.90 + .11*tide;
      shoulder.rotation.z = sign*(.23 + wind*.67 + swing*.32);
      forearm.rotation.x = -.35 - wind*.24 + swing*.21;
    }
    mystic.rotation.x = -arms[0].shoulder.rotation.x*.69 + .13*Math.sin(time*4 + moving);
    mystic.rotation.z = -.10 + tide*.13 + swing*.33;
    lantern.rotation.y = time*.49 + wind*.4;
    blade.rotation.x = -.74 + wind*.37 - swing*.85;
    blade.rotation.z = -.35 + wind*.24 + swing*.41;
    emblems.forEach(({ shelf, y, x }, i) => {
      shelf.position.y = y + .14*Math.sin(time*2.8 + i) + wind*.21;
      shelf.position.x = x*(1+wind*.28) + Math.sin(time*1.9+i)*.071;
      shelf.rotation.set(wind*.31 + .13*tide, time*.65+i*.45, Math.sin(time*2.7+i)*.23 + swing*.52);
    });
    light.color.copy(cold).lerp(hitLight, hit*.64).multiplyScalar(1 + wind*.61 + swing*.26);
    fire.color.copy(warm).multiplyScalar(1 + tide*.096 + wind*.34);
  };
}

const tideKit = { pivot, model, sections, stone, beveledStone, sphere, thread, plate, cloth, painted, glow, ease };

function disposeModel(object) {
  const materials = new Set();
  object.traverse((mesh) => {
    if (!mesh.isMesh) return;
    mesh.geometry.dispose();
    if (mesh.material !== matteBatch && mesh.material !== enamelBatch) materials.add(mesh.material);
  });
  for (const material of materials) material.dispose();
}

export function createMonster(kind) {
  const object = new THREE.Group();
  const names = { frost: '霜魈', ember: '烬魈', boss: '守印石傀', warden: '执灯人·裴照', sentinel: '潮卫', tideboss: '听潮使·无晦' };
  const tideBuilder = { sentinel: buildTideSentinel, tideboss: buildTideGuardian }[kind];
  object.name = names[kind];
  const update = tideBuilder ? tideBuilder(object, tideKit)
    : kind === 'warden' ? buildWarden(object) : kind === 'boss' ? buildGuardian(object) : buildBeast(object, kind === 'ember');
  batch(object);
  update(1, 0, {});
  return { object, update, dispose: () => disposeModel(object) };
}

export function createTideKeeper() {
  const object = new THREE.Group();
  object.name = '听潮驿·盐九';
  const update = buildSaltKeeper(object, tideKit);
  batch(object);
  update(1, 0, false);
  return { object, update, dispose: () => disposeModel(object) };
}

export function createRelayKeeper() {
  const object = new THREE.Group();
  object.name = '雪驿·阿芒';
  const body = pivot(object);
  const clothBlue = painted('#425c5a');
  const hems = painted('#8fa39b');
  const wool = painted('#cda980');
  const skin = painted('#d7aa8e');
  const dark = painted('#25232c');
  const gold = painted('#ae7f4f', .45, .36);
  const wick = glow('#ffd39a');
  const lampColor = wick.color.clone();

  model(body, sections([
    [.08, 0, .00, .35, .21], [.36, 0, -.01, .32, .21], [.70, 0, 0, .248, .173],
    [1.02, 0, -.009, .208, .158], [1.37, 0, 0, .27, .17], [1.52, 0, 0, .18, .139],
  ], 13, .083), clothBlue, 0, 0, 0);
  for (const sign of [-1, 1]) {
    model(body, beveledStone, dark, sign*.127, .068, .083, .091, .072, .16);
    thread(body, [[sign*.292,.17,.102],[sign*.21,.62,.156],[sign*.138,1.028,.149]], .014, hems);
    thread(body, [[sign*.2,1.436,.144],[sign*.147,1.311,.163],[sign*.035,1.16,.164]], .023, wool);
  }
  model(body, sections([[1.02,0,0,.221,.157],[1.09,0,0,.228,.160],[1.14,0,0,.215,.156]], 10),
    wool, 0, 0, 0);
  const head = pivot(body, 0, 1.535, 0);
  model(head, sphere, skin, 0, .142, .061, .139, .165, .132);
  model(head, sphere, dark, 0, .205, -.016, .171, .175, .11, -.24);
  model(head, sphere, dark, -.07, .374, -.037, .109, .098, .091, 0, .3);
  model(head, sphere, wool, -.043, .361, -.01, .111, .028, .085);
  for (const sign of [-1, 1]) {
    model(head, sphere, dark, sign*.054, .143, .184, .019, .012, .009);
    model(head, sphere, gold, sign*.143, .10, .021, .019, .031, .019);
  }
  thread(head, [[-.155,.254,.044],[-.120,.241,.123],[-.077,.222,.165],[-.021,.22,.184]],
    .025, dark);

  const scarf = pivot(body, 0, 1.506, -.106);
  cloth(scarf, [
    [-.087,.015,.026],[.071,.018,.032],[-.09,-.23,-.072],[.08,-.21,-.076],
    [-.035,-.47,-.22],[.101,-.41,-.16],[-.026,-.65,-.31],[.07,-.59,-.29],
  ], wool);
  const hands = pivot(body, 0, 1.325, .022);
  for (const sign of [-1, 1]) {
    model(hands, sections([[-.37,sign*.163,.114,.105,.103],[-.19,sign*.234,.062,.119,.108],
      [-.012,sign*.207,0,.111,.100]],10), clothBlue, 0,0,0);
    model(hands, sphere, skin, sign*.118, -.38, .163, .072, .052, .06, .1, 0, .18*sign);
  }
  const lantern = pivot(hands, .016, -.36, .218);
  thread(lantern, [[-.092,-.10,.00],[-.053,.023,.01],[.051,.03,.00],[.078,-.094,0]], .013, gold);
  model(lantern, beveledStone, wick, 0,-.184,0, .084,.109,.073);
  for (const sign of [-1,1]) {
    thread(lantern, [[sign*.079,-.105,.01],[sign*.109,-.175,.05],[sign*.082,-.275,.012]], .013, dark);
  }
  model(lantern, sections([[-.30,0,0,.064,.064],[-.275,0,0,.088,.075]], 8), gold, 0, 0, 0);
  batch(object);
  function update(dt, time, near) {
    body.position.y = .012 * Math.sin(time * 2.6);
    head.rotation.y = ease(head.rotation.y, near ? 0.03 : 0.18 * Math.sin(time * .8), dt, 3.7);
    head.rotation.x = .055 + .024 * Math.sin(time * 2.7);
    scarf.rotation.x = -.15 + .17 * Math.sin(time * 3.1);
    scarf.rotation.z = .26 * Math.sin(time * 2.2);
    hands.rotation.x = -.23 - (near ? .18 : 0) + .04 * Math.sin(time * 2.5);
    lantern.rotation.z = .085 * Math.sin(time * 4.4);
    wick.color.copy(lampColor).multiplyScalar(1 + .12 * Math.sin(time * 6.5));
  }
  return { object, update };
}
