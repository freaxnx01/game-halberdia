import { beforeEach, describe, expect, test } from 'vitest';
import { POPULATION_HOUSE, POPULATION_FREE, POPULATION_MAX, POPULATION_START, QUEUE_LIMIT, SCALE, START_STOCK, TRAINING, type Civ } from './rules';
import { Sim, type SimBuilding } from './sim';

const at = (n: number) => Math.round(n * SCALE);
let sim: Sim;
let centre: SimBuilding;
const run = (seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };
const train = (building: SimBuilding, kind: string, count = 1, owner: Civ = 'france') => sim.issue({ type: 'train', owner, building: building.id, kind, count });
const kinds = () => [...sim.units.values()].map((u) => u.kind);

beforeEach(() => {
  sim = new Sim({ halfSize: at(32), circles: [], boxes: [], deposits: [{ key: 'tree', resource: 'wood', x: at(5), z: 0, r: at(0.4), amount: 100 }] });
  centre = sim.addBuilding('france', 'town_center', 0, 0, 0);
  Object.assign(sim.stock.france, { food: 5000, wood: 5000, gold: 5000, stone: 5000 });
});

describe('training', () => {
  test('costs are taken at once, the unit steps out after the listed time', () => {
    train(centre, 'citizen');
    run(1);
    expect(sim.stock.france.food).toBe(5000 - 50);
    run(TRAINING.france.citizen!.seconds - 2);
    expect(kinds()).toEqual([]);
    run(2);
    expect(kinds()).toEqual(['citizen']);
    expect(sim.takeEvents()).toEqual([{ type: 'trained', owner: 'france', building: centre.id, kind: 'citizen' }]);
  });

  test('one after the other, and nobody stands on somebody else', () => {
    train(centre, 'citizen', 5);
    run(60);
    expect(kinds()).toHaveLength(2);
    run(80);
    const units = [...sim.units.values()];
    expect(units).toHaveLength(5);
    for (const a of units) {
      for (const b of units) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(at(0.3));
      expect(Math.max(Math.abs(a.x), Math.abs(a.z))).toBeGreaterThan(at(1.25));
    }
  });

  test('each building trains only its own units, and only for its owner when finished', () => {
    const barracks = sim.addBuilding('france', 'barracks', at(-5), 0, 0);
    train(centre, 'cavalry');
    train(barracks, 'citizen');
    train(barracks, 'infantry', 1, 'england');
    sim.tick();
    barracks.done = false;
    train(barracks, 'infantry');
    sim.tick();
    expect([centre.queue, barracks.queue]).toEqual([[], []]);
    barracks.done = true;
    train(barracks, 'infantry');
    train(barracks, 'archer');
    sim.tick();
    expect(barracks.queue).toEqual(['infantry', 'archer']);
  });

  test('taking one off the queue gives its cost back', () => {
    train(centre, 'citizen', 3);
    run(5);
    sim.issue({ type: 'untrain', owner: 'france', building: centre.id, kind: 'citizen' });
    sim.tick();
    expect(centre.queue).toHaveLength(2);
    expect(centre.trained).toBeGreaterThan(0); // the one in training goes on
    sim.issue({ type: 'untrain', owner: 'france', building: centre.id, kind: 'citizen' });
    sim.issue({ type: 'untrain', owner: 'france', building: centre.id, kind: 'citizen' });
    sim.issue({ type: 'untrain', owner: 'france', building: centre.id, kind: 'citizen' });
    sim.tick();
    expect([centre.queue, centre.trained, sim.stock.france.food]).toEqual([[], 0, 5000]);
  });

  test('stops at what can be paid', () => {
    sim.stock.france.food = 120;
    train(centre, 'citizen', 5);
    sim.tick();
    expect(centre.queue).toHaveLength(2);
    expect(sim.takeEvents()).toEqual([{ type: 'refused', owner: 'france', reason: 'resources' }]);
  });

  test('the queue has an end', () => {
    train(centre, 'citizen', QUEUE_LIMIT + 3);
    sim.tick();
    expect(centre.queue).toHaveLength(QUEUE_LIMIT);
    expect(sim.takeEvents()).toEqual([{ type: 'refused', owner: 'france', reason: 'queue' }]);
  });
});

describe('population', () => {
  const fill = (n: number) => { for (let i = 0; i < n; i++) sim.addUnit('england', 'archer', at(-20 + (i % 20)), at(10 + i / 20)); };

  test('finished houses raise the limit', () => {
    expect(sim.population('england')).toEqual({ now: 0, limit: POPULATION_START.england });
    const house = sim.addBuilding('england', 'house', at(-5), at(5), 0);
    expect(sim.population('england').limit).toBe(POPULATION_START.england + POPULATION_HOUSE);
    house.done = false;
    expect(sim.population('england').limit).toBe(POPULATION_START.england);
  });

  test('the French need no houses', () => {
    sim.addBuilding('france', 'house', at(-5), at(5), 0);
    expect(sim.population('france').limit).toBe(POPULATION_MAX);
  });

  test('the limit can be taken away, for everybody and also in a saved game', () => {
    fill(POPULATION_START.england);
    const before = sim.checksum();
    sim.issue({ type: 'limit', on: false });
    sim.tick();
    expect(sim.population('england').limit).toBe(POPULATION_FREE);
    expect(sim.population('france').limit).toBe(POPULATION_FREE);
    expect(sim.checksum()).not.toBe(before);
    const english = sim.addBuilding('england', 'town_center', at(10), at(-10), 0);
    sim.stock.england.food = 5000;
    train(english, 'citizen', 2, 'england');
    sim.tick();
    expect(english.queue).toHaveLength(2);
    expect(JSON.parse(JSON.stringify(sim.save())).crowd).toBe(true);
    sim.issue({ type: 'limit', on: true });
    sim.tick();
    expect(sim.population('england').limit).toBe(POPULATION_START.england);
  });

  test('units in the queue count, so the limit cannot be passed', () => {
    fill(POPULATION_START.england - 2);
    const english = sim.addBuilding('england', 'town_center', at(10), at(-10), 0);
    sim.stock.england.food = 5000;
    train(english, 'citizen', 5, 'england');
    sim.tick();
    expect(english.queue).toHaveLength(2);
    expect(sim.takeEvents()).toEqual([{ type: 'refused', owner: 'england', reason: 'population' }]);
    run(100);
    expect(sim.population('england').now).toBe(POPULATION_START.england);
  });
});

describe('rally point', () => {
  test('new units walk there and spread out', () => {
    sim.issue({ type: 'rally', owner: 'france', building: centre.id, x: at(-6), z: at(4), deposit: null });
    train(centre, 'citizen', 2);
    run(75);
    const units = [...sim.units.values()];
    for (const u of units) expect(Math.hypot(u.x - at(-6), u.z - at(4))).toBeLessThan(at(1));
    expect([units[0]!.x, units[0]!.z]).not.toEqual([units[1]!.x, units[1]!.z]);
  });

  test('citizens sent to a tree start to work there', () => {
    sim.issue({ type: 'rally', owner: 'france', building: centre.id, x: at(5), z: 0, deposit: [...sim.deposits.keys()][0]! });
    train(centre, 'citizen');
    run(45);
    expect(sim.stock.france.wood + ([...sim.units.values()][0]!.load?.amount ?? 0)).toBeGreaterThan(5000);
  });
});

test('where the flag stood on something used up, new citizens look for the next of its kind', () => {
  sim = new Sim({ halfSize: at(32), circles: [], boxes: [], deposits: [
    { key: 'tree:0', resource: 'wood', x: at(5), z: 0, r: at(0.4), amount: 1 }, { key: 'gold:0', resource: 'gold', x: at(5), z: at(3), r: at(0.4), amount: 100, source: 'gold' }, { key: 'tree:1', resource: 'wood', x: at(9), z: 0, r: at(0.4), amount: 100 }] });
  centre = sim.addBuilding('france', 'town_center', 0, 0, 0);
  Object.assign(sim.stock.france, { food: 5000, wood: 5000, gold: 5000, stone: 5000 });
  const [first, , next] = [...sim.deposits.keys()];
  sim.issue({ type: 'rally', owner: 'france', building: centre.id, x: at(5), z: 0, deposit: first! });
  sim.tick();
  sim.deposits.delete(first!);
  // and after a saved game as well
  const loaded = JSON.parse(JSON.stringify(centre.rally)) as typeof centre.rally;
  centre.rally = loaded;
  train(centre, 'citizen');
  run(45);
  expect([...sim.units.values()][0]!.gather).toBe(next);
});

describe('a flag for one kind of troops', () => {
  const school = () => { const b = sim.addBuilding('france', 'barracks', at(12), at(12), 0); sim.stock.france = { food: 5000, wood: 5000, gold: 5000, stone: 5000 }; return b; };
  const flag = (building: number, kind: string, x: number, z: number, more = {}) => sim.issue({ type: 'rally', owner: 'france', building, x: at(x), z: at(z), deposit: null, kind, ...more });
  const isAt = (kind: string, x: number, z: number) => [...sim.units.values()].filter((u) => u.kind === kind).every((u) => Math.hypot(u.x - at(x), u.z - at(z)) < at(1.2));
  const [one, other] = Object.entries(TRAINING.france).filter(([, r]) => r.building === 'barracks' && !r.age).map(([kind]) => kind) as [string, string];

  test('each kind goes to its own, the others to the common one', () => {
    const b = school();
    sim.issue({ type: 'rally', owner: 'france', building: b.id, x: at(6), z: at(14), deposit: null });
    flag(b.id, one, 14, 6);
    train(b, one); train(b, other);
    run(90);
    expect([...sim.units.values()].filter((u) => [one, other].includes(u.kind)).length).toBe(2);
    expect([isAt(one, 14, 6), isAt(other, 6, 14)]).toEqual([true, true]);
  });

  test('taken away again, it is the common one that counts', () => {
    const b = school();
    sim.issue({ type: 'rally', owner: 'france', building: b.id, x: at(6), z: at(14), deposit: null });
    flag(b.id, one, 14, 6); flag(b.id, one, 0, 0, { off: true });
    train(b, one);
    run(60);
    expect(isAt(one, 6, 14)).toBe(true);
    expect(b.rallies).toBeUndefined();
  });

  test('only for what is trained here, and both players notice a difference', () => {
    const b = school();
    run(1);
    flag(b.id, 'citizen', 1, 1); flag(b.id, 'constructor', 1, 1); sim.issue({ type: 'rally', owner: 'england', building: b.id, x: 0, z: 0, deposit: null, kind: one });
    sim.tick();
    expect(b.rallies).toBeUndefined();
    flag(b.id, one, 14, 6);
    sim.tick();
    expect(b.rallies).toEqual({ [one]: { x: at(14), z: at(6), deposit: null } });
    const known = sim.checksum();
    b.rallies![one]!.x++;
    expect(sim.checksum()).not.toBe(known);
  });
});

test('the start stock pays for a first group', () => {
  expect(START_STOCK.food).toBeGreaterThanOrEqual(5 * TRAINING.england.citizen!.cost.food!);
});
