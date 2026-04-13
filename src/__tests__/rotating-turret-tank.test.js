import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { RotatingTurretTank } from '../classes.js';
import {
  AI_PATROL,
  AI_ENGAGE,
  ENEMY_ALERT_DURATION_MS,
  ENEMY_FIRE_ARC,
  MOVE_MODE_SMOOTHED,
  ROTTURRET_SIZE,
  ROTTURRET_FIRE_RATE_MS,
  ROTTURRET_SCORE,
  ROTTURRET_ACCEL,
  ROTTURRET_DECEL,
  ROTTURRET_TURRET_ROT_SPEED,
  ROTTURRET_FIRE_RANGE,
  ROTTURRET_BULLET_SPEED,
} from '../constants.js';

describe('RotatingTurretTank construction', () => {
  it('initialises with correct size', () => {
    expect(new RotatingTurretTank(0, 0, 0, 0).size).toBe(ROTTURRET_SIZE);
  });

  it('initialises with correct fireRateMs', () => {
    expect(new RotatingTurretTank(0, 0, 0, 0).fireRateMs).toBe(ROTTURRET_FIRE_RATE_MS);
  });

  it('initialises with correct score value', () => {
    expect(new RotatingTurretTank(0, 0, 0, 0).value).toBe(ROTTURRET_SCORE);
  });

  it('initialises turretAngle to 0', () => {
    expect(new RotatingTurretTank(0, 0, 0, 0).turretAngle).toBe(0);
  });

  it('uses smoothed movement profile', () => {
    const t = new RotatingTurretTank(0, 0, 0, 0);
    expect(t.movementProfile.mode).toBe(MOVE_MODE_SMOOTHED);
    expect(t.movementProfile.accel).toBe(ROTTURRET_ACCEL);
    expect(t.movementProfile.decel).toBe(ROTTURRET_DECEL);
  });

  it('starts in AI_PATROL state and alive', () => {
    const t = new RotatingTurretTank(0, 0, 0, 0);
    expect(t.state).toBe(AI_PATROL);
    expect(t.alive).toBe(true);
  });
});

describe('RotatingTurretTank turret rotation', () => {
  let now = 0;
  const originalMillis = globalThis.millis;

  beforeEach(() => {
    now = 0;
    globalThis.millis = () => now;
  });

  afterEach(() => {
    globalThis.millis = originalMillis;
  });

  it('turret rotates toward player in the same frame that body moves — the core invariant', () => {
    // Tank at world centre, facing right (angle=0). Player is directly below (angle=π/2).
    const t = new RotatingTurretTank(3000, 3000, 1, 1);
    t.angle = 0;
    t.alertedUntil = Infinity; // alerted so it actively engages
    const startX = t.x;
    const startY = t.y;

    const player = { x: 3000, y: 3200 }; // directly below
    t.update(player, []);

    // Body must have moved (position changed)
    const moved = t.x !== startX || t.y !== startY;
    expect(moved).toBe(true);

    // Turret must have started rotating toward π/2 (player is 90° below)
    expect(t.turretAngle).toBeGreaterThan(0);
  });

  it('advances turretAngle by at most ROTTURRET_TURRET_ROT_SPEED per frame', () => {
    // Player at 180° — maximum possible turn. Should be capped to one step.
    const t = new RotatingTurretTank(3000, 3000, 1, 1);
    t.angle = 0;
    t.turretAngle = 0;
    t.alertedUntil = Infinity;

    const player = { x: 2000, y: 3000 }; // directly to the left (π)
    t.update(player, []);

    expect(Math.abs(t.turretAngle)).toBeLessThanOrEqual(ROTTURRET_TURRET_ROT_SPEED + 1e-10);
  });

  it('turretAngle stays normalised within ±π after many rotations', () => {
    const t = new RotatingTurretTank(3000, 3000, 1, 1);
    t.angle = 0;
    t.alertedUntil = Infinity;
    const player = { x: 3000, y: 3200 };

    for (let i = 0; i < 300; i++) t.update(player, []);

    expect(t.turretAngle).toBeGreaterThanOrEqual(-Math.PI - 1e-10);
    expect(t.turretAngle).toBeLessThanOrEqual(Math.PI + 1e-10);
  });
});

describe('RotatingTurretTank firing', () => {
  let now = 0;
  const originalMillis = globalThis.millis;

  beforeEach(() => {
    now = 0;
    globalThis.millis = () => now;
  });

  afterEach(() => {
    globalThis.millis = originalMillis;
  });

  it('does NOT fire when turret is not aligned with the player', () => {
    const t = new RotatingTurretTank(3000, 3000, 1, 1);
    t.angle = 0;
    t.turretAngle = Math.PI / 2; // turret facing 90°, player is to the right (0°)
    t.alertedUntil = Infinity;
    t.fovRange = 10000;

    const player = { x: 3200, y: 3000 }; // to the right (0°)
    const bullets = [];
    const fired = t.update(player, bullets);

    expect(fired).toBe(false);
    expect(bullets).toHaveLength(0);
  });

  it('fires when turret is aligned, alerted, and player within range', () => {
    const t = new RotatingTurretTank(3000, 3000, 1, 1);
    t.angle = 0;
    // Set turret so firingAngle (angle + turretAngle = 0) matches player direction (0°)
    t.turretAngle = 0;
    t.alertedUntil = Infinity;
    t.fovRange = 10000;
    t.fovAngle = Math.PI; // 360° vision so canSeePlayer is true

    const player = { x: 3100, y: 3000 }; // directly right, within fire range
    const bullets = [];
    const fired = t.update(player, bullets);

    expect(fired).toBe(true);
    expect(bullets.length).toBeGreaterThan(0);
  });

  it('does NOT fire when player is beyond ROTTURRET_FIRE_RANGE even if turret is aligned', () => {
    const t = new RotatingTurretTank(3000, 3000, 1, 1);
    t.angle = 0;
    t.turretAngle = 0;
    t.alertedUntil = Infinity;
    t.fovRange = 10000;
    t.fovAngle = Math.PI;

    // Player just beyond fire range
    const player = { x: 3000 + ROTTURRET_FIRE_RANGE + 50, y: 3000 };
    const bullets = [];
    const fired = t.update(player, bullets);

    expect(fired).toBe(false);
  });

  it('fires a bullet along the turret direction, not the body direction', () => {
    const t = new RotatingTurretTank(3000, 3000, 1, 1);
    t.angle = 0; // body faces right
    t.turretAngle = Math.PI / 2; // turret faces down (90°)
    t.alertedUntil = Infinity;
    t.fovRange = 10000;
    t.fovAngle = Math.PI;

    // Player is directly below — matches turret direction
    const player = { x: 3000, y: 3100 };
    const bullets = [];
    t.update(player, bullets);

    expect(bullets.length).toBeGreaterThan(0);
    const b = bullets[0];
    // Bullet should travel more downward (toward player) than rightward (body direction).
    // vy > 0 confirms it's going toward the player, not purely along the body axis.
    expect(b.vy).toBeGreaterThan(0);
    expect(b.vy).toBeGreaterThan(Math.abs(b.vx));
  });

  it('respects fireRateMs cooldown — does not fire twice in quick succession', () => {
    const t = new RotatingTurretTank(3000, 3000, 1, 1);
    t.angle = 0;
    t.turretAngle = 0;
    t.alertedUntil = Infinity;
    t.fovRange = 10000;
    t.fovAngle = Math.PI;

    const player = { x: 3100, y: 3000 };
    const bullets = [];

    // First shot — should fire
    t.update(player, bullets);
    const countAfterFirst = bullets.length;
    expect(countAfterFirst).toBeGreaterThan(0);

    // Immediately after — cooldown active, should not fire
    t.update(player, bullets);
    expect(bullets.length).toBe(countAfterFirst);
  });
});

describe('RotatingTurretTank AI state', () => {
  let now = 0;
  const originalMillis = globalThis.millis;

  beforeEach(() => {
    now = 0;
    globalThis.millis = () => now;
  });

  afterEach(() => {
    globalThis.millis = originalMillis;
  });

  it('is destroyed by a single hit', () => {
    const t = new RotatingTurretTank(0, 0, 0, 0);
    const destroyed = t.hit();
    expect(destroyed).toBe(true);
    expect(t.alive).toBe(false);
  });

  it('returns to AI_PATROL state after alert expires', () => {
    const t = new RotatingTurretTank(3000, 3000, 1, 1);
    t.alert(3500, 3000);
    now = ENEMY_ALERT_DURATION_MS + 1;
    t.update({ x: 4000, y: 4000 }, []);
    expect(t.state).toBe(AI_PATROL);
  });

  it('switches to AI_ENGAGE state when alerted', () => {
    const t = new RotatingTurretTank(3000, 3000, 1, 1);
    t.alertedUntil = Infinity;
    t.update({ x: 3500, y: 3000 }, []);
    expect(t.state).toBe(AI_ENGAGE);
  });
});
