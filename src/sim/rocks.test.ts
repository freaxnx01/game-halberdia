import { describe, expect, test } from 'vitest';
import { FIGHTERS, SCALE, type Civ } from './rules';
import { Sight } from './sight';
import { Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const rock = { x: 0, z: 0, r: at(2) };
const terrain: Terrain = { halfSize: at(16), circles: [rock], rocks: [rock], deposits: [], boxes: [] };
const add = (sim: Sim, owner: 'england' | 'france', kind: string, x: number, z = 0) => sim.addUnit(owner, kind, at(x), at(z));
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };
const lost = (u: { owner: Civ; kind: string; health: number }) => FIGHTERS[u.owner][u.kind]!.health - u.health;

describe('a mountain', () => {
  test('hides what is behind it, but shows its near side', () => {
    const sight = new Sight(at(16), [rock]);
    sight.begin();
    sight.look(at(-4), 0, at(9));
    const sees = (x: number, z: number) => sight.sees(at(x), at(z));
    expect(sees(-3, 0)).toBe(true);
    expect(sees(-1.4, 0.2)).toBe(true);
    expect(sees(1.4, 0.2)).toBe(false);
    expect(sees(3, 0.2)).toBe(false);
    expect(sees(4, -0.4)).toBe(false);
    expect(sees(0, 3)).toBe(true);
    expect(sees(3, 5)).toBe(true);
  });

  test('changes nothing where there is none', () => {
    const [plain, hilly] = [new Sight(at(16)), new Sight(at(16), [{ x: at(12), z: at(12), r: at(2) }])];
    for (const s of [plain, hilly]) { s.begin(); s.look(at(-4), at(1), at(6)); }
    expect(hilly.seen).toEqual(plain.seen);
  });

  test('stops arrows and the arrows of a tower, not the stones of a catapult', () => {
    const sim = new Sim(terrain);
    const foe = add(sim, 'france', 'infantry', 2.7);
    const archer = add(sim, 'england', 'archer', -2.7);
    foe.hold = archer.hold = true;
    run(sim, 6);
    expect(lost(foe)).toBe(0);
    sim.addBuilding('england', 'tower', at(-2.5), at(1), 0);
    run(sim, 6);
    expect(lost(foe)).toBe(0);
    const catapult = add(sim, 'england', 'catapult', -4);
    sim.issue({ type: 'attack', owner: 'england', units: [catapult.id], target: foe.id });
    run(sim, 14);
    expect(lost(foe)).toBeGreaterThan(0);
    expect(catapult.x).toBeLessThan(at(-2));
  });

  test('who is told to attack walks around it', () => {
    const sim = new Sim(terrain);
    const foe = add(sim, 'france', 'infantry', 2.7);
    foe.hold = true;
    const archer = add(sim, 'england', 'archer', -2.7);
    sim.issue({ type: 'attack', owner: 'england', units: [archer.id], target: foe.id });
    run(sim, 15);
    expect(lost(foe)).toBeGreaterThan(0);
    expect(Math.abs(archer.z)).toBeGreaterThan(at(1));
  });

  test('nobody is alarmed by enemies behind it', () => {
    const sim = new Sim(terrain);
    const [one, other] = [add(sim, 'england', 'infantry', -2.7), add(sim, 'france', 'infantry', 2.7)];
    run(sim, 5);
    expect([one.foe, other.foe]).toEqual([null, null]);
  });
});
