// The terrace narrows at the mountain gate and again above the main hall.
const sections = [
  [-28.8, -9.5, 12.2], [-24, -16, 18.5], [-17, -20, 22.1],
  [-11, -23, 24.2], [-5, -25, 25], [5, -25, 25],
  [11, -22, 21.5], [15, -15, 14], [18.2, -9.5, 9.5],
];

export const sectOutline = [
  ...sections.map(([z, left]) => [left, z]),
  ...sections.slice().reverse().map(([z, , right]) => [right, z]),
];
export const sectBounds = { minX: -25, maxX: 25, minZ: -28.8, maxZ: 18.2 };
export const sectMapBounds = { minX: -29.5, maxX: 29.5, minZ: -31.4, maxZ: 20.6 };
export const observatory = {
  x: 8.7, z: -25.05,
  steps: [[2.94, .23], [2.56, .51], [2.17, .88]],
};

function sectionEdge(z, edge) {
  if (z <= sections[0][0]) return sections[0][edge];
  for (let index = 1; index < sections.length; index++) {
    const next = sections[index];
    if (z <= next[0]) {
      const previous = sections[index - 1];
      return previous[edge] + (next[edge] - previous[edge]) * (z - previous[0]) / (next[0] - previous[0]);
    }
  }
  return sections.at(-1)[edge];
}

export function constrainSectPoint(point, radius) {
  point.z = Math.max(sectBounds.minZ + radius, Math.min(sectBounds.maxZ - radius, point.z));
  const left = Math.max(sectionEdge(point.z - radius, 1), sectionEdge(point.z + radius, 1));
  const right = Math.min(sectionEdge(point.z - radius, 2), sectionEdge(point.z + radius, 2));
  point.x = Math.max(left + radius, Math.min(right - radius, point.x));
  return point;
}

export function sectGroundHeight(x, z) {
  if (z < -22 && (x - observatory.x) ** 2 + (z - observatory.z) ** 2 <= observatory.steps[0][0] ** 2) {
    const distance = Math.hypot(x - observatory.x, z - observatory.z);
    for (let index = observatory.steps.length - 1; index >= 0; index--) {
      const [radius, height] = observatory.steps[index];
      if (distance <= radius) return height;
    }
  }
  if (Math.abs(x) < 5.57 && z < -9.39 && z > -17.01) return .57;
  if (Math.abs(x) > 2.13 || z > -8.28 || z < -9.4) return 0;
  return z < -8.98 ? .46 : z < -8.65 ? .32 : .17;
}

export const sectCourtyardSites = {
  guest: { id: 'sect-guest-hall', name: '知客堂', glyph: 'journal', area: '山门', x: -9.7, z: 10.7, approach: [-9.55, 13.7] },
  bell: { id: 'sect-bell-tower', name: '钟楼', glyph: 'bell', area: '山门', x: 9.9, z: 11.4, approach: [8.25, 12.85] },
  stele: { id: 'sect-founder-stele', name: '祖师碑亭', glyph: 'stele', area: '主殿与侧院', x: -10.0, z: -13.8, approach: [-9.3, -11.7] },
  library: { id: 'sect-library', name: '藏经阁', glyph: 'book', area: '主殿与侧院', x: -13.35, z: -20.85, approach: [-13.15, -17.5] },
  lecture: { id: 'sect-lecture-court', name: '讲经坪', glyph: 'scroll', area: '主殿与侧院', x: -7.6, z: -22.5, approach: [-7.65, -20.7] },
  dining: { id: 'sect-dining-hall', name: '斋堂', glyph: 'bowl', area: '生活院', x: -20.15, z: 3.15, approach: [-20.05, 6.45] },
  quarters: { id: 'sect-quarters', name: '弟子寮', glyph: 'gate', area: '生活院', x: -20.25, z: -5.65, approach: [-20.2, -2.85] },
  well: { id: 'sect-spirit-well', name: '灵泉井', glyph: 'flow', area: '生活院', x: -17.55, z: -9.15, approach: [-16.25, -7.95] },
  herbs: { id: 'sect-herb-yard', name: '晒药小院', glyph: 'herb', area: '后山', x: 18.8, z: -12.45, approach: [18.1, -10.8] },
  charms: { id: 'sect-talisman-workshop', name: '符箓坊', glyph: 'scroll', area: '丹器坊', x: 21.15, z: 4.75, approach: [21.2, 7.45] },
  ginkgo: { id: 'sect-ginkgo-stone', name: '古银杏与试剑石', glyph: 'herb', area: '后山', x: 5.45, z: -19.2, approach: [6.3, -17.65] },
  waterside: { id: 'sect-water-pavilion', name: '水榭', glyph: 'gate', area: '后山', x: 21.25, z: -8.45, approach: [21.4, -5.95] },
  beasts: { id: 'sect-spirit-beast-yard', name: '灵兽苑', glyph: 'paw', area: '后山', x: 15.5, z: -23.05, approach: [12.6, -22.85] },
  stars: { id: 'sect-observatory', name: '观星台', glyph: 'star', area: '后山', x: observatory.x, z: observatory.z, approach: [observatory.x, observatory.z + 1.34] },
};
