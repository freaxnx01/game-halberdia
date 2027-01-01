import { describe, expect, test } from 'vitest';
import { SCALE, type Civ } from './rules';
import { Sim, type SimUnit, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(32), circles: [], deposits: [], boxes: [] };
const start = () => new Sim(empty);
const add = (sim: Sim, owner: Civ, kind: string, x: number, z = 0) => sim.addUnit(owner, kind, at(x), at(z));
const run = (sim: Sim, seconds: number, each: () => void = () => {}) => { for (let i = 0; i < seconds * 10; i++) { sim.tick(); each(); } };
const patrol = (sim: Sim, unit: SimUnit, x: number, z = 0, queue = false) => sim.issue({ type: 'move', owner: unit.owner, units: [unit.id], targets: [[at(x), at(z)]], fight: true, round: true, queue });
const guard = (sim: Sim, unit: SimUnit, ward: number) => sim.issue({ type: 'guard', owner: unit.owner, units: [unit.id], ward });

describe('patrol', () => {
  test('goes back and forth until told otherwise', () => {
    const sim = start();
    const man = add(sim, 'england', 'cavalry', 0);
    patrol(sim, man, 4);
    const ends: string[] = [];
    run(sim, 24, () => { const end = man.x > at(3.8) ? 'there' : man.x < at(0.2) ? 'here' : ''; if (end && ends.at(-1) !== end) ends.push(end); });
    expect(ends.slice(0, 4)).toEqual(['here', 'there', 'here', 'there']);
    expect(man.route).toHaveLength(2);
    sim.issue({ type: 'stop', owner: 'england', units: [man.id] });
    run(sim, 1);
    const { x } = man;
    run(sim, 3);
    expect([man.x, man.route]).toEqual([x, []]);
  });

  test('more points make a round', () => {
    const sim = start();
    const man = add(sim, 'england', 'cavalry', 0);
    patrol(sim, man, 3);
    patrol(sim, man, 3, 3, true);
    const seen = new Set<string>();
    run(sim, 30, () => { if (man.x % SCALE === 0 && man.z % SCALE === 0) seen.add(`${man.x / SCALE},${man.z / SCALE}`); });
    expect([...seen]).toEqual(expect.arrayContaining(['0,0', '3,0', '3,3']));
    expect(man.route).toHaveLength(3);
  });

  test('attacks who is on the way and goes on afterwards', () => {
    const sim = start();
    const man = add(sim, 'england', 'cavalry', 0);
    const foe = add(sim, 'france', 'citizen', 5, 1);
    patrol(sim, man, 6);
    run(sim, 40);
    expect(sim.units.has(foe.id)).toBe(false);
    expect(man.route).toHaveLength(2);
    expect(man.state).toBe('walk');
  });

  test('an order to where he stands is no patrol', () => {
    const sim = start();
    const man = add(sim, 'england', 'cavalry', 0);
    patrol(sim, man, 0.2);
    run(sim, 3);
    expect(man.route).toEqual([]);
  });
});

describe('guard', () => {
  test('stays with whom he guards, fights for him and comes back', () => {
    const sim = start();
    const [man, citizen] = [add(sim, 'england', 'cavalry', -3), add(sim, 'england', 'citizen', 0)];
    guard(sim, man, citizen.id);
    run(sim, 6);
    const near = () => Math.hypot(man.x - citizen.x, man.z - citizen.z) / SCALE;
    expect(near()).toBeLessThan(2.1);
    sim.issue({ type: 'move', owner: 'england', units: [citizen.id], targets: [[at(12), at(6)]] });
    run(sim, 30);
    expect(near()).toBeLessThan(2.6);
    const foe = add(sim, 'france', 'citizen', 15, 6);
    run(sim, 30);
    expect(sim.units.has(foe.id)).toBe(false);
    expect(near()).toBeLessThan(2.6);
    sim.issue({ type: 'kill', owner: 'england', units: [citizen.id] });
    run(sim, 2);
    expect([man.ward, man.state]).toEqual([undefined, 'idle']);
  });

  test('buildings can be guarded, enemies and oneself not, and any other order ends it', () => {
    const sim = start();
    const man = add(sim, 'england', 'infantry', -6);
    const [house, theirs] = [sim.addBuilding('england', 'house', 0, 0, 0), sim.addBuilding('france', 'house', at(20), at(20), 0)];
    for (const id of [theirs.id, man.id]) { guard(sim, man, id); run(sim, 0.2); expect(man.ward).toBeUndefined(); }
    guard(sim, man, house.id);
    run(sim, 14);
    expect(Math.abs(man.x)).toBeLessThan(at(3));
    expect(man.state).toBe('idle');
    sim.issue({ type: 'move', owner: 'england', units: [man.id], targets: [[at(-8), 0]] });
    run(sim, 20);
    expect([man.x, man.ward]).toEqual([at(-8), undefined]);
  });
});
