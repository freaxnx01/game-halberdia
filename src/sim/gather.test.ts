import { beforeEach, describe, expect, test } from 'vitest';
import { CAPACITY, GATHER_MS, SCALE, START_STOCK, type Civ } from './rules';
import { Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const deposit = (key: string, resource: 'wood' | 'gold' | 'stone', x: number, z: number, amount: number): Terrain['deposits'][number] =>
  ({ key, resource, x: at(x), z: at(z), r: at(0.4), amount });
let sim: Sim;
const run = (seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };
const find = (key: string) => [...sim.deposits.values()].find((d) => d.key === key);
const gather = (owner: Civ, units: number[], key: string) => sim.issue({ type: 'gather', owner, units, deposit: find(key)!.id });

beforeEach(() => {
  sim = new Sim({
    halfSize: at(32), circles: [], boxes: [],
    deposits: [deposit('tree', 'wood', 4, 0, 1000), deposit('gold', 'gold', 0, 5, 1000), deposit('far', 'gold', 0, 12, 1000), deposit('twig', 'wood', 4, 3, 3)],
  });
  sim.addBuilding('france', 'settlement', 0, 0, 0);
  sim.addBuilding('england', 'settlement', 0, -3, 0);
});

describe('gathering', () => {
  test('a citizen fills up, brings the load to the settlement and goes on', () => {
    const unit = sim.addUnit('france', 'citizen', at(3), 0);
    gather('france', [unit.id], 'tree');
    run(3);
    expect(unit.state).toBe('work');
    run((CAPACITY.france * GATHER_MS.france.wood) / 1000);
    expect(unit.load).toEqual({ resource: 'wood', amount: CAPACITY.france });
    expect(sim.stock.france.wood).toBe(START_STOCK.wood);
    run(6);
    expect(sim.stock.france.wood).toBe(START_STOCK.wood + CAPACITY.france);
    run(6);
    expect(unit.state).toBe('work');
    expect(find('tree')!.left).toBeLessThan(1000);
  });

  test('nothing is lost or made up on the way', () => {
    const ids = [0, 1, 2].map((i) => sim.addUnit('england', 'citizen', at(3), at(i)).id);
    gather('england', ids, 'tree');
    run(200);
    const carried = [...sim.units.values()].reduce((s, u) => s + (u.load?.amount ?? 0), 0);
    expect(sim.stock.england.wood - START_STOCK.wood).toBeGreaterThan(0);
    expect(sim.stock.england.wood - START_STOCK.wood + carried).toBe(1000 - find('tree')!.left);
  });

  test('a felled tree disappears, frees the ground, and work goes on at the next one', () => {
    const unit = sim.addUnit('france', 'citizen', at(4), at(2));
    expect(sim.canPlace('france', 'house', at(4), at(3), 0)).toBe(false);
    gather('france', [unit.id], 'twig');
    run(20);
    expect(find('twig')).toBeUndefined();
    expect(sim.canPlace('france', 'house', at(4), at(3), 0)).toBe(true);
    expect(sim.deposits.get(unit.gather!)?.key).toBe('tree');
  });

  test('when nothing is left nearby the last load still gets home', () => {
    const small = new Sim({ halfSize: at(32), circles: [], boxes: [], deposits: [deposit('twig', 'wood', 4, 3, 3)] });
    small.addBuilding('france', 'settlement', 0, 0, 0);
    const unit = small.addUnit('france', 'citizen', at(4), at(2));
    small.issue({ type: 'gather', owner: 'france', units: [unit.id], deposit: [...small.deposits.keys()][0]! });
    for (let i = 0; i < 300; i++) small.tick();
    expect(small.stock.france.wood).toBe(START_STOCK.wood + 3);
    expect([unit.state, unit.gather, unit.load]).toEqual(['idle', null, null]);
  });

  test('only six may dig at one place, the others go to the next', () => {
    const ids = Array.from({ length: 8 }, (_, i) => sim.addUnit('england', 'citizen', at(i * 0.3), at(4)).id);
    gather('england', ids, 'gold');
    sim.tick();
    const keys = ids.map((id) => sim.deposits.get(sim.units.get(id)!.gather!)!.key);
    expect(keys.filter((k) => k === 'gold')).toHaveLength(6);
    expect(keys.filter((k) => k === 'far')).toHaveLength(2);
  });

  test('without a settlement the citizen rests with the load', () => {
    const lone = new Sim({ halfSize: at(32), circles: [], boxes: [], deposits: [deposit('tree', 'wood', 1, 0, 100)] });
    const unit = lone.addUnit('france', 'citizen', 0, 0);
    lone.issue({ type: 'gather', owner: 'france', units: [unit.id], deposit: [...lone.deposits.keys()][0]! });
    for (let i = 0; i < 500; i++) lone.tick();
    expect(unit.state).toBe('idle');
    expect(unit.load?.amount).toBe(CAPACITY.france);
    expect(lone.takeEvents()).toEqual([{ type: 'refused', owner: 'france', reason: 'store' }]);
  });

  test('an unfinished settlement takes nothing, a finished one the load on command', () => {
    const unit = sim.addUnit('france', 'citizen', at(3), 0);
    unit.load = { resource: 'gold', amount: 4 };
    const store = [...sim.buildings.values()][0]!;
    store.done = false;
    sim.issue({ type: 'deliver', owner: 'france', units: [unit.id], building: store.id });
    run(5);
    expect(sim.stock.france.gold).toBe(START_STOCK.gold);
    store.done = true;
    sim.issue({ type: 'deliver', owner: 'france', units: [unit.id], building: store.id });
    run(6);
    expect(sim.stock.france.gold).toBe(START_STOCK.gold + 4);
    expect([unit.load, unit.state]).toEqual([null, 'idle']);
  });

  test('another command ends gathering, another resource drops the load', () => {
    const unit = sim.addUnit('france', 'citizen', at(3), 0);
    gather('france', [unit.id], 'tree');
    run(12);
    expect(unit.load!.amount).toBeGreaterThan(0);
    sim.issue({ type: 'move', owner: 'france', units: [unit.id], targets: [[at(1), at(4)]] });
    run(10);
    expect([unit.state, unit.gather, unit.load!.resource]).toEqual(['idle', null, 'wood']);
    gather('france', [unit.id], 'gold');
    run(7);
    expect(unit.load!.resource).toBe('gold');
  });

  test('builders stop gathering', () => {
    const unit = sim.addUnit('france', 'citizen', at(3), 0);
    gather('france', [unit.id], 'tree');
    run(2);
    sim.issue({ type: 'place', owner: 'france', building: 'house', x: at(-3), z: at(3), turns: 0, units: [unit.id], queue: false });
    run(15);
    expect([unit.gather, unit.state]).toEqual([null, 'work']);
    expect([...sim.buildings.values()].at(-1)!.work).toBeGreaterThan(0);
  });

  test('soldiers and the other side cannot gather', () => {
    const soldier = sim.addUnit('france', 'infantry', at(3), 0);
    const other = sim.addUnit('england', 'citizen', at(3), 0);
    gather('france', [soldier.id, other.id], 'tree');
    sim.tick();
    expect([soldier.gather, other.gather]).toEqual([null, null]);
  });
});
