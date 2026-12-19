import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Boss, Enemy } from '../classes.js';
import {
  AI_PATROL,
  ENEMY_ALERT_DURATION_MS,
  ENEMY_ALERT_TRACK_LAST_SEEN,
  ENEMY_ALERT_TRACK_MODE,
} from '../constants.js';

describe('Enemy alert tracking', () => {
  let now = 0;
  const originalMillis = globalThis.millis;

  beforeEach(() => {
    now = 0;
    globalThis.millis = () => now;
  });

  afterEach(() => {
    globalThis.millis = originalMillis;
  });

  it('defaults to last-seen alert tracking mode', () => {
    expect(ENEMY_ALERT_TRACK_MODE).toBe(ENEMY_ALERT_TRACK_LAST_SEEN);
  });

  it('stores hunt target from alert trigger position', () => {
    const enemy = new Enemy(0, 0, 0, 0);
    enemy.alert(250, 400);
    expect(enemy.huntTargetX).toBe(250);
    expect(enemy.huntTargetY).toBe(400);
  });

  it('keeps the boss hunting the player when a section alert comes from behind it', () => {
    const boss = new Boss(3000, 3000);
    boss.angle = 0;
    boss.alert(2500, 3000);
    boss.update({ x: 3800, y: 3000 }, []);

    expect(boss.isAlerted()).toBe(true);
    expect(boss.x).toBeGreaterThan(3000);
    expect(boss.angle).toBe(0);
  });

  it('hunts toward last known position instead of current unseen player position', () => {
    const enemy = new Enemy(0, 0, 0, 0);
    enemy.angle = 0;
    enemy.alert(1000, 0);

    const unseenPlayer = { x: 0, y: 1200 };
    enemy.update(unseenPlayer, []);

    expect(enemy.x).toBeGreaterThan(0);
    expect(Math.abs(enemy.y)).toBeLessThan(1);
  });

  it('returns to patrol after alert timer expires without vision refresh', () => {
    const enemy = new Enemy(0, 0, 0, 0);
    enemy.alert(1000, 0);

    now = ENEMY_ALERT_DURATION_MS + 1;
    enemy.update({ x: 4000, y: 4000 }, []);

    expect(enemy.state).toBe(AI_PATROL);
  });
});
