export function nearestSectInteraction(points, x, z) {
  let nearest;
  let nearestDistance = Infinity;
  for (const point of points) {
    const distance = (x - point.x) ** 2 + (z - point.z) ** 2;
    if (distance < point.radius ** 2 && distance < nearestDistance) {
      nearest = point;
      nearestDistance = distance;
    }
  }
  return nearest;
}

export function sectLandmarkLanding(target, points, { bounds, obstacles, constrainPoint }) {
  const clearance = .44;
  for (const distance of [0, target.radius * .45, target.radius * .75]) {
    for (let step = 0; step < (distance ? 8 : 1); step++) {
      const angle = step * Math.PI / 4;
      const x = target.x + Math.sin(angle) * distance;
      const z = target.z + Math.cos(angle) * distance;
      if (x < bounds.minX + clearance || x > bounds.maxX - clearance
        || z < bounds.minZ + clearance || z > bounds.maxZ - clearance) continue;
      if (constrainPoint && constrainPoint({ x, z }, clearance).x !== x) continue;
      if (obstacles.some((obstacle) => (x - obstacle.x) ** 2 + (z - obstacle.z) ** 2 < (obstacle.r + clearance) ** 2)) continue;
      if (nearestSectInteraction(points, x, z)?.id === target.id) return { x, z };
    }
  }
  return null;
}
