import * as THREE from 'three';
import {
  createCloudSeaBackdrop,
  createLandmarkSign,
  createLanternStand,
  createNpcFigure,
  createTeleportArray,
  disposeHierarchy,
  makeRuneRingTexture,
} from './region-kit.js';
import { createSectArchitecture, createSectTerrace } from './sect-architecture.js';
import { constrainSectPoint, sectBounds, sectGroundHeight, sectOutline } from './sect-layout.js';
import { buildSectCourtyards, sectCourtyardSites } from './sect-courtyards.js';
import { sectRoomByEntrance } from './sect-room-plans.js';

const guide = { id: 'sect-guide', x: .45, z: .75, radius: 2.65, height: 2.45 };
const notice = { id: 'sect-notice', x: 2.05, z: .25, radius: 2.15, height: 1.85 };
const fortuneSpot = { id: 'sect-fortune', x: -2.35, z: .45, radius: 2.25, height: 1.85 };
const cultivateSpot = { id: 'sect-cultivate', x: 0, z: -3.65, radius: 2.9, height: 1.4 };
const alchemySpot = { id: 'sect-alchemy-mini', x: 17.5, z: 2.85, radius: 2.45, height: 1.75 };
const forgeSpot = { id: 'sect-forge', x: 18.8, z: -1.55, radius: 2.25, height: 1.55 };
const pool = { x: 17.1, z: -7.55 };
const fishingSpot = { id: 'sect-fishing', x: 14.35, z: pool.z, radius: 2.65, height: 1.3 };
const sectOrderSpot = { id: 'sect-order-pillar', x: -5.2, z: 5.4, radius: 2.6, height: 2.3 };
const dummySpot = { id: 'sect-dummy', x: 3.45, z: -10.85, radius: 2.45, height: 2.0 };
const portal = { id: 'sect-portal', x: 0, z: 13.85, radius: 3.1, height: 1.2 };
const caveEntrance = { id: 'sect-cave', x: 13.55, z: -15.3, radius: 2.8, height: 1.05, linkRegion: 'cave' };

const courtyardPlaces = Object.values(sectCourtyardSites);
const previewPoints = courtyardPlaces.map(({ id, name, approach: [x, z], description }) => ({
  id, x, z, radius: 2.15, height: 1.45, label: name, preview: true, description,
}));
const mapLandmarks = [
  ...[
    [portal.id, '山门传送阵', 'gate', '山门', true],
    ['sect-quests', '任务殿', 'journal', '主殿与侧院', true],
    ['sect-cultivate', '问心坛', 'lotus', '主殿与侧院', true],
    ['sect-duel', '演武台', 'sword', '主殿与侧院', true],
    [guide.id, '接引弟子', 'interact', '主殿与侧院'],
    [sectOrderSpot.id, '宗门谱', 'map', '主殿与侧院'],
    [fortuneSpot.id, '灵签筒', 'star', '主殿与侧院'],
    ['sect-pavilion', '藏宝阁', 'chest', '丹器坊', true],
    [alchemySpot.id, '炼丹炉', 'fire', '丹器坊'],
    [forgeSpot.id, '淬剑砧', 'anvil', '丹器坊'],
    [caveEntrance.id, '青崖洞', 'cave', '后山', true],
    [fishingSpot.id, '碧玉潭', 'flow', '后山'],
  ].map(([id, name, glyph, area, prominent]) => ({ id, name, glyph, area, prominent })),
  ...courtyardPlaces.map(({ id, name, glyph, area }) => ({ id, name, glyph, area })),
];

function createMeditationDais(root, x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xb7c5d4, roughness: .78, metalness: .08 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd9b97b, roughness: .42, metalness: .38 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.45, .24, 8), stoneMat);
  base.position.y = .12;
  base.receiveShadow = true;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 2.0, .08, 8), rimMat);
  top.position.y = .26;
  const rune = new THREE.Mesh(new THREE.PlaneGeometry(3.45, 3.45), new THREE.MeshBasicMaterial({
    map: makeRuneRingTexture('#8ef5d4'), color: 0x9cf7dc, transparent: true, opacity: .66, depthWrite: false,
  }));
  rune.rotation.x = -Math.PI / 2;
  rune.position.y = .31;
  g.add(base, top, rune);

  const crystals = [];
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x92f2dd, emissive: 0x3ec4a8, emissiveIntensity: .62, roughness: .22,
  });
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(.22, 0), crystalMat);
    shard.position.set(Math.cos(angle) * 2.05, .95, Math.sin(angle) * 2.05);
    g.add(shard);
    crystals.push({ mesh: shard, phase: i * 1.57 });
  }
  root.add(g);
  return (time) => {
    rune.rotation.z = time * .28;
    for (const c of crystals) {
      c.mesh.position.y = .95 + Math.sin(time * 2.1 + c.phase) * .16;
      c.mesh.rotation.y = time * 1.1 + c.phase;
    }
  };
}

function createFortuneStand(root, x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(.36, .45, .76, 6),
    new THREE.MeshStandardMaterial({ color: 0x6b2f2d, roughness: .72 }));
  stand.position.y = .38;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(.22, .2, .52, 10),
    new THREE.MeshStandardMaterial({ color: 0x9e3b2e, roughness: .55, metalness: .16 }));
  tube.position.y = .98;
  const goldBand = new THREE.Mesh(new THREE.TorusGeometry(.22, .025, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xf0c975, metalness: .55, roughness: .3 }));
  goldBand.rotation.x = Math.PI / 2;
  goldBand.position.y = 1.06;
  g.add(stand, tube, goldBand);

  const stickMat = new THREE.MeshStandardMaterial({ color: 0xebd39c, roughness: .6 });
  for (let i = 0; i < 5; i++) {
    const stick = new THREE.Mesh(new THREE.BoxGeometry(.035, .42, .016), stickMat);
    const a = (i / 5) * Math.PI * 2;
    stick.position.set(Math.cos(a) * .08, 1.32, Math.sin(a) * .08);
    stick.rotation.z = Math.cos(a) * .22;
    stick.rotation.x = Math.sin(a) * .22;
    g.add(stick);
  }
  const aura = new THREE.Mesh(new THREE.RingGeometry(.42, .62, 20), new THREE.MeshBasicMaterial({
    color: 0xffd77e, transparent: true, opacity: .48, side: THREE.DoubleSide, depthWrite: false,
  }));
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = .04;
  g.add(aura);
  root.add(g);
  return (time) => {
    aura.material.opacity = .36 + Math.sin(time * 2.6) * .15;
    aura.rotation.z = -time * .35;
  };
}

function createAlchemyCauldron(root, x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const bronze = new THREE.MeshStandardMaterial({ color: 0x57483b, metalness: .58, roughness: .42 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(.62, 14, 10), bronze);
  body.scale.set(1, .84, 1);
  body.position.y = .72;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.48, .08, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xc99c58, metalness: .65, roughness: .32 }));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.15;
  const flame = new THREE.Mesh(new THREE.ConeGeometry(.34, .58, 8), new THREE.MeshBasicMaterial({
    color: 0xff8b42, transparent: true, opacity: .88,
  }));
  flame.position.y = .3;
  const spiritOrb = new THREE.Mesh(new THREE.SphereGeometry(.22, 10, 8), new THREE.MeshBasicMaterial({
    color: 0xffcf70, transparent: true, opacity: .74,
  }));
  spiritOrb.position.y = 1.38;
  g.add(body, rim, flame, spiritOrb);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(.08, .06, .55, 6), bronze);
    leg.position.set(Math.cos(a) * .42, .26, Math.sin(a) * .42);
    g.add(leg);
  }
  root.add(g);
  return (time) => {
    flame.scale.y = .85 + Math.sin(time * 9.5) * .22;
    spiritOrb.position.y = 1.38 + Math.sin(time * 3.1) * .12;
  };
}

function createForgeAnvil(root, x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const iron = new THREE.MeshStandardMaterial({ color: 0x3f4754, metalness: .72, roughness: .36 });
  const block = new THREE.Mesh(new THREE.BoxGeometry(.82, .52, .52),
    new THREE.MeshStandardMaterial({ color: 0x5c4738, roughness: .88 }));
  block.position.y = .26;
  const anvil = new THREE.Mesh(new THREE.BoxGeometry(.96, .26, .42), iron);
  anvil.position.y = .64;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(.85, .04, .11), new THREE.MeshStandardMaterial({
    color: 0xa5e6ff, emissive: 0x4ca8db, emissiveIntensity: .45, metalness: .7, roughness: .2,
  }));
  blade.position.set(0, .80, 0);
  blade.rotation.y = .22;
  g.add(block, anvil, blade);
  root.add(g);
  return (time) => {
    blade.material.emissiveIntensity = .35 + Math.sin(time * 3.4) * .22;
  };
}

function createSpiritPool(root, x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.55, .24, 8, 18),
    new THREE.MeshStandardMaterial({ color: 0x8e9cab, roughness: .86 }));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = .1;
  const water = new THREE.Mesh(new THREE.CircleGeometry(2.45, 20), new THREE.MeshStandardMaterial({
    color: 0x3b9aa6, emissive: 0x195c68, emissiveIntensity: .45, roughness: .18, metalness: .25,
  }));
  water.rotation.x = -Math.PI / 2;
  water.position.y = .07;
  const ripple = new THREE.Mesh(new THREE.RingGeometry(.55, .74, 24), new THREE.MeshBasicMaterial({
    color: 0xb6fff2, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false,
  }));
  ripple.rotation.x = -Math.PI / 2;
  ripple.position.y = .11;
  const pier = new THREE.Mesh(new THREE.BoxGeometry(1.75, .14, .92),
    new THREE.MeshStandardMaterial({ color: 0x7a5c44, roughness: .84 }));
  pier.position.set(-2.35, .14, 0);
  const lotus = new THREE.Mesh(new THREE.OctahedronGeometry(.22, 0), new THREE.MeshStandardMaterial({
    color: 0xffd2e6, emissive: 0xd96c9e, emissiveIntensity: .55, roughness: .3,
  }));
  lotus.position.set(.65, .22, -.55);
  g.add(rim, water, ripple, pier, lotus);
  root.add(g);
  return (time) => {
    const p = (time * .55) % 1;
    const s = .6 + p * 2.4;
    ripple.scale.set(s, s, 1);
    ripple.material.opacity = (1 - p) * .52;
    lotus.position.y = .22 + Math.sin(time * 2.2) * .06;
    lotus.rotation.y = time * .6;
  };
}

function createTrainingPost(stage, x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const wood = new THREE.MeshStandardMaterial({ color: 0x866143, roughness: .84 });
  const rope = new THREE.MeshStandardMaterial({ color: 0xd8c398, roughness: .9 });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(.18, .22, 1.85, 8), wood);
  post.position.y = .92;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.22, .16, .16), wood);
  arm.position.y = 1.34;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(.21, .21, .45, 8), rope);
  band.position.y = 1.05;
  const head = new THREE.Mesh(new THREE.SphereGeometry(.22, 10, 8), rope);
  head.position.y = 1.92;
  g.add(post, arm, band, head);
  stage.add(g);
  return (time) => {
    g.rotation.z = Math.sin(time * 1.9) * .03;
  };
}

function createSectStele(root, x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const stone = new THREE.MeshStandardMaterial({ color: 0x3b5c63, roughness: .72, metalness: .12 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xe6bf72, roughness: .35, metalness: .52 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.55, .36, .95), stone);
  base.position.y = .18;
  const tablet = new THREE.Mesh(new THREE.BoxGeometry(1.12, 2.05, .26), stone);
  tablet.position.y = 1.35;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.38, .22, .42), gold);
  cap.position.y = 2.44;
  const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(.26, 0), new THREE.MeshStandardMaterial({
    color: 0x9ef5dc, emissive: 0x4ad4b4, emissiveIntensity: .7, roughness: .2,
  }));
  emblem.position.set(0, 2.95, 0);
  g.add(base, tablet, cap, emblem);
  root.add(g);
  return (time) => {
    emblem.position.y = 2.95 + Math.sin(time * 2.2) * .12;
    emblem.rotation.y = time * 1.1;
  };
}

function createGatePillars(root, x, z) {
  const stone = new THREE.MeshStandardMaterial({ color: 0x527375, roughness: .75 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xe6c072, metalness: .45, roughness: .35 });
  const orbMat = new THREE.MeshBasicMaterial({ color: 0x9cf2ff });
  const orbs = [];
  for (const side of [-1, 1]) {
    const px = x + side * 2.85;
    const base = new THREE.Mesh(new THREE.BoxGeometry(.95, .42, .95), stone);
    base.position.set(px, .21, z);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.32, .38, 3.1, 8), stone);
    shaft.position.set(px, 1.9, z);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(.82, .22, .82), gold);
    crown.position.set(px, 3.55, z);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(.28, 0), orbMat);
    orb.position.set(px, 4.15, z);
    root.add(base, shaft, crown, orb);
    orbs.push({ orb, phase: side > 0 ? 0 : Math.PI });
  }
  return (time) => {
    for (const o of orbs) {
      o.orb.position.y = 4.15 + Math.sin(time * 2.4 + o.phase) * .14;
      o.orb.rotation.y = time * 1.3;
    }
  };
}

function createPatrolDisciple(root) {
  const holder = new THREE.Group();
  root.add(holder);
  const anim = createNpcFigure(holder, 0, 0, {
    robeColor: 0x99b3c9, trimColor: 0x3b597d, hasSword: true, gesture: 'idle',
  });
  const waypoints = [
    [-5.6, -5.8],
    [5.1, -5.8],
    [5.1, 4.9],
    [-5.6, 4.9],
  ];
  const speed = 1.45;
  return (time) => {
    anim(time);
    const totalPerim = 10.7 * 4;
    let d = (time * speed) % totalPerim;
    let seg = 0;
    while (seg < 4) {
      const [x0, z0] = waypoints[seg];
      const [x1, z1] = waypoints[(seg + 1) % 4];
      const len = Math.hypot(x1 - x0, z1 - z0);
      if (d <= len) {
        const t = d / len;
        holder.position.set(x0 + (x1 - x0) * t, Math.abs(Math.sin(time * 6.2)) * .05, z0 + (z1 - z0) * t);
        holder.rotation.y = Math.atan2(x1 - x0, z1 - z0);
        return;
      }
      d -= len;
      seg++;
    }
  };
}

function createSkyCranes(root) {
  const cranes = [];
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f8fc, emissive: 0x89a8c4, emissiveIntensity: .22, roughness: .5 });
  const tipMat = new THREE.MeshStandardMaterial({ color: 0x243140, roughness: .7 });
  for (let i = 0; i < 2; i++) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ConeGeometry(.18, .95, 6), whiteMat);
    body.rotation.x = Math.PI / 2;
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(.95, .04, .34), whiteMat);
    wingL.position.set(-.48, 0, 0);
    const wingR = new THREE.Mesh(new THREE.BoxGeometry(.95, .04, .34), whiteMat);
    wingR.position.set(.48, 0, 0);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(.22, .03, .28), tipMat);
    tail.position.set(0, 0, -.52);
    g.add(body, wingL, wingR, tail);
    root.add(g);
    cranes.push({ g, wingL, wingR, radius: 11.5 + i * 3.4, height: 9.8 + i * 1.4, phase: i * 3.14, speed: .22 + i * .05 });
  }
  return (time) => {
    for (const c of cranes) {
      const a = time * c.speed + c.phase;
      c.g.position.set(Math.cos(a) * c.radius, c.height + Math.sin(time * 1.1 + c.phase) * .45, Math.sin(a) * c.radius - 4.0);
      c.g.rotation.y = -a;
      const flap = Math.sin(time * 4.4 + c.phase) * .36;
      c.wingL.rotation.z = flap;
      c.wingR.rotation.z = -flap;
    }
  };
}

export function createRegion(scene) {
  const root = new THREE.Group();
  root.name = '青冥剑宗';
  const animations = [];
  const obstacles = [];
  const architecture = createSectArchitecture(root);

  // Floating emerald-cloud backdrop: distant《千里江山图》peaks, drifting clouds, rising spirit motes
  animations.push(createCloudSeaBackdrop(root));

  createSectTerrace(root);

  // Shimmering cliff waterfall beside the Jade Spirit Pool (NE edge)
  const waterfall = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 12.5),
    new THREE.MeshBasicMaterial({ color: 0xb7fff2, transparent: true, opacity: .52, side: THREE.DoubleSide }),
  );
  waterfall.position.set(24.2, -5.7, -8.2);
  waterfall.rotation.y = Math.PI / 2;
  root.add(waterfall);
  animations.push((time) => {
    waterfall.material.opacity = .44 + Math.sin(time * 3.4) * .12;
  });

  // West: 任务殿, East-South: 藏宝阁, NE: 青崖洞府
  architecture.pavilion(-11.8, -2.0, .70, '任务殿');
  architecture.pavilion(11.6, .8, -.44, '藏宝阁', 7.8, 5.7, true);
  architecture.pavilion(15.15, -18.55, -Math.PI * .16, '青崖洞府', 5.2, 4.2);
  architecture.pavilion(0, -23.25, 0, '青冥主殿', 9.15, 5.25);
  obstacles.push({ x: -11.8, z: -2.0, r: 3.4 }, { x: 11.6, z: .8, r: 3.4 },
    { x: 15.15, z: -18.55, r: 2.55 }, { x: -2.2, z: -23.25, r: 2.64 }, { x: 2.2, z: -23.25, r: 2.64 });

  // Central guide disciple, notice board, fortune stand & 问心修炼坛
  architecture.noticeBoard(1.85, .10);
  obstacles.push({ x: 2.15, z: .1, r: .68 });
  animations.push(createNpcFigure(root, guide.x, guide.z, { robeColor: 0x48667e, trimColor: 0xa1b4c2, hasSword: false, gesture: 'greet' }));
  obstacles.push({ x: guide.x, z: guide.z, r: .51 });

  animations.push(createFortuneStand(root, fortuneSpot.x, fortuneSpot.z));
  obstacles.push({ x: fortuneSpot.x, z: fortuneSpot.z, r: .52 });

  animations.push(createMeditationDais(root, cultivateSpot.x, cultivateSpot.z));
  animations.push(createAlchemyCauldron(root, alchemySpot.x, alchemySpot.z));
  obstacles.push({ x: alchemySpot.x, z: alchemySpot.z, r: .76 });
  animations.push(createForgeAnvil(root, forgeSpot.x, forgeSpot.z));
  obstacles.push({ x: forgeSpot.x, z: forgeSpot.z, r: .68 });

  animations.push(createSpiritPool(root, pool.x, pool.z));
  obstacles.push({ ...pool, r: 2.32 });

  // In-sect 宗门总谱碑 (Manage sect identity, own sect buildings & disciples right inside the hall)
  animations.push(createSectStele(root, sectOrderSpot.x, sectOrderSpot.z));
  obstacles.push({ x: sectOrderSpot.x, z: sectOrderSpot.z, r: .78 });

  // Living hub ambiance: patrolling sword disciple + circling white cranes
  animations.push(createPatrolDisciple(root));
  animations.push(createSkyCranes(root));

  // Align hall attendants & triggers directly in front of each pavilion's front steps
  const questSpot = { x: -8.65, z: 1.45 };
  const pavilionSpot = { x: 9.55, z: 4.55 };
  animations.push(createNpcFigure(root, questSpot.x, questSpot.z, { robeColor: 0xbecdd8, trimColor: 0x4b6e9e, rotationY: .70, gesture: 'greet' }));
  animations.push(createNpcFigure(root, pavilionSpot.x, pavilionSpot.z, { robeColor: 0xe3dccd, trimColor: 0x74543e, rotationY: -.44, hasSword: false, gesture: 'greet' }));
  obstacles.push({ x: questSpot.x, z: questSpot.z, r: .46 }, { x: pavilionSpot.x, z: pavilionSpot.z, r: .46 });

  // Single grand outward gateway at South Gate: 山门传送阵 (all out-of-sect regions: story, market, tower, wilds, other sects)
  animations.push(createTeleportArray(root, portal.x, portal.z, 0x8fe8fe));
  animations.push(createGatePillars(root, portal.x, portal.z));
  obstacles.push({ x: portal.x - 2.85, z: portal.z, r: .55 }, { x: portal.x + 2.85, z: portal.z, r: .55 });

  // Back-mountain sect cave entrance (in-sect herb garden & spirit vein)
  animations.push(createTeleportArray(root, caveEntrance.x, caveEntrance.z, 0x6cecc0));

  // North elevated Arena (演武台)
  architecture.arena(0, -13.2);
  const seal = new THREE.Mesh(new THREE.PlaneGeometry(5.9, 5.9), new THREE.MeshBasicMaterial({
    map: makeRuneRingTexture('#edcf9f'), color: 0xeccc96, transparent: true, opacity: .58, depthWrite: false,
  }));
  seal.position.set(0, .58, -13.2);
  seal.rotation.x = -Math.PI / 2;
  root.add(seal);

  const stage = new THREE.Group();
  stage.position.y = .57;
  root.add(stage);
  animations.push(createNpcFigure(stage, 0, -15.6, { robeColor: 0xc2d8ee, trimColor: 0x3f5e8c }));
  animations.push(createNpcFigure(stage, -3.34, -12.7, { robeColor: 0x8095a7, trimColor: 0xd3e1eb, rotationY: 1.9, gesture: 'practice' }));
  animations.push(createNpcFigure(stage, 3.34, -12.5, { robeColor: 0xb6c4d2, trimColor: 0x536c87, rotationY: -1.38, gesture: 'practice' }));
  animations.push(createTrainingPost(stage, dummySpot.x, dummySpot.z));
  obstacles.push({ x: dummySpot.x, z: dummySpot.z, r: .42 });

  // Lantern stands including distinctive portal beacon lamps
  for (const [x, z, tint] of [
    [-4.2, 7.1, 0xffcb87], [3.8, 8.7, 0xffcb87], [-6.35, -8.2, 0xcab6ff], [5.9, -8.2, 0x8ef2d1],
    [-16.25, 6.7, 0xffbb7f], [-15.6, -12.6, 0xffd899], [4.8, -19.45, 0xffd899],
    [-4.6, -19.5, 0xffd899], [14.8, -10.65, 0x8ef2d1], [19.4, 7.4, 0xffbb7f],
  ]) {
    animations.push(createLanternStand(root, x, z, tint));
    obstacles.push({ x, z, r: .24 });
  }

  for (const [index, [x, z]] of sectOutline.entries()) {
    const [nextX, nextZ] = sectOutline[(index + 1) % sectOutline.length];
    const span = Math.hypot(nextX - x, nextZ - z);
    const yaw = -Math.atan2(nextZ - z, nextX - x);
    if (z === sectBounds.maxZ && nextZ === z) {
      architecture.edgeRail(-6.65, z - .38, 4.8, 0);
      architecture.edgeRail(6.65, z - .38, 4.8, 0);
    } else {
      architecture.edgeRail((x + nextX) * .49, (z + nextZ) * .49 - .10, span * .96, yaw);
    }
    for (let step = 0; step < span / 3.6; step++) {
      const t = step * 3.6 / span;
      const wobble = Math.sin(index * 2.18 + step * 1.47);
      const px = THREE.MathUtils.lerp(x, nextX, t);
      const pz = THREE.MathUtils.lerp(z, nextZ, t);
      architecture.stone(px, -2.75 + .42 * wobble, pz, 1.92 + .48 * wobble, 2.55 + .57 * wobble,
        1.9 + .31 * wobble, index * 1.18 + step * 2.11, false);
    }
  }
  for (const [x, z, scale, yaw] of [[-14.1, 6.2, 1.31, .3], [14.2, 8.4, 1.29, -.2], [-13.1, -10.3, 1.12, -.45],
    [-22, -8.8, 1.3, .92], [-18.7, -13.8, 1.2, .83], [-22.85, .25, 1.2, .71], [-17.25, 10.1, 1.2, .32],
    [-13.1, -25.0, 1.26, .27], [-4.3, -26.25, 1.16, -.15], [20.1, -16.15, 1.30, -.75],
    [23.4, -2.8, 1.26, .52], [19.4, 10.25, 1.18, -.49], [21.2, .2, .89, .42]]) {
    architecture.snowDrift(x, z + .56, 2.8 * scale, 1.6 * scale, yaw);
    architecture.snowDrift(x - 1.08, z - .76, 1.15 * scale, 1.1 * scale, x);
    architecture.stone(x + .42, -.14, z - .36, 1.48 * scale, .72 * scale, 1.20 * scale, yaw);
    architecture.stone(x - .74, -.14, z + .59, .74 * scale, .47 * scale, .84 * scale, yaw + .81);
    architecture.pine(x, z, scale, yaw);
    obstacles.push({ x, z, r: scale * .99 });
  }
  for (const [x, z, w, d] of [[-10.4, 14.65, 3.0, .86], [9.8, 15.1, 2.5, .95], [-5.25, 10.9, 2.2, .88],
    [-8.2, .9, 1.24, .55], [8.0, 3.3, 1.15, .71], [5.95, -7.25, 1.32, .72], [-4.95, -8.4, 1.32, .72],
    [-18.5, -10.8, 2.5, 1.1], [-16.8, -18.6, 2.4, .9], [17.4, -25.1, 1.1, 1.7], [10.3, -11.1, 2.15, .8]]) {
    architecture.snowDrift(x, z, w, d, x);
  }
  // Floating 3D jade signposts: purely in-sect facilities + the single grand South Gate Teleport Array
  const signposts = [
    [cultivateSpot.x, 2.55, cultivateSpot.z, '问心修炼坛', '打坐引灵 · 破境升级', '#8ef5d4'],
    [sectOrderSpot.x, 3.65, sectOrderSpot.z, '宗门总谱碑', '加入宗门 / 散修 / 开宗', '#9ef5dc'],
    [fortuneSpot.x, 2.35, fortuneSpot.z, '宗门灵签筒', '每日求签 · 道心机缘', '#ffdf8c'],
    [alchemySpot.x, 2.55, alchemySpot.z, '真火炼丹炉', '宗门丹房 · 控火炼丹', '#ffb067'],
    [forgeSpot.x, 2.25, forgeSpot.z, '淬剑铁砧', '宗门器坊 · 装备淬炼', '#8ed9ff'],
    [fishingSpot.x - 1.1, 2.15, fishingSpot.z, '碧玉灵潭', '后山垂钓 · 沉海古匣', '#7ef2e2'],
    [dummySpot.x, 3.05, dummySpot.z, '试招木桩', '无伤连招 · 实测DPS', '#ffc09e'],
    [0, 3.55, -14.8, '演武台', '同门切磋 · 赚宗门贡献', '#ff9e9e'],
    [questSpot.x, 3.05, questSpot.z, '任务殿', '宗门悬赏 · 领灵石', '#ffe094'],
    [pavilionSpot.x, 3.05, pavilionSpot.z, '藏宝阁', '功法秘录 · 丹符铸剑', '#ffe094'],
    [caveEntrance.x, 2.15, caveEntrance.z, '青崖洞府', '后山药园 · 离线聚灵', '#7cf2c8'],
    [portal.x, 3.25, portal.z, '山门传送阵', '出宗门 · 闯关 / 坊市 / 爬塔', '#8fe8fe'],
  ];
  for (const [sx, sy, sz, title, sub, accent] of signposts) {
    animations.push(createLandmarkSign(root, sx, sy, sz, title, sub, accent, { range: 17 }));
  }

  buildSectCourtyards(root, architecture, obstacles, animations);
  for (const { x, z, label, radius } of previewPoints) {
    animations.push(createLandmarkSign(root, x, sectGroundHeight(x, z) + 2.25, z, label, '场景预览', '#c8ddaa', {
      range: 10.5, scale: .76, hideInside: radius,
    }));
  }
  architecture.finish();
  scene.add(root);

  const locations = [
    { id: 'sect-quests', x: questSpot.x, z: questSpot.z, radius: 3.1, height: 2.35, label: '查看任务殿悬赏' },
    { id: 'sect-pavilion', x: pavilionSpot.x, z: pavilionSpot.z, radius: 3.15, height: 2.35, label: '进入藏宝阁（炼丹 / 铸剑 / 功法）' },
    { id: 'sect-duel', x: 0, z: -14.8, radius: 3.2, height: 2.35, label: '登演武台切磋同门' },
    { ...dummySpot, label: '演武台机关试招木桩（自由连招测伤）' },
    { ...cultivateSpot, label: '问心修炼坛 · 引灵吐纳破境（宗门灵脉耗石 -25%）' },
    { ...sectOrderSpot, label: '宗门总谱碑 · 加入宗门 / 散修 / 开宗立派与招徒' },
    { ...fortuneSpot, label: '宗门灵签筒 · 每日求签 / 道心机缘' },
    { ...alchemySpot, label: '真火炼丹炉 · 控火炼丹小游戏' },
    { ...forgeSpot, label: '淬剑铁砧 · 装备穿戴与灵石淬炼' },
    { ...fishingSpot, label: '碧玉灵潭 · 后山垂钓（钓灵鱼 / 古匣装备）' },
    { ...caveEntrance, label: '前往' },
    { ...notice, label: '查看宗门告示（异象 / 天象）' },
  ].map((point) => {
    const room = sectRoomByEntrance.get(point.id);
    return room ? { ...point, linkRegion: room.id, label: '前往' } : point;
  });

  return {
    id: 'sect',
    name: '青冥剑宗',
    root,
    fogColor: 0x9ad3d8,
    spawn: { x: 0, z: 10.55 },
    bounds: sectBounds,
    obstacles,
    mapLandmarks,
    groundHeight: sectGroundHeight,
    constrainPoint: constrainSectPoint,
    zoneAt(x, z) {
      if (z > 10.1) return '青冥剑宗 · 山门坪';
      if (z < -18.8 && Math.abs(x) < 6.2) return '青冥剑宗 · 主殿';
      if (z < -17.2 && x < -6.2) return '青冥剑宗 · 西侧院';
      if (z < -11.1 && x > 6.2) return '青冥剑宗 · 后山';
      if (z < -8.1 && Math.abs(x) <= 6.2) return '青冥剑宗 · 演武台';
      if (x > 12.7 && z < -4.25) return '青冥剑宗 · 碧玉灵潭';
      if (x < -15.25) return '青冥剑宗 · 弟子生活院';
      if (Math.hypot(x, z + 3.65) < 3.4) return '青冥剑宗 · 问心修炼坛';
      if (x < -5.8 && z < 4.5) return '青冥剑宗 · 任务殿';
      if (x < -2.6 && z >= 4.2 && z < 7.8) return '青冥剑宗 · 宗门总谱坪';
      if (x > 6.9 && z < 7.0) return '青冥剑宗 · 藏宝丹锻坊';
      return '青冥剑宗 · 宗门主殿坪';
    },
    getInteractables(enemies, { factionId, storyGuide, marketNight, nextStoryLabel } = {}) {
      if (enemies > 0) return locations;
      const points = [
        ...locations,
        ...previewPoints,
        {
          ...portal,
          label: storyGuide === 'outbound' ? '山门传送阵 · 御剑出宗往寒灯山'
            : storyGuide === 'north' ? '山门传送阵 · 御剑出宗往雪驿'
              : marketNight ? '山门传送阵 · 出宗（云津坊市血月夜拍中！）'
                : nextStoryLabel ? `山门传送阵 · 出宗历练（${nextStoryLabel} / 坊市 / 爬塔）`
                  : '山门传送阵 · 开启九州山海舆图出宗',
        },
        {
          ...guide,
          label: storyGuide === 'arrival' ? '与接引弟子交谈'
            : storyGuide === 'report' ? '向接引弟子交线索'
              : '向宗门执事请教去处',
        },
      ];
      if (factionId && factionId !== 'snow_sword') points.push({
        id: 'sect-rejoin', x: -1.55, z: -2.2, radius: 2.55, height: 1.9, label: '重归青冥剑宗',
      });
      return points;
    },
    update(_dt, time, player) {
      for (const animate of animations) animate(time, player);
    },
    dispose() {
      disposeHierarchy(root);
    },
  };
}
