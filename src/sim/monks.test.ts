import { expect, test } from 'vitest';
import { BREWERY, isPeaceful, MONK, POPULATION_MAX, SCALE, SCHOOL, TICKS_PER_SECOND, TRAINING, type Civ } from './rules';
import { Sim } from './sim';

const field = () => new Sim({ halfSize: 24 * SCALE, circles: [], boxes: [], deposits: [] });
const add = (sim: Sim, owner: Civ, kind: string, x: number, z = 0) => sim.addUnit(owner, kind, x * SCALE, z * SCALE);
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * TICKS_PER_SECOND; i++) sim.tick(); };
const roomy = (sim: Sim) => { sim.issue({ type: 'limit', on: false }); sim.tick(); };

test('most people have monks; Vikings have none, and Picts and Irish have their druids', () => {
  const without = Object.keys(TRAINING).filter((civ) => !('monk' in TRAINING[civ as Civ])).sort();
  expect(without).toEqual(['irish', 'picts', 'vikings']);
  expect(isPeaceful('monk')).toBe(true);
  expect(TRAINING.saxons.monk!.building).toBe('town_center'); // no church there
});

test('a monk looks after the wounded, but not in the middle of a fight', () => {
  const sim = field();
  add(sim, 'england', 'monk', 0);
  const [near, far] = [add(sim, 'england', 'infantry', 1.5), add(sim, 'england', 'infantry', 8)];
  near.health = far.health = 100;
  near.sore = 0;
  run(sim, 4);
  expect(near.health).toBe(100);
  run(sim, 11);
  expect(near.health).toBeGreaterThan(100 + 8 * MONK.life);
  expect(far.health).toBe(100);
});

test('monks at the church copy books, so that research takes less time; more than three do not help', () => {
  const needs = (monks: number, idle = true) => {
    const sim = field();
    sim.addBuilding('england', 'temple', 0, 0, 0);
    const centre = sim.addBuilding('england', 'barracks', 14 * SCALE, 0, 0);
    for (let i = 0; i < monks; i++) add(sim, 'england', 'monk', -1.5 + i * 0.7, idle ? 2.2 : 9);
    Object.assign(sim.stock.england, { food: 5000, wood: 5000, gold: 5000, stone: 5000 });
    sim.issue({ type: 'train', owner: 'england', building: centre.id, kind: 'blades', count: 1 });
    for (let i = 1; i < 4000; i++) { sim.tick(); if (sim.techs.england.includes('blades')) return i; }
    return Infinity;
  };
  const usual = needs(0);
  expect(usual).toBeLessThan(Infinity);
  expect(needs(2) / usual).toBeCloseTo(1 - (2 * MONK.copies.each) / 100, 1);
  expect(needs(5)).toBe(needs(3));
  expect(needs(3, false)).toBe(usual);
  expect(100 - SCHOOL.study - 50 - MONK.copies.each * MONK.copies.most).toBeGreaterThan(0);
});

test('with a monk at the brewery the next round is ready sooner', () => {
  const wait = (monk: boolean) => {
    const sim = field();
    const house = sim.addBuilding('england', 'brewery', 0, 0, 0);
    add(sim, 'england', 'infantry', 3);
    if (monk) add(sim, 'england', 'monk', -3);
    sim.stock.england.food = 1000;
    sim.issue({ type: 'serve', owner: 'england', building: house.id });
    run(sim, 1);
    return sim.brewsFor(house);
  };
  expect(wait(false)).toBeGreaterThan(BREWERY.wait - 3);
  expect(wait(true)).toBeLessThan((BREWERY.wait * (100 - MONK.brews)) / 100 + 1);
});

test('he walks up to an enemy and wins him over; then he has to rest', () => {
  const sim = field();
  roomy(sim);
  const [monk, man, next] = [add(sim, 'france', 'monk', -8), add(sim, 'england', 'citizen', 0), add(sim, 'england', 'citizen', 1)];
  man.health = 200;
  sim.issue({ type: 'convert', owner: 'france', units: [monk.id], target: man.id });
  run(sim, 40);
  expect(man).toMatchObject({ owner: 'france', kind: 'citizen' });
  expect(man.health).toBeLessThanOrEqual(200);
  expect(sim.units.get(man.id)).toBe(man);
  expect(sim.preachesIn(monk)).toBeGreaterThan(0);
  sim.issue({ type: 'convert', owner: 'france', units: [monk.id], target: next.id });
  run(sim, 5);
  expect(next.owner).toBe('england');
});

test('whoever is not known on the other side fights there with the weapons of the new friends', () => {
  const sim = field();
  roomy(sim);
  const [monk, wagon, archer] = [add(sim, 'england', 'monk', 0), add(sim, 'hussites', 'pikeman', 2), add(sim, 'hussites', 'gunner', -2)];
  // neither hits back in this test
  wagon.open = archer.open = Infinity;
  for (const man of [wagon, archer]) {
    monk.rested = 0;
    monk.health = 100_000;
    sim.issue({ type: 'convert', owner: 'england', units: [monk.id], target: man.id });
    run(sim, MONK.preach.seconds + 2);
    expect(man.owner).toBe('england');
    expect(TRAINING.england[man.kind]).toBeDefined();
    expect(man.health).toBeLessThanOrEqual(sim.fighter('england', man.kind).health);
  }
});

test('one soldier alone does not get rid of a monk, three of them do', () => {
  const fight = (men: number) => {
    const sim = field();
    roomy(sim);
    const monk = add(sim, 'france', 'monk', 0);
    const all = Array.from({ length: men }, (_, i) => add(sim, 'england', 'infantry', 2, i));
    sim.issue({ type: 'convert', owner: 'france', units: [monk.id], target: all[0]!.id });
    run(sim, 40);
    return { alive: sim.units.has(monk.id), won: all.filter((u) => u.owner === 'france').length };
  };
  expect(fight(1)).toEqual({ alive: true, won: 1 });
  expect(fight(3)).toEqual({ alive: false, won: 0 });
});

test('a hit interrupts the sermon, and heroes, engines and monks do not listen', () => {
  const sim = field();
  roomy(sim);
  const [monk, man, hero, ram, brother] = [add(sim, 'france', 'monk', 0), add(sim, 'england', 'citizen', 2), add(sim, 'england', 'hero', 14), add(sim, 'england', 'ram', 18), add(sim, 'england', 'monk', -14)];
  for (const who of [hero, ram, brother]) expect(sim.canPreach(monk, who)).toBe(false);
  expect(sim.canPreach(monk, man)).toBe(true);
  sim.issue({ type: 'convert', owner: 'france', units: [monk.id], target: man.id });
  for (let i = 0; i < 300; i++) { monk.sore = sim.time; run(sim, 0.1); }
  expect(man.owner).toBe('england');
  run(sim, MONK.preach.seconds + 2);
  expect(man.owner).toBe('france');
});

test('without a free place in the village nobody changes sides', () => {
  const sim = field();
  const [monk, man] = [add(sim, 'france', 'monk', 0), add(sim, 'england', 'citizen', 2)];
  for (let i = 0; i < POPULATION_MAX; i++) add(sim, 'france', 'citizen', -20 + (i % 20), 10 + Math.floor(i / 20));
  sim.issue({ type: 'convert', owner: 'france', units: [monk.id], target: man.id });
  run(sim, 25);
  expect(man.owner).toBe('england');
});
