import { describe, it, expect } from 'vitest';
import {
  circlesOverlap,
  pushApart,
  isTankNearMine,
  isTankContactMine,
  isTankInBlast,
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
