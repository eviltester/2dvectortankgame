import { describe, expect, it } from 'vitest';
import { Player } from '../classes.js';
import {
  ENEMY_ACCEL,
  PLAYER_ACCEL,
  PLAYER_DECEL,
  PLAYER_TURRET_ROT_SPEED,
  WORLD_H,
  WORLD_W,
} from '../constants.js';

function makeKeys(overrides = {}) {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    fire: false,
    turretLeft: false,
    turretRight: false,
    turretReset: false,
    ...overrides,
  };
}

describe('Player turret reset controls', () => {
  it('starts gradual auto-reset and does not snap instantly to front', () => {
    const player = new Player(WORLD_W / 2, WORLD_H / 2);
    player.turretAngle = PLAYER_TURRET_ROT_SPEED * 4;

    player.handleInput(makeKeys({ turretReset: true }), []);

    expect(player.turretAngle).toBeCloseTo(PLAYER_TURRET_ROT_SPEED * 3);
    expect(player.turretAngle).not.toBe(0);
  });

  it('rotates by one turret step each frame while auto-reset is active', () => {
    const player = new Player(WORLD_W / 2, WORLD_H / 2);
    player.turretAngle = PLAYER_TURRET_ROT_SPEED * 4;

    player.handleInput(makeKeys({ turretReset: true }), []);
    player.handleInput(makeKeys(), []);
    player.handleInput(makeKeys(), []);

    expect(player.turretAngle).toBeCloseTo(PLAYER_TURRET_ROT_SPEED);
  });

  it('uses shortest path back to front from positive and negative offsets', () => {
    const playerPos = new Player(WORLD_W / 2, WORLD_H / 2);
    playerPos.turretAngle = PLAYER_TURRET_ROT_SPEED * 4;
    playerPos.handleInput(makeKeys({ turretReset: true }), []);
    expect(playerPos.turretAngle).toBeCloseTo(PLAYER_TURRET_ROT_SPEED * 3);

    const playerNeg = new Player(WORLD_W / 2, WORLD_H / 2);
    playerNeg.turretAngle = -PLAYER_TURRET_ROT_SPEED * 4;
    playerNeg.handleInput(makeKeys({ turretReset: true }), []);
    expect(playerNeg.turretAngle).toBeCloseTo(-PLAYER_TURRET_ROT_SPEED * 3);
  });

  it('snaps to exact front only when within one step, without overshoot jitter', () => {
    const player = new Player(WORLD_W / 2, WORLD_H / 2);
    player.turretAngle = PLAYER_TURRET_ROT_SPEED * 0.5;

    player.handleInput(makeKeys({ turretReset: true }), []);
    expect(player.turretAngle).toBe(0);

    player.handleInput(makeKeys(), []);
    expect(player.turretAngle).toBe(0);
  });

  it('manual turret input cancels auto-reset immediately', () => {
    const player = new Player(WORLD_W / 2, WORLD_H / 2);
    player.turretAngle = PLAYER_TURRET_ROT_SPEED * 5;

    player.handleInput(makeKeys({ turretReset: true }), []);
    expect(player.turretAngle).toBeCloseTo(PLAYER_TURRET_ROT_SPEED * 4);

    player.handleInput(makeKeys({ turretLeft: true }), []);
    expect(player.turretAngle).toBeCloseTo(PLAYER_TURRET_ROT_SPEED * 3);

    player.handleInput(makeKeys(), []);
    expect(player.turretAngle).toBeCloseTo(PLAYER_TURRET_ROT_SPEED * 3);
  });

  it('preserves manual turret rotation behavior when no reset is active', () => {
    const player = new Player(WORLD_W / 2, WORLD_H / 2);

    player.handleInput(makeKeys({ turretRight: true }), []);
    expect(player.turretAngle).toBeCloseTo(PLAYER_TURRET_ROT_SPEED);

    player.handleInput(makeKeys({ turretLeft: true }), []);
    expect(player.turretAngle).toBeCloseTo(0);
  });
});

describe('Player acceleration/deceleration movement', () => {
  it('ramps forward speed over multiple frames instead of instant start', () => {
    const player = new Player(WORLD_W / 2, WORLD_H / 2);

    player.handleInput(makeKeys({ up: true }), []);
    expect(player.driveSpeed).toBeCloseTo(PLAYER_ACCEL);

    player.handleInput(makeKeys({ up: true }), []);
    expect(player.driveSpeed).toBeCloseTo(PLAYER_ACCEL * 2);
  });

  it('decelerates smoothly to zero on release', () => {
    const player = new Player(WORLD_W / 2, WORLD_H / 2);
    player.driveSpeed = PLAYER_DECEL + 0.1;

    player.handleInput(makeKeys(), []);
    expect(player.driveSpeed).toBeCloseTo(0.1);

    player.handleInput(makeKeys(), []);
    expect(player.driveSpeed).toBe(0);
  });

  it('passes through zero before reversing direction', () => {
    const player = new Player(WORLD_W / 2, WORLD_H / 2);
    player.driveSpeed = 0.2;

    player.handleInput(makeKeys({ down: true }), []);
    expect(player.driveSpeed).toBe(0);
  });

  it('uses higher acceleration than standard enemy profile', () => {
    expect(PLAYER_ACCEL).toBeGreaterThan(ENEMY_ACCEL);
  });
});
