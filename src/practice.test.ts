import { expect, test } from 'vitest';
import { terrainFor } from './layout';
import { castleFits, castleSpot, buildCastle, specials } from './practice';
import { SCALE } from './sim/rules';
import { Sim } from './sim/sim';

test('there is room for a castle near the middle, and it is closed: enemies stay out, its own side goes in', () => {
  const sim = new Sim(terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] }));
  const spot = castleSpot(sim, 'france', { x: 0, z: 0 })!;
  expect(spot).not.toBeNull();
  expect(Math.hypot(spot.x, spot.z)).toBeLessThan(20 * SCALE);
  buildCastle(sim, 'france', spot.x, spot.z);
  expect(castleFits(sim, 'france', spot.x, spot.z)).toBe(false);
  const outside = [spot.x - 6 * SCALE, spot.z] as const;
  const inside = sim.addUnit('france', 'infantry', spot.x - 1.5 * SCALE, spot.z + 0.5 * SCALE);
  const enemy = sim.addUnit('england', 'infantry', ...outside);
  const own = sim.addUnit('france', 'infantry', ...outside);
  expect(sim.reaches(own, inside)).toBe(true);
  expect(sim.reaches(enemy, inside)).toBe(false);
});

test('a gate put into a wall takes its place, and nobody stands in it', () => {
  const sim = new Sim({ halfSize: 16 * SCALE, circles: [], deposits: [], boxes: [] });
  for (const z of [0, 1]) sim.put('england', 'wall', 0, z * SCALE, 0);
  const unit = sim.addUnit('england', 'infantry', 5 * SCALE, 0);
  sim.put('england', 'gate', 0, SCALE / 2, 0);
  expect([...sim.buildings.values()].map((b) => b.type)).toEqual(['gate']);
  sim.put('england', 'tower', 5 * SCALE, 0, 0);
  for (let i = 0; i < 30; i++) sim.tick();
  expect(Math.max(Math.abs(unit.x - 5 * SCALE), Math.abs(unit.z))).toBeGreaterThan(SCALE / 2);
});

test('the heroes of all peoples and their own units can be chosen, the ordinary ones are left out', () => {
  const all = specials(true);
  for (const item of ['swiss|hero', 'swiss|guard', 'scots|wallace', 'france|marshal', 'france|general', 'vikings|berserker', 'vikings|shieldmaid', 'hussites|wagon', 'sweden|vasa', 'ottomans|galley']) expect(all, item).toContain(item);
  for (const item of ['swiss|citizen', 'england|archer', 'france|cannon', 'england|transport']) expect(all, item).not.toContain(item);
  expect(new Set(all).size).toBe(all.length);
  expect(specials(false)).not.toContain('sweden|vasa');
});
