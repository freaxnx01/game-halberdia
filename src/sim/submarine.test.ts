import { expect, test } from 'vitest';
import { FIGHTERS, SCALE, SUBMARINE, TRAINING } from './rules';
import { Sim } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const lake = () => new Sim({ halfSize: at(32), circles: [], boxes: [], deposits: [], from: 4, water: Array.from({ length: 33 }, (_, i) => ({ x: 0, z: at(-32 + i * 2), r: at(9) })) });
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };

test('nobody sees a submarine until it fires, and then only for a while', () => {
  expect(TRAINING.france.submarine).toMatchObject({ building: 'dock', age: 4 });
  const sim = lake();
  const boat = sim.addUnit('england', 'submarine', 0, 0);
  const cruiser = sim.addUnit('france', 'cruiser', 0, at(4));
  sim.issue({ type: 'stance', owner: 'england', units: [boat.id], hold: true });
  expect(sim.isUnseen(boat)).toBe(true);
  sim.issue({ type: 'attack', owner: 'england', units: [boat.id], target: cruiser.id });
  for (let i = 0; i < 200 && !sim.shots.length; i++) sim.tick();
  expect(sim.shots[0]!.missile).toBe('torpedo');
  expect(sim.isUnseen(boat)).toBe(false);
  sim.units.delete(cruiser.id);
  run(sim, SUBMARINE.shown + 1);
  expect(sim.isUnseen(boat)).toBe(true);
});

test('torpedo boats find it from afar, a cruiser only when it nearly runs into it, and aircraft look down into the water', () => {
  const found = (kind: string, away: number) => {
    const sim = lake();
    const boat = sim.addUnit('england', 'submarine', 0, 0);
    boat.health = 1e6;
    boat.struck = 1e6; // keeps its torpedoes
    sim.issue({ type: 'stance', owner: 'england', units: [boat.id], hold: true });
    sim.addUnit('france', kind, 0, at(away));
    sim.tick();
    let seen = false;
    for (let i = 0; i < 15; i++) { sim.tick(); seen ||= !sim.isUnseen(boat); }
    return seen;
  };
  expect(found('torpedo_boat', SUBMARINE.hunted - 0.5)).toBe(true);
  expect(found('airship', SUBMARINE.hunted - 0.5)).toBe(true);
  expect(found('transport', SUBMARINE.hunted - 0.5)).toBe(false);
  expect(found('transport', SUBMARINE.near - 0.3)).toBe(true);
  expect(found('torpedo_boat', SUBMARINE.hunted + 1.5)).toBe(false);
});

test('a dog on the shore does not smell it, and it is no match for guns once it is found', () => {
  const sim = lake();
  const boat = sim.addUnit('england', 'submarine', at(-7), 0);
  sim.addUnit('france', 'scout', at(-10), 0);
  run(sim, 2);
  expect(sim.isUnseen(boat)).toBe(true);
  expect(FIGHTERS.england.submarine!.health * 3).toBeLessThan(FIGHTERS.england.cruiser!.health);
});
