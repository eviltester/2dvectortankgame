/**
 * Returns true if two circles overlap (strictly, not just touching).
 */
export function circlesOverlap(ax, ay, ar, bx, by, br) {
  const dx = ax - bx;
  const dy = ay - by;
  const minD = ar + br;
  return dx * dx + dy * dy < minD * minD;
}

/**
 * Pushes `mover` away from `obstacle` so they no longer overlap.
 * Both objects must have { x, y, radius } properties.
 * Mutates mover.x and mover.y in place.
 */
export function pushApart(mover, obstacle) {
  const dx = mover.x - obstacle.x;
  const dy = mover.y - obstacle.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  const overlap = mover.radius + obstacle.radius - d;
  if (overlap > 0 && d > 0) {
    mover.x += (dx / d) * overlap;
    mover.y += (dy / d) * overlap;
  }
}
