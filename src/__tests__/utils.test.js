import { describe, it, expect } from 'vitest';
import {
  circlesOverlap,
  pushApart,
  isTankNearMine,
  isTankContactMine,
  isTankInBlast,
  muzzlePosition,
  shakeDecay,
  insertHighScore,
  isHighScore,
  bossPhase,
  isPowerupActive,
  powerupSecsLeft,
  pickEnemyType,
  obstacleOpacity,
  normaliseAngle,
  separateSolidCircles,
  pushCircleOutOfSquare,
  sectionAt,
  inSameSection,
  isNearAnyCircle,
  stepMovementSpeed,
  squareCanvasSize,
} from '../utils.js';

// ─── circlesOverlap ──────────────────────────────────────────────────────────

describe('circlesOverlap', () => {
  it('returns true when circles clearly overlap', () => {
    expect(circlesOverlap(0, 0, 10, 5, 0, 10)).toBe(true);
  });

  it('returns false when circles are clearly separate', () => {
    expect(circlesOverlap(0, 0, 5, 20, 0, 5)).toBe(false);
  });

  it('returns false when circles are exactly touching (not overlapping)', () => {
    expect(circlesOverlap(0, 0, 5, 10, 0, 5)).toBe(false);
  });

  it('returns true for two circles at the same position', () => {
    expect(circlesOverlap(3, 3, 1, 3, 3, 1)).toBe(true);
  });
});

// ─── pushApart ───────────────────────────────────────────────────────────────

describe('pushApart', () => {
  it('separates an overlapping mover from an obstacle', () => {
    const mover = { x: 3, y: 0, radius: 5 };
    const obstacle = { x: 0, y: 0, radius: 5 };
    pushApart(mover, obstacle);
    const dist = Math.sqrt(mover.x ** 2 + mover.y ** 2);
    expect(dist).toBeCloseTo(10);
  });

  it('does not move mover when there is no overlap', () => {
    const mover = { x: 20, y: 0, radius: 5 };
    const obstacle = { x: 0, y: 0, radius: 5 };
    pushApart(mover, obstacle);
    expect(mover.x).toBe(20);
    expect(mover.y).toBe(0);
  });

  it('does not crash when mover is at the exact same position as obstacle', () => {
    const mover = { x: 0, y: 0, radius: 5 };
    const obstacle = { x: 0, y: 0, radius: 5 };
    expect(() => pushApart(mover, obstacle)).not.toThrow();
  });

  it('only mutates mover, not obstacle', () => {
    const mover = { x: 3, y: 0, radius: 5 };
    const obstacle = { x: 0, y: 0, radius: 5 };
    pushApart(mover, obstacle);
    expect(obstacle.x).toBe(0);
    expect(obstacle.y).toBe(0);
  });
});

describe('separateSolidCircles', () => {
  it('pushes both circles apart equally when overlapping', () => {
    const a = { x: 0, y: 0, radius: 5 };
    const b = { x: 6, y: 0, radius: 5 };
    separateSolidCircles(a, b);
    expect(a.x).toBeCloseTo(-2);
    expect(b.x).toBeCloseTo(8);
  });

  it('does not move circles when not overlapping', () => {
    const a = { x: 0, y: 0, radius: 5 };
    const b = { x: 20, y: 0, radius: 5 };
    separateSolidCircles(a, b);
    expect(a.x).toBe(0);
    expect(b.x).toBe(20);
  });

  it('handles exact same position without throwing', () => {
    const a = { x: 0, y: 0, radius: 5 };
    const b = { x: 0, y: 0, radius: 5 };
    expect(() => separateSolidCircles(a, b)).not.toThrow();
  });
});

describe('pushCircleOutOfSquare', () => {
  it('pushes a circle center inside square out to nearest face', () => {
    const mover = { x: 1, y: 0, radius: 5 };
    const square = { x: 0, y: 0, size: 10 };
    pushCircleOutOfSquare(mover, square);
    expect(mover.x).toBeCloseTo(15);
    expect(mover.y).toBeCloseTo(0);
  });

  it('pushes circle away from square corner when clipping diagonally', () => {
    const mover = { x: 12, y: 12, radius: 5 };
    const square = { x: 0, y: 0, size: 10 };
    pushCircleOutOfSquare(mover, square);
    const dx = mover.x - 10;
    const dy = mover.y - 10;
    expect(Math.sqrt(dx * dx + dy * dy)).toBeCloseTo(5);
  });

  it('does not move mover when already clear of square', () => {
    const mover = { x: 40, y: 0, radius: 5 };
    const square = { x: 0, y: 0, size: 10 };
    pushCircleOutOfSquare(mover, square);
    expect(mover.x).toBe(40);
    expect(mover.y).toBe(0);
  });
});

describe('sectionAt', () => {
  it('returns section indices from world position', () => {
    expect(sectionAt(100, 100, 2000, 2000, 3, 3)).toEqual({ col: 0, row: 0 });
    expect(sectionAt(2500, 4200, 2000, 2000, 3, 3)).toEqual({ col: 1, row: 2 });
  });

  it('clamps indices to section grid bounds', () => {
    expect(sectionAt(-10, -20, 2000, 2000, 3, 3)).toEqual({ col: 0, row: 0 });
    expect(sectionAt(99999, 99999, 2000, 2000, 3, 3)).toEqual({ col: 2, row: 2 });
  });
});

describe('inSameSection', () => {
  it('returns true when both points are in the same section', () => {
    expect(inSameSection(100, 100, 1999, 1999, 2000, 2000, 3, 3)).toBe(true);
  });

  it('returns false when points are in different sections', () => {
    expect(inSameSection(100, 100, 2001, 100, 2000, 2000, 3, 3)).toBe(false);
  });
});

describe('isNearAnyCircle', () => {
  const circles = [{ x: 100, y: 100, radius: 20 }];

  it('returns true when point is inside radius+clearance', () => {
    expect(isNearAnyCircle(120, 100, circles, 10)).toBe(true);
  });

  it('returns false when point is outside radius+clearance', () => {
    expect(isNearAnyCircle(200, 100, circles, 10)).toBe(false);
  });

  it('returns false for empty circle list', () => {
    expect(isNearAnyCircle(120, 100, [], 10)).toBe(false);
  });
});

describe('stepMovementSpeed', () => {
  it('accelerates toward target using accel cap', () => {
    const next = stepMovementSpeed(0, 3, { mode: 'smoothed', accel: 0.5, decel: 1 });
    expect(next).toBe(0.5);
  });

  it('decelerates toward zero using decel cap', () => {
    const next = stepMovementSpeed(2, 0, { mode: 'smoothed', accel: 0.5, decel: 0.4 });
    expect(next).toBeCloseTo(1.6);
  });

  it('passes through zero before reversing direction', () => {
    const next = stepMovementSpeed(0.3, -2, { mode: 'smoothed', accel: 0.5, decel: 0.4 });
    expect(next).toBe(0);
  });

  it('snaps in instant mode', () => {
    const next = stepMovementSpeed(1.2, -3, { mode: 'instant', accel: 0.1, decel: 0.1 });
    expect(next).toBe(-3);
  });
});

describe('squareCanvasSize', () => {
  it('uses window height in landscape', () => {
    expect(squareCanvasSize(1400, 900)).toBe(900);
  });

  it('uses window width in portrait', () => {
    expect(squareCanvasSize(700, 1200)).toBe(700);
  });

  it('floors fractional values and never returns below 1', () => {
    expect(squareCanvasSize(500.9, 500.1)).toBe(500);
    expect(squareCanvasSize(0, 0)).toBe(1);
  });
});

// ─── isTankNearMine (proximity flash) ────────────────────────────────────────

const MINE_PROXIMITY_R = 80; // MINE_SIZE(8) * 10
const MINE_SIZE = 8;
const TANK_RADIUS = 19.8; // PLAYER_SIZE(18) * 1.1

describe('isTankNearMine — proximity flash trigger', () => {
  it('returns true when tank centre is well inside proximity radius', () => {
    expect(isTankNearMine(50, 0, 0, 0, MINE_PROXIMITY_R)).toBe(true);
  });

  it('returns true when player tank approaches from any direction', () => {
    expect(isTankNearMine(0, 50, 0, 0, MINE_PROXIMITY_R)).toBe(true); // from below
    expect(isTankNearMine(-50, 0, 0, 0, MINE_PROXIMITY_R)).toBe(true); // from left
    expect(isTankNearMine(40, 40, 0, 0, MINE_PROXIMITY_R)).toBe(true); // diagonal
  });

  it('returns true when enemy tank is within proximity radius', () => {
    // Enemy size 16, radius 17.6 — same rules apply
    expect(isTankNearMine(60, 0, 0, 0, MINE_PROXIMITY_R)).toBe(true);
  });

  it('returns false when tank is outside proximity radius', () => {
    expect(isTankNearMine(100, 0, 0, 0, MINE_PROXIMITY_R)).toBe(false);
  });

  it('returns false when tank is exactly at the proximity boundary', () => {
    // distance = exactly MINE_PROXIMITY_R → strict less-than → false
    expect(isTankNearMine(MINE_PROXIMITY_R, 0, 0, 0, MINE_PROXIMITY_R)).toBe(false);
  });

  it('proximity does not trigger when tank is far away', () => {
    expect(isTankNearMine(500, 500, 0, 0, MINE_PROXIMITY_R)).toBe(false);
  });
});

// ─── isTankContactMine (explosion trigger) ───────────────────────────────────

describe('isTankContactMine — contact explosion trigger', () => {
  it('returns true when player tank edge overlaps mine', () => {
    // tank at x=20 radius 19.8, mine at 0 radius 8 → gap = 20 - (19.8+8) = -7.8 → overlap
    expect(isTankContactMine(20, 0, TANK_RADIUS, 0, 0, MINE_SIZE)).toBe(true);
  });

  it('returns true when enemy tank edge overlaps mine', () => {
    const enemyRadius = 16 * 1.1; // 17.6
    expect(isTankContactMine(20, 0, enemyRadius, 0, 0, MINE_SIZE)).toBe(true);
  });

  it('returns false when tank is within proximity range but not yet touching', () => {
    // tank at x=60, so dist=60, sum of radii = 19.8+8 = 27.8 → no contact
    expect(isTankContactMine(60, 0, TANK_RADIUS, 0, 0, MINE_SIZE)).toBe(false);
  });

  it('returns false when tank is far from mine', () => {
    expect(isTankContactMine(300, 0, TANK_RADIUS, 0, 0, MINE_SIZE)).toBe(false);
  });

  it('returns true when tank centre is directly on top of mine', () => {
    expect(isTankContactMine(0, 0, TANK_RADIUS, 0, 0, MINE_SIZE)).toBe(true);
  });
});

// ─── isTankInBlast (blast damage radius) ─────────────────────────────────────

const MINE_BLAST_R = 54; // PLAYER_SIZE(18) * 3

describe('isTankInBlast — blast radius damage', () => {
  it('returns true for player tank at the mine centre (direct hit)', () => {
    expect(isTankInBlast(0, 0, 0, 0, MINE_BLAST_R)).toBe(true);
  });

  it('returns true for player tank within blast radius', () => {
    expect(isTankInBlast(40, 0, 0, 0, MINE_BLAST_R)).toBe(true);
  });

  it('returns true for enemy tank within blast radius', () => {
    expect(isTankInBlast(0, 40, 0, 0, MINE_BLAST_R)).toBe(true);
  });

  it('blast radius is larger than contact distance — touching tank is always in blast', () => {
    // Contact triggers at ~27.8 units, blast radius is 54 — the triggering tank must be caught
    const contactDist = TANK_RADIUS + MINE_SIZE; // ~27.8
    expect(isTankInBlast(contactDist, 0, 0, 0, MINE_BLAST_R)).toBe(true);
  });

  it('returns false for tank outside blast radius', () => {
    expect(isTankInBlast(60, 0, 0, 0, MINE_BLAST_R)).toBe(false);
  });

  it('returns false for tank exactly at blast boundary', () => {
    // strict less-than, so exactly at radius = false
    expect(isTankInBlast(MINE_BLAST_R, 0, 0, 0, MINE_BLAST_R)).toBe(false);
  });

  it('returns false for tank far from explosion', () => {
    expect(isTankInBlast(200, 200, 0, 0, MINE_BLAST_R)).toBe(false);
  });
});

// ─── muzzlePosition ──────────────────────────────────────────────────────────

describe('muzzlePosition', () => {
  it('places flash directly ahead of tank when facing right (angle=0)', () => {
    const pos = muzzlePosition(0, 0, 0, 18);
    expect(pos.x).toBeCloseTo(18 * 1.7);
    expect(pos.y).toBeCloseTo(0);
  });

  it('places flash directly above tank when facing up (angle=-π/2)', () => {
    const pos = muzzlePosition(0, 0, -Math.PI / 2, 18);
    expect(pos.x).toBeCloseTo(0);
    expect(pos.y).toBeCloseTo(-18 * 1.7);
  });

  it('offsets from a non-origin tank position correctly', () => {
    const pos = muzzlePosition(100, 200, 0, 16);
    expect(pos.x).toBeCloseTo(100 + 16 * 1.7);
    expect(pos.y).toBeCloseTo(200);
  });

  it('scales with tank size — larger tank has farther barrel tip', () => {
    const small = muzzlePosition(0, 0, 0, 10);
    const large = muzzlePosition(0, 0, 0, 20);
    expect(large.x).toBeGreaterThan(small.x);
  });
});

// ─── shakeDecay ──────────────────────────────────────────────────────────────

describe('shakeDecay', () => {
  it('reduces shake amount by decay factor', () => {
    expect(shakeDecay(10, 0.85)).toBeCloseTo(8.5);
  });

  it('reaches near-zero after enough frames', () => {
    let amt = 10;
    for (let i = 0; i < 50; i++) amt = shakeDecay(amt, 0.85);
    expect(amt).toBeLessThan(0.01);
  });

  it('zero shake stays zero', () => {
    expect(shakeDecay(0, 0.85)).toBe(0);
  });

  it('preserves full amount with decay factor of 1', () => {
    expect(shakeDecay(8, 1)).toBe(8);
  });
});

// ─── insertHighScore ─────────────────────────────────────────────────────────

describe('insertHighScore', () => {
  it('inserts a new entry into an empty table', () => {
    const result = insertHighScore([], { score: 500, wave: 3 });
    expect(result).toHaveLength(1);
    expect(result[0].score).toBe(500);
  });

  it('keeps entries sorted descending by score', () => {
    const scores = [
      { score: 800, wave: 5 },
      { score: 300, wave: 2 },
    ];
    const result = insertHighScore(scores, { score: 600, wave: 4 });
    expect(result.map((e) => e.score)).toEqual([800, 600, 300]);
  });

  it('caps the table at maxEntries (default 10)', () => {
    const scores = Array.from({ length: 10 }, (_, i) => ({ score: 1000 - i * 10, wave: 1 }));
    const result = insertHighScore(scores, { score: 50, wave: 1 });
    expect(result).toHaveLength(10);
    expect(result[9].score).toBe(910); // 50 was squeezed out
  });

  it('bumps a low score off when a higher one is inserted', () => {
    const scores = Array.from({ length: 10 }, (_, i) => ({ score: 1000 - i * 10, wave: 1 }));
    const result = insertHighScore(scores, { score: 9999, wave: 20 });
    expect(result[0].score).toBe(9999);
    expect(result).toHaveLength(10);
  });

  it('does not mutate the original array', () => {
    const scores = [{ score: 500, wave: 3 }];
    insertHighScore(scores, { score: 999, wave: 5 });
    expect(scores).toHaveLength(1);
  });
});

// ─── isHighScore ─────────────────────────────────────────────────────────────

describe('isHighScore', () => {
  it('returns true when the table has fewer than maxEntries', () => {
    expect(isHighScore([{ score: 500, wave: 2 }], 1, 10)).toBe(true);
  });

  it('returns true when score beats the last entry in a full table', () => {
    const scores = Array.from({ length: 10 }, (_, i) => ({ score: 1000 - i * 10, wave: 1 }));
    expect(isHighScore(scores, 950)).toBe(true);
  });

  it('returns false when score does not beat the last entry', () => {
    const scores = Array.from({ length: 10 }, (_, i) => ({ score: 1000 - i * 10, wave: 1 }));
    expect(isHighScore(scores, 50)).toBe(false);
  });

  it('returns true for an empty table', () => {
    expect(isHighScore([], 0)).toBe(true);
  });
});

// ─── bossPhase ───────────────────────────────────────────────────────────────

const BOSS_HP = 5; // mirrors constants.js

describe('bossPhase', () => {
  it('returns phase 1 at full HP', () => {
    expect(bossPhase(BOSS_HP, BOSS_HP)).toBe(1);
  });

  it('returns phase 1 above the halfway threshold', () => {
    expect(bossPhase(3, BOSS_HP)).toBe(1); // floor(5/2)=2, 3>2 → phase 1
  });

  it('returns phase 2 at exactly the halfway threshold', () => {
    expect(bossPhase(2, BOSS_HP)).toBe(2); // floor(5/2)=2, 2<=2 → phase 2
  });

  it('returns phase 2 at 1 HP', () => {
    expect(bossPhase(1, BOSS_HP)).toBe(2);
  });

  it('works correctly with even maxHp', () => {
    // floor(6/2)=3; hp<=3 → phase 2, hp>3 → phase 1
    expect(bossPhase(4, 6)).toBe(1);
    expect(bossPhase(3, 6)).toBe(2);
    expect(bossPhase(1, 6)).toBe(2);
  });
});

// ─── isPowerupActive ──────────────────────────────────────────────────────────

describe('isPowerupActive', () => {
  it('returns true when not yet expired', () => {
    expect(isPowerupActive(1000, 500)).toBe(true);
  });

  it('returns false when expired', () => {
    expect(isPowerupActive(500, 1000)).toBe(false);
  });

  it('returns false when exactly at expiry', () => {
    expect(isPowerupActive(1000, 1000)).toBe(false);
  });

  it('returns false for expiresAt=0 (inactive)', () => {
    expect(isPowerupActive(0, 500)).toBe(false);
  });
});

// ─── powerupSecsLeft ─────────────────────────────────────────────────────────

describe('powerupSecsLeft', () => {
  it('returns full seconds remaining when active', () => {
    expect(powerupSecsLeft(10000, 7000)).toBe(3);
  });

  it('rounds up partial seconds', () => {
    expect(powerupSecsLeft(10500, 10000)).toBe(1); // 500ms → ceil → 1
  });

  it('returns 0 when expired', () => {
    expect(powerupSecsLeft(5000, 6000)).toBe(0);
  });

  it('returns 0 when exactly at expiry', () => {
    expect(powerupSecsLeft(5000, 5000)).toBe(0);
  });
});

// ─── pickEnemyType ───────────────────────────────────────────────────────────

describe('pickEnemyType', () => {
  it('always returns normal on wave 1', () => {
    expect(pickEnemyType(1, 0.0)).toBe('normal');
    expect(pickEnemyType(1, 0.99)).toBe('normal');
  });

  it('always returns normal on wave 2', () => {
    expect(pickEnemyType(2, 0.1)).toBe('normal');
    expect(pickEnemyType(2, 0.9)).toBe('normal');
  });

  it('returns scout on wave 3 when rand is below scout threshold', () => {
    expect(pickEnemyType(3, 0.0)).toBe('scout');
    expect(pickEnemyType(3, 0.24)).toBe('scout');
  });

  it('returns normal on wave 3 when rand is at or above scout threshold', () => {
    // No heavy on wave 3-4; anything >= 0.25 is normal
    expect(pickEnemyType(3, 0.25)).toBe('normal');
    expect(pickEnemyType(3, 0.99)).toBe('normal');
  });

  it('returns scout on wave 5 when rand is below scout threshold', () => {
    expect(pickEnemyType(5, 0.1)).toBe('scout');
  });

  it('returns heavy on wave 5 when rand is in heavy range (0.20–0.35)', () => {
    // wave 5+: 0–0.20 scout, 0.20–0.35 heavy, 0.35–0.50 stealth, 0.50–0.65 rotturret, 0.65–0.80 tactical, 0.80+ normal
    expect(pickEnemyType(5, 0.2)).toBe('heavy');
    expect(pickEnemyType(5, 0.34)).toBe('heavy');
  });

  it('returns stealth on wave 5 when rand is in stealth range (0.35–0.50)', () => {
    expect(pickEnemyType(5, 0.35)).toBe('stealth');
    expect(pickEnemyType(5, 0.49)).toBe('stealth');
  });

  it('returns rotturret on wave 5 when rand is in rotturret range (0.50–0.65)', () => {
    expect(pickEnemyType(5, 0.5)).toBe('rotturret');
    expect(pickEnemyType(5, 0.6)).toBe('rotturret');
    expect(pickEnemyType(5, 0.64)).toBe('rotturret');
  });

  it('returns tactical on wave 5 in tactical range (0.65–0.80)', () => {
    expect(pickEnemyType(5, 0.65)).toBe('tactical');
    expect(pickEnemyType(5, 0.79)).toBe('tactical');
  });

  it('returns normal on wave 5 when rand is above combined thresholds (>= 0.80)', () => {
    expect(pickEnemyType(5, 0.8)).toBe('normal');
    expect(pickEnemyType(5, 0.99)).toBe('normal');
  });

  it('heavy and rotturret require wave >= 5; tactical available from wave 4', () => {
    // On wave 4: 0–0.15 scout, 0.15–0.25 stealth, 0.25–0.45 tactical, 0.45+ normal
    expect(pickEnemyType(4, 0.3)).toBe('tactical');
    expect(pickEnemyType(4, 0.5)).toBe('normal');
    expect(pickEnemyType(5, 0.25)).toBe('heavy');
  });

  it('returns tactical on wave 4 in tactical range (0.25–0.45)', () => {
    expect(pickEnemyType(4, 0.25)).toBe('tactical');
    expect(pickEnemyType(4, 0.44)).toBe('tactical');
  });

  it('higher waves still follow the same distribution', () => {
    expect(pickEnemyType(10, 0.1)).toBe('scout');
    expect(pickEnemyType(10, 0.25)).toBe('heavy');
    expect(pickEnemyType(10, 0.6)).toBe('rotturret');
    expect(pickEnemyType(10, 0.7)).toBe('tactical');
    expect(pickEnemyType(10, 0.85)).toBe('normal');
  });
});

// ─── obstacleOpacity ─────────────────────────────────────────────────────────

const OBSTACLE_HP = 3;

describe('obstacleOpacity', () => {
  it('returns 1.0 at full HP', () => {
    expect(obstacleOpacity(OBSTACLE_HP, OBSTACLE_HP)).toBeCloseTo(1.0);
  });

  it('returns a lower value at 2/3 HP', () => {
    const op = obstacleOpacity(2, OBSTACLE_HP);
    expect(op).toBeGreaterThan(0.35);
    expect(op).toBeLessThan(1.0);
    expect(op).toBeCloseTo(0.35 + 0.65 * (2 / 3));
  });

  it('returns the minimum at 1 HP', () => {
    expect(obstacleOpacity(1, OBSTACLE_HP)).toBeCloseTo(0.35 + 0.65 * (1 / 3));
  });

  it('returns 0.35 base at zero HP (degenerate — obstacle should be dead)', () => {
    expect(obstacleOpacity(0, OBSTACLE_HP)).toBeCloseTo(0.35);
  });

  it('value increases linearly with HP', () => {
    const at1 = obstacleOpacity(1, OBSTACLE_HP);
    const at2 = obstacleOpacity(2, OBSTACLE_HP);
    const at3 = obstacleOpacity(3, OBSTACLE_HP);
    expect(at2 - at1).toBeCloseTo(at3 - at2);
  });

  it('works correctly with a maxHp of 1', () => {
    expect(obstacleOpacity(1, 1)).toBeCloseTo(1.0);
  });
});

// ─── normaliseAngle ──────────────────────────────────────────────────────────

describe('normaliseAngle', () => {
  it('returns 0 unchanged', () => {
    expect(normaliseAngle(0)).toBeCloseTo(0);
  });

  it('returns PI unchanged', () => {
    expect(normaliseAngle(Math.PI)).toBeCloseTo(Math.PI);
  });

  it('wraps 3*PI down to PI', () => {
    expect(normaliseAngle(Math.PI * 3)).toBeCloseTo(Math.PI);
  });

  it('wraps -3*PI up to -PI', () => {
    expect(normaliseAngle(-Math.PI * 3)).toBeCloseTo(-Math.PI);
  });

  it('wraps 2*PI to 0', () => {
    expect(normaliseAngle(Math.PI * 2)).toBeCloseTo(0);
  });

  it('wraps a small positive overshoot back into range', () => {
    const result = normaliseAngle(Math.PI + 0.1);
    expect(result).toBeCloseTo(-(Math.PI - 0.1));
  });
});
