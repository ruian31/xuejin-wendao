export const observatorySteps = [[2.91, .23], [2.51, .48], [2.09, .78]];

export function furnishRoomLandmark(model, kit) {
  const { box, round, facet, disc, obstacle, materials: m } = kit;
  switch (model) {
    case 'bell':
      for (const side of [-1, 1]) {
        box(m.stone, side * 1.22, .17, 0, .47, .34, .52);
        box(m.wood, side * 1.22, 1.72, 0, .24, 3.1, .25);
      }
      box(m.wood, 0, 3.20, 0, 2.86, .26, .35);
      box(m.gold, 0, 2.85, 0, .10, .60, .11);
      disc(m.gold, 2.11, .53, 1.1);
      disc(m.trim, 1.59, .68, .22);
      box(m.wood, .51, 1.98, .85, .15, .16, 1.56, -.15);
      box(m.gold, .51, 2.64, .9, .025, 1.21, .034);
      obstacle(.62);
      break;
    case 'rail':
      for (const x of [-1.31, -.43, .43, 1.31]) box(m.stone, x, .47, 0, .16, .94, .17);
      box(m.trim, 0, .93, 0, 2.86, .15, .14);
      box(m.stone, 0, .30, 0, 2.69, .10, .12);
      obstacle(.57);
      break;
    case 'seats':
      for (const x of [-1.85, -.58, .71, 1.94]) {
        for (const z of [-.56, .75]) round(m.cloth, x, .052, z, .35, .11, .30);
      }
      break;
    case 'banquet':
      box(m.wood, 0, .71, 0, 1.03, .16, 3.25);
      for (const z of [-1.34, 1.34]) box(m.dark, 0, .35, z, .84, .70, .18);
      for (const side of [-1, 1]) {
        box(m.wood, side * .89, .35, 0, .31, .12, 2.74);
        for (const z of [-.96, 0, .96]) round(m.paper, side * .25, .84, z, .14, .10, .14);
      }
      obstacle(.78, 0, -.67);
      obstacle(.78, 0, .67);
      break;
    case 'steam':
      disc(m.stone, .27, .65, .54);
      for (let index = 0; index < 4; index++) disc(index % 2 ? m.gold : m.wood, .66 + index * .16, .52 - index * .035, .155);
      facet(m.paper, -.09, 1.43, .02, .19, .24, .16, .4);
      facet(m.paper, .08, 1.67, -.045, .12, .18, .13, .9);
      obstacle(.53);
      break;
    case 'hut':
      box(m.stone, 0, .12, 0, 3.2, .24, 2.45);
      box(m.wall, 0, 1.15, -.98, 2.94, 2.05, .23);
      for (const x of [-1.33, 1.33]) {
        box(m.wood, x, 1.18, .89, .22, 2.17, .22);
        box(m.wall, x, 1.12, -.40, .19, 1.96, .96);
        box(m.glaze, x * .58, 2.27, 0, 1.89, .18, 2.78, 0, x > 0 ? -.35 : .35);
      }
      box(m.gold, 0, 2.57, 0, .14, .10, 2.9);
      box(m.dark, 0, 1.83, .94, 1.53, .14, .23);
      obstacle(1.02);
      break;
    case 'well':
      for (let segment = 0; segment < 12; segment++) {
        const angle = segment * Math.PI / 6;
        box(segment % 2 ? m.stone : m.trim, Math.cos(angle) * .91, .30, Math.sin(angle) * .91, .53, .60, .28, Math.PI / 2 - angle);
      }
      disc(m.glaze, .30, .79, .07);
      for (const x of [-1.06, 1.06]) box(m.wood, x, .96, 0, .14, 1.92, .14);
      box(m.wood, 0, 1.88, 0, 2.31, .15, .19);
      box(m.gold, .12, 1.31, .04, .035, 1.04, .035);
      round(m.wood, .12, .72, .05, .24, .27, .24);
      box(m.stone, 1.10, .13, .76, 1.72, .25, .33, -.41);
      box(m.glaze, 1.10, .265, .76, 1.5, .045, .12, -.41);
      obstacle(.98);
      break;
    case 'drying':
      for (const x of [-1.44, 1.44]) box(m.wood, x, .87, 0, .11, 1.74, .12);
      box(m.trim, 0, 1.63, 0, 3.09, .13, .14);
      for (let bundle = -2; bundle <= 2; bundle++) {
        box(m.gold, bundle * .48, 1.49, .11, .03, .23, .03);
        facet(bundle % 2 ? m.moss : m.pale, bundle * .48, 1.27, .11, .15, .275, .11, bundle * .25);
      }
      obstacle(.51);
      break;
    case 'ginkgo':
      round(m.wood, 0, 1.45, 0, .31, 2.9, .30);
      for (const side of [-1, 1]) box(m.wood, side * .60, 2.46, .07, .18, 1.65, .15, 0, side * -.54);
      for (const [index, [x, y, z, radius]] of [[-1.06,3.31,.16,1.07],[.94,3.45,-.34,1.16],[0,3.92,-.33,1.20],[-.49,3.89,.78,.94],[.51,4.25,.29,1.02]].entries()) {
        facet(index % 2 ? m.gold : m.paper, x, y, z, radius, radius * .49, radius * .85, index * .5);
      }
      for (let step = 0; step < 12; step++) {
        const angle = step * 2.42;
        box(m.gold, Math.sin(angle) * (1 + step * .11), .026, Math.cos(angle) * (1 + step * .08), .16, .022, .12, angle);
      }
      obstacle(.63);
      break;
    case 'scar':
      facet(m.stone, 0, .70, 0, 1.25, .86, .76, .15);
      for (let offset = -1; offset <= 1; offset++) box(m.trim, offset * .23, 1.0 - offset * .065, .53, .51, .037, .024, .20, offset * .24 + .51);
      obstacle(.75);
      break;
    case 'beasts':
      for (const side of [-1, 1]) {
        for (const x of [-1.42, 0, 1.42]) box(m.wood, x, .36, side * 1.03, .13, .72, .13);
        box(m.trim, 0, .51, side * 1.03, 2.88, .13, .12);
        box(m.wood, side * 1.4, .42, 0, .14, .58, 1.95);
        facet(side > 0 ? m.paper : m.trim, side * .54, .23, .04, .29, .20, .46, side * .34);
        facet(m.paper, side * .53, .38, .45, .22, .17, .22, side * .28);
        box(m.paper, side * .55 + .09, .53, .46, .078, .21, .10, 0, .24);
        box(m.paper, side * .55 - .09, .53, .46, .078, .21, .10, 0, -.24);
      }
      obstacle(.80);
      break;
    case 'trough':
      box(m.wood, 0, .25, 0, 1.41, .50, .59);
      box(m.dark, 0, .48, 0, 1.17, .07, .42);
      for (const x of [-.34, .05, .30]) facet(m.pale, x, .54, .054, .23, .12, .14, x * 3);
      obstacle(.43);
      break;
    case 'stars':
      for (const [radius, height] of observatorySteps) disc(m.stone, height / 2, radius, height);
      disc(m.dark, 1.02, .56, .48);
      for (let index = 0; index < 12; index++) {
        const angle = index * Math.PI / 6;
        box(m.gold, Math.cos(angle) * .70, 1.58 + Math.sin(angle) * .51, .04, .24, .079, .085, 0, angle + Math.PI / 2);
        box(m.trim, Math.cos(angle) * 1.16, .808, Math.sin(angle) * 1.16, .16, .051, .06, angle);
      }
      facet(m.glow, 0, 1.59, 0, .205, .205, .205, .8);
      obstacle(.49);
      break;
    default:
      return false;
  }
  return true;
}
