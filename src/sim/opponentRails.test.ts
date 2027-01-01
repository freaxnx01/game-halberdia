import { expect, test } from 'vitest';
import { Opponent } from './opponent';
import { longOf, spotOn } from './rails';
import { GRID, SCALE } from './rules';
import { Sim } from './sim';

test('a rich computer joins two stations with a line', () => {
  const at = (n: number) => Math.round(n * SCALE);
  const sim = new Sim({ halfSize: at(32), circles: [], boxes: [], deposits: [], from: 4 });
  const [cx, cz] = [at(-14), at(-14)];
  sim.addBuilding('england', 'town_center', cx, cz, 0);
  sim.addBuilding('france', 'town_center', at(24), at(24), 0);
  (['barracks', 'siege_workshop', 'stable', 'settlement', 'temple', 'factory', 'mill', 'market'] as const).forEach((type, i) => sim.addBuilding('england', type, at(-28 + (i % 4) * 7), at(i < 4 ? -27 : -20), 0));
  // the second factory, the brewery and the first station stand already
  (['factory', 'brewery', 'smithy', 'school'] as const).forEach((type, i) => sim.addBuilding('england', type, at(4 + (i % 2) * 7), at(i < 2 ? -27 : -20), 0));
  sim.addBuilding('england', 'station', at(-4), at(-12), 0);
  sim.addBuilding('england', 'town_center', at(2), at(8), 0);
  sim.addBuilding('england', 'barracks', at(-8), at(8), 0);
  for (let i = 0; i < 4; i++) sim.addBuilding('england', 'tower', at(-20 + i * 3), at(14), 0);
  for (let i = 0; i < 16; i++) sim.addBuilding('england', 'house', at(-30 + (i % 8) * 3), at(-4 + Math.floor(i / 8) * 3), 0);
  for (let i = 0; i < 28; i++) sim.addUnit('england', 'citizen', at(-12 + (i % 7)), at(-10 + Math.floor(i / 7)));
  const computer = new Opponent('england', 'normal');
  let line = false;
  for (let i = 0; i < 5000 && !line; i++) {
    if (i % 100 === 0) sim.stock.england = { food: 5000, wood: 5000, gold: 5000, stone: 5000 };
    computer.think(sim);
    sim.tick();
    line = [...sim.buildings.values()].some((b) => b.line);
  }
  expect(line).toBe(true);
  // and later puts a gun on it
  let gun = false;
  for (let i = 0; i < 3000 && !gun; i++) {
    if (i % 100 === 0) sim.stock.england = { food: 5000, wood: 5000, gold: 5000, stone: 5000 };
    computer.think(sim);
    sim.tick();
    gun = [...sim.buildings.values()].some((b) => b.line?.gun !== undefined);
  }
  expect(gun).toBe(true);
}, 600_000);

test('the computer sends citizens to rails that were blown up', () => {
  const at = (n: number) => Math.round(n * SCALE);
  const sim = new Sim({ halfSize: at(32), circles: [], boxes: [], deposits: [{ key: 'tree', resource: 'wood', x: at(-20), z: at(-20), r: at(0.4), amount: 5000 }], from: 4 });
  sim.addBuilding('england', 'town_center', at(-14), at(-14), 0);
  sim.addBuilding('france', 'town_center', at(26), at(26), 0);
  const station = sim.addBuilding('england', 'station', at(-14), 0, 0);
  sim.addBuilding('england', 'station', at(14), 0, 0);
  for (let i = 0; i < 8; i++) sim.addUnit('england', 'citizen', at(-14 + i * 0.6), at(-10));
  const computer = new Opponent('england', 'normal');
  const run = (ticks: number, until = () => false) => { for (let i = 0; i < ticks && !until(); i++) { computer.think(sim); sim.tick(); } };
  run(40);
  const { line } = sim.lineOf(station)!;
  const [x, z] = spotOn(line.way, Math.floor(longOf(line.way) / 2)).map((n) => Math.round(n / GRID) * GRID) as [number, number];
  sim.addBuilding('france', 'powder', x, z, 0).fuse = sim.time + 1;
  run(5);
  expect(line.broken).toHaveLength(1);
  run(900, () => !line.broken);
  expect(line.broken).toBeUndefined();
}, 600_000);
