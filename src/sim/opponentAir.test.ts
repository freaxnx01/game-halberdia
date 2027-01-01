import { expect, test } from 'vitest';
import { Opponent } from './opponent';
import { SCALE } from './rules';
import { Sim } from './sim';

test('a rich computer lays out an airfield and sends an aeroplane', () => {
  const at = (n: number) => Math.round(n * SCALE);
  const sim = new Sim({ halfSize: at(32), circles: [], boxes: [], deposits: [], from: 4 });
  const [cx, cz] = [at(-14), at(-14)];
  sim.addBuilding('england', 'town_center', cx, cz, 0);
  sim.addBuilding('france', 'town_center', at(24), at(24), 0);
  (['barracks', 'siege_workshop', 'stable', 'settlement', 'temple', 'factory', 'mill', 'market'] as const).forEach((type, i) => sim.addBuilding('england', type, at(-28 + (i % 4) * 7), at(i < 4 ? -27 : -20), 0));
  // the second factory, the brewery and the first station stand already
  (['factory', 'brewery', 'smithy', 'school'] as const).forEach((type, i) => sim.addBuilding('england', type, at(4 + (i % 2) * 7), at(i < 2 ? -27 : -20), 0));
  sim.addBuilding('england', 'station', at(-4), at(-12), 0);
  sim.addBuilding('england', 'station', at(-4), at(-28), 0);
  sim.addBuilding('england', 'town_center', at(2), at(8), 0);
  sim.addBuilding('england', 'barracks', at(-8), at(8), 0);
  for (let i = 0; i < 4; i++) sim.addBuilding('england', 'tower', at(-20 + i * 3), at(14), 0);
  for (let i = 0; i < 16; i++) sim.addBuilding('england', 'house', at(-30 + (i % 8) * 3), at(-4 + Math.floor(i / 8) * 3), 0);
  for (let i = 0; i < 28; i++) sim.addUnit('england', 'citizen', at(-12 + (i % 7)), at(-10 + Math.floor(i / 7)));
  const computer = new Opponent('england', 'normal');
  let flew = false;
  for (let i = 0; i < 5000 && !flew; i++) {
    if (i % 100 === 0) sim.stock.england = { food: 5000, wood: 5000, gold: 5000, stone: 5000 };
    computer.think(sim);
    sim.tick();
    flew = [...sim.units.values()].some((u) => u.kind === 'monoplane' && u.scout && u.state === 'walk');
  }
  expect([...sim.buildings.values()].some((b) => b.type === 'airfield' && b.done)).toBe(true);
  expect(flew).toBe(true);
}, 600_000);
