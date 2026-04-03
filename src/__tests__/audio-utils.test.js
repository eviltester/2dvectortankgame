import { describe, expect, it } from 'vitest';
import { Boss, Enemy, HeavyTank, Scout, Turret } from '../classes.js';
import {
  enemyShotSoundTypeForShooter,
  isEnemyShotAudible,
  proximityWarningIntervalMs,
} from '../audio-utils.js';
import { ENEMY_SHOT_HEARING_RANGE } from '../constants.js';

describe('isEnemyShotAudible', () => {
  it('returns true when shooter is inside hearing range', () => {
    expect(
      isEnemyShotAudible(0, 0, ENEMY_SHOT_HEARING_RANGE - 1, 0, ENEMY_SHOT_HEARING_RANGE),
    ).toBe(true);
  });

  it('returns false when shooter is outside hearing range', () => {
    expect(
      isEnemyShotAudible(0, 0, ENEMY_SHOT_HEARING_RANGE + 1, 0, ENEMY_SHOT_HEARING_RANGE),
    ).toBe(false);
  });

  it('returns true exactly at hearing range boundary', () => {
    expect(isEnemyShotAudible(0, 0, ENEMY_SHOT_HEARING_RANGE, 0, ENEMY_SHOT_HEARING_RANGE)).toBe(
      true,
    );
  });
});

describe('enemyShotSoundTypeForShooter', () => {
  it('maps standard Enemy to standard sound', () => {
    const shooter = new Enemy(0, 0, 0, 0);
    expect(enemyShotSoundTypeForShooter(shooter)).toBe('standard');
  });

  it('maps Scout to scout sound', () => {
    const shooter = new Scout(0, 0, 0, 0);
    expect(enemyShotSoundTypeForShooter(shooter)).toBe('scout');
  });

  it('maps HeavyTank to heavy sound', () => {
    const shooter = new HeavyTank(0, 0, 0, 0);
    expect(enemyShotSoundTypeForShooter(shooter)).toBe('heavy');
  });

  it('maps Boss to boss sound', () => {
    const shooter = new Boss(0, 0);
    expect(enemyShotSoundTypeForShooter(shooter)).toBe('boss');
  });

  it('maps Turret to turret sound', () => {
    const shooter = new Turret(0, 0);
    expect(enemyShotSoundTypeForShooter(shooter)).toBe('turret');
  });
});

describe('proximityWarningIntervalMs', () => {
  it('returns min interval when distance is zero', () => {
    expect(proximityWarningIntervalMs(0, 550, 95, 640)).toBe(95);
  });

  it('returns max interval when distance is at max range', () => {
    expect(proximityWarningIntervalMs(550, 550, 95, 640)).toBe(640);
  });

  it('clamps beyond max distance to max interval', () => {
    expect(proximityWarningIntervalMs(999, 550, 95, 640)).toBe(640);
  });
});
