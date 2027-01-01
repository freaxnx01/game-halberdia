import { expect, test } from 'vitest';
import { ALL_CIVS, APPLE, FIGHTERS, HELD, HERO_REACH, SCALE, SOUP, TRAINING, helpsOf, isChosen, isHero, isSoldier, leaderFor, specialOf, type Civ } from './rules';
import { Sim, type SimEvent, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const land = (): Terrain => ({ halfSize: at(24), circles: [], deposits: [], boxes: [] });
const add = (sim: Sim, owner: Civ, kind: string, x: number, z = 0) => sim.addUnit(owner, kind, at(x), at(z))!;
const run = (sim: Sim, ticks: number): SimEvent[] => { const all: SimEvent[] = []; for (let i = 0; i < ticks; i++) { sim.tick(); all.push(...sim.takeEvents()); } return all; };
const deed = (sim: Sim, hero: { id: number }, x = 0, z = 0) => sim.issue({ type: 'special', owner: 'swiss', hero: hero.id, x: at(x), z: at(z) });
const NEW = ['tell', 'bubenberg', 'royaume'];

test('the Swiss choose between four heroes, each with a deed of his own', () => {
  for (const kind of NEW) {
    expect(ALL_CIVS.filter((civ) => kind in TRAINING[civ]), kind).toEqual(['swiss']);
    expect([isHero(kind), isChosen(kind), isSoldier('swiss', kind)], kind).toEqual([true, true, true]);
    expect(helpsOf('swiss', kind).length, kind).toBeGreaterThan(0);
  }
  expect(isChosen('hero')).toBe(false);
  expect(new Set(['hero', ...NEW].map((kind) => specialOf('swiss', kind))).size).toBe(4);
});

test('there is still only one at a time, and a new age leaves him alone', () => {
  const sim = new Sim(land());
  const centre = sim.addBuilding('swiss', 'town_center', 0, 0, 0)!;
  centre.done = true;
  Object.assign(sim.stock.swiss, { food: 5000, gold: 5000 });
  for (const kind of ['tell', 'hero', 'royaume']) sim.issue({ type: 'train', owner: 'swiss', building: centre.id, kind, count: 1 });
  run(sim, 1);
  expect(centre.queue).toEqual(['tell']);
  const other = new Sim(land());
  const town = other.addBuilding('swiss', 'town_center', 0, 0, 0)!;
  town.done = true;
  const hero = add(other, 'swiss', 'bubenberg', 5);
  town.queue.push('gunpowder');
  for (let i = 0; i < 5000 && other.age.swiss < 2; i++) run(other, 1);
  expect([other.age.swiss, hero.kind]).toEqual([2, 'bubenberg']);
});

test('Tell hits one enemy from very far, and only him', () => {
  const sim = new Sim(land());
  const tell = add(sim, 'swiss', 'tell', 0);
  const [goal, beside] = [add(sim, 'england', 'cavalry', APPLE.range - 1), add(sim, 'england', 'cavalry', APPLE.range - 1, 1.5)];
  for (const u of [goal, beside, tell]) u.hold = true;
  const [full, other] = [goal.health, beside.health];
  expect(APPLE.range).toBeGreaterThan(2 * FIGHTERS.swiss.archer!.range);
  deed(sim, tell, APPLE.range - 0.8);
  run(sim, 25);
  expect(full - goal.health).toBeGreaterThan(APPLE.damage / 2);
  expect(beside.health).toBe(other);
});

test('he keeps his bolt when nobody stands there or it is too far', () => {
  const sim = new Sim(land());
  const tell = add(sim, 'swiss', 'tell', 0);
  deed(sim, tell, 8);
  expect(run(sim, 1)).toContainEqual({ type: 'refused', owner: 'swiss', reason: 'nobody' });
  deed(sim, tell, APPLE.range + 2);
  expect(run(sim, 1)).toContainEqual({ type: 'refused', owner: 'swiss', reason: 'far' });
  expect(tell.rested ?? 0).toBe(0);
});

test('Bubenberg: walls near him take less, and his deed mends them and lets them hold even more', () => {
  const blow = (x: number | null, deeds = false) => {
    const sim = new Sim(land());
    const wall = sim.addBuilding('swiss', 'tower', 0, 0, 0)!;
    wall.done = true;
    if (x !== null) { const hero = add(sim, 'swiss', 'bubenberg', x); hero.hold = true; if (deeds) { deed(sim, hero); run(sim, 1); } }
    const gun = add(sim, 'england', 'cannon', 5);
    gun.hold = true;
    sim.issue({ type: 'attack', owner: 'england', units: [gun.id], target: wall.id });
    let most = 0;
    for (let i = 0; i < 60; i++) { const was = wall.damage; run(sim, 1); most = Math.max(most, wall.damage - was); }
    return most;
  };
  const [alone, near, far, held] = [blow(null), blow(-2), blow(-HERO_REACH - 4), blow(-2, true)];
  expect(alone).toBeGreaterThan(0);
  expect(far).toBe(alone);
  expect(near).toBeLessThan(alone);
  expect(held).toBeLessThan(near);
  const sim = new Sim(land());
  const wall = sim.addBuilding('swiss', 'tower', 0, 0, 0)!;
  wall.done = true;
  wall.damage = HELD.mends + 100;
  deed(sim, add(sim, 'swiss', 'bubenberg', -2));
  run(sim, 1);
  expect(wall.damage).toBe(100);
});

test('Mère Royaume: hot soup hurts and scares the enemies close to her, nobody else', () => {
  const sim = new Sim(land());
  const her = add(sim, 'swiss', 'royaume', 0);
  const [near, far, friend] = [add(sim, 'france', 'infantry', SOUP.radius - 0.5), add(sim, 'france', 'infantry', SOUP.radius + 3), add(sim, 'swiss', 'pikeman', -1)];
  for (const u of [her, near, far, friend]) u.hold = true;
  const [a, b, c] = [near.health, far.health, friend.health];
  deed(sim, her);
  run(sim, 1);
  expect(a - near.health).toBeGreaterThanOrEqual(SOUP.damage);
  expect(sim.isScared(near)).toBe(true);
  expect([far.health, friend.health]).toEqual([b, c]);
});

test('the computer calls whoever fits', () => {
  expect(leaderFor('swiss', 1, 8, 12)).toBe('hero');
  expect(leaderFor('swiss', 1, 2, 12)).toBe('tell');
  expect(leaderFor('swiss', 1, 1, 7)).toBe('royaume');
  expect(leaderFor('swiss', 2, 2, 12)).toBe('bubenberg');
});
