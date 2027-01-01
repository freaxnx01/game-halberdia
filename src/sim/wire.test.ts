import { expect, test } from 'vitest';
import { BUILDINGS, FIGHTERS, SCALE } from './rules';
import { Sim } from './sim';

const at = (n: number) => Math.round(n * SCALE);

test('barbed wire holds up and scratches everybody hostile; an armoured car flattens it', () => {
  expect(BUILDINGS.england.wire.age).toBe(4);
  const race = (kind: string, owner: 'england' | 'france', wire: boolean, z = 0) => {
    const sim = new Sim({ halfSize: at(24), circles: [], boxes: [], deposits: [], from: 4 });
    const row = wire ? [-1, 0, 1].map((z) => sim.addBuilding('england', 'wire', 0, at(z), 0)) : [];
    const unit = sim.addUnit(owner, kind, at(-2), at(z));
    sim.issue({ type: 'move', owner, units: [unit.id], targets: [[at(2), at(z)]] });
    let ticks = 0;
    while (unit.x < at(1.5) && ticks < 400) { sim.tick(); ticks++; }
    return { ticks, lost: FIGHTERS[owner][kind]!.health - unit.health, left: row.filter((b) => sim.buildings.has(b.id)).length };
  };
  for (const kind of ['fusilier', 'hussar']) {
    const [free, caught] = [race(kind, 'france', false), race(kind, 'france', true)];
    expect(caught.ticks, kind).toBeGreaterThan(free.ticks * 1.4);
    expect(caught.lost, kind).toBeGreaterThan(0);
    expect(caught.lost, kind).toBeLessThan(FIGHTERS.france[kind]!.health / 2);
    expect(caught.left, kind).toBe(3);
    expect(race(kind, 'england', true)).toEqual({ ...race(kind, 'england', false), left: 3 });
  }
  const [open, car] = [race('armoured_car', 'france', false), race('armoured_car', 'france', true)];
  expect(car).toEqual({ ...open, left: 2 });
  expect(race('armoured_car', 'france', true, 0.5).left).toBe(1); // right between two pieces
});

test('it can be drawn as a line and takes the place of nothing else', () => {
  const sim = new Sim({ halfSize: at(24), circles: [], boxes: [], deposits: [], from: 4 });
  const crew = [0, 1].map((i) => sim.addUnit('england', 'citizen', at(-3), at(i)).id);
  sim.issue({ type: 'wall', owner: 'england', units: crew, cells: [-1, 0, 1].map((z): [number, number] => [0, at(z)]), queue: false, piece: 'wire' });
  for (let i = 0; i < 500; i++) sim.tick();
  expect([...sim.buildings.values()].map((b) => [b.type, b.done])).toEqual(Array(3).fill(['wire', true]));
});
