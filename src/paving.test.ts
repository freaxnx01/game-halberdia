import { expect, test } from 'vitest';
import { readCommand } from './net/commands';
import { brush } from './paving';
import { SCALE } from './sim/rules';
import { PAVING_LIMIT, Sim } from './sim/sim';
import { Workshop } from './workshop';

const at = (n: number) => Math.round(n * SCALE);
const terrain = { halfSize: at(30), circles: [], boxes: [], deposits: [], water: [{ x: at(10), z: 0, r: at(4) }] };

test('the brush leaves no gap on a quick way, and stays on the map', () => {
  const cells = new Set(brush({ x: -10, z: 3 }, { x: 10, z: 3 }, 1.05, 60).map((c) => c.join()));
  for (let x = -9.5; x < 10; x++) expect(cells.has([at(x), at(2.5)].join())).toBe(true);
  expect(cells.has([at(0.5), at(5.5)].join())).toBe(false);
  for (const [x, z] of brush({ x: 29.9, z: 29.9 }, { x: 29.9, z: 29.9 }, 2.6, 60)) expect(Math.max(x, z)).toBeLessThan(at(30));
});

test('paved squares do not get in the way, are saved, and can be taken back', () => {
  const sim = new Sim(structuredClone(terrain));
  const shop = new Workshop(sim, 'england', () => {});
  const cells: [number, number][] = [[at(0.5), at(0.5)], [at(1.5), at(0.5)], [at(10.5), at(0.5)], [at(1.2), at(0.5)]];
  expect(shop.do({ do: 'pave', cells, fresh: true }, 0)).toBe(true);
  // neither in the lake nor beside the squares
  expect(sim.paving.size).toBe(2);
  expect(shop.do({ do: 'pave', cells, fresh: true }, 0)).toBe(false);
  expect(sim.canPlace('england', 'house', at(1), at(1), 0)).toBe(true);
  const loaded = Sim.restore(structuredClone(terrain), JSON.parse(JSON.stringify(sim.save())));
  expect([...loaded.paving.values()]).toEqual([...sim.paving.values()]);
  const [first] = sim.paving.keys();
  shop.do({ do: 'remove', ids: [first!], fresh: true }, 0);
  expect(sim.paving.size).toBe(1);
  shop.do({ do: 'undo' }, 0);
  expect(sim.paving.size).toBe(2);
  shop.do({ do: 'undo' }, 0);
  expect(sim.paving.size).toBe(0);
  shop.do({ do: 'redo' }, 0);
  expect(sim.paving.size).toBe(2);
});

test('there is an end to it', () => {
  const sim = new Sim({ ...structuredClone(terrain), water: [] });
  for (let x = -29.5; x < 30; x++) for (let z = -29.5; z < 30; z++) sim.pave(at(x), at(z));
  expect(sim.paving.size).toBe(PAVING_LIMIT);
});

test('the other browser may pave as well, but only whole places', () => {
  const order = (cells: unknown) => readCommand({ type: 'deed', owner: 'france', by: 1, deed: { do: 'pave', cells } }, 'france', 1);
  expect(order([[5000, 5000]])).toMatchObject({ deed: { do: 'pave', cells: [[5000, 5000]] } });
  expect(order([[0.5, 1]])).toBeNull();
  expect(order('all')).toBeNull();
});
