import { describe, expect, test } from 'vitest';
import { SCALE, type Civ } from './rules';
import { Sim, type SimEvent, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const map = (half = 32, more: Partial<Terrain> = {}): Terrain => ({ halfSize: at(half), circles: [], deposits: [], boxes: [], ...more });
const add = (sim: Sim, owner: Civ, kind: string, x: number, z = 0) => sim.addUnit(owner, kind, at(x), at(z));
const run = (sim: Sim, seconds: number, each: () => boolean | void = () => {}) => {
  for (let i = 0; i < seconds * 10; i++) { sim.tick(); if (each()) return; }
};
const known = (sim: Sim, owner: Civ, half: number) => {
  let [yes, all] = [0, 0];
  for (let x = -half + 0.5; x < half; x++) for (let z = -half + 0.5; z < half; z++) { all++; if (sim.sight[owner].knows(at(x), at(z))) yes++; }
  return yes / all;
};

describe('sight', () => {
  test('a unit sees as far as the rules say, for its own side only', () => {
    const sim = new Sim(map());
    add(sim, 'england', 'cavalry', 0);
    sim.tick();
    const { england, france } = sim.sight;
    expect([england.sees(at(3), 0), england.sees(at(5), 0), england.knows(at(5), 0)]).toEqual([true, false, false]);
    expect(france.sees(0, 0)).toBe(false);
  });

  test('what was seen stays known when nobody looks any more', () => {
    const sim = new Sim(map());
    const knight = add(sim, 'england', 'cavalry', 0);
    sim.tick();
    sim.issue({ type: 'move', owner: 'england', units: [knight.id], targets: [[at(12), 0]] });
    run(sim, 20);
    expect([sim.sight.england.sees(0, 0), sim.sight.england.knows(0, 0), sim.sight.england.sees(at(12), 0)]).toEqual([false, true, true]);
  });

  test('buildings look around too, French ones further', () => {
    const sim = new Sim(map());
    sim.addBuilding('england', 'house', at(-10), 0, 0);
    sim.addBuilding('france', 'settlement', at(10), 0, 0);
    sim.tick();
    expect(sim.sight.england.sees(at(-14), 0)).toBe(true);
    expect(sim.sight.england.sees(at(-17), 0)).toBe(false);
    expect(sim.sight.france.sees(at(17), 0)).toBe(true);
  });

  test('the edge of the map is no problem', () => {
    const sim = new Sim(map(8));
    add(sim, 'england', 'archer', 8, -8);
    sim.tick();
    expect(sim.sight.england.sees(at(8), at(-8))).toBe(true);
    expect(sim.sight.england.sees(at(-8), at(-8))).toBe(false);
  });
});

describe('exploring', () => {
  const explore = (sim: Sim, ...units: { id: number }[]) => sim.issue({ type: 'explore', owner: 'england', units: units.map((u) => u.id) });

  test('one rider finds out the whole map, reports it and comes back', () => {
    const sim = new Sim(map(16));
    const knight = add(sim, 'england', 'cavalry', -10, -10);
    explore(sim, knight);
    const events: SimEvent[] = [];
    run(sim, 300, () => { events.push(...sim.takeEvents()); return events.length > 0; });
    expect(events).toEqual([{ type: 'explored', owner: 'england', hurt: false }]);
    expect(known(sim, 'england', 16)).toBeGreaterThan(0.95);
    run(sim, 60);
    expect([knight.x, knight.z, knight.state, knight.scout]).toEqual([at(-10), at(-10), 'idle', null]);
  });

  test('two share the work', () => {
    const time = (count: number) => {
      const sim = new Sim(map(20));
      explore(sim, ...Array.from({ length: count }, (_, i) => add(sim, 'england', 'cavalry', i)));
      run(sim, 600, () => sim.takeEvents().length > 0);
      return sim.time;
    };
    expect(time(2)).toBeLessThan(time(1) * 0.75);
  });

  test('places nobody can get to do not keep it going forever', () => {
    // a walled yard in the corner, bigger than one can look into
    const wall = (x: number, z: number, w: number, d: number) => ({ x: at(x), z: at(z), w: at(w), d: at(d) });
    const sim = new Sim(map(16, { boxes: [wall(9, 0, 14, 1), wall(2, 8, 1, 16)] }));
    const knight = add(sim, 'england', 'cavalry', -10, -10);
    explore(sim, knight);
    let done = false;
    run(sim, 400, () => (done = sim.takeEvents().some((e) => e.type === 'explored')));
    expect(done).toBe(true);
    expect(sim.sight.england.knows(at(13), at(13))).toBe(false);
  });

  test('the scout does not pick fights and turns away from who shoots at him', () => {
    const sim = new Sim(map(20));
    const knight = add(sim, 'england', 'cavalry', -15);
    const archer = add(sim, 'france', 'archer', 10);
    sim.issue({ type: 'stance', owner: 'france', units: [archer.id], hold: true });
    explore(sim, knight);
    let done = false;
    run(sim, 400, () => (done = sim.takeEvents().some((e) => e.type === 'explored')));
    expect(done).toBe(true);
    expect(sim.units.has(knight.id)).toBe(true);
    expect(archer.health).toBe(345);
  });

  test('badly hurt he gives up and goes home', () => {
    const sim = new Sim(map(20));
    const knight = add(sim, 'england', 'cavalry', -15);
    explore(sim, knight);
    run(sim, 10);
    knight.health = 250;
    const archer = sim.addUnit('france', 'archer', knight.x + at(3), knight.z);
    sim.issue({ type: 'stance', owner: 'france', units: [archer.id], hold: true });
    const events: SimEvent[] = [];
    run(sim, 60, () => { events.push(...sim.takeEvents()); });
    expect(events).toEqual([{ type: 'explored', owner: 'england', hurt: true }]);
    expect([knight.x, knight.z, knight.scout]).toEqual([at(-15), 0, null]);
  });

  test('any other order ends it', () => {
    const sim = new Sim(map());
    const knight = add(sim, 'england', 'cavalry', 0);
    explore(sim, knight);
    run(sim, 2);
    expect(knight.scout).not.toBeNull();
    sim.issue({ type: 'move', owner: 'england', units: [knight.id], targets: [[at(3), at(3)]] });
    run(sim, 20);
    expect([knight.x, knight.z, knight.scout]).toEqual([at(3), at(3), null]);
  });
});
