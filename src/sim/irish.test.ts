import { expect, test } from 'vitest';
import { FIGHTERS, HERO_REACH, HORN, LAST_AGE, SCALE, TRAINING, periodOf, type Civ } from './rules';
import { Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(24), circles: [], deposits: [], boxes: [] };
const add = (sim: Sim, owner: Civ, kind: string, x: number, z = 0) => sim.addUnit(owner, kind, at(x), at(z))!;
const run = (sim: Sim, ticks: number) => { for (let i = 0; i < ticks; i++) sim.tick(); };
const blow = (sim: Sim, hero: { id: number; x: number; z: number }) => { sim.issue({ type: 'special', owner: 'irish', hero: hero.id, x: hero.x, z: hero.z }); run(sim, 1); };

test('the Irish live in the time of the vikings, with javelins that do not fly far but hit hard', () => {
  expect(periodOf('irish')).toBe(periodOf('vikings'));
  expect(LAST_AGE.irish).toBe(1);
  expect(TRAINING.irish.guard!.age ?? 1).toBe(1);
  expect(FIGHTERS.irish.archer!.range).toBeLessThan(FIGHTERS.vikings.archer!.range);
  expect(FIGHTERS.irish.archer!.attack).toBeGreaterThan(FIGHTERS.vikings.archer!.attack);
});

test('soldiers run from the war horns, and come back to their senses', () => {
  const sim = new Sim(empty);
  const hero = add(sim, 'irish', 'hero', 0);
  hero.hold = true;
  const foe = add(sim, 'vikings', 'infantry', 2);
  sim.issue({ type: 'attack', owner: 'vikings', units: [foe.id], target: hero.id });
  run(sim, 2);
  expect(foe.foe).toBe(hero.id);
  blow(sim, hero);
  expect(sim.isScared(foe)).toBe(true);
  const health = hero.health;
  run(sim, HORN.ticks - 2);
  expect(foe.x).toBeGreaterThan(at(3.5));
  expect(hero.health).toBe(health);
  run(sim, 5);
  expect(sim.isScared(foe)).toBe(false);
  sim.issue({ type: 'move', owner: 'vikings', units: [foe.id], targets: [[at(12), 0]] });
  run(sim, 30);
  expect(foe.x).toBeGreaterThan(at(5));
});

test('nobody listens to orders while he runs', () => {
  const sim = new Sim(empty);
  const hero = add(sim, 'irish', 'hero', 0);
  hero.hold = true;
  const foe = add(sim, 'vikings', 'infantry', 2);
  blow(sim, hero);
  sim.issue({ type: 'move', owner: 'vikings', units: [foe.id], targets: [[at(-10), 0]] });
  sim.issue({ type: 'attack', owner: 'vikings', units: [foe.id], target: hero.id });
  run(sim, 20);
  expect(foe.x).toBeGreaterThan(at(2.5));
});

test('heroes, engines, citizens, friends and who is far away stay', () => {
  const sim = new Sim(empty);
  const hero = add(sim, 'irish', 'hero', 0);
  const stays = [add(sim, 'vikings', 'hero', 2, 2), add(sim, 'vikings', 'catapult', 3, -3), add(sim, 'vikings', 'citizen', 2, -1), add(sim, 'irish', 'infantry', 1, 1), add(sim, 'vikings', 'infantry', HERO_REACH + 1)];
  blow(sim, hero);
  expect(stays.map((u) => sim.isScared(u))).toEqual([false, false, false, false, false]);
});

test('a saved game keeps the fear', () => {
  const sim = new Sim(empty);
  const hero = add(sim, 'irish', 'hero', 0);
  const foe = add(sim, 'vikings', 'infantry', 2);
  blow(sim, hero);
  const again = Sim.restore(empty, structuredClone(sim.save()));
  expect(again.isScared(again.units.get(foe.id)!)).toBe(true);
  run(sim, 100);
  run(again, 100);
  expect(again.checksum()).toBe(sim.checksum());
});
