import { beforeEach, describe, expect, test } from 'vitest';
import { BUILDINGS, SCALE, START_STOCK, type Civ } from './rules';
import { Sim, type Command } from './sim';

let sim: Sim;
const at = (n: number) => n * SCALE;
const run = (seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };
const place = (owner: Civ, units: number[], extra: Partial<Extract<Command, { type: 'place' }>> = {}) =>
  sim.issue({ type: 'place', owner, building: 'house', x: at(5), z: at(5), turns: 0, units, queue: false, ...extra });

beforeEach(() => {
  sim = new Sim({ halfSize: at(32), deposits: [], circles: [{ x: at(-5), z: at(-5), r: at(0.5) }], boxes: [{ x: at(10), z: at(10), w: at(1), d: at(4) }] });
});

describe('moving', () => {
  test('a unit walks at its speed and stops exactly on the target', () => {
    const unit = sim.addUnit('england', 'citizen', 0, 0);
    sim.issue({ type: 'move', owner: 'england', units: [unit.id], targets: [[at(3), at(4)]] });
    run(1);
    expect(Math.hypot(unit.x, unit.z) / SCALE).toBeCloseTo(0.55, 2);
    run(10);
    expect([unit.x, unit.z, unit.state]).toEqual([at(3), at(4), 'idle']);
  });

  test('nobody can command units of the other side', () => {
    const unit = sim.addUnit('france', 'citizen', 0, 0);
    sim.issue({ type: 'move', owner: 'england', units: [unit.id], targets: [[at(3), 0]] });
    run(1);
    expect(unit.x).toBe(0);
  });
});

describe('placing', () => {
  test('costs are taken when the foundation is placed', () => {
    const unit = sim.addUnit('england', 'citizen', 0, 0);
    place('england', [unit.id]);
    sim.tick();
    expect(sim.buildings.size).toBe(1);
    expect(sim.stock.england).toEqual({ ...START_STOCK, wood: START_STOCK.wood - 50, stone: START_STOCK.stone - 40 });
    expect(sim.stock.france).toEqual(START_STOCK);
  });

  test('nothing happens without enough resources', () => {
    const unit = sim.addUnit('england', 'citizen', 0, 0);
    sim.stock.england.stone = 39;
    place('england', [unit.id]);
    sim.tick();
    expect(sim.buildings.size).toBe(0);
    expect(sim.stock.england.wood).toBe(START_STOCK.wood);
    expect(sim.takeEvents()).toEqual([{ type: 'refused', owner: 'england', reason: 'resources' }]);
  });

  test('soldiers cannot build', () => {
    const unit = sim.addUnit('england', 'infantry', 0, 0);
    place('england', [unit.id]);
    sim.tick();
    expect(sim.buildings.size).toBe(0);
  });

  test.each([
    ['on a tree', -5, -5], ['on a wall', 10, 11.5], ['outside the map', 31.8, 0], ['off the grid', 1.2, 0],
  ])('not %s', (_, x, z) => {
    expect(sim.canPlace('england', 'house', at(x), at(z), 0)).toBe(false);
  });

  test('buildings may touch but not overlap', () => {
    sim.addBuilding('england', 'house', 0, 0, 0);
    expect(sim.canPlace('england', 'house', at(1.5), 0, 0)).toBe(true);
    expect(sim.canPlace('england', 'house', at(1), 0, 0)).toBe(false);
  });

  test('a quarter turn swaps width and depth', () => {
    sim.addBuilding('england', 'house', 0, 0, 0);
    const x = at(1.5); // free for the narrow side (0.75 + 0.75), too close for the wide one (0.75 + 1)
    expect(sim.canPlace('england', 'settlement', x, 0, 0)).toBe(false);
    expect(sim.canPlace('england', 'settlement', x, 0, 1)).toBe(true);
  });

  test('bystanders step off the building site', () => {
    const builder = sim.addUnit('france', 'citizen', 0, 0);
    const other = sim.addUnit('france', 'archer', at(5), at(5));
    place('france', [builder.id]);
    run(5);
    expect(Math.max(Math.abs(other.x - at(5)), Math.abs(other.z - at(5)))).toBeGreaterThanOrEqual(at(0.75));
  });
});

describe('building', () => {
  const finish = (civ: Civ, builders: number) => {
    const units = Array.from({ length: builders }, (_, i) => sim.addUnit(civ, 'citizen', at(4 + i * 0.2), at(4)).id);
    place(civ, units);
    let ticks = 0;
    while (![...sim.buildings.values()][0]?.done && ticks < 2000) { sim.tick(); ticks++; }
    return ticks / 10;
  };

  test('one French builder needs the listed time plus the walk', () => {
    expect(finish('france', 1)).toBeGreaterThanOrEqual(BUILDINGS.france.house.seconds);
    expect(finish('france', 1)).toBeLessThan(BUILDINGS.france.house.seconds + 4);
  });

  test('more French builders are faster', () => {
    expect(finish('france', 3)).toBeLessThan(BUILDINGS.france.house.seconds * 0.65);
  });

  test('a French site waits when its builder leaves', () => {
    const unit = sim.addUnit('france', 'citizen', at(4), at(4));
    place('france', [unit.id]);
    run(10);
    const site = [...sim.buildings.values()][0]!;
    expect(unit.state).toBe('work');
    sim.issue({ type: 'move', owner: 'france', units: [unit.id], targets: [[0, 0]] });
    run(1);
    const before = site.work;
    run(10);
    expect(before).toBeGreaterThan(0);
    expect(site.work).toBe(before);
  });

  test('English builders are free after the foundation and the site goes on alone', () => {
    const unit = sim.addUnit('england', 'citizen', at(4), at(4));
    place('england', [unit.id]);
    run(9);
    const site = [...sim.buildings.values()][0]!;
    expect(unit.state).toBe('idle');
    expect(site.done).toBe(false);
    run(28);
    expect(site.done).toBe(true);
  });

  test('queued sites are built one after the other', () => {
    const unit = sim.addUnit('france', 'citizen', at(4), at(4));
    place('france', [unit.id]);
    place('france', [unit.id], { x: at(7), queue: true });
    run(75);
    expect([...sim.buildings.values()].map((b) => b.done)).toEqual([true, true]);
    expect(unit.state).toBe('idle');
  });

  test('others can join an unfinished site', () => {
    const [first, second] = [0, 1].map((i) => sim.addUnit('france', 'citizen', at(4 + i), at(4)));
    place('france', [first!.id]);
    sim.tick();
    sim.issue({ type: 'construct', owner: 'france', units: [second!.id], building: [...sim.buildings.keys()][0]!, queue: false });
    run(4);
    expect([first!.state, second!.state]).toEqual(['work', 'work']);
    expect([first!.x, first!.z]).not.toEqual([second!.x, second!.z]);
  });

  test('cancelling gives everything back and frees the builder', () => {
    const unit = sim.addUnit('france', 'citizen', at(4), at(4));
    place('france', [unit.id]);
    run(10);
    sim.issue({ type: 'cancel', owner: 'france', building: [...sim.buildings.keys()][0]! });
    run(1);
    expect(sim.buildings.size).toBe(0);
    expect(sim.stock.france).toEqual(START_STOCK);
    expect(unit.state).toBe('idle');
  });

  test('a finished building cannot be cancelled', () => {
    const house = sim.addBuilding('france', 'house', 0, 0, 0);
    sim.issue({ type: 'cancel', owner: 'france', building: house.id });
    sim.tick();
    expect(sim.buildings.size).toBe(1);
  });
});

test('the same commands give the same state, tick by tick, with whole numbers only', () => {
  const play = () => {
    const s = new Sim({ halfSize: at(32), deposits: [], circles: [], boxes: [] });
    const ids = Array.from({ length: 12 }, (_, i) => s.addUnit(i % 2 ? 'england' : 'france', 'citizen', at(i * 0.3), at(-i * 0.7)).id);
    const sums: number[] = [];
    for (let t = 0; t < 600; t++) {
      if (t === 5) s.issue({ type: 'place', owner: 'france', building: 'barracks', x: at(-6), z: at(3), turns: 1, units: ids, queue: false });
      if (t === 40) s.issue({ type: 'move', owner: 'england', units: ids, targets: ids.map((_, i) => [at(3) + i * 1234, at(-7) - i * 777]) });
      s.tick();
      sums.push(s.checksum());
    }
    expect([...s.units.values()].every((u) => Number.isInteger(u.x) && Number.isInteger(u.z))).toBe(true);
    return sums;
  };
  const first = play();
  expect(play()).toEqual(first);
  expect(new Set(first).size).toBeGreaterThan(100);
});
