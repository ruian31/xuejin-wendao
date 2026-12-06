import * as THREE from 'three';
import {
  createLandmarkSign,
  createLanternStand,
  createMapleTree,
  createNpcFigure,
  createPavilion,
  createTeleportArray,
  disposeHierarchy,
  makeCanvasTexture,
  makeStoneFloorTexture,
} from './region-kit.js';

function addAuctionForecourt(root, animations, obstacles) {
  const runnerTexture = makeCanvasTexture(256, 384, (ctx, w, h) => {
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, '#743944');
    gradient.addColorStop(.55, '#55252f');
    gradient.addColorStop(1, '#361c2c');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#be9260';
    ctx.lineWidth = 3;
    ctx.strokeRect(11, 11, w - 22, h - 22);
    ctx.lineWidth = 1;
    ctx.strokeRect(19, 19, w - 38, h - 38);
    for (const [x, y, a] of [[w / 2, h * .28, .65], [w / 2, h / 2, 1], [w / 2, h * .72, .65]]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(a, a);
      for (const radius of [29, 37, 43]) {
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.beginPath();
        ctx.moveTo(0, -36);
        ctx.quadraticCurveTo(14, -10, 0, 0);
        ctx.quadraticCurveTo(-14, -10, 0, -36);
        ctx.stroke();
      }
      ctx.restore();
    }
  });
  const runner = new THREE.Mesh(
    new THREE.PlaneGeometry(3.1, 5.1),
    new THREE.MeshStandardMaterial({ map: runnerTexture, roughness: 1 }),
  );
  runner.rotation.x = -Math.PI / 2;
  runner.position.set(0, .045, -8.18);
  runner.receiveShadow = true;
  root.add(runner);

  const lacquer = new THREE.MeshStandardMaterial({ color: 0x542c32, roughness: .65 });
  const gilded = new THREE.MeshStandardMaterial({ color: 0xac774f, emissive: 0x402010, emissiveIntensity: .3, roughness: .56, metalness: .3 });
  const podium = new THREE.Group();
  podium.name = '仙楼迎宝台';
  podium.position.set(0, 0, -10.65);
  const tier = new THREE.Mesh(new THREE.BoxGeometry(3.95, .25, 1.6), lacquer);
  tier.position.y = .14;
  const apron = new THREE.Mesh(new THREE.BoxGeometry(3.75, .075, 1.53), gilded);
  apron.position.y = .28;
  const lectern = new THREE.Mesh(new THREE.CylinderGeometry(.33, .46, .66, 6), lacquer);
  lectern.position.set(0, .61, .43);
  const book = new THREE.Mesh(new THREE.BoxGeometry(.76, .07, .48), gilded);
  book.position.set(0, .98, .46);
  book.rotation.x = -.13;
  podium.add(tier, apron, lectern, book);
  const emcee = new THREE.Group();
  emcee.position.y = .27;
  podium.add(emcee);
  animations.push(createNpcFigure(emcee, 0, -.40, { robeColor: 0x392939, trimColor: 0xeab77e, rotationY: 0, hasSword: false }));
  root.add(podium);

  const gems = [];
  const baseGeometry = new THREE.CylinderGeometry(.3, .41, .6, 6);
  for (const [index, x] of [-1.33, 1.33].entries()) {
    const stand = new THREE.Mesh(baseGeometry, lacquer);
    stand.position.set(x, .62, .34);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.27, .041, 6, 18), gilded);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(x, .96, .34);
    const tint = index === 0 ? 0xffcb7e : 0xb9b2ff;
    const jewel = new THREE.Mesh(
      new THREE.OctahedronGeometry(.24, 0),
      new THREE.MeshStandardMaterial({ color: tint, emissive: tint, emissiveIntensity: .62, flatShading: true, roughness: .3 }),
    );
    jewel.position.set(x, 1.22, .34);
    jewel.scale.y = 1.55;
    podium.add(stand, rim, jewel);
    gems.push(jewel);
  }
  animations.push((time) => gems.forEach((gem, index) => {
    gem.position.y = 1.23 + Math.sin(time * 2.25 + index * 1.8) * .085;
    gem.rotation.y = time * (index ? -.61 : .74);
  }));

  const bidderSeats = [
    { x: -2.73, z: -8.9, robeColor: 0xa45b35, trimColor: 0xf4c47f, rotationY: 2.1 },
    { x: 2.7, z: -7.3, robeColor: 0x566b86, trimColor: 0xb6d4de, rotationY: -2.45 },
    { x: -2.7, z: -6.65, robeColor: 0x29243b, trimColor: 0x966472, rotationY: 2.5 },
  ];
  for (const { x, z, ...dress } of bidderSeats) {
    const carpetSeat = new THREE.Mesh(new THREE.BoxGeometry(1.0, .09, .93), lacquer);
    carpetSeat.position.set(x, .075, z);
    root.add(carpetSeat);
    animations.push(createNpcFigure(root, x, z, { ...dress, hasSword: false }));
    obstacles.push({ x, z, r: .49 });
  }
}

export function createRegion(scene) {
  const root = new THREE.Group();
  root.name = '云津坊市';
  const animations = [];
  const obstacles = [];

  const floorTex = makeStoneFloorTexture('#46383b', '#312529', '#efc07a');
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(42, 42),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.85 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  // Market main avenue (warm amber flagstone)
  const street = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 26),
    new THREE.MeshStandardMaterial({ color: 0x624e4d, roughness: 0.82 }),
  );
  street.rotation.x = -Math.PI / 2;
  street.position.set(0, 0.02, -2);
  root.add(street);

  // South teleport array
  animations.push(createTeleportArray(root, 0, 8.2, 0xf6c978));

  // West stall: 云津商会 (Sell materials + discounted pills/talismans)
  createPavilion(root, -9.2, -2.5, '云 津 商 会', { roofColor: 0x5c342f, accentColor: 0xf7cf82, rotationY: Math.PI / 2 });
  obstacles.push({ x: -9.2, z: -2.5, r: 3.0 });
  animations.push(createNpcFigure(root, -5.6, -2.5, { robeColor: 0xf2dfc0, trimColor: 0xa4543d, rotationY: Math.PI / 2, hasSword: false }));
  obstacles.push({ x: -5.6, z: -2.5, r: 0.45 });

  // East stall: 丹器奇珍铺 (Alchemy & Forging in town)
  createPavilion(root, 9.2, -2.5, '百 草 丹 阁', { roofColor: 0x2b4a4a, accentColor: 0x9cebd6, rotationY: -Math.PI / 2 });
  obstacles.push({ x: 9.2, z: -2.5, r: 3.0 });
  animations.push(createNpcFigure(root, 5.6, -2.5, { robeColor: 0xd0e9e4, trimColor: 0x3b7872, rotationY: -Math.PI / 2, hasSword: false }));
  obstacles.push({ x: 5.6, z: -2.5, r: 0.45 });

  // North auction forecourt and the separate information broker.
  createPavilion(root, 0, -13.2, '云 津 仙 楼', { roofColor: 0x3b3154, accentColor: 0xd0b8ff, width: 6.2, depth: 4.4, height: 4.2 });
  obstacles.push({ x: 0, z: -13.2, r: 3.4 });
  addAuctionForecourt(root, animations, obstacles);
  animations.push(createNpcFigure(root, 6.5, -10.5, { robeColor: 0x2c2b42, trimColor: 0x9980d9, rotationY: -.25 }));
  obstacles.push({ x: 6.5, z: -10.5, r: .45 });

  for (const [lx, lz] of [[-3.8, 5.2], [3.8, 5.2], [-3.8, -0.5], [3.8, -0.5], [-4.2, -7.2], [4.2, -7.2]]) {
    animations.push(createLanternStand(root, lx, lz, 0xffad63));
    obstacles.push({ x: lx, z: lz, r: 0.28 });
  }
  for (const [px, pz, s] of [[-12.5, 6.5, 1.15], [12.5, 6.5, 1.2], [-12.5, -11, 1.25], [12.5, -11, 1.25]]) {
    createMapleTree(root, px, pz, s);
    obstacles.push({ x: px, z: pz, r: 0.8 * s });
  }

  // Wandering regional trader & market cart (moved out of sect into 云津坊市!)
  const traderPos = { x: -6.2, z: 4.8 };
  const cartGroup = new THREE.Group();
  cartGroup.position.set(traderPos.x, 0, traderPos.z);
  const cartWood = new THREE.MeshStandardMaterial({ color: 0x7c583c, roughness: .82 });
  const cartCanopy = new THREE.MeshStandardMaterial({ color: 0xb24a38, roughness: .75 });
  const cartBody = new THREE.Mesh(new THREE.BoxGeometry(1.55, .62, .95), cartWood);
  cartBody.position.set(-1.05, .52, -.2);
  const cartRoof = new THREE.Mesh(new THREE.ConeGeometry(1.18, .65, 4), cartCanopy);
  cartRoof.position.set(-1.05, 1.65, -.2);
  cartRoof.rotation.y = Math.PI / 4;
  cartGroup.add(cartBody, cartRoof);
  root.add(cartGroup);
  animations.push(createNpcFigure(root, traderPos.x, traderPos.z, {
    robeColor: 0x5c7361, trimColor: 0xe6bf74, rotationY: .75, hasSword: false, gesture: 'greet',
  }));
  obstacles.push({ x: traderPos.x - 1.05, z: traderPos.z - .2, r: .92 }, { x: traderPos.x, z: traderPos.z, r: .48 });

  // Floating 3D signposts across 云津坊市
  for (const [sx, sy, sz, title, sub, accent] of [
    [0, 2.35, 8.2, '坊市传送阵', '回宗门 / 前往九州', '#ffd584'],
    [-5.6, 3.05, -2.5, '云津商会', '收购灵材 · 9折丹符', '#ffd584'],
    [5.6, 3.05, -2.5, '百草丹阁', '坊市炼丹 · 铸剑炉', '#8ef5d4'],
    [0, 3.4, -10.5, '云津仙楼', '实时竞价 · 血月夜拍', '#d6bcff'],
    [traderPos.x, 2.65, traderPos.z, '云游行脚商', '15分轮动高价行情', '#ffb56b'],
  ]) {
    animations.push(createLandmarkSign(root, sx, sy, sz, title, sub, accent));
  }

  scene.add(root);

  const interactables = [
    { id: 'market-portal', x: 0, z: 8.2, radius: 3.2, label: '开启山海大舆图 · 御剑回宗或远行' },
    { id: 'market-merchant', x: -5.6, z: -2.5, radius: 2.8, label: '云津商会（高价收购灵材 · 9折丹符）' },
    { id: 'market-alchemy', x: 5.6, z: -2.5, radius: 2.8, label: '百草丹阁（炼丹炉与铸剑炉）' },
    { id: 'market-auction', x: 0, z: -9.2, radius: 2.7, label: '登云津仙楼 · 参与珍宝拍卖' },
    { id: 'market-trader', x: traderPos.x, z: traderPos.z, radius: 2.8, label: '云游行脚商 · 九州行商行情与特惠奇货' },
    { id: 'market-rumor', x: 6.5, z: -10.5, radius: 2.3, label: '向黑市奇人打探天地异象与传闻' },
  ];

  return {
    id: 'market',
    name: '云津坊市',
    root,
    fogColor: 0x3b2a38,
    spawn: { x: 0, z: 4.5 },
    bounds: { minX: -13.5, maxX: 13.5, minZ: -15.5, maxZ: 11.8 },
    obstacles,
    groundHeight: () => 0,
    zoneAt(x, z) {
      if (z < -7) return '云津坊市 · 仙楼黑市';
      if (x < -3.5) return '云津坊市 · 云津商会';
      if (x > 3.5) return '云津坊市 · 百草丹阁';
      return '云津坊市 · 灯火长街';
    },
    getInteractables: () => interactables,
    update(_dt, time) {
      for (const fn of animations) fn(time);
    },
    dispose() {
      disposeHierarchy(root);
    },
  };
}
