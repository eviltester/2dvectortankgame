import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TacticalTank } from '../classes.js';
import {
  AI_PATROL,
  AI_ENGAGE,
  ENEMY_ALERT_DURATION_MS,
  MOVE_MODE_SMOOTHED,
  TACTICAL_SIZE,
  TACTICAL_FIRE_RATE_MS,
  TACTICAL_SCORE,
  TACTICAL_ACCEL,
  TACTICAL_DECEL,
  TACTICAL_TURRET_ROT_SPEED,
  TACTICAL_FIRE_RANGE,
} from '../constants.js';

describe('TacticalTank construction', () => {
  it('initialises with correct size', () => {
    expect(new TacticalTank(0, 0, 0, 0).size).toBe(TACTICAL_SIZE);
  });

  it('initialises with correct fireRateMs', () => {
    expect(new TacticalTank(0, 0, 0, 0).fireRateMs).toBe(TACTICAL_FIRE_RATE_MS);
  });

  it('initialises with correct score value', () => {
    expect(new TacticalTank(0, 0, 0, 0).value).toBe(TACTICAL_SCORE);
  });

  it('initialises turretAngle to 0', () => {
    expect(new TacticalTank(0, 0, 0, 0).turretAngle).toBe(0);
  });

  it('starts in move mode', () => {
    expect(new TacticalTank(0, 0, 0, 0)._tacMode).toBe('move');
  });

  it('uses smoothed movement profile with correct accel/decel', () => {
    const t = new TacticalTank(0, 0, 0, 0);
    expect(t.movementProfile.mode).toBe(MOVE_MODE_SMOOTHED);
    expect(t.movementProfile.accel).toBe(TACTICAL_ACCEL);
    expect(t.movementProfile.decel).toBe(TACTICAL_DECEL);
  });

  it('starts in AI_PATROL state and alive', () => {
    const t = new TacticalTank(0, 0, 0, 0);
    expect(t.state).toBe(AI_PATROL);
    expect(t.alive).toBe(true);
  });
});

describe('TacticalTank boolean move-or-aim invariant', () => {
  let now = 0;
  const originalMillis = globalThis.millis;

  beforeEach(() => {
    now = 0;
    globalThis.millis = () => now;
  });

  afterEach(() => {
    globalThis.millis = originalMillis;
  });

  it('in move mode: body moves but turretAngle stays 0', () => {
    const t = new TacticalTank(3000, 3000, 1, 1);
    t.angle = 0;
    t._tacMode = 'move';
    t.alertedUntil = Infinity;
    // Hunt target far beyond fire range so the tank closes the gap along body axis
    t.huntTargetX = 3000 + TACTICAL_FIRE_RANGE + 500;
    t.huntTargetY = 3000;
    // Player far away — stays in move mode
    const player = { x: 3000 + TACTICAL_FIRE_RANGE + 200, y: 3000 };

    const startX = t.x;
    t.update(player, []);

    expect(t.x).toBeGreaterThan(startX); // body moved
    expect(t.turretAngle).toBe(0); // turret locked
  });

  it('in aim mode: body does NOT move but turretAngle rotates', () => {
    const t = new TacticalTank(3000, 3000, 1, 1);
    t.angle = 0;
    t._tacMode = 'aim';
    t.alertedUntil = Infinity;
    t.fovRange = 10000;
    // Player at 90° — turret needs to rotate
    const player = { x: 3000, y: 3100 };

    const startX = t.x;
    const startY = t.y;
    t.update(player, []);

    // Body must NOT have moved
    expect(t.x).toBeCloseTo(startX);
    expect(t.y).toBeCloseTo(startY);
    // Turret must have rotated toward player
    expect(t.turretAngle).toBeGreaterThan(0);
  });

  it('turret advances by at most TACTICAL_TURRET_ROT_SPEED per frame in aim mode', () => {
    const t = new TacticalTank(3000, 3000, 1, 1);
    t.angle = 0;
    t._tacMode = 'aim';
    t.alertedUntil = Infinity;
    t.fovRange = 10000;
    // Player directly behind (180°) — maximum possible angle difference
    const player = { x: 2500, y: 3000 };

    t.update(player, []);

    expect(Math.abs(t.turretAngle)).toBeLessThanOrEqual(TACTICAL_TURRET_ROT_SPEED + 1e-10);
  });
});

describe('TacticalTank mode switching', () => {
  let now = 0;
  const originalMillis = globalThis.millis;

  beforeEach(() => {
    now = 0;
    globalThis.millis = () => now;
  });

  afterEach(() => {
    globalThis.millis = originalMillis;
  });

  it('switches from move to aim when alerted and player enters fire range', () => {
    const t = new TacticalTank(3000, 3000, 1, 1);
    t._tacMode = 'move';
    t.alertedUntil = Infinity;
    t.fovRange = 10000;
    t.fovAngle = Math.PI;

    // Player within fire range
    const player = { x: 3000 + TACTICAL_FIRE_RANGE - 50, y: 3000 };
    t.update(player, []);

    expect(t._tacMode).toBe('aim');
  });

  it('stays in move mode when alerted but player is beyond fire range', () => {
    const t = new TacticalTank(3000, 3000, 1, 1);
    t._tacMode = 'move';
    t.alertedUntil = Infinity;
    t.fovRange = 10000;
    t.fovAngle = Math.PI;

    // Player just outside fire range
    const player = { x: 3000 + TACTICAL_FIRE_RANGE + 100, y: 3000 };
    t.update(player, []);

    expect(t._tacMode).toBe('move');
  });

  it('switches back to move immediately after firing — no cooldown', () => {
    const t = new TacticalTank(3000, 3000, 1, 1);
    t.angle = 0;
    t._tacMode = 'aim';
    // Pre-aim turret directly at player (0°)
    t.turretAngle = 0;
    t.alertedUntil = Infinity;
    t.fovRange = 10000;
    t.fovAngle = Math.PI;

    // Player directly ahead, within range
    const player = { x: 3100, y: 3000 };
    const bullets = [];
    const fired = t.update(player, bullets);

    expect(fired).toBe(true);
    // Must be back in move mode immediately — no cooldown
    expect(t._tacMode).toBe('move');
  });

  it('switches from aim to move when player leaves fire range', () => {
    const t = new TacticalTank(3000, 3000, 1, 1);
    t._tacMode = 'aim';
    t.alertedUntil = Infinity;
    t.fovRange = 10000;
    t.fovAngle = Math.PI;

    // Player outside fire range
    const player = { x: 3000 + TACTICAL_FIRE_RANGE + 100, y: 3000 };
    t.update(player, []);

    expect(t._tacMode).toBe('move');
  });
});

describe('TacticalTank firing', () => {
  let now = 0;
  const originalMillis = globalThis.millis;

  beforeEach(() => {
    now = 0;
    globalThis.millis = () => now;
  });

  afterEach(() => {
    globalThis.millis = originalMillis;
  });

  it('fires bullet when turret aligned, in aim mode, within range', () => {
    const t = new TacticalTank(3000, 3000, 1, 1);
    t.angle = 0;
    t._tacMode = 'aim';
    t.turretAngle = 0; // already aligned with player to the right
    t.alertedUntil = Infinity;
    t.fovRange = 10000;
    t.fovAngle = Math.PI;

    const player = { x: 3100, y: 3000 };
    const bullets = [];
    const fired = t.update(player, bullets);

    expect(fired).toBe(true);
    expect(bullets.length).toBeGreaterThan(0);
  });

  it('does NOT fire in move mode even if turret happens to be aligned', () => {
    const t = new TacticalTank(3000, 3000, 1, 1);
    t.angle = 0;
    t._tacMode = 'move';
    t.turretAngle = 0;
    t.alertedUntil = Infinity;
    t.fovRange = 10000;
    t.fovAngle = Math.PI;
    // Player far away so it stays in move mode
    const player = { x: 3000 + TACTICAL_FIRE_RANGE + 200, y: 3000 };
    const bullets = [];
    const fired = t.update(player, bullets);

    expect(fired).toBe(false);
    expect(bullets).toHaveLength(0);
  });

  it('does NOT fire when player is beyond TACTICAL_FIRE_RANGE', () => {
    const t = new TacticalTank(3000, 3000, 1, 1);
    t.angle = 0;
    t._tacMode = 'aim';
    t.turretAngle = 0;
    t.alertedUntil = Infinity;
    t.fovRange = 10000;
    t.fovAngle = Math.PI;

    const player = { x: 3000 + TACTICAL_FIRE_RANGE + 50, y: 3000 };
    const bullets = [];
    t.update(player, bullets);

    expect(bullets).toHaveLength(0);
  });

  it('respects fireRateMs cooldown', () => {
    const t = new TacticalTank(3000, 3000, 1, 1);
    t.angle = 0;
    t._tacMode = 'aim';
    t.turretAngle = 0;
    t.alertedUntil = Infinity;
    t.fovRange = 10000;
    t.fovAngle = Math.PI;

    const player = { x: 3100, y: 3000 };
    const bullets = [];

    // First shot fires and switches back to move
    t.update(player, bullets);
    const countAfterFirst = bullets.length;
    expect(countAfterFirst).toBeGreaterThan(0);

    // Switch back to aim and try to fire again immediately
    t._tacMode = 'aim';
    t.turretAngle = 0;
    t.update(player, bullets);

    // Should not have fired again — cooldown active
    expect(bullets.length).toBe(countAfterFirst);
  });
});

describe('TacticalTank AI state', () => {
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
    const t = new TacticalTank(0, 0, 0, 0);
    expect(t.hit()).toBe(true);
    expect(t.alive).toBe(false);
  });

  it('returns to AI_PATROL after alert expires', () => {
    const t = new TacticalTank(3000, 3000, 1, 1);
    t.alert(3500, 3000);
    now = ENEMY_ALERT_DURATION_MS + 1;
    t.update({ x: 4000, y: 4000 }, []);
    expect(t.state).toBe(AI_PATROL);
  });

  it('shows AI_ENGAGE state when alerted', () => {
    const t = new TacticalTank(3000, 3000, 1, 1);
    t.alertedUntil = Infinity;
    t.update({ x: 3500, y: 3000 }, []);
    expect(t.state).toBe(AI_ENGAGE);
  });
});
