import { expect, test } from 'vitest';
import { Opponent } from './opponent';
import { FIGHTERS, LAST_AGE, PERIODS, SCALE, SCHILTRON, SPECIAL, TRAINING, periodOf, type Civ } from './rules';
import { damageOf, Sim, type SavedSim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(24), circles: [], deposits: [], boxes: [] };
const add = (sim: Sim, owner: Civ, kind: string, x: number, z = 0) => sim.addUnit(owner, kind, at(x), at(z))!;
const run = (sim: Sim, ticks: number) => { for (let i = 0; i < ticks; i++) sim.tick(); };
const call = (sim: Sim, hero: { id: number; x: number; z: number }) => sim.issue({ type: 'special', owner: 'scots', hero: hero.id, x: hero.x, z: hero.z });

test('the Scots belong to the late Middle Ages, with spears without gold and guns in the second age', () => {
  expect(periodOf('scots')).toBe(periodOf('england'));
  expect(PERIODS.late.civs).toContain('scots');
  expect(LAST_AGE.scots).toBe(2);
  expect(TRAINING.scots.pikeman!.cost.gold).toBeUndefined();
  expect(TRAINING.scots.cannon!.age).toBe(2);
  // light riders: no match for the knights of England
  expect(FIGHTERS.scots.cavalry!.health).toBeLessThan(FIGHTERS.france.cavalry!.health);
});

/** One blow of a rider against a spearman next to Bruce. */
function charge(special: boolean, kind = 'cavalry') {
  const sim = new Sim(empty);
  const hero = add(sim, 'scots', 'hero', -4);
  const spear = add(sim, 'scots', 'pikeman', 0);
  const foe = add(sim, 'england', kind, kind === 'archer' ? 4 : 0.7);
  sim.issue({ type: 'stance', owner: 'scots', units: [hero.id, spear.id], hold: true });
  if (special) call(sim, hero);
  sim.issue({ type: 'attack', owner: 'england', units: [foe.id], target: spear.id });
  const [full, whole] = [spear.health, foe.health];
  while (spear.health === full) sim.tick();
  return { taken: full - spear.health, back: whole - foe.health };
}

test('in the schiltron blows do less, and whoever strikes hurts himself on the spears', () => {
  const [open, closed] = [charge(false), charge(true)];
  expect(closed.taken).toBe(Math.floor((open.taken * SCHILTRON.taken) / 100));
  expect(closed.back).toBeGreaterThan(open.back);
});

test('against arrows it does not help, as at Falkirk', () => {
  expect(charge(true, 'archer')).toEqual(charge(false, 'archer'));
});

test('only spearmen near Bruce close up, and not for ever', () => {
  const sim = new Sim(empty);
  const hero = add(sim, 'scots', 'hero', 0);
  const near = add(sim, 'scots', 'pikeman', 1);
  const far = add(sim, 'scots', 'pikeman', 15);
  const archer = add(sim, 'scots', 'archer', -1);
  call(sim, hero);
  run(sim, 1);
  expect([near, far, archer].map((u) => sim.isBraced(u))).toEqual([true, false, false]);
  const again = Sim.restore(empty, JSON.parse(JSON.stringify(sim.save())) as SavedSim);
  expect(again.checksum()).toBe(sim.checksum());
  run(sim, SCHILTRON.ticks);
  expect(sim.isBraced(near)).toBe(false);
});

test('the computer closes the schiltron when enemies come near its spearmen', () => {
  const sim = new Sim(empty);
  sim.addBuilding('scots', 'town_center', at(-14), at(-14), 0);
  const hero = add(sim, 'scots', 'hero', 0);
  const spears = [1, 2, 3, 4, 5].map((n) => add(sim, 'scots', 'pikeman', 0.5 * n, 1));
  for (let n = 0; n < 5; n++) add(sim, 'england', 'cavalry', 3 + n * 0.5, 0);
  const player = new Opponent('scots', 'normal');
  let braced = false;
  for (let i = 0; i < 80 && !braced; i++) { player.think(sim); sim.tick(); braced = spears.some((u) => sim.isBraced(u)); }
  expect(SPECIAL.scots).toBe('schiltron');
  expect(braced).toBe(true);
  expect(hero.rested).toBeGreaterThan(0);
});

test('games saved before there were Scots go on', () => {
  const sim = new Sim(empty);
  add(sim, 'england', 'citizen', 0);
  run(sim, 5);
  const old = JSON.parse(JSON.stringify(sim.save()), (_, value: unknown) => {
    if (value && typeof value === 'object' && !Array.isArray(value)) delete (value as Record<string, unknown>).scots;
    return value;
  }) as SavedSim;
  const again = Sim.restore(empty, old);
  run(again, 20);
  expect(again.population('scots').now).toBe(0);
  expect(again.stock.scots.food).toBeGreaterThanOrEqual(0);
});

test('spears still do the most to riders', () => {
  const [spear, rider, foot] = [FIGHTERS.scots.pikeman!, FIGHTERS.england.cavalry!, FIGHTERS.england.infantry!];
  expect(damageOf(spear, rider)).toBeGreaterThan(damageOf(spear, foot));
});
