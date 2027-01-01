import { describe, expect, test } from 'vitest';
import { SCALE, type Civ } from './rules';
import { Sim, type SimUnit, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(32), circles: [], deposits: [], boxes: [] };
const start = () => new Sim(empty);
const add = (sim: Sim, owner: Civ, kind: string, x: number, z = 0) => sim.addUnit(owner, kind, at(x), at(z));
const run = (sim: Sim, seconds: number, each: () => void = () => {}) => {
  for (let i = 0; i < seconds * 10; i++) { sim.tick(); each(); }
};
const move = (sim: Sim, unit: SimUnit, x: number, z: number, how: { fight?: boolean; queue?: boolean } = {}) =>
  sim.issue({ type: 'move', owner: unit.owner, units: [unit.id], targets: [[at(x), at(z)]], ...how });
const hold = (sim: Sim, unit: SimUnit, on = true) => sim.issue({ type: 'stance', owner: unit.owner, units: [unit.id], hold: on });

describe('marching together', () => {
  test('nobody runs ahead of the slowest, unless he fights', () => {
    const sim = start();
    const [knight, man] = [add(sim, 'england', 'cavalry', -8, 0), add(sim, 'england', 'infantry', -8, 1)];
    const goal: [number, number][] = [[at(4), 0], [at(4), at(1)]];
    sim.issue({ type: 'move', owner: 'england', units: [knight.id, man.id], targets: goal, together: true });
    run(sim, 5, () => expect(Math.abs(knight.x - man.x)).toBeLessThan(at(0.05)));
    expect(knight.x).toBeGreaterThan(at(-7));
    sim.issue({ type: 'move', owner: 'england', units: [knight.id, man.id], targets: goal });
    run(sim, 5);
    expect(knight.x - man.x).toBeGreaterThan(at(0.5));
  });
});

describe('attack-move', () => {
  test('a plain move ignores enemies on the way', () => {
    const sim = start();
    const knight = add(sim, 'england', 'cavalry', -8);
    const citizen = add(sim, 'france', 'citizen', 0, 1.5);
    move(sim, knight, 8, 0);
    run(sim, 20);
    expect(citizen.health).toBe(325);
    expect(knight.x).toBe(at(8));
  });

  test('fights whoever is on the way and then goes on to the goal', () => {
    const sim = start();
    const knight = add(sim, 'england', 'cavalry', -8);
    const citizen = add(sim, 'france', 'citizen', 0, 1.5);
    move(sim, knight, 8, 0, { fight: true });
    run(sim, 60);
    expect(sim.units.has(citizen.id)).toBe(false);
    expect([knight.x, knight.z, knight.state]).toEqual([at(8), 0, 'idle']);
  });

  test('citizens just walk', () => {
    const sim = start();
    const citizen = add(sim, 'england', 'citizen', -3);
    const other = add(sim, 'france', 'citizen', 0, 1);
    move(sim, citizen, 3, 0, { fight: true });
    run(sim, 20);
    expect(citizen.x).toBe(at(3));
    expect(other.health).toBe(325);
  });

  test('a new order ends it', () => {
    const sim = start();
    const knight = add(sim, 'england', 'cavalry', -8);
    move(sim, knight, 8, 0, { fight: true });
    run(sim, 1);
    move(sim, knight, -8, 5);
    run(sim, 20);
    expect([knight.x, knight.z]).toEqual([at(-8), at(5)]);
  });
});

describe('way points', () => {
  test('are visited one after the other', () => {
    const sim = start();
    const unit = add(sim, 'england', 'cavalry', 0);
    move(sim, unit, 5, 0);
    move(sim, unit, 5, 5, { queue: true });
    move(sim, unit, 0, 5, { queue: true });
    const visited: string[] = [];
    run(sim, 40, () => {
      for (const [x, z] of [[5, 0], [5, 5], [0, 5]] as const) {
        const near = Math.abs(unit.x - at(x)) < at(0.3) && Math.abs(unit.z - at(z)) < at(0.3);
        if (near && visited.at(-1) !== `${x},${z}`) visited.push(`${x},${z}`);
      }
    });
    expect(visited).toEqual(['5,0', '5,5', '0,5']);
    expect([unit.state, unit.route.length]).toEqual(['idle', 0]);
  });

  test('the first one starts right away', () => {
    const sim = start();
    const unit = add(sim, 'england', 'infantry', 0);
    move(sim, unit, 3, 0, { queue: true });
    run(sim, 15);
    expect(unit.x).toBe(at(3));
  });

  test('wait until a fight that was ordered is over', () => {
    const sim = start();
    const knight = add(sim, 'england', 'cavalry', 0);
    const citizen = add(sim, 'france', 'citizen', 3);
    sim.issue({ type: 'attack', owner: 'england', units: [knight.id], target: citizen.id });
    move(sim, knight, -6, 0, { queue: true });
    run(sim, 60);
    expect(sim.units.has(citizen.id)).toBe(false);
    expect(knight.x).toBe(at(-6));
  });

  test('stop forgets them', () => {
    const sim = start();
    const unit = add(sim, 'england', 'cavalry', 0);
    move(sim, unit, 5, 0);
    move(sim, unit, 5, 5, { queue: true });
    run(sim, 1);
    sim.issue({ type: 'stop', owner: 'england', units: [unit.id] });
    run(sim, 10);
    expect(unit.x).toBeLessThan(at(5));
    expect(unit.route).toEqual([]);
  });
});

describe('standing ground', () => {
  test('a holding soldier does not run after an enemy he sees', () => {
    const sim = start();
    const knight = add(sim, 'england', 'cavalry', 0);
    add(sim, 'france', 'citizen', 3);
    hold(sim, knight);
    run(sim, 20);
    expect([knight.x, knight.z]).toEqual([0, 0]);
  });

  test('but strikes who comes within reach, also from a distance', () => {
    const sim = start();
    const archer = add(sim, 'england', 'archer', 0);
    const citizen = add(sim, 'france', 'citizen', 3);
    hold(sim, archer);
    run(sim, 10);
    expect(citizen.health).toBeLessThan(325);
    expect(archer.x).toBe(0);
  });

  test('stays when shot at from afar', () => {
    const sim = start();
    const soldier = add(sim, 'england', 'infantry', 0);
    const archer = add(sim, 'france', 'archer', 5);
    hold(sim, soldier);
    hold(sim, archer);
    run(sim, 8);
    expect(soldier.health).toBeLessThan(start().addUnit('england', 'infantry', 0, 0).health);
    expect(soldier.x).toBe(0);
  });

  test('still obeys an order to attack, and can be let loose again', () => {
    const sim = start();
    const knight = add(sim, 'england', 'cavalry', 0);
    const citizen = add(sim, 'france', 'citizen', 4);
    hold(sim, knight);
    run(sim, 3);
    hold(sim, knight, false);
    run(sim, 6);
    expect(citizen.health).toBeLessThan(325);
    const other = add(sim, 'france', 'citizen', -6);
    hold(sim, knight);
    sim.issue({ type: 'attack', owner: 'england', units: [knight.id], target: other.id });
    run(sim, 20);
    expect(other.health).toBeLessThan(325);
  });

  test('nobody commands the soldiers of the other side', () => {
    const sim = start();
    const knight = add(sim, 'england', 'cavalry', 0);
    sim.issue({ type: 'stance', owner: 'france', units: [knight.id], hold: true });
    sim.tick();
    expect(knight.hold).toBe(false);
  });
});
