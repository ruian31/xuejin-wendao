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
