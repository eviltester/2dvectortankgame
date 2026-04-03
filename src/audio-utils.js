import { Enemy, Scout, HeavyTank, Boss, Turret } from './classes.js';

/**
 * Returns true if an enemy shot should be audible to the player.
 * Binary hearing model: audible when source distance <= hearingRange.
 * @param {number} listenerX
 * @param {number} listenerY
 * @param {number} sourceX
 * @param {number} sourceY
 * @param {number} hearingRange
 * @returns {boolean}
 */
export function isEnemyShotAudible(listenerX, listenerY, sourceX, sourceY, hearingRange) {
  const dx = sourceX - listenerX;
  const dy = sourceY - listenerY;
  return dx * dx + dy * dy <= hearingRange * hearingRange;
}

/**
 * Proximity warning cadence: returns a shorter interval as distance decreases.
 * @param {number} distance
 * @param {number} maxDistance
 * @param {number} minIntervalMs
 * @param {number} maxIntervalMs
 * @returns {number}
 */
export function proximityWarningIntervalMs(distance, maxDistance, minIntervalMs, maxIntervalMs) {
  const t = Math.max(0, Math.min(1, distance / maxDistance)); // 0=close, 1=far
  return minIntervalMs + t * (maxIntervalMs - minIntervalMs);
}

/**
 * Maps a shooter instance to the correct enemy shot sound type.
 * @param {unknown} shooter
 * @returns {'standard'|'scout'|'heavy'|'boss'|'turret'}
 */
export function enemyShotSoundTypeForShooter(shooter) {
  if (shooter instanceof Turret) return 'turret';
  if (shooter instanceof Boss) return 'boss';
  if (shooter instanceof HeavyTank) return 'heavy';
  if (shooter instanceof Scout) return 'scout';
  if (shooter instanceof Enemy) return 'standard';
  return 'standard';
}
