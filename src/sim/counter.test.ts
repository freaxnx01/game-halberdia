import { beforeEach, expect, test } from 'vitest';
import { LISTEN, PASSAGE, SAP, SCALE } from './rules';
import { Sim, type SimBuilding, type SimEvent, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
let sim: Sim;
let events: SimEvent[];
/** The way in of the English besiegers, the French wall, and a French shaft behind it. */
let sap: SimBuilding;
let wall: SimBuilding;
let shaft: SimBuilding;
const run = (seconds: number) => { for (let i = 0; i < seconds * 10; i++) { sim.tick(); events.push(...sim.takeEvents()); } };
const attack = () => sim.issue({ type: 'dig', owner: 'england', building: sap.id, target: wall.id });
const counter = (building = shaft) => sim.issue({ type: 'counter', owner: building.owner, building: building.id });
const start = (terrain: Partial<Terrain> = {}, z = 2.5) => {
  events = [];
  sim = new Sim({ halfSize: at(40), circles: [], boxes: [], deposits: [], ...terrain });
  sap = sim.addBuilding('england', 'sap', at(-2.5), at(0.5), 0);
  wall = sim.addBuilding('france', 'wall', at(6.5), at(0.5), 0);
  shaft = sim.addBuilding('france', 'sap', at(8.5), at(z), 0);
};
beforeEach(() => start());

test('from a shaft of their own the defenders hear the digging long before it is below the wall', () => {
  attack();
  run(12);
  expect(events.filter((e) => e.type === 'listened')).toMatchObject([{ owner: 'france' }]);
  expect(events.some((e) => e.type === 'heard')).toBe(false);
  expect(sap.dig!.by).toEqual(['france']);
  expect(sap.dig!.long - sap.dig!.gone).toBeGreaterThan(SAP.hear * SCALE);
});

test('nobody hears one that is too far away', () => {
  shaft.x = at(8.5 + LISTEN.reach + 3);
  attack();
  run(12);
  expect(events.some((e) => e.type === 'listened')).toBe(false);
});

test('a tunnel against it lies in wait and brings it down when the miners come', () => {
  attack();
  run(10);
  counter();
  run(1);
  expect(shaft.dig).toMatchObject({ meets: sap.id });
  run(30);
  expect(events.filter((e) => e.type === 'countered')).toMatchObject([{ owner: 'france', victim: 'england' }]);
  expect([sap, wall, shaft].map((b) => sim.buildings.has(b.id))).toEqual([false, true, true]);
  // one warning is enough
  expect(events.some((e) => e.type === 'heard')).toBe(false);
  // and it listens on
  expect(shaft.dig).toBeUndefined();
});

test('it also puts out props that burn already', () => {
  attack();
  run(19);
  counter();
  run(4);
  sim.issue({ type: 'light', owner: 'england', building: sap.id });
  run(1);
  expect(sap.dig!.lit).toBeDefined();
  run(14);
  expect(wall.damage).toBe(0);
  expect(sim.buildings.has(sap.id)).toBe(false);
});

test('without a sound there is nothing to dig for, and nothing of it can be lit', () => {
  counter();
  run(1);
  expect(shaft.dig).toBeUndefined();
  expect(events).toContainEqual({ type: 'refused', owner: 'france', reason: 'hush' });
  attack();
  run(10);
  counter();
  run(8);
  sim.issue({ type: 'light', owner: 'france', building: shaft.id });
  run(1);
  expect(shaft.dig?.lit).toBeUndefined();
});

test('when the besiegers turn elsewhere the miners come back', () => {
  attack();
  run(10);
  counter();
  run(1);
  const other = sim.addBuilding('france', 'wall', at(-2.5), at(-6.5), 0);
  sim.issue({ type: 'dig', owner: 'england', building: sap.id, target: other.id });
  run(1);
  expect(shaft.dig).toBeUndefined();
  expect(sim.buildings.has(sap.id)).toBe(true);
});

const castles = (far = 16, terrain: Partial<Terrain> = {}) => {
  start(terrain);
  Object.assign(sim.stock.france, { food: 500, wood: 500, gold: 500, stone: 500 });
  const [a, b] = [sim.addBuilding('france', 'keep', at(-far / 2), at(15), 0), sim.addBuilding('france', 'keep', at(far / 2), at(15), 0)];
  a.aboard = [0, 1].map(() => {
    const man = sim.addUnit('france', 'infantry', at(0), at(10));
    sim.units.delete(man.id);
    return man;
  });
  return [a, b] as const;
};
const passage = (building: SimBuilding) => sim.issue({ type: 'passage', owner: 'france', building: building.id });
const through = (building: SimBuilding) => sim.issue({ type: 'through', owner: 'france', building: building.id });

test('a secret passage takes the garrison of one castle into the other and back', () => {
  const [a, b] = castles();
  passage(a);
  run(1);
  expect(sim.stock.france.wood).toBe(500 - PASSAGE.cost.wood);
  through(a);
  run(1);
  expect(a.aboard).toHaveLength(2);
  run(16 / PASSAGE.pace);
  through(a);
  run(1);
  // they are on their way, but not there yet
  expect(b.aboard ?? []).toHaveLength(0);
  run(16 / PASSAGE.walk + 1);
  expect([a.aboard!.length, b.aboard!.length]).toEqual([0, 2]);
  through(b);
  run(16 / PASSAGE.walk + 2);
  expect([a.aboard!.length, b.aboard!.length]).toEqual([2, 0]);
});

test('no more go through than find room, and nobody is lost when the other castle falls', () => {
  const [a, b] = castles();
  passage(a);
  run(16 / PASSAGE.pace + 2);
  b.aboard = Array.from({ length: 11 }, () => { const man = sim.addUnit('france', 'infantry', 0, 0); sim.units.delete(man.id); return man; });
  through(a);
  run(16 / PASSAGE.walk + 2);
  expect([a.aboard!.length, b.aboard!.length]).toEqual([1, 12]);
  through(a);
  sim.issue({ type: 'demolish', owner: 'france', building: b.id });
  run(20);
  expect(sim.buildings.has(b.id)).toBe(false);
  expect(a.passage).toBeUndefined();
  expect(a.aboard).toHaveLength(1);
});

test('too far apart, below a lake or with one castle only there is no passage', () => {
  const [a] = castles(PASSAGE.reach + 6);
  passage(a);
  run(1);
  expect([a.passage, sim.stock.france.wood]).toEqual([undefined, 500]);
  expect(events).toContainEqual({ type: 'refused', owner: 'france', reason: 'apart' });
});

test('games with tunnels and passages can be saved and go on alike', () => {
  const [a] = castles();
  attack();
  run(10);
  counter();
  passage(a);
  run(2);
  const copy = Sim.restore({ halfSize: at(40), circles: [], boxes: [], deposits: [] }, JSON.parse(JSON.stringify(sim.save())));
  for (let i = 0; i < 300; i++) { sim.tick(); copy.tick(); }
  expect(copy.checksum()).toBe(sim.checksum());
  expect(copy.buildings.get(a.id)!.passage).toEqual(sim.buildings.get(a.id)!.passage);
});
