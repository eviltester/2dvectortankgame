import { describe, it, expect } from 'vitest';
import { circlesOverlap, pushApart } from '../utils.js';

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
