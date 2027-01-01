import { expect, test } from 'vitest';
import { LINE_LIMIT, SCALE, STAKES, FIGHTERS } from './rules';
import { Sim } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const field = () => new Sim({ halfSize: at(24), circles: [], boxes: [], deposits: [] });
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };
const go = (sim: Sim, owner: 'england' | 'france', id: number, x: number, z = 0) => sim.issue({ type: 'move', owner, units: [id], targets: [[at(x), at(z)]] } as never);

test('stakes hurt and slow hostile riders, wear out, and let everybody else through', () => {
  const race = (kind: string, owner: 'england' | 'france', stakes: boolean) => {
    const sim = field();
    const row = stakes ? [-1, 0, 1].map((z) => sim.addBuilding('england', 'stakes', 0, at(z), 0)) : [];
    const unit = sim.addUnit(owner, kind, at(-2), 0);
    go(sim, owner, unit.id, 2);
    let ticks = 0;
    while (unit.x < at(1.5) && ticks < 300) { sim.tick(); ticks++; }
    return { ticks, lost: FIGHTERS[owner][kind]!.health - unit.health, worn: row.reduce((sum, b) => sum + b.damage, 0) };
  };
  const [free, caught] = [race('cavalry', 'france', false), race('cavalry', 'france', true)];
  expect(caught.ticks).toBeGreaterThan(free.ticks);
  expect(caught.lost).toBeGreaterThanOrEqual(STAKES.hurt * 2);
  expect(caught.worn).toBeGreaterThan(0);
  expect(race('infantry', 'france', true)).toEqual(race('infantry', 'france', false));
  expect(race('cavalry', 'england', true)).toEqual(race('cavalry', 'england', false));
});

test('citizens draw a palisade and an earthwork, the earthwork for nothing, and both bar the way', () => {
  for (const piece of ['palisade', 'rampart'] as const) {
    const sim = field();
    const builders = [0, 1, 2].map((i) => sim.addUnit('england', 'citizen', at(-3), at(i)).id);
    const before = { ...sim.stock.england };
    sim.issue({ type: 'wall', owner: 'england', units: builders, cells: [-1, 0, 1].map((z) => [0, at(z)]), queue: false, piece } as never);
    run(sim, 60);
    const line = [...sim.buildings.values()];
    expect(line.map((b) => [b.type, b.done])).toEqual(Array(3).fill([piece, true]));
    expect(before.wood - sim.stock.england.wood).toBe(piece === 'palisade' ? 24 : 0);
    const walker = sim.addUnit('france', 'infantry', at(-2), 0);
    go(sim, 'france', walker.id, 2);
    let across = 0;
    for (let i = 0; i < 200; i++) { sim.tick(); if (Math.abs(walker.x) < at(0.2)) across = Math.max(across, Math.abs(walker.z)); }
    expect(across).toBeGreaterThan(at(1.4));
  }
});

test('archers climb an earthwork, but not a palisade', () => {
  for (const [piece, climbs] of [['rampart', true], ['palisade', false]] as const) {
    const sim = field();
    const wall = sim.addBuilding('england', piece, 0, 0, 0);
    const archer = sim.addUnit('england', 'archer', at(-2), 0);
    sim.issue({ type: 'board', owner: 'england', units: [archer.id], ship: wall.id });
    run(sim, 8);
    expect(archer.post?.wall === wall.id).toBe(climbs);
  }
});

test('nobody gets more by sending commands past the buttons', () => {
  const sim = new Sim({ halfSize: at(60), circles: [], boxes: [], deposits: [] });
  const draw = (owner: 'england' | 'vikings', piece: string, z: number) => {
    const unit = sim.addUnit(owner, 'citizen', at(-50), at(40));
    sim.issue({ type: 'wall', owner, units: [unit.id], cells: Array.from({ length: 90 }, (_, i) => [at(i - 45), at(z)]), queue: false, piece } as never);
    sim.tick();
  };
  draw('england', 'rampart', 0);
  draw('england', 'rampart', 2);
  expect(sim.buildings.size).toBe(LINE_LIMIT);
  const single = sim.addUnit('england', 'citizen', at(-50), at(42));
  sim.issue({ type: 'place', owner: 'england', building: 'rampart', x: at(0), z: at(6), turns: 0, units: [single.id], queue: true });
  sim.tick();
  expect(sim.buildings.size).toBe(LINE_LIMIT);
  draw('vikings', 'palisade', 4);
  expect([...sim.buildings.values(), ...sim.plans.values()].some((b) => b.type === 'palisade')).toBe(false);
});
