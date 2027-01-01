import { expect, test } from 'vitest';
import { roomOf, SCALE } from './rules';
import { Sim } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const world = () => {
  const sim = new Sim({ halfSize: at(30), circles: [], boxes: [], deposits: [] });
  sim.addBuilding('england', 'town_center', at(-10), 0, 0);
  sim.addBuilding('france', 'town_center', at(12), at(20), 0);
  for (let z = -29.5; z < 30; z++) if (Math.abs(z) > 1) sim.addBuilding('england', 'wall', 0, at(z), 0);
  const gate = sim.addBuilding('england', 'towngate', 0, 0, 0);
  return { sim, gate };
};
test('the own people walk through a gate tower, others do not', () => {
  const { sim } = world();
  const [mine, foe] = [sim.addUnit('england', 'citizen', at(-4), 0), sim.addUnit('france', 'citizen', at(4), 0)];
  sim.issue({ type: 'move', owner: 'england', units: [mine.id], targets: [[at(3), at(2)]] });
  sim.issue({ type: 'move', owner: 'france', units: [foe.id], targets: [[at(-4), at(2)]] });
  for (let i = 0; i < 250; i++) sim.tick();
  expect(sim.units.get(mine.id)!.x).toBeGreaterThan(at(2));
  expect(sim.units.get(foe.id)?.x ?? at(9)).toBeGreaterThan(0);
});
test('it shoots at enemies, and soldiers can go in', () => {
  const { sim, gate } = world();
  const foe = sim.addUnit('france', 'infantry', at(3), 0);
  const before = foe.health;
  const archer = sim.addUnit('england', 'archer', at(-2), 0);
  sim.issue({ type: 'board', owner: 'england', units: [archer.id], ship: gate.id });
  for (let i = 0; i < 120; i++) sim.tick();
  expect(sim.units.get(foe.id)?.health ?? 0).toBeLessThan(before);
  expect(gate.aboard?.length).toBe(1);
  expect(roomOf('towngate')).toBe(roomOf('tower'));
});

const walk = (type: 'postern' | 'gate') => {
  const sim = new Sim({ halfSize: at(30), circles: [], boxes: [], deposits: [] });
  sim.addBuilding('england', 'town_center', at(-10), 0, 0);
  sim.addBuilding('france', 'town_center', at(12), at(20), 0);
  const wide = type === 'postern' ? 0.5 : 1;
  for (let z = -29.5; z < 30; z++) if (Math.abs(z - 0.5) > wide - 0.1 && !(type === 'gate' && z === -0.5)) sim.addBuilding('england', 'wall', 0, at(z), 0);
  return { sim, gate: sim.addBuilding('england', type, 0, type === 'gate' ? 0 : at(0.5), 0) };
};
test('only the own people walk through a postern', () => {
  const { sim } = walk('postern');
  const [mine, foe] = [sim.addUnit('england', 'citizen', at(-4), 0), sim.addUnit('france', 'citizen', at(4), 0)];
  sim.issue({ type: 'move', owner: 'england', units: [mine.id], targets: [[at(3), at(2)]] });
  sim.issue({ type: 'move', owner: 'france', units: [foe.id], targets: [[at(-4), at(2)]] });
  for (let i = 0; i < 250; i++) sim.tick();
  expect(sim.units.get(mine.id)!.x).toBeGreaterThan(at(2));
  expect(sim.units.get(foe.id)!.x).toBeGreaterThan(0);
});
test('a gate grows into a gate tower, and one can go through meanwhile', () => {
  const { sim, gate } = walk('gate');
  sim.stock.england.wood = sim.stock.england.stone = 1000;
  const [builder, other] = [sim.addUnit('england', 'citizen', at(-2), at(1)), sim.addUnit('england', 'citizen', at(-4), 0)];
  expect(sim.canPlace('france', 'towngate', gate.x, gate.z, 0)).toBe(false);
  expect(sim.canPlace('england', 'gate', gate.x, gate.z, 0)).toBe(false);
  sim.issue({ type: 'place', owner: 'england', building: 'towngate', x: gate.x, z: gate.z, turns: 0, units: [builder.id], queue: false });
  sim.issue({ type: 'move', owner: 'england', units: [other.id], targets: [[at(3), at(2)]] });
  for (let i = 0; i < 200; i++) sim.tick();
  const site = [...sim.buildings.values()].find((b) => b.type === 'towngate')!;
  expect(sim.buildings.has(gate.id)).toBe(false);
  expect(site.done).toBe(false);
  expect(sim.units.get(other.id)!.x).toBeGreaterThan(at(2));
  for (let i = 0; i < 1500; i++) sim.tick();
  expect(site.done).toBe(true);
});
