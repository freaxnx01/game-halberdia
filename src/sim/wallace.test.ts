import { expect, test } from 'vitest';
import marks from '../../sound/voices.json';
import { ALL_CIVS, FIGHTERS, GALLOP, HERO_REACH, SCALE, TRAINING, helpsOf, isHero, isSoldier, leaderFor, specialOf, type Civ } from './rules';
import { Sim, type SimEvent, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const land = (): Terrain => ({ halfSize: at(24), circles: [], deposits: [], boxes: [] });
const add = (sim: Sim, owner: Civ, kind: string, x: number, z = 0) => sim.addUnit(owner, kind, at(x), at(z))!;
const run = (sim: Sim, ticks: number): SimEvent[] => { const all: SimEvent[] = []; for (let i = 0; i < ticks; i++) { sim.tick(); all.push(...sim.takeEvents()); } return all; };

test('only the Scots choose between two heroes, and these are not the same', () => {
  expect(ALL_CIVS.filter((civ) => 'wallace' in TRAINING[civ])).toEqual(['scots']);
  expect(isHero('wallace') && isSoldier('scots', 'wallace')).toBe(true);
  expect(specialOf('scots', 'wallace')).toBe('charge');
  expect(specialOf('scots', 'hero')).toBe('schiltron');
  expect(helpsOf('scots', 'wallace')).not.toEqual(helpsOf('scots', 'hero'));
  expect(FIGHTERS.scots.wallace!.attack).toBeGreaterThan(FIGHTERS.scots.hero!.attack);
});

test('whoever comes first keeps the other one away', () => {
  for (const [first, second] of [['hero', 'wallace'], ['wallace', 'hero']] as const) {
    const sim = new Sim(land());
    const centre = sim.addBuilding('scots', 'town_center', 0, 0, 0)!;
    centre.done = true;
    Object.assign(sim.stock.scots, { food: 5000, gold: 5000 });
    for (const kind of [first, second]) sim.issue({ type: 'train', owner: 'scots', building: centre.id, kind, count: 1 });
    run(sim, 1);
    expect(centre.queue).toEqual([first]);
  }
});

test('he stays himself when a new age begins', () => {
  const sim = new Sim(land());
  const centre = sim.addBuilding('scots', 'town_center', 0, 0, 0)!;
  centre.done = true;
  const wallace = add(sim, 'scots', 'wallace', 5);
  centre.queue.push('gunpowder');
  for (let i = 0; i < 5000 && sim.age.scots < 2; i++) run(sim, 1);
  expect([sim.age.scots, wallace.kind]).toEqual([2, 'wallace']);
});

test('„Freiheit!“: everybody around him storms ahead, nobody further away', () => {
  const sim = new Sim(land());
  const wallace = add(sim, 'scots', 'wallace', 0);
  const near = add(sim, 'scots', 'pikeman', 2), far = add(sim, 'scots', 'pikeman', HERO_REACH + 3), citizen = add(sim, 'scots', 'citizen', 1, 1);
  sim.issue({ type: 'special', owner: 'scots', hero: wallace.id, x: 0, z: 0 });
  expect(run(sim, 1)).toContainEqual({ type: 'special', owner: 'scots', x: 0, z: 0 });
  expect([wallace, near, far, citizen].map((u) => sim.gallops(u))).toEqual([true, true, false, false]);
  run(sim, GALLOP.ticks);
  expect(sim.gallops(near)).toBe(false);
});

test('when he falls, it is told who it was, and both heroes are mourned', () => {
  const sim = new Sim(land());
  const wallace = add(sim, 'scots', 'wallace', 0);
  sim.issue({ type: 'kill', owner: 'scots', units: [wallace.id] });
  expect(run(sim, 1)).toContainEqual({ type: 'fallen', owner: 'scots', kind: 'wallace' });
  expect(sim.heroMissing('scots')).toBe('mourning');
});

test('he has a cry of his own', () => {
  expect(marks.scots.soldier.cry).toHaveLength(1);
});

test('the picture of a side shows whoever leads it now', () => {
  const sim = new Sim(land());
  expect(sim.leader('scots')).toBe('hero');
  add(sim, 'scots', 'wallace', 0);
  expect(sim.leader('scots')).toBe('wallace');
});

test('the computer takes Bruce for many spears and Wallace otherwise', () => {
  expect(leaderFor('scots', 1, 8, 12)).toBe('hero');
  expect(leaderFor('scots', 1, 2, 12)).toBe('wallace');
  expect(leaderFor('england', 1, 0, 12)).toBe('hero');
  expect(leaderFor('england', 3, 0, 12)).toBe('marshal');
});
