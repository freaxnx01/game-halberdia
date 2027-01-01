import { describe, expect, test } from 'vitest';
import { heightAt, type Hill } from './heights';
import { FIGHTERS, GRID, HIGH, SCALE, type Civ } from './rules';
import { damageOf, Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
/** Flat up to 2 from its middle, level ground from 6 on. */
const hill: Hill = { x: 0, z: 0, top: at(2), r: at(6), height: at(1.5) };
const terrain: Terrain = { halfSize: at(32), circles: [], deposits: [], boxes: [], hills: [hill] };
const add = (sim: Sim, owner: Civ, kind: string, x: number, z = 0) => sim.addUnit(owner, kind, at(x), at(z));
const run = (sim: Sim, ticks: number) => { for (let i = 0; i < ticks; i++) sim.tick(); };

describe('the shape of a hill', () => {
  test('is flat on top, falls steadily and ends level with the ground', () => {
    expect(heightAt([hill], at(1.9), 0)).toBe(at(1.5));
    expect(heightAt([hill], at(4), 0)).toBe(at(0.75));
    expect(heightAt([hill], at(6), 0)).toBe(0);
    expect(heightAt([], 0, 0)).toBe(0);
    let last = Infinity;
    for (let x = 0; x <= 7; x += 0.25) {
      const height = heightAt([hill], at(x), 0);
      expect(Number.isInteger(height)).toBe(true);
      expect(height).toBeLessThanOrEqual(last);
      last = height;
    }
  });
});

describe('from above', () => {
  /** Longbowman at `x`, an enemy on `target`; how far does he shoot without moving? */
  const reaches = (x: number, target: number) => {
    const sim = new Sim(terrain);
    const archer = add(sim, 'england', 'archer', x);
    const foe = add(sim, 'france', 'citizen', target);
    sim.issue({ type: 'stance', owner: 'england', units: [archer.id], hold: true });
    run(sim, 30);
    return foe.health < FIGHTERS.france.citizen!.health || sim.shots.length > 0;
  };

  test('archers shoot further, but not from below', () => {
    const { range } = FIGHTERS.england.archer!;
    expect(reaches(0, range + 1.2)).toBe(true);
    expect(reaches(0, range + 1.8)).toBe(false);
    expect(reaches(range + 1.2, 0)).toBe(false);
    expect(reaches(range - 0.2, 0)).toBe(true);
    expect(reaches(20, 20 + range + 0.5)).toBe(false);
  });

  test('swords do not get longer', () => {
    const sim = new Sim(terrain);
    const man = add(sim, 'england', 'infantry', 2);
    const foe = add(sim, 'france', 'citizen', 3.5);
    sim.issue({ type: 'attack', owner: 'england', units: [man.id], target: foe.id });
    sim.tick();
    expect(man.state).toBe('walk');
  });

  test.each(['archer', 'infantry'])('a strike of %s does more damage downhill, the usual one uphill', (kind) => {
    const strike = (from: number, to: number) => {
      const sim = new Sim(terrain);
      const man = add(sim, 'england', kind, from);
      const foe = add(sim, 'france', 'citizen', to);
      sim.issue({ type: 'attack', owner: 'england', units: [man.id], target: foe.id });
      while (!sim.shots.length && sim.time < 100) sim.tick();
      return sim.shots[0]!.damage;
    };
    const usual = damageOf(FIGHTERS.england[kind]!, FIGHTERS.france.citizen!);
    const [above, below] = kind === 'archer' ? [0, 5] : [3.8, 4.3];
    if (kind === 'archer') expect(strike(above, below)).toBe(Math.floor((usual * HIGH.damage) / 100));
    else expect(strike(above, below)).toBe(usual); // hardly lower
    expect(strike(below, above)).toBe(usual);
    expect(strike(20, 20.5)).toBe(usual);
  });

  test('one sees further', () => {
    const sim = new Sim(terrain);
    add(sim, 'england', 'archer', 0);
    add(sim, 'france', 'archer', 20);
    run(sim, 4);
    const { sight } = FIGHTERS.england.archer!;
    expect(sim.sight.england.sees(at(sight + 1.5), 0)).toBe(true);
    expect(sim.sight.france.sees(at(20 + FIGHTERS.france.archer!.sight + 1.5), 0)).toBe(false);
  });

  test('a tower shoots further too', () => {
    const shoots = (x: number) => {
      const sim = new Sim(terrain);
      sim.addBuilding('england', 'tower', at(x), 0, 0);
      const foe = add(sim, 'france', 'citizen', x + 0.5 + 6 + 1);
      run(sim, 20);
      return foe.health < FIGHTERS.france.citizen!.health || sim.shots.length > 0;
    };
    expect(shoots(0)).toBe(true);
    expect(shoots(15)).toBe(false);
  });
});

describe('building', () => {
  const can = (type: 'house' | 'wall' | 'tower' | 'barracks', x: number) => new Sim(terrain).canPlace('england', type, Math.round(at(x) / GRID) * GRID, 0, 0);
  test('needs level ground, only walls and towers also stand on a slope', () => {
    expect(can('house', 0)).toBe(true);
    expect(can('house', 4)).toBe(false);
    expect(can('barracks', 4)).toBe(false);
    expect(can('barracks', 8)).toBe(true);
    expect(can('wall', 4)).toBe(true);
    expect(can('tower', 4)).toBe(true);
  });
});
