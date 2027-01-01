import { expect, test } from 'vitest';
import { FACTORY, SCALE, TICKS_PER_SECOND } from './rules';
import { Sim } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const village = () => {
  const sim = new Sim({ halfSize: at(24), circles: [], deposits: [], boxes: [] });
  Object.assign(sim.stock.england, { food: 5000, wood: 5000, gold: 5000, stone: 5000 });
  return sim;
};
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * TICKS_PER_SECOND; i++) sim.tick(); };

test('makes gold by itself, or what it is told to make', () => {
  const sim = village();
  const works = sim.addBuilding('england', 'factory', 0, 0, 0)!;
  run(sim, 5 * FACTORY.seconds);
  expect(sim.stock.england.gold).toBe(5000 + 5 * FACTORY.lot);
  sim.issue({ type: 'make', owner: 'france', building: works.id, resource: 'wood' });
  run(sim, FACTORY.seconds);
  expect(sim.stock.england.wood).toBe(5000);
  sim.issue({ type: 'make', owner: 'england', building: works.id, resource: 'wood' });
  run(sim, FACTORY.seconds);
  expect(sim.stock.england).toMatchObject({ gold: 5000 + 6 * FACTORY.lot, wood: 5000 + FACTORY.lot });
  const copy = Sim.restore({ halfSize: at(24), circles: [], deposits: [], boxes: [] }, JSON.parse(JSON.stringify(sim.save())));
  run(copy, FACTORY.seconds);
  expect(copy.stock.england.wood).toBe(5000 + 2 * FACTORY.lot);
});

test('nothing comes out while it burns', () => {
  const sim = village();
  sim.addBuilding('england', 'factory', 0, 0, 0)!.blaze = 30 * TICKS_PER_SECOND;
  run(sim, 3 * FACTORY.seconds);
  expect(sim.stock.england.gold).toBe(5000);
});

test('it belongs to the third age, and a side can have only so many', () => {
  const sim = village();
  const man = sim.addUnit('england', 'citizen', at(-18), 0)!;
  const order = (x: number) => { sim.issue({ type: 'place', owner: 'england', units: [man.id], building: 'factory', x: at(x), z: 0, turns: 0, queue: false }); run(sim, 0.2); };
  sim.age.england = 2;
  order(-10);
  expect(sim.buildings.size).toBe(0);
  sim.age.england = 3;
  for (let i = 0; i <= FACTORY.most; i++) order(-10 + i * 7);
  expect(sim.buildings.size).toBe(FACTORY.most);
  expect(sim.takeEvents()).toContainEqual({ type: 'refused', owner: 'england', reason: 'works' });
});
