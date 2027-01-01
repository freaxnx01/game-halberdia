import { describe, expect, test } from 'vitest';
import { PathGrid } from './paths';
import { SCALE } from './rules';
import { Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
type P = [number, number];
/** Walk the path in small steps and tell whether it ever enters the box. */
const enters = (path: P[], [cx, cz, hx, hz]: number[]) => path.slice(1).some(([x, z], i) => {
  const [px, pz] = path[i]!;
  for (let k = 0; k <= 200; k++) {
    if (Math.abs(px + ((x - px) * k) / 200 - at(cx!)) < at(hx!) - 1 && Math.abs(pz + ((z - pz) * k) / 200 - at(cz!)) < at(hz!) - 1) return true;
  }
  return false;
});
const length = (path: P[]) => path.slice(1).reduce((s, [x, z], i) => s + Math.hypot(x - path[i]![0], z - path[i]![1]), 0) / SCALE;

describe('path grid', () => {
  test('open ground is crossed in one straight line', () => {
    const grid = new PathGrid(at(32));
    expect(grid.find(at(-3), at(1), at(7.3), at(-4.1))!.path).toEqual([[at(7.3), at(-4.1)]]);
  });

  test('goes around a building without a big detour and without touching it', () => {
    const grid = new PathGrid(at(32));
    grid.blockBox(0, 0, at(1), at(2));
    const start: P = [at(-4), 0];
    const path = [start, ...grid.find(...start, at(4), 0)!.path] as P[];
    expect(path.at(-1)).toEqual([at(4), 0]);
    expect(enters(path, [0, 0, 1, 2])).toBe(false);
    expect(length(path)).toBeLessThan(9.6);
    expect(path.length).toBeLessThan(6);
    // behind the corner it is one straight line to the goal
    const far = grid.find(at(-20), 0, at(20), at(9)).path;
    expect(far.length).toBeLessThanOrEqual(3);
  });

  test('finds the gate in a wall', () => {
    const grid = new PathGrid(at(32));
    grid.blockBox(0, 0, at(0.25), at(32));
    grid.open(0, at(5), at(0.5), at(0.3));
    const start: P = [at(-4), at(-4)];
    const path = [start, ...grid.find(...start, at(4), at(-4))!.path] as P[];
    expect(path.at(-1)).toEqual([at(4), at(-4)]);
    expect(path.some(([x, z]) => Math.abs(x) < at(0.8) && Math.abs(z - at(5)) < at(0.8))).toBe(true);
  });

  test('does not squeeze diagonally between two touching corners', () => {
    const grid = new PathGrid(at(32));
    grid.blockBox(at(-1), at(-1), at(1), at(1));
    grid.blockBox(at(1), at(1), at(1), at(1));
    const path = grid.find(at(-0.5), at(0.5), at(0.5), at(-0.5))!.path;
    expect(length([[at(-0.5), at(0.5)], ...path])).toBeGreaterThan(3);
  });

  test('a goal that cannot be reached leads to the nearest place that can', () => {
    const grid = new PathGrid(at(32));
    for (const [x, z, hx, hz] of [[0, -3, 3.25, 0.25], [0, 3, 3.25, 0.25], [-3, 0, 0.25, 3], [3, 0, 0.25, 3]]) grid.blockBox(at(x!), at(z!), at(hx!), at(hz!));
    const { path } = grid.find(at(-10), 0, at(-1), 0)!;
    const [x, z] = path.at(-1)!;
    expect(x).toBeLessThan(at(-3.2));
    expect(x).toBeGreaterThan(at(-3.6));
    expect(Math.abs(z)).toBeLessThan(at(0.3));
    expect(grid.connected(at(-10), 0, at(-1), 0)).toBe(false);
    expect(grid.connected(at(-10), 0, at(10), at(5))).toBe(true);
  });

  test('somebody inside an obstacle gets out', () => {
    const grid = new PathGrid(at(32));
    grid.blockBox(0, 0, at(1), at(1));
    expect(grid.find(at(0.5), 0, at(5), 0)!.path.at(-1)).toEqual([at(5), 0]);
  });

  test('blocked ground can be freed again', () => {
    const grid = new PathGrid(at(32));
    grid.blockCircle(0, 0, at(0.4));
    expect(grid.find(at(-2), 0, at(2), 0)!.path.length).toBeGreaterThan(1);
    grid.clear();
    expect(grid.find(at(-2), 0, at(2), 0)!.path).toHaveLength(1);
  });
});

describe('units find their way', () => {
  const terrain = (extra: Partial<Terrain> = {}): Terrain => ({ halfSize: at(32), circles: [], boxes: [], deposits: [], ...extra });
  const run = (sim: Sim, seconds: number, each?: () => void) => { for (let i = 0; i < seconds * 10; i++) { sim.tick(); each?.(); } };

  test('around a building, never through it', () => {
    const sim = new Sim(terrain());
    const house = sim.addBuilding('england', 'barracks', 0, 0, 0);
    const unit = sim.addUnit('england', 'infantry', at(-4), at(0.3));
    sim.issue({ type: 'move', owner: 'england', units: [unit.id], targets: [[at(4), at(-0.2)]] });
    let inside = false;
    run(sim, 16, () => { inside ||= Math.abs(unit.x) < house.halfX - 1 && Math.abs(unit.z) < house.halfZ - 1; });
    expect(inside).toBe(false);
    expect([unit.x, unit.z, unit.state]).toEqual([at(4), at(-0.2), 'idle']);
  });

  test('a new building on the way is walked around', () => {
    const sim = new Sim(terrain());
    const walker = sim.addUnit('france', 'cavalry', at(-6), 0);
    const builder = sim.addUnit('france', 'citizen', at(1), at(5));
    sim.issue({ type: 'move', owner: 'france', units: [walker.id], targets: [[at(6), 0]] });
    run(sim, 1);
    sim.issue({ type: 'place', owner: 'france', building: 'barracks', x: 0, z: 0, turns: 0, units: [builder.id], queue: false });
    let inside = false;
    run(sim, 18, () => { inside ||= Math.abs(walker.x) < at(1.25) - 1 && Math.abs(walker.z) < at(1.25) - 1; });
    expect(inside).toBe(false);
    expect(walker.x).toBe(at(6));
  });

  test('a tree hidden in the middle of the wood is left for the outer ones', () => {
    const ring = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
    const trees = [[0, 0], ...ring].map(([x, z], i) => ({ key: `t${i}`, resource: 'wood' as const, x: at(x! * 0.7), z: at(z! * 0.7), r: at(0.45), amount: 100 }));
    const sim = new Sim(terrain({ deposits: trees }));
    const unit = sim.addUnit('france', 'citizen', at(-5), 0);
    sim.issue({ type: 'gather', owner: 'france', units: [unit.id], deposit: [...sim.deposits.values()][0]!.id });
    run(sim, 15);
    expect(unit.state).toBe('work');
    expect(sim.deposits.get(unit.gather!)!.key).not.toBe('t0');
    const tree = sim.deposits.get(unit.gather!)!;
    expect(Math.hypot(tree.x - unit.x, tree.z - unit.z)).toBeLessThan(at(1));
  });

  test('work that cannot be reached is given up', () => {
    const walls = [[0, -3, 7, 0.5], [0, 3, 7, 0.5], [-3, 0, 0.5, 6], [3, 0, 0.5, 6]].map(([x, z, w, d]) => ({ x: at(x!), z: at(z!), w: at(w!), d: at(d!) }));
    const sim = new Sim(terrain({ boxes: walls }));
    const unit = sim.addUnit('france', 'citizen', at(-8), 0);
    sim.issue({ type: 'place', owner: 'france', building: 'house', x: 0, z: 0, turns: 0, units: [unit.id], queue: false });
    run(sim, 20);
    expect(unit.state).toBe('idle');
    expect([...sim.buildings.values()][0]!.work).toBe(0);
    expect(sim.takeEvents()).toContainEqual({ type: 'refused', owner: 'france', reason: 'way' });
  });

  test('hundreds of units get their paths spread over several ticks, always the same way', () => {
    const play = () => {
      const sim = new Sim(terrain({ boxes: [{ x: 0, z: 0, w: at(0.5), d: at(50) }] }));
      const ids = Array.from({ length: 200 }, (_, i) => sim.addUnit(i % 2 ? 'england' : 'france', 'archer', at(-20 + (i % 20) * 0.5), at(-5 + Math.floor(i / 20))).id);
      for (const owner of ['england', 'france'] as const) sim.issue({ type: 'move', owner, units: ids, targets: ids.map((_, i) => [at(10 + (i % 20) * 0.5), at(-5 + Math.floor(i / 20))]) });
      run(sim, 100);
      return { sum: sim.checksum(), crossed: [...sim.units.values()].filter((u) => u.x > 0).length };
    };
    const first = play();
    expect(first.crossed).toBeGreaterThan(150);
    expect(play()).toEqual(first);
  });
});

test('the nearest free place is found anew after the map has changed', () => {
  const grid = new PathGrid(16 * SCALE);
  grid.blockAll();
  expect(grid.connected(0, 0, SCALE, 0)).toBe(false); // nothing is free anywhere
  grid.openCircle(-8 * SCALE, 0, 3 * SCALE);
  const goal = () => grid.find(-8 * SCALE, 0, 8 * SCALE, 0).path.at(-1)![0];
  expect(goal()).toBeLessThan(-4 * SCALE);
  expect(goal()).toBeLessThan(-4 * SCALE);
  grid.open(0, 0, 9 * SCALE, SCALE);
  expect(goal()).toBe(8 * SCALE);
});
