/**
 * Wraps an angle in radians to the range [-PI, PI].
 * @param {number} a
 * @returns {number}
 */
export function normaliseAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * Steps current speed toward target using configured acceleration/deceleration.
 * Supports instant mode for legacy start/stop entities.
 * @param {number} current
 * @param {number} target
 * @param {{mode:'smoothed'|'instant', accel:number, decel:number}} profile
 * @returns {number}
 */
export function stepMovementSpeed(current, target, profile) {
  if (profile.mode === 'instant') return target;
  if (current === target) return current;

  const sameDirection = current === 0 || target === 0 || Math.sign(current) === Math.sign(target);
  const increasingMagnitude = Math.abs(target) > Math.abs(current);
  const step = sameDirection && increasingMagnitude ? profile.accel : profile.decel;

  // Direction flip must pass through zero first.
  if (!sameDirection && Math.abs(current) <= step) return 0;

  const delta = target - current;
  if (Math.abs(delta) <= step) return target;
  return current + Math.sign(delta) * step;
}

/**
 * Returns the largest square side that fits the current browser window.
 * @param {number} windowW
 * @param {number} windowH
 * @returns {number}
 */
export function squareCanvasSize(windowW, windowH) {
  return Math.max(1, Math.floor(Math.min(windowW, windowH)));
}

/**
 * Returns the clamped section coordinates for a world position.
 * @param {number} x
 * @param {number} y
 * @param {number} sectionW
 * @param {number} sectionH
 * @param {number} cols
 * @param {number} rows
 * @returns {{col:number,row:number}}
 */
export function sectionAt(x, y, sectionW, sectionH, cols, rows) {
  return {
    col: Math.max(0, Math.min(Math.floor(x / sectionW), cols - 1)),
    row: Math.max(0, Math.min(Math.floor(y / sectionH), rows - 1)),
  };
}

/**
 * Returns true when two world positions lie in the same section cell.
 * @param {number} ax
 * @param {number} ay
 * @param {number} bx
 * @param {number} by
 * @param {number} sectionW
 * @param {number} sectionH
 * @param {number} cols
 * @param {number} rows
 * @returns {boolean}
 */
export function inSameSection(ax, ay, bx, by, sectionW, sectionH, cols, rows) {
  const a = sectionAt(ax, ay, sectionW, sectionH, cols, rows);
  const b = sectionAt(bx, by, sectionW, sectionH, cols, rows);
  return a.col === b.col && a.row === b.row;
}

/**
 * Returns true if point (x, y) lies within any circle radius plus extra clearance.
 * Circle entries must contain { x, y, radius }.
 * @param {number} x
 * @param {number} y
 * @param {Array<{x:number,y:number,radius:number}>} circles
 * @param {number} clearance
 * @returns {boolean}
 */
export function isNearAnyCircle(x, y, circles, clearance = 0) {
  return circles.some((c) => {
    const dx = x - c.x;
    const dy = y - c.y;
    const minR = c.radius + clearance;
    return dx * dx + dy * dy < minR * minR;
  });
}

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
 * Resolves overlap between two solid circles by moving both equally.
 * Mutates both objects in place. Supports exact-overlap (d=0) safely.
 * Objects must have { x, y, radius }.
 * @param {{x:number,y:number,radius:number}} a
 * @param {{x:number,y:number,radius:number}} b
 */
export function separateSolidCircles(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  const overlap = a.radius + b.radius - d;
  if (overlap <= 0) return;

  // Deterministic split direction when centres are identical.
  if (d === 0) {
    const half = overlap / 2;
    a.x += half;
    b.x -= half;
    return;
  }

  const nx = dx / d;
  const ny = dy / d;
  const half = overlap / 2;
  a.x += nx * half;
  a.y += ny * half;
  b.x -= nx * half;
  b.y -= ny * half;
}

/**
 * Pushes a circular mover out of an axis-aligned square (solid bunker footprint).
 * Mutates mover.x and mover.y in place.
 * @param {{x:number,y:number,radius:number}} mover
 * @param {{x:number,y:number,size:number}} square - square centre + half-side-length in `size`
 */
export function pushCircleOutOfSquare(mover, square) {
  const lx = mover.x - square.x;
  const ly = mover.y - square.y;
  const half = square.size;
  const r = mover.radius;

  // If centre is inside the square footprint, push toward nearest side.
  if (Math.abs(lx) <= half && Math.abs(ly) <= half) {
    const px = half + r - Math.abs(lx);
    const py = half + r - Math.abs(ly);
    if (px < py) {
      mover.x += (lx >= 0 ? 1 : -1) * px;
    } else {
      mover.y += (ly >= 0 ? 1 : -1) * py;
    }
    return;
  }

  // Outside centre: test circle overlap against nearest point on square.
  const nx = Math.max(-half, Math.min(half, lx));
  const ny = Math.max(-half, Math.min(half, ly));
  const dx = lx - nx;
  const dy = ly - ny;
  const distSq = dx * dx + dy * dy;
  if (distSq >= r * r) return;

  const d = Math.sqrt(distSq);
  if (d > 0) {
    const push = r - d;
    mover.x += (dx / d) * push;
    mover.y += (dy / d) * push;
    return;
  }

  // Degenerate fallback when exactly on a corner/edge sample.
  const px = half + r - Math.abs(lx);
  const py = half + r - Math.abs(ly);
  if (px < py) mover.x += (lx >= 0 ? 1 : -1) * px;
  else mover.y += (ly >= 0 ? 1 : -1) * py;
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

/**
 * Returns the world-space position of a muzzle flash / bullet spawn point.
 * Barrel tip is BARREL_FACTOR (1.7) × tankSize ahead of the tank centre.
 * @param {number} x - tank centre x
 * @param {number} y - tank centre y
 * @param {number} angle - tank facing angle (radians)
 * @param {number} tankSize - half-length of the tank body
 * @returns {{ x: number, y: number }}
 */
export function muzzlePosition(x, y, angle, tankSize) {
  const BARREL_FACTOR = 1.7;
  return {
    x: x + Math.cos(angle) * tankSize * BARREL_FACTOR,
    y: y + Math.sin(angle) * tankSize * BARREL_FACTOR,
  };
}

/**
 * Returns the next screen-shake amount after one frame of decay.
 * @param {number} current - current shake amount
 * @param {number} decay - multiplicative decay factor per frame (e.g. 0.85)
 * @returns {number}
 */
export function shakeDecay(current, decay) {
  return current * decay;
}

/**
 * Returns the opacity fraction [0, 1] for an obstacle based on remaining HP.
 * At full HP the obstacle is fully opaque; at 1 HP it is noticeably dimmer.
 * Formula: 0.35 + 0.65 * (hp / maxHp)
 * @param {number} hp - current hit points
 * @param {number} maxHp - maximum hit points
 * @returns {number} opacity in [0.35, 1.0]
 */
export function obstacleOpacity(hp, maxHp) {
  return 0.35 + 0.65 * (hp / maxHp);
}

/**
 * Returns the enemy variant type to spawn for a given wave and a [0,1) random value.
 * - wave < 3  → always 'normal'
 * - wave 3    → 25 % scout, 75 % normal
 * - wave 4    → 15 % scout, 10 % stealth, 20 % tactical, 55 % normal
 * - wave 5+   → 20 % scout, 15 % heavy, 15 % stealth, 15 % rotturret, 15 % tactical, 20 % normal
 * @param {number} waveNum
 * @param {number} rand - value in [0, 1)
 * @returns {'normal'|'scout'|'heavy'|'stealth'|'rotturret'|'tactical'}
 */
export function pickEnemyType(waveNum, rand) {
  if (waveNum < 3) return 'normal';
  if (waveNum === 3) {
    if (rand < 0.25) return 'scout';
    return 'normal';
  }
  if (waveNum === 4) {
    if (rand < 0.15) return 'scout';
    if (rand < 0.25) return 'stealth';
    if (rand < 0.45) return 'tactical';
    return 'normal';
  }
  // wave 5+
  if (rand < 0.2) return 'scout';
  if (rand < 0.35) return 'heavy';
  if (rand < 0.5) return 'stealth';
  if (rand < 0.65) return 'rotturret';
  if (rand < 0.8) return 'tactical';
  return 'normal';
}

/**
 * Returns true if a timed power-up is still active.
 * @param {number} expiresAt - millis() timestamp when the effect expires (0 = inactive)
 * @param {number} now - current millis() value
 * @returns {boolean}
 */
export function isPowerupActive(expiresAt, now) {
  return now < expiresAt;
}

/**
 * Returns the remaining duration of a power-up in seconds (rounded up), or 0 if expired.
 * @param {number} expiresAt
 * @param {number} now
 * @returns {number}
 */
export function powerupSecsLeft(expiresAt, now) {
  return Math.max(0, Math.ceil((expiresAt - now) / 1000));
}

/**
 * Returns the boss phase (1 or 2) given current and max HP.
 * Phase 2 kicks in when hp <= floor(maxHp / 2).
 * @param {number} hp
 * @param {number} maxHp
 * @returns {1|2}
 */
export function bossPhase(hp, maxHp) {
  return hp <= Math.floor(maxHp / 2) ? 2 : 1;
}

/**
 * Inserts a new high-score entry into a sorted array and returns the top N.
 * Pure function — does not touch localStorage.
 * @param {Array<{score:number, wave:number}>} scores - existing entries, sorted descending
 * @param {{score:number, wave:number}} entry - new entry to add
 * @param {number} maxEntries - maximum number of entries to keep (default 10)
 * @returns {Array<{score:number, wave:number}>}
 */
export function insertHighScore(scores, entry, maxEntries = 10) {
  return [...scores, entry].sort((a, b) => b.score - a.score).slice(0, maxEntries);
}

/**
 * Returns true if the given score qualifies for the high score table.
 * @param {Array<{score:number, wave:number}>} scores - existing entries, sorted descending
 * @param {number} score - score to test
 * @param {number} maxEntries - size of the table (default 10)
 * @returns {boolean}
 */
export function isHighScore(scores, score, maxEntries = 10) {
  if (scores.length < maxEntries) return true;
  return score > scores[scores.length - 1].score;
}
