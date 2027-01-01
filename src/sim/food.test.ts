import { beforeEach, describe, expect, test } from 'vitest';
import { CAPACITY, GATHER_MS, SCALE, START_STOCK, type Civ } from './rules';
import { Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const food = (key: string, source: 'forage' | 'hunt', x: number, z: number, amount = 500): Terrain['deposits'][number] =>
  ({ key, resource: 'food', source, x: at(x), z: at(z), r: at(0.3), amount });
let sim: Sim;
const run = (seconds: number, each: () => void = () => {}) => { for (let i = 0; i < seconds * 10; i++) { sim.tick(); each(); } };
const find = (key: string) => [...sim.deposits.values()].find((d) => d.key === key)!;
const gather = (owner: Civ, units: number[], key: string) => sim.issue({ type: 'gather', owner, units, deposit: find(key).id });
const start = (...deposits: Terrain['deposits']) => {
  sim = new Sim({ halfSize: at(32), circles: [], boxes: [], deposits });
  for (const owner of ['england', 'france'] as const) sim.addBuilding(owner, 'settlement', 0, owner === 'england' ? 0 : at(-3), 0);
};

test('berries are picked and brought home as food', () => {
  start(food('berries', 'forage', 3, 0));
  const unit = sim.addUnit('england', 'citizen', at(2), 0);
  gather('england', [unit.id], 'berries');
  run(3 + (CAPACITY.england * GATHER_MS.england.forage) / 1000 + 6);
  expect(sim.stock.england.food).toBe(START_STOCK.food + CAPACITY.england);
});

describe('hunting', () => {
  beforeEach(() => start(food('deer:0', 'hunt', 6, 0, 100), food('deer:1', 'hunt', 6.5, 1, 100), food('deer:2', 'hunt', 20, 20, 100)));

  test('deer graze near their place', () => {
    const places = new Set<string>();
    run(60, () => {
      const { x, z } = find('deer:0');
      places.add(`${x}|${z}`);
      expect(Math.hypot(x - at(6), z)).toBeLessThan(at(3));
    });
    expect(places.size).toBeGreaterThan(20);
  });

  test('a citizen kills the deer from some distance and then carries the meat home', () => {
    const unit = sim.addUnit('england', 'citizen', at(1), at(1));
    gather('england', [unit.id], 'deer:0');
    let far = 0;
    run(20, () => { if (sim.shots.length && !far) far = Math.hypot(unit.x - find('deer:0').x, unit.z - find('deer:0').z); });
    expect(far).toBeGreaterThan(at(1));
    expect(find('deer:0').animal).toBeNull();
    const { x, z } = find('deer:0');
    run(60);
    expect(sim.stock.england.food).toBeGreaterThan(START_STOCK.food);
    if (sim.deposits.has(unit.gather ?? -1) && find('deer:0')) expect([find('deer:0').x, find('deer:0').z]).toEqual([x, z]);
  });

  test('the herd runs away from the hunter, others far off do not care', () => {
    const unit = sim.addUnit('england', 'citizen', at(4.5), 0);
    const before = { ...find('deer:1') };
    gather('england', [unit.id], 'deer:0');
    run(3);
    const after = find('deer:1');
    expect(Math.hypot(after.x - unit.x, after.z - unit.z)).toBeGreaterThan(Math.hypot(before.x - at(4.5), before.z) + at(0.8));
    expect(Math.hypot(find('deer:2').x - at(20), find('deer:2').z - at(20))).toBeLessThan(at(3));
  });

  test('gives up when the deer is walled in', () => {
    const unit = sim.addUnit('france', 'citizen', at(1), at(4));
    for (const key of ['deer:1', 'deer:2']) sim.deposits.delete(find(key).id);
    gather('france', [unit.id], 'deer:0');
    sim.tick();
    const deer = find('deer:0');
    for (const [x, z] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) {
      sim.addBuilding('england', 'town_center', at(6 + x! * 2.5), at(z! * 2.5), 0);
    }
    Object.assign(deer, { x: at(6), z: 0 });
    Object.assign(unit, { path: null, target: null, state: 'idle' }); // addBuilding() does not look at ways already found
    sim.takeEvents();
    run(30);
    expect([unit.gather, unit.state]).toEqual([null, 'idle']);
    expect(sim.takeEvents().length).toBeLessThan(3);
  });

  test('when the meat is gone the hunter takes the next deer nearby', () => {
    const unit = sim.addUnit('france', 'citizen', at(5), 0);
    find('deer:0').left = 3;
    gather('france', [unit.id], 'deer:0');
    run(60);
    expect(find('deer:0')).toBeUndefined();
    expect(sim.deposits.get(unit.gather ?? -1)?.key).toBe('deer:1');
  });
});

describe('fields', () => {
  beforeEach(() => start());
  const field = (owner: Civ, units: number[]) => {
    sim.issue({ type: 'place', owner, building: 'farm', x: at(4), z: 0, turns: 0, units, queue: false });
    sim.tick();
    return [...sim.buildings.values()].at(-1)!;
  };

  test.each(['england', 'france'] as const)('the builder of %s works on it afterwards, and it never runs out', (owner) => {
    const unit = sim.addUnit(owner, 'citizen', at(2.5), at(1));
    field(owner, [unit.id]);
    run(60);
    expect(sim.deposits.get(unit.gather!)?.source).toBe('farm');
    run(240);
    expect(sim.stock[owner].food).toBeGreaterThan(START_STOCK.food + 3 * CAPACITY[owner]);
    expect(sim.deposits.size).toBe(1);
  });

  test('are free for France', () => {
    const unit = sim.addUnit('france', 'citizen', at(2.5), at(1));
    field('france', [unit.id]);
    expect(sim.stock.france).toEqual(START_STOCK);
  });

  test('have room for one, and only for their owner', () => {
    const farm = sim.addBuilding('england', 'farm', at(4), 0, 0);
    const [a, b] = [0, 1].map((i) => sim.addUnit('england', 'citizen', at(2.5), at(i)));
    const enemy = sim.addUnit('france', 'citizen', at(4), at(2));
    gather('england', [a!.id, b!.id], `farm:${farm.id}`);
    gather('france', [enemy.id], `farm:${farm.id}`);
    run(5);
    expect([a!.gather !== null, b!.gather, enemy.gather]).toEqual([true, null, null]);
  });

  test('one can walk across, and they are gone when destroyed', () => {
    const farm = sim.addBuilding('england', 'farm', at(4), 0, 0);
    const walker = sim.addUnit('england', 'infantry', at(2), 0);
    sim.issue({ type: 'move', owner: 'england', units: [walker.id], targets: [[at(7), 0]] });
    sim.tick();
    expect(walker.path).toHaveLength(1);
    farm.damage = 1e6;
    const rider = sim.addUnit('france', 'cavalry', at(5.5), 0);
    sim.issue({ type: 'attack', owner: 'france', units: [rider.id], target: farm.id });
    run(4);
    expect(sim.deposits.size).toBe(0);
  });
});

test('deer move the same way every time', () => {
  const go = () => {
    start(food('deer:0', 'hunt', 6, 0), food('deer:1', 'hunt', 7, 0));
    const unit = sim.addUnit('england', 'citizen', 0, at(1));
    run(10);
    gather('england', [unit.id], 'deer:1');
    run(40);
    return sim.checksum();
  };
  expect(go()).toBe(go());
});
