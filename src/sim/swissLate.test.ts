import { expect, test } from 'vitest';
import { BUILDINGS, FIGHTERS, HELD, LAST_AGE, SCALE, SPEEDS, SURVEY, TRAINING, USELESS, helpsOf, heroKind, leaderFor, specialOf, type Age } from './rules';
import { Opponent } from './opponent';
import { Sim, type SimUnit, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const land = (from?: Age): Terrain => ({ halfSize: at(30), circles: [], deposits: [], boxes: [], ...(from && { from }) });
const add = (sim: Sim, owner: 'swiss' | 'france' | 'england', kind: string, x: number, z = 0): SimUnit => sim.addUnit(owner, kind, at(x), at(z))!;
const run = (sim: Sim, ticks: number) => { for (let i = 0; i < ticks; i++) sim.tick(); return sim.takeEvents(); };
const deed = (sim: Sim, hero: SimUnit, x = 0, z = 0) => sim.issue({ type: 'special', owner: 'swiss', hero: hero.id, x: at(x), z: at(z) });

test('the Swiss get to 1914, still without riders', () => {
  expect(LAST_AGE.swiss).toBe(4);
  for (const [kind, age] of [['line', 3], ['rifleman', 3], ['grenadier', 3], ['fieldgun', 3], ['fusilier', 4], ['cyclist', 4], ['airship', 4]] as const) expect(TRAINING.swiss[kind]?.age, kind).toBe(age);
  for (const kind of Object.keys(TRAINING.swiss)) {
    expect(USELESS.swiss, kind).not.toContain(TRAINING.swiss[kind]!.building);
    expect(SPEEDS.swiss[kind], kind).toBeGreaterThan(0);
    expect(FIGHTERS.swiss[kind], kind).toBeDefined();
  }
  expect(TRAINING.swiss.hussar).toBeUndefined();
  expect(BUILDINGS.swiss.factory.age).toBe(BUILDINGS.france.factory.age);
});

test('Dufour and Guisan take over, also from whoever was chosen before', () => {
  expect([heroKind('swiss', 2), heroKind('swiss', 3), heroKind('swiss', 4)]).toEqual(['hero', 'marshal', 'general']);
  expect([specialOf('swiss', 'marshal'), specialOf('swiss', 'general')]).toEqual(['survey', 'hold']);
  expect(helpsOf('swiss', 'general')).toContain('walls');
  expect([leaderFor('swiss', 3, 0, 12), leaderFor('swiss', 4, 0, 12)]).toEqual(['marshal', 'general']);
  const sim = new Sim(land(2));
  const centre = sim.addBuilding('swiss', 'town_center', 0, 0, 0)!;
  centre.done = true;
  const tell = add(sim, 'swiss', 'tell', 5);
  centre.queue.push('revolution', 'bubenberg');
  for (let i = 0; i < 5000 && sim.age.swiss < 3; i++) sim.tick();
  expect([tell.kind, centre.queue[0]]).toEqual(['marshal', 'marshal']);
  sim.takeEvents();
  sim.issue({ type: 'train', owner: 'swiss', building: centre.id, kind: 'tell', count: 1 });
  sim.tick();
  expect(centre.queue).not.toContain('tell');
});

test('whoever has a map of the place sees it and hits harder there', () => {
  const lost = (mapped: boolean, where = 0) => {
    const sim = new Sim(land(3));
    const dufour = add(sim, 'swiss', 'marshal', -SURVEY.range + 2);
    const [foe, gun] = [add(sim, 'france', 'infantry', 0), add(sim, 'swiss', 'line', -4)];
    foe.hold = dufour.hold = gun.hold = true;
    foe.waits = true;
    const before = foe.health;
    if (mapped) deed(sim, dufour, where);
    run(sim, 2);
    for (let i = 0; i < 100 && foe.health === before; i++) sim.tick();
    return before - foe.health;
  };
  expect(lost(false)).toBeGreaterThan(0);
  expect(lost(true)).toBe(Math.floor((lost(false) * SURVEY.damage) / 100));
  const sim = new Sim(land(3));
  const dufour = add(sim, 'swiss', 'marshal', 0);
  run(sim, 10);
  expect(sim.sight.swiss.sees(at(18), 0)).toBe(false);
  deed(sim, dufour, 18);
  run(sim, 10);
  expect([sim.sight.swiss.sees(at(18), 0), sim.sight.france.sees(at(18), 0)]).toEqual([true, false]);
  expect(Sim.restore(land(3), JSON.parse(JSON.stringify(sim.save()))).surveys).toEqual(sim.surveys);
  run(sim, SURVEY.ticks + 10);
  expect([sim.sight.swiss.sees(at(18), 0), sim.surveys.length]).toEqual([false, 0]);
  const other = new Sim(land(3));
  deed(other, add(other, 'swiss', 'marshal', -20), -20 + SURVEY.range + 1);
  expect(run(other, 1)).toContainEqual({ type: 'refused', owner: 'swiss', reason: 'far' });
});

test('with Guisan walls and towers stand firm', () => {
  const sim = new Sim(land(4));
  const tower = sim.addBuilding('swiss', 'tower', 0, 0, 0)!;
  tower.done = true;
  tower.damage = HELD.mends + 100;
  deed(sim, add(sim, 'swiss', 'general', -2));
  run(sim, 1);
  expect(tower.damage).toBe(100);
});

test.each([3, 4] as const)('the computer calls Dufour and uses his map, or gets to the age of industry, up to age %s', { timeout: 600_000 }, (until) => {
  const sim = new Sim({ ...land(3), until });
  sim.addBuilding('swiss', 'town_center', at(-14), 0, 0);
  for (const [type, z] of [['barracks', 6], ['siege_workshop', -6], ['factory', 11]] as const) sim.addBuilding('swiss', type, at(-14), at(z), 0);
  for (let i = 0; i < 26; i++) add(sim, 'swiss', 'citizen', -10, i * 0.4 - 5);
  for (let i = 0; i < 14; i++) add(sim, 'swiss', 'line', -8, i * 0.5 - 3);
  const player = new Opponent('swiss', 'normal');
  sim.time = 18000;
  let [called, mapped] = [false, false];
  for (let i = 0; i < 4000 && !(until === 3 ? called && mapped : sim.age.swiss === 4); i++) {
    sim.stock.swiss = { food: 4000, wood: 4000, gold: 4000, stone: 1000 };
    if (i % 300 === 0) for (let k = 0; k < 6; k++) add(sim, 'france', 'infantry', -4, k * 0.5);
    player.think(sim);
    sim.tick();
    called ||= [...sim.units.values()].some((u) => u.owner === 'swiss' && u.kind === 'marshal');
    mapped ||= sim.surveys.length > 0;
  }
  if (until === 3) expect([called, mapped]).toEqual([true, true]);
  else expect(sim.age.swiss).toBe(4);
});
