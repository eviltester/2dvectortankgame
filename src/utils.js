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

/**
 * Returns true when a tank is close enough to a mine to trigger the proximity flash.
 * @param {number} tankX
 * @param {number} tankY
 * @param {number} mineX
 * @param {number} mineY
 * @param {number} proximityR - MINE_PROXIMITY_R constant
 */
export function isTankNearMine(tankX, tankY, mineX, mineY, proximityR) {
  const dx = tankX - mineX;
  const dy = tankY - mineY;
  return dx * dx + dy * dy < proximityR * proximityR;
}

/**
 * Returns true when a tank's edge touches the mine (contact explosion trigger).
 * @param {number} tankX
 * @param {number} tankY
 * @param {number} tankRadius
 * @param {number} mineX
 * @param {number} mineY
 * @param {number} mineRadius - MINE_SIZE constant
 */
export function isTankContactMine(tankX, tankY, tankRadius, mineX, mineY, mineRadius) {
  return circlesOverlap(tankX, tankY, tankRadius, mineX, mineY, mineRadius);
}

/**
 * Returns true when a tank is within the mine's blast radius.
 * @param {number} tankX
 * @param {number} tankY
 * @param {number} mineX
 * @param {number} mineY
 * @param {number} blastR - MINE_BLAST_R constant
 */
export function isTankInBlast(tankX, tankY, mineX, mineY, blastR) {
  const dx = tankX - mineX;
  const dy = tankY - mineY;
  return dx * dx + dy * dy < blastR * blastR;
}
