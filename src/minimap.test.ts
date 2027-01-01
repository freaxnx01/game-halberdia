import { describe, expect, test } from 'vitest';
import { Alarms, frameOf, toGround, toMap } from './minimap';

const quarter = Math.PI / 4;

describe('the small map', () => {
  test('its middle is the middle of the map', () => {
    expect(toMap(0, 0, quarter)).toEqual({ x: 0, y: 0 });
  });

  test('is turned like the picture: what is up on the screen is up here', () => {
    // seen from the south-east corner, the far corner (-, -) is at the top
    const far = toMap(-10, -10, quarter);
    expect(far.x).toBeCloseTo(0);
    expect(far.y).toBeLessThan(-5);
    expect(toMap(10, -10, quarter).x).toBeGreaterThan(10);
  });

  test('a click finds the place again, at every rotation', () => {
    for (const yaw of [0, quarter, 2, -1.3]) {
      const { x, y } = toMap(7, -12, yaw);
      const back = toGround(x, y, yaw);
      expect(back.x).toBeCloseTo(7);
      expect(back.z).toBeCloseTo(-12);
    }
  });

  test('the frame shows what is on the screen', () => {
    const frame = frameOf({ x: 0, z: 0 }, quarter, 10, 1600, 800);
    expect(frame.width).toBeCloseTo(20);
    expect(frame.height).toBeCloseTo(10);
    expect(frame.x).toBeCloseTo(-10);
    expect(frame.y).toBeCloseTo(-5);
  });
});

describe('alarms', () => {
  test('one for a fight, not one for every blow', () => {
    const alarms = new Alarms();
    expect(alarms.raise(0, 0, 0)).toBe(true);
    expect(alarms.raise(2, 1, 1)).toBe(false);
    expect(alarms.raise(30, 0, 1)).toBe(true);
    expect(alarms.active(2)).toHaveLength(2);
  });

  test('stop after a while and can come again', () => {
    const alarms = new Alarms();
    alarms.raise(0, 0, 0);
    expect(alarms.active(60)).toHaveLength(0);
    expect(alarms.raise(0, 0, 60)).toBe(true);
  });
});
