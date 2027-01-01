import { expect, test } from 'vitest';
import { litAt, lampHour } from './dusk';
import { LIGHT, lightAt } from './season';
import { darknessAt, HOURS, skyAt } from './sim/weather';

const houses = Array.from({ length: 60 }, (_, i) => [i * 1.7 - 40, (i * 7.3) % 50 - 20] as const);
const lit = (dark: number) => houses.filter(([x, z]) => litAt(x, z, lampHour(dark)) > 0.5).length;

test('the houses light their lamps one after the other', () => {
  expect(lit(0)).toBe(0);
  expect(lit(100)).toBe(houses.length);
  let steps = 0;
  for (let dark = 1; dark <= 100; dark++) {
    const more = lit(dark) - lit(dark - 1);
    expect(more).toBeGreaterThanOrEqual(0);
    expect(more).toBeLessThan(10);
    steps += more ? 1 : 0;
  }
  expect(steps).toBeGreaterThan(12);
});

test('for the eye it gets dark without steps, for the rules it stays as it was', () => {
  const round = (HOURS.day + HOURS.dusk + HOURS.night + HOURS.dawn) * 10;
  for (let t = 1; t < round * 2; t++) {
    expect(Math.abs(skyAt(t).dark - skyAt(t - 1).dark)).toBeLessThan(0.2);
    expect(Math.abs(skyAt(t).dark - darknessAt(t).dark)).toBeLessThanOrEqual(1);
  }
});

test('the sun moves from one side to the other, highest around noon, and never jumps while it shines', () => {
  const from = (t: number) => { lightAt(skyAt(t)); return { at: LIGHT.from.clone(), light: LIGHT.sunLight }; };
  const round = (HOURS.day + HOURS.dusk + HOURS.night + HOURS.dawn) * 10;
  const [early, noon, late] = [from(100), from(1500), from(2950)];
  expect(early.at.x).toBeGreaterThan(noon.at.x);
  expect(noon.at.x).toBeGreaterThan(late.at.x);
  expect(noon.at.y).toBeGreaterThan(Math.max(early.at.y, late.at.y) + 3);
  let last = from(0);
  for (let t = 1; t <= round; t++) {
    const now = from(t);
    if (now.light > 0.1) expect(now.at.distanceTo(last.at)).toBeLessThan(0.2);
    last = now;
  }
});

test('while the moon takes over it is not darker than in the night', () => {
  const all = (dark: number) => { lightAt({ dark, morning: false, course: 1 }); return LIGHT.skyLight + LIGHT.sunLight * 0.3; };
  for (let dark = 50; dark < 100; dark++) expect(all(dark)).toBeGreaterThan(all(100) * 0.98);
});
