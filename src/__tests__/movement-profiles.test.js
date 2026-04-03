import { describe, expect, it } from 'vitest';
import { Boss, Enemy, HeavyTank, Scout } from '../classes.js';
import {
  BOSS_MOVE_MODE,
  ENEMY_DECEL,
  ENEMY_MOVE_MODE,
  HEAVY_ACCEL,
  HEAVY_DECEL,
  SCOUT_MOVE_MODE,
} from '../constants.js';

describe('Enemy movement profiles', () => {
  it('uses smoothed movement for Enemy, Scout, and Boss', () => {
    expect(new Enemy(0, 0, 0, 0).movementProfile.mode).toBe(ENEMY_MOVE_MODE);
    expect(new Scout(0, 0, 0, 0).movementProfile.mode).toBe(SCOUT_MOVE_MODE);
    expect(new Boss(0, 0).movementProfile.mode).toBe(BOSS_MOVE_MODE);
  });

  it('uses slower accel/decel for HeavyTank than standard Enemy', () => {
    const heavy = new HeavyTank(0, 0, 0, 0);
    const enemy = new Enemy(0, 0, 0, 0);
    expect(heavy.movementProfile.accel).toBe(HEAVY_ACCEL);
    expect(heavy.movementProfile.decel).toBe(HEAVY_DECEL);
    expect(heavy.movementProfile.accel).toBeLessThan(enemy.movementProfile.accel);
    expect(heavy.movementProfile.decel).toBeLessThan(ENEMY_DECEL);
  });
});
