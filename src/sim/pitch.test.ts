import { expect, test } from 'vitest';
import { Opponent } from './opponent';
import { PITCH, SCALE, type Civ } from './rules';
import { healthOf, Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(16), circles: [], deposits: [], boxes: [] };
const add = (sim: Sim, owner: Civ, kind: string, x: number, z = 0) => sim.addUnit(owner, kind, at(x), at(z));
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };

function manned(): { sim: Sim; gate: number } {
  const sim = new Sim(empty);
  const gate = sim.addBuilding('england', 'gate', 0, 0, 0);
  const archer = add(sim, 'england', 'archer', -2);
  sim.issue({ type: 'board', owner: 'england', units: [archer.id], ship: gate.id });
  run(sim, 10);
  expect(archer.post?.wall).toBe(gate.id);
  archer.hold = true;
  sim.takeEvents();
  return { sim, gate: gate.id };
}

test('pitch burns enemies below, engines most, and nobody else', () => {
  const { sim, gate } = manned();
  const [foot, ram, far, friend] = [add(sim, 'france', 'infantry', 0.8), add(sim, 'france', 'ram', 1, 0.6), add(sim, 'france', 'infantry', 5, 5), add(sim, 'england', 'infantry', -0.8)];
  const before = [foot, ram, far, friend].map((u) => u.health);
  const { wood } = sim.stock.england;
  sim.issue({ type: 'pour', owner: 'england', building: gate });
  sim.tick();
  const lost = [foot, ram, far, friend].map((u, i) => before[i]! - u.health);
  expect(lost[0]).toBeGreaterThanOrEqual(PITCH.man);
  expect(lost[1]).toBeGreaterThanOrEqual(PITCH.engine);
  expect(lost[2]).toBe(0);
  expect(wood - sim.stock.england.wood).toBe(PITCH.wood);
  expect(sim.takeEvents().filter((e) => e.type === 'poured')).toHaveLength(1);
});

test('it takes time to get hot again, somebody above, and wood', () => {
  const { sim, gate } = manned();
  const pour = (owner: Civ = 'england') => { sim.issue({ type: 'pour', owner, building: gate }); sim.tick(); return sim.takeEvents().flatMap((e) => (e.type === 'poured' ? ['poured'] : e.type === 'refused' ? [e.reason] : [])); };
  expect(pour('france')).toEqual([]);
  expect(pour()).toEqual(['poured']);
  expect(pour()).toEqual(['pitch']);
  expect(sim.pitchIn(sim.buildings.get(gate)!)).toBe(PITCH.wait);
  const again = Sim.restore(empty, JSON.parse(JSON.stringify(sim.save())));
  expect(again.checksum()).toBe(sim.checksum());
  run(sim, PITCH.wait);
  sim.stock.england.wood = PITCH.wood - 1;
  expect(pour()).toEqual(['resources']);
  sim.stock.england.wood = 500;
  for (const u of [...sim.units.values()]) u.post = null;
  expect(pour()).toEqual(['pourer']);
  expect(healthOf(sim.buildings.get(gate)!)).toBeGreaterThan(0);
});

test('the computer pours it on a ram, but not on a single soldier', () => {
  const poured = (kind: string) => {
    const { sim } = manned();
    sim.addBuilding('england', 'town_center', at(-8), 0, 0);
    add(sim, 'england', 'citizen', -6);
    add(sim, 'france', kind, 1);
    const computer = new Opponent('england', 'normal');
    let count = 0;
    for (let i = 0; i < 100; i++) { computer.think(sim); sim.tick(); count += sim.takeEvents().filter((e) => e.type === 'poured').length; }
    return count;
  };
  expect(poured('ram')).toBe(1);
  expect(poured('infantry')).toBe(0);
});
