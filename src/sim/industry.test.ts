import { expect, test } from 'vitest';
import { ALL_CIVS, FIGHTERS, LAST_AGE, RESEARCH, SCALE, SPEEDS, TRAINING, type Civ } from './rules';
import { Opponent } from './opponent';
import { Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(24), circles: [], boxes: [], deposits: [] };
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };
const LATE: Civ[] = ['england', 'france', 'habsburg', 'sweden', 'swiss'];
const NEW = ['fusilier', 'maxim', 'quickgun', 'armoured_car', 'howitzer', 'cruiser'];

test('the age of industry belongs to those who had a revolution', () => {
  expect(ALL_CIVS.filter((civ) => LAST_AGE[civ] === 4).sort()).toEqual([...LATE].sort());
  for (const civ of LATE) for (const kind of NEW) {
    expect(TRAINING[civ][kind]?.age, `${civ} ${kind}`).toBe(4);
    expect(SPEEDS[civ][kind]).toBeGreaterThan(0);
    expect(FIGHTERS[civ][kind]).toBeDefined();
  }
});

test('it comes after the revolution and needs a factory', () => {
  const sim = new Sim(empty);
  const centre = sim.addBuilding('england', 'town_center', 0, 0, 0);
  sim.age.england = 3;
  const learn = () => { sim.stock.england = { food: 9000, wood: 9000, gold: 9000, stone: 9000 }; sim.issue({ type: 'train', owner: 'england', building: centre.id, kind: 'industry', count: 1 }); run(sim, RESEARCH.industry!.seconds + 1); };
  learn();
  expect(sim.takeEvents()).toContainEqual({ type: 'refused', owner: 'england', reason: 'factory' });
  sim.addBuilding('england', 'factory', at(8), 0, 0);
  learn();
  expect(sim.age.england).toBe(4);
  expect(sim.knows('england', TRAINING.england.fusilier!)).toBe(true);
  expect(sim.knows('england', TRAINING.england.line!)).toBe(true);
});

/** Who is left when both sides cost about the same. */
const fight = (one: [string, number], other: [string, number], apart = 9) => {
  const sim = new Sim({ ...empty });
  for (const [civ, [kind, many], x] of [['england', one, -apart / 2], ['france', other, apart / 2]] as const) for (let i = 0; i < many; i++) sim.addUnit(civ, kind, at(x), at((i - many / 2) * 0.5));
  for (const civ of ['england', 'france'] as const) sim.issue({ type: 'move', owner: civ, units: [...sim.units.values()].filter((u) => u.owner === civ).map((u) => u.id), targets: Array.from({ length: 30 }, () => [0, 0]), fight: true } as never);
  run(sim, 60);
  const left = (civ: Civ) => [...sim.units.values()].filter((u) => u.owner === civ).length;
  return left('england') - left('france');
};

test('repeating rifles beat muskets', () => expect(fight(['fusilier', 8], ['line', 10])).toBeGreaterThan(0));
test('a machine gun stops a charge, a quick-firing gun stops the machine gun', () => {
  expect(fight(['maxim', 2], ['hussar', 4])).toBeGreaterThan(0);
  expect(fight(['quickgun', 2], ['maxim', 2], 12)).toBeGreaterThan(0);
});

test('an armoured car drives rifles and machine guns away, and guns stop it', () => {
  expect(fight(['armoured_car', 2], ['fusilier', 7])).toBeGreaterThan(0);
  expect(fight(['armoured_car', 2], ['maxim', 3])).toBeGreaterThan(0);
  expect(fight(['quickgun', 2], ['armoured_car', 2], 12)).toBeGreaterThan(0);
  expect(SPEEDS.england.armoured_car).toBeGreaterThan(SPEEDS.england.hussar!);
});

test('who starts in the age of industry has it, and a battle of 1813 does not get there', () => {
  expect(new Sim({ ...empty, from: 4 }).age).toMatchObject({ england: 4, swiss: 4, scots: 2, vikings: 1 });
  expect(new Sim({ ...empty, from: 3, until: 3 }).lastAge('france')).toBe(3);
});

test('the computer gets there as well, and trains what is new', { timeout: 600_000 }, () => {
  const sim = new Sim({ ...empty, from: 3 });
  sim.addBuilding('england', 'town_center', at(-14), 0, 0);
  for (const [type, z] of [['barracks', 6], ['siege_workshop', -6], ['factory', 11]] as const) sim.addBuilding('england', type, at(-14), at(z), 0);
  for (let i = 0; i < 26; i++) sim.addUnit('england', 'citizen', at(-10), at(i * 0.4 - 5));
  for (let i = 0; i < 14; i++) sim.addUnit('england', 'line', at(-8), at(i * 0.5 - 3));
  const player = new Opponent('england', 'normal');
  const seen = new Set<string>();
  sim.time = 18000;
  for (let i = 0; i < 4000 && seen.size < 1; i++) {
    sim.stock.england = { food: 4000, wood: 4000, gold: 4000, stone: 1000 };
    player.think(sim);
    sim.tick();
    for (const u of sim.units.values()) if (NEW.includes(u.kind)) seen.add(u.kind);
  }
  expect(sim.age.england).toBe(4);
  expect(seen.size).toBeGreaterThan(0);
});
