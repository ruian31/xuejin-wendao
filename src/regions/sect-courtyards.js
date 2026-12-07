import * as THREE from 'three';
import { createNpcFigure, makePlaqueTexture } from './region-kit.js';
import { observatory, sectGroundHeight } from './sect-layout.js';

export const sectCourtyardSites = {
  guest: { id: 'sect-guest-hall', name: '知客堂', glyph: 'journal', area: '山门', x: -9.7, z: 10.7, approach: [-9.55, 13.7], description: '案上摊着访客名册，木架挂满了门牌。' },
  bell: { id: 'sect-bell-tower', name: '钟楼', glyph: 'bell', area: '山门', x: 9.9, z: 11.4, approach: [8.25, 12.85], description: '青铜大钟挂在梁下，旁边悬着撞木。' },
  stele: { id: 'sect-founder-stele', name: '祖师碑亭', glyph: 'stele', area: '主殿与侧院', x: -10.0, z: -13.8, approach: [-9.3, -11.7], description: '供灯照着旧碑，案上压着半张拓片。' },
  library: { id: 'sect-library', name: '藏经阁', glyph: 'book', area: '主殿与侧院', x: -13.35, z: -20.85, approach: [-13.15, -17.5], description: '檐下摆着书案，阁内一排排经架叠到梁下。' },
  lecture: { id: 'sect-lecture-court', name: '讲经坪', glyph: 'scroll', area: '主殿与侧院', x: -7.6, z: -22.5, approach: [-7.65, -20.7], description: '弟子坐在蒲团上，等讲席上的卷册翻到下一页。' },
  dining: { id: 'sect-dining-hall', name: '斋堂', glyph: 'bowl', area: '西院与东坊', x: -20.15, z: 3.15, approach: [-20.05, 6.45], description: '檐下摆着长桌和碗碟，灶上叠着蒸笼。' },
  quarters: { id: 'sect-quarters', name: '弟子寮', glyph: 'gate', area: '西院与东坊', x: -20.25, z: -5.65, approach: [-20.2, -2.85], description: '两间寮房围着一方小院，门边挂着弟子名牌。' },
  well: { id: 'sect-spirit-well', name: '灵泉井', glyph: 'flow', area: '西院与东坊', x: -17.55, z: -9.15, approach: [-16.25, -7.95], description: '井边搁着木桶，泉水沿石槽流向小院。' },
  herbs: { id: 'sect-herb-yard', name: '晒药小院', glyph: 'herb', area: '后山', x: 18.8, z: -12.45, approach: [18.1, -10.8], description: '竹筛里晒着几色灵草，横杆上倒挂着新采的药束。' },
  charms: { id: 'sect-talisman-workshop', name: '符箓坊', glyph: 'scroll', area: '西院与东坊', x: 21.15, z: 4.75, approach: [21.2, 7.45], description: '朱砂砚和笔架摆在案头，黄符只画了一半。' },
  ginkgo: { id: 'sect-ginkgo-stone', name: '古银杏与试剑石', glyph: 'herb', area: '后山', x: 9.3, z: -20.25, approach: [9.8, -18.6], description: '古银杏下卧着一块灰岩，旧剑痕交错在岩面上。' },
  waterside: { id: 'sect-water-pavilion', name: '水榭', glyph: 'gate', area: '后山', x: 21.25, z: -8.45, approach: [21.4, -5.95], description: '木栈道伸向潭边，亭里留着靠水的长凳。' },
  beasts: { id: 'sect-spirit-beast-yard', name: '灵兽苑', glyph: 'paw', area: '后山', x: 15.5, z: -23.05, approach: [12.6, -22.85], description: '两只幼年灵兽伏在围栏里，食槽边散着草料。' },
  stars: { id: 'sect-observatory', name: '观星台', glyph: 'star', area: '后山', x: observatory.x, z: observatory.z, approach: [observatory.x, observatory.z + 1.34], description: '石阶通向铜制星盘，栏外能俯瞰整座山门。' },
};

export function buildSectCourtyards(root, architecture, obstacles, animations) {
  const { guest, bell, stele, library, lecture, dining, quarters, well, herbs, charms, ginkgo, waterside, beasts, stars } = sectCourtyardSites;
  const { group, box, prop, roof, lantern, materials: m } = architecture.details;
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 12);
  const rock = new THREE.IcosahedronGeometry(1, 1);
  const foliage = new THREE.DodecahedronGeometry(1);
  const pot = new THREE.CylinderGeometry(.86, 1, 1, 9);

  function place(site, radius = 0, yaw = 0) {
    const parent = group(site.x, site.z, yaw);
    parent.name = site.name;
    parent.position.y = sectGroundHeight(site.x, site.z);
    if (radius) obstacles.push({ x: site.x, z: site.z, r: radius });
    return parent;
  }

  function table(parent, x, y, z, width, depth) {
    box(parent, m.planks, x, y + .67, z, width, .08, depth);
    for (const side of [-1, 1]) {
      box(parent, m.trim, x + side * (width / 2 - .14), y + .31, z, .12, .68, depth * .85);
    }
  }

  function canopy(parent, width, depth, eaves) {
    for (const sideX of [-1, 1]) {
      for (const sideZ of [-1, 1]) {
        box(parent, m.wood, sideX * (width / 2 - .23), eaves / 2, sideZ * (depth / 2 - .24), .21, eaves, .21);
        box(parent, m.coping, sideX * (width / 2 - .23), .12, sideZ * (depth / 2 - .24), .39, .24, .39);
      }
      box(parent, m.trim, 0, eaves, sideX * (depth / 2 - .24), width, .22, .26);
    }
    roof(parent, width, depth, eaves + .1);
  }

  function tag(parent, name, x, y, z, width = .8) {
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(width, width * .32), new THREE.MeshBasicMaterial({
      map: makePlaqueTexture(name, '#412e28', '#ab9369', '#f0dcb5'), side: THREE.DoubleSide,
    }));
    plaque.position.set(x, y, z);
    parent.add(plaque);
  }

  const reception = architecture.pavilion(guest.x, guest.z, .10, guest.name, 5.0, 3.3);
  obstacles.push({ x: guest.x, z: guest.z, r: 2.15 });
  box(reception, m.trim, 1.6, 1.14, .92, .75, 1.2, .15);
  for (let index = 0; index < 5; index++) box(reception, m.brass, 1.36 + index * .12, 1.32, 1.01, .075, .25, .06);
  animations.push(createNpcFigure(root, -11.1, 13.25, { robeColor: 0xaabeb7, trimColor: 0x46695e, gesture: 'greet' }));

  const tower = place(bell, 1.35, -.12);
  box(tower, m.granite, 0, .15, 0, 3.55, .30, 2.98);
  box(tower, m.planks, 0, 2.15, 0, 3.1, .15, 2.56);
  canopy(tower, 3.6, 3.0, 4.45);
  box(tower, m.steel, 0, 4.03, 0, .12, .66, .13);
  const bellShape = new THREE.LatheGeometry([
    [0, .65], [.29, .64], [.42, .39], [.51, -.25], [.69, -.53], [.62, -.62], [.53, -.49],
  ].map(([radius, height]) => new THREE.Vector2(radius, height)), 16);
  prop(tower, bellShape, m.brass, 0, 3.02, 0, 1, 1, 1);
  box(tower, m.wood, .65, 3.03, .53, .19, .17, 1.38, -.12);
  box(tower, m.ochre, .85, 3.61, .72, .035, 1.1, .036);
  for (let step = 0; step < 6; step++) box(tower, m.wood, 1.17, .37 + step * .31, 1.45 - step * .18, .56, .08, .21);
  tag(tower, bell.name, 0, 1.69, 1.40, 1.34);

  const shrine = place(stele, 1.25, .18);
  box(shrine, m.coping, 0, .11, 0, 3.0, .22, 2.88);
  canopy(shrine, 3, 2.65, 2.45);
  box(shrine, m.rocks, 0, 1.15, -.35, 1.08, 1.9, .28);
  box(shrine, m.coping, 0, 2.025, -.35, 1.22, .21, .38);
  tag(shrine, '青冥祖师', 0, 1.54, -.20, .98);
  table(shrine, .16, .17, .89, 1.28, .57);
  box(shrine, m.paper, .11, .908, .91, .72, .018, .38, -.13);
  lantern(shrine, -.99, .58, .62, .46);

  const archives = architecture.pavilion(library.x, library.z, .16, library.name, 5.9, 4.05);
  obstacles.push({ x: library.x, z: library.z, r: 2.66 });
  box(archives, m.backWall, 0, 4.4, 0, 3.45, 1.7, 2.65);
  for (const side of [-1, 1]) box(archives, m.wood, side * 1.44, 4.83, 1.34, .13, 1.0, .10);
  roof(archives, 3.9, 2.8, 5.14);
  for (let index = 0; index < 5; index++) {
    box(archives, index % 2 ? m.clay : m.paper, -.81 + index * .27, 1.49, 1.10, .21, .06, .33, index * .16);
  }

  const classCourt = place(lecture, .62, -.18);
  box(classCourt, m.granite, 0, .07, 0, 3.02, .14, 2.39);
  table(classCourt, 0, .14, -.69, 1.09, .44);
  box(classCourt, m.paper, 0, .897, -.67, .43, .031, .32);
  for (const x of [-.87, .07, .99]) {
    for (const z of [.02, .72]) prop(classCourt, cylinder, m.ochre, x, .19, z, .28, .10, .24);
  }
  animations.push(createNpcFigure(root, -7.78, -23.37, { robeColor: 0xb6bac8, trimColor: 0x495877 }));
  animations.push(createNpcFigure(root, -8.48, -21.75, { robeColor: 0x7e9fa5, trimColor: 0xe2cc9f }));

  const hall = architecture.pavilion(dining.x, dining.z, -.13, dining.name, 6.15, 3.72);
  obstacles.push({ x: dining.x, z: dining.z, r: 2.36 });
  for (const x of [-1.6, .2]) {
    table(hall, x, .53, 1.68, 1.42, .6);
    for (const dx of [-.33, .31]) prop(hall, cylinder, m.paper, x + dx, 1.26, 1.7, .115, .06, .115);
    box(hall, m.wood, x, .84, 2.21, 1.25, .11, .29);
  }
  prop(hall, cylinder, m.granite, 2, .82, 1.17, .58, .55, .58);
  for (let index = 0; index < 3; index++) prop(hall, pot, m.ochre, 2, 1.14 + .17 * index, 1.17, .47 - .035 * index, .16, .47 - .035 * index);
  prop(hall, rock, m.backWall, 2.05, 1.83, 1.12, .17, .3, .12);

  for (const side of [-1, 1]) {
    const x = quarters.x + side * 1.64;
    const lodging = architecture.pavilion(x, quarters.z, side * -.1, side < 0 ? '西寮' : '东寮', 2.83, 2.54);
    obstacles.push({ x, z: quarters.z, r: 1.38 });
    tag(lodging, side < 0 ? '甲舍' : '乙舍', .52, 1.6, 1.65, .55);
    box(lodging, m.clay, -1.0, 1.3, .81, .24, .64, .075);
  }

  const spring = place(well, 1.02, .36);
  for (let index = 0; index < 12; index++) {
    const angle = index * Math.PI / 6;
    box(spring, index % 2 ? m.granite : m.coping, Math.cos(angle) * .82, .30, Math.sin(angle) * .82, .45, .60, .29, Math.PI / 2 - angle);
  }
  prop(spring, cylinder, m.enamel, 0, .24, 0, .70, .06, .70);
  for (const side of [-1, 1]) box(spring, m.wood, side * .93, .81, 0, .14, 1.62, .15);
  box(spring, m.wood, 0, 1.60, 0, 1.98, .17, .23);
  box(spring, m.ochre, .13, 1.11, .06, .038, .88, .038);
  prop(spring, pot, m.planks, .14, .64, .05, .21, .24, .21);
  box(spring, m.granite, .89, .12, .61, 1.42, .24, .31, -.42);
  box(spring, m.enamel, .92, .245, .63, 1.22, .04, .10, -.42);

  const racks = place(herbs, .77, -.14);
  for (const x of [-.73, .72]) {
    table(racks, x, 0, .11, 1.13, .85);
    for (let slot = 0; slot < 3; slot++) {
      prop(racks, cylinder, m.ochre, x + (slot - 1) * .34, .736, .09, .15, .07, .29);
      prop(racks, foliage, [m.pineBright, m.clay, m.pines][slot], x + (slot - 1) * .34, .79, .09, .12, .059, .22);
    }
  }
  for (const side of [-1, 1]) box(racks, m.wood, side * 1.39, .9, -.82, .12, 1.8, .12);
  box(racks, m.wood, 0, 1.72, -.82, 2.9, .11, .1);
  for (let index = 0; index < 5; index++) {
    const x = (index - 2) * .45;
    box(racks, m.ochre, x, 1.55, -.82, .035, .29, .04);
    prop(racks, foliage, index % 2 ? m.pines : m.ochre, x, 1.34, -.82, .13, .23, .12, index * .38);
  }

  const workshop = architecture.pavilion(charms.x, charms.z, -.16, charms.name, 4.52, 3.25);
  obstacles.push({ x: charms.x, z: charms.z, r: 2.0 });
  for (let index = 0; index < 5; index++) {
    const x = (index - 2) * .38;
    box(workshop, m.brass, x, 1.47, 1.03 + index * .025, .22, .024, .39, index * .14);
    box(workshop, m.clay, x, 1.485, 1.02 + index * .025, .037, .012, .25, index * .14);
  }
  box(workshop, m.ink, -.78, 1.51, .89, .34, .11, .24);
  box(workshop, m.wood, -.78, 1.59, .91, .067, .045, .34, -.65);

  const tree = place(ginkgo, .66, -.40);
  prop(tree, pot, m.wood, 0, 1.76, 0, .34, 3.52, .31);
  for (const [x, y, z, tilt] of [[-.71, 2.8, .18, .57], [.68, 2.83, -.20, -.60], [.17, 3.12, .28, -.31]]) {
    box(tree, m.wood, x, y, z, .18, 1.9, .16, 0, tilt);
  }
  for (const [index, [x, y, z, size]] of [[-.95, 3.85, .6, 1.38], [1.03, 3.97, -.32, 1.38], [.15, 4.48, -.67, 1.32],
    [.34, 4.52, 1.0, 1.08], [-.61, 4.57, -.75, 1.17], [.31, 5.03, .07, 1.05], [-1.65, 3.53, .29, .72]].entries()) {
    prop(tree, foliage, index % 3 ? m.brass : m.ochre, x, y, z, size, size * .49, size * .82, y + index * .6);
  }
  for (let index = 0; index < 14; index++) {
    const phase = index * 2.41;
    box(tree, index % 2 ? m.brass : m.ochre, Math.sin(phase) * (.95 + index * .09), .018, Math.cos(phase) * (1.1 + index * .066), .14, .025, .095, phase);
  }
  prop(tree, rock, m.rocks, 1.75, .65, .38, 1.18, .79, .70, .21, .15);
  for (let index = 0; index < 3; index++) box(tree, m.coping, 1.55 + index * .20, 1.09 - index * .099, .88, .42, .031, .02, .14, -.54 + index * .30);
  obstacles.push({ x: ginkgo.x + 1.45, z: ginkgo.z + .75, r: .58 });

  const pavilion = place(waterside, .70, -.17);
  box(pavilion, m.planks, 0, .11, 0, 3.75, .22, 3.1);
  canopy(pavilion, 3.72, 3.08, 2.64);
  box(pavilion, m.wood, 0, .51, -1.02, 2.48, .15, .48);
  for (let plank = 0; plank < 8; plank++) box(pavilion, m.planks, -1.7 - plank * .18, .067, .77, .16, .14, 1.12);
  lantern(pavilion, 1.42, 2.11, 1.26, .64);
  lantern(pavilion, -1.42, 2.11, 1.26, .64);
  tag(pavilion, '水榭', 0, 2.47, 1.56, 1.08);

  const pen = place(beasts, 1.65, .03);
  for (const side of [-1, 1]) {
    for (let post = 0; post < 5; post++) box(pen, m.wood, (post - 2) * .96, .36, side * 1.57, .14, .72, .14);
    box(pen, m.planks, 0, .49, side * 1.57, 4.05, .13, .13);
    box(pen, m.planks, 0, .25, side * 1.57, 4.05, .105, .10);
    for (let post = -1; post <= 1; post++) box(pen, m.wood, side * 1.95, .36, post * .8, .14, .72, .14);
    box(pen, m.planks, side * 1.95, .46, 0, .12, .14, 3.14);
  }
  box(pen, m.ochre, 0, .067, .29, 1.98, .134, 1.16);
  box(pen, m.granite, .93, .20, -.97, .94, .40, .57);
  box(pen, m.planks, .93, .405, -.97, .69, .025, .38);
  for (const [x, z, yaw, fur] of [[-.62, .25, .55, m.backWall], [.52, .53, -.6, m.paper]]) {
    const pup = new THREE.Object3D();
    pup.position.set(x, .04, z);
    pup.rotation.y = yaw;
    pen.add(pup);
    prop(pup, rock, fur, 0, .24, -.04, .31, .22, .51);
    prop(pup, rock, fur, 0, .34, .39, .23, .19, .24);
    for (const ear of [-1, 1]) box(pup, fur, ear * .139, .52, .37, .095, .26, .107, 0, ear * -.25);
    prop(pup, foliage, fur, -.22, .20, -.48, .26, .16, .38, .4);
    prop(pup, rock, m.ink, 0, .32, .56, .066, .057, .05);
  }

  const platform = place(stars, .53);
  const ring = new THREE.TorusGeometry(.78, .057, 7, 24);
  prop(platform, cylinder, m.granite, 0, .15, 0, .52, .30, .52);
  prop(platform, cylinder, m.ink, 0, .68, 0, .25, .81, .25);
  prop(platform, ring, m.brass, 0, 1.14, 0, 1, 1, 1);
  prop(platform, ring, m.brass, 0, 1.14, 0, .93, .93, .93, Math.PI / 2, .42);
  prop(platform, rock, m.glow, 0, 1.14, 0, .12, .12, .12);
  for (const phase of [-.94, -.47, 0, .47, .94]) {
    const x = Math.sin(phase) * 1.85;
    const z = -Math.cos(phase) * 1.85;
    box(platform, m.coping, x, .36, z, .20, .72, .20);
    box(platform, m.brass, x, .72, z, .24, .10, .24);
  }
  lantern(platform, -1.43, .47, .8, .49);
  lantern(platform, 1.43, .47, .8, .49);
}
