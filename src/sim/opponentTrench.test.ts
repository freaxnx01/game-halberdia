import { expect, test, vi } from 'vitest';
import { Opponent, type Level } from './opponent';
import { SCALE } from './rules';
import { Sim } from './sim';

vi.setConfig({ testTimeout: 600_000 });
const at = (n: number) => Math.round(n * SCALE);
/** A French village with a gate towards the English one. */
function village(level: Level = 'normal') {
  const sim = new Sim({ halfSize: at(32), circles: [], deposits: [], boxes: [] });
  sim.addBuilding('england', 'town_center', at(24), 0, 0);
  for (const [type, x, z] of [['town_center', -20, 0], ['barracks', -20, 6], ['stable', -20, -6], ['siege_workshop', -25, 6], ['temple', -25, -6], ['settlement', -26, 0], ['town_center', -27, 12], ['barracks', -22, 12]] as const) sim.addBuilding('france', type, at(x), at(z), 0);
  const gate = sim.addBuilding('france', 'gate', at(-12), 0, 0);
  for (const z of [-3, -2, 2, 3]) sim.addBuilding('france', 'wall', at(-11.5), at(z + 0.5), 0);
  for (let i = 0; i < 18; i++) sim.addUnit('france', 'citizen', at(-17), at(i * 0.6 - 5));
  for (let i = 0; i < 4; i++) sim.addUnit('france', 'archer', at(-14), at(i * 0.6 - 1));
  Object.assign(sim.stock.france, { food: 0, wood: 400, gold: 0, stone: 0 });
  const player = new Opponent('france', level);
  const run = (seconds: number) => { for (let i = 0; i < seconds * 10; i++) { player.think(sim); sim.tick(); } };
  const trenches = () => [...sim.buildings.values()].filter((b) => b.type === 'trench');
  return { sim, gate, run, trenches };
}

test('the computer digs a trench in front of its gate, across the way of the enemy', () => {
  const { gate, run, trenches } = village();
  run(150);
  expect(trenches().length).toBeGreaterThanOrEqual(4);
  for (const t of trenches()) {
    expect(t.done).toBe(true);
    expect(t.x).toBeGreaterThan(gate.x);
    expect(t.x - gate.x).toBeLessThan(at(5));
  }
  const n = trenches().length;
  run(60);
  expect(trenches().length).toBe(n);
});

test('it lights it when several enemies stand in it, not for one, and fills it again afterwards', () => {
  const { sim, run, trenches } = village();
  run(150);
  const { x, z } = trenches()[3]!;
  const enemy = (i: number) => sim.addUnit('england', 'infantry', x + 2000, z + (i - 2) * 6000);
  enemy(0);
  run(3);
  expect(trenches().some((t) => t.burning)).toBe(false);
  for (let i = 0; i < 4; i++) enemy(i);
  let lit = false;
  for (let i = 0; i < 12; i++) { run(1); lit ||= trenches().some((t) => t.burning); }
  expect(lit).toBe(true);
  // and later it is filled again
  for (const u of sim.units.values()) if (u.owner === 'england') u.health = 1;
  run(100);
  expect(trenches().every((t) => t.done && !t.burning)).toBe(true);
});

test('the easy one does not', () => {
  const { run, trenches } = village('easy');
  run(150);
  expect(trenches()).toEqual([]);
});

test('with the trench ready it lays covered pits before it, no more than three', () => {
  const { sim, gate, run } = village();
  run(100);
  sim.stock.france.wood += 300;
  run(150);
  const pits = [...sim.buildings.values()].filter((b) => b.type === 'pit');
  expect(pits).toHaveLength(3);
  for (const p of pits) expect([p.done, p.x > gate.x + at(4)]).toEqual([true, true]);
});
