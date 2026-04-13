import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Sensor } from '../classes.js';
import { SENSOR_SIZE, SENSOR_DETECT_RANGE, SENSOR_SCORE } from '../constants.js';

describe('Sensor construction', () => {
  it('initialises at the given position', () => {
    const s = new Sensor(500, 600, 0, 0);
    expect(s.x).toBe(500);
    expect(s.y).toBe(600);
  });

  it('starts alive and untriggered', () => {
    const s = new Sensor(0, 0, 0, 0);
    expect(s.alive).toBe(true);
    expect(s.triggered).toBe(false);
  });

  it('has correct size and radius', () => {
    const s = new Sensor(0, 0, 0, 0);
    expect(s.size).toBe(SENSOR_SIZE);
    expect(s.radius).toBe(SENSOR_SIZE);
  });

  it('has correct score value', () => {
    const s = new Sensor(0, 0, 0, 0);
    expect(s.value).toBe(SENSOR_SCORE);
  });

  it('stores section coordinates', () => {
    const s = new Sensor(0, 0, 1, 2);
    expect(s.section.col).toBe(1);
    expect(s.section.row).toBe(2);
  });
});

describe('Sensor.update — detection and periodic alarm', () => {
  let now = 0;
  const originalMillis = globalThis.millis;

  beforeEach(() => {
    now = 0;
    globalThis.millis = () => now;
  });

  afterEach(() => {
    globalThis.millis = originalMillis;
  });

  it('returns false when player is beyond detect range', () => {
    const s = new Sensor(0, 0, 0, 0);
    expect(s.update(SENSOR_DETECT_RANGE + 50, 0)).toBe(false);
    expect(s.triggered).toBe(false);
  });

  it('returns true and sets triggered when player enters detect range', () => {
    const s = new Sensor(0, 0, 0, 0);
    expect(s.update(SENSOR_DETECT_RANGE - 1, 0)).toBe(true);
    expect(s.triggered).toBe(true);
  });

  it('returns false on the immediately following frame (alarm cooldown active)', () => {
    const s = new Sensor(0, 0, 0, 0);
    s.update(0, 0); // triggers and schedules next alarm 10 s later
    expect(s.update(0, 0)).toBe(false); // same millis — cooldown not yet elapsed
  });

  it('returns true again after 10 s have elapsed', () => {
    const s = new Sensor(0, 0, 0, 0);
    s.update(0, 0); // initial trigger at now=0
    now = 10000; // advance 10 s
    expect(s.update(0, 0)).toBe(true);
  });

  it('does NOT re-alarm before 10 s have elapsed', () => {
    const s = new Sensor(0, 0, 0, 0);
    s.update(0, 0);
    now = 9999;
    expect(s.update(0, 0)).toBe(false);
  });

  it('schedules subsequent alarms 10 s after each broadcast', () => {
    const s = new Sensor(0, 0, 0, 0);
    s.update(0, 0); // alarm at t=0
    now = 10000;
    s.update(0, 0); // alarm at t=10000, schedules next at t=20000
    now = 19999;
    expect(s.update(0, 0)).toBe(false);
    now = 20000;
    expect(s.update(0, 0)).toBe(true);
  });

  it('does not alarm when dead even if triggered', () => {
    const s = new Sensor(0, 0, 0, 0);
    s.triggered = true;
    s._nextAlertAt = 0;
    s.alive = false;
    expect(s.update(0, 0)).toBe(false);
  });

  it('triggers at exactly one unit inside the boundary', () => {
    const s = new Sensor(0, 0, 0, 0);
    expect(s.update(SENSOR_DETECT_RANGE - 1, 0)).toBe(true);
  });

  it('does NOT trigger at exactly the boundary (strict <)', () => {
    const s = new Sensor(0, 0, 0, 0);
    expect(s.update(SENSOR_DETECT_RANGE, 0)).toBe(false);
  });
});

describe('Sensor.hit', () => {
  it('sets alive to false', () => {
    const s = new Sensor(0, 0, 0, 0);
    s.hit();
    expect(s.alive).toBe(false);
  });

  it('returns true', () => {
    const s = new Sensor(0, 0, 0, 0);
    expect(s.hit()).toBe(true);
  });

  it('can be hit before or after triggering', () => {
    const triggered = new Sensor(0, 0, 0, 0);
    triggered.triggered = true;
    triggered.hit();
    expect(triggered.alive).toBe(false);

    const untriggered = new Sensor(0, 0, 0, 0);
    untriggered.hit();
    expect(untriggered.alive).toBe(false);
  });
});
