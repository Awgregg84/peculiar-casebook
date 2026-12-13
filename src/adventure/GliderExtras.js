// Optional challenges never alter the destination or the core flight model.
export const GLIDER_STAR_RINGS = [
  { id: 'moon', x: 310, y: 145, radius: 25 },
  { id: 'breeze', x: 505, y: 190, radius: 28 },
  { id: 'beacon', x: 710, y: 280, radius: 30 },
];

export function collectFlightStars(points) {
  return GLIDER_STAR_RINGS.flatMap(ring => {
    const index = points.findIndex(p => Math.hypot(p.x-ring.x,p.y-ring.y) <= ring.radius);
    return index < 0 ? [] : [{ id:ring.id, index }];
  });
}
