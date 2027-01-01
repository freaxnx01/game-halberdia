import { expect, test } from 'vitest';
import { Opponent } from './opponent';
import { SCALE } from './rules';
import { Sim } from './sim';

/** A village that stands, with a market, no mine left, and a full barn. */
function late(gold: number) {
  const at = (n: number) => Math.round(n * SCALE);
  const sim = new Sim({ halfSize: at(32), circles: [], boxes: [], deposits: [], from: 4 });
  sim.addBuilding('england', 'town_center', at(-14), at(-14), 0);
  sim.addBuilding('france', 'town_center', at(24), at(24), 0);
  (['barracks', 'siege_workshop', 'stable', 'settlement', 'temple', 'mill', 'market'] as const).forEach((type, i) => sim.addBuilding('england', type, at(-28 + (i % 4) * 7), at(i < 4 ? -27 : -20), 0));
  for (let i = 0; i < 10; i++) sim.addBuilding('england', 'house', at(-30 + (i % 8) * 3), at(-4 + Math.floor(i / 8) * 3), 0);
  for (let i = 0; i < 28; i++) sim.addUnit('england', 'citizen', at(-12 + (i % 7)), at(-10 + Math.floor(i / 7)));
  sim.stock.england = { food: 6000, wood: 5000, gold, stone: 1500 };
  return sim;
}

test('without a mine it sells what lies around in heaps, and goes on with soldiers and works', () => {
  const sim = late(167);
  const computer = new Opponent('england', 'normal');
  for (let i = 0; i < 2400; i++) { computer.think(sim); sim.tick(); }
  const mine = [...sim.units.values()].filter((u) => u.owner === 'england' && u.kind !== 'citizen');
  expect(mine.length).toBeGreaterThan(6);
  expect([...sim.buildings.values()].some((b) => b.type === 'factory')).toBe(true);
}, 600_000);

test('a big village fetches gold from far away, but not what lies nearer to the enemy', () => {
  const at = (n: number) => Math.round(n * SCALE);
  const digs = (x: number, citizens: number) => {
    const deposits = [{ key: 'gold', resource: 'gold' as const, x: at(x), z: 0, r: at(0.6), amount: 3000 }];
    const sim = new Sim({ halfSize: at(40), circles: [], boxes: [], deposits });
    sim.addBuilding('england', 'town_center', at(-30), 0, 0);
    sim.addBuilding('france', 'town_center', at(30), 0, 0);
    for (let i = 0; i < citizens; i++) sim.addUnit('england', 'citizen', at(-26 + (i % 5)), at(-4 + Math.floor(i / 5)));
    const computer = new Opponent('england', 'normal');
    for (let i = 0; i < 100; i++) { computer.think(sim); sim.tick(); }
    const gold = [...sim.deposits.values()][0]!;
    return [...sim.units.values()].some((u) => u.owner === 'england' && u.gather === gold.id);
  };
  expect(digs(-4, 26)).toBe(true);
  expect(digs(-4, 8)).toBe(false);
  expect(digs(3, 26)).toBe(false);
});
