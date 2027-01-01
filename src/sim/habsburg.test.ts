import { expect, test } from 'vitest';
import { BANNER, FIGHTERS, MOUNTED, PERIODS, SCALE, TRAINING, periodOf, type Civ } from './rules';
import { damageOf, Sim, type SavedSim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(24), circles: [], deposits: [], boxes: [] };
const add = (sim: Sim, owner: Civ, kind: string, x: number, z = 0) => sim.addUnit(owner, kind, at(x), at(z))!;
const run = (sim: Sim, ticks: number) => { for (let i = 0; i < ticks; i++) sim.tick(); };

test('Habsburg belongs to the time of the Swiss and has knights on horses and on foot', () => {
  expect(periodOf('habsburg')).toBe(periodOf('swiss'));
  expect(PERIODS.late.civs).toContain('habsburg');
  expect(TRAINING.habsburg.cavalry!.building).toBe('stable');
  expect(TRAINING.habsburg.footknight!.building).toBe('barracks');
  expect(FIGHTERS.habsburg.footknight!.mounted).toBeUndefined();
});

test('Leopold calls his knights off their horses: those near him go on on foot, as badly hurt as before', () => {
  const sim = new Sim(empty);
  const hero = add(sim, 'habsburg', 'hero', 0);
  const near = add(sim, 'habsburg', 'cavalry', 1);
  const far = add(sim, 'habsburg', 'cavalry', 15);
  const archer = add(sim, 'habsburg', 'archer', -1);
  near.health = FIGHTERS.habsburg.cavalry!.health / 2;
  sim.issue({ type: 'special', owner: 'habsburg', hero: hero.id, x: hero.x, z: hero.z });
  run(sim, 1);
  expect([near.kind, far.kind, archer.kind]).toEqual(['footknight', 'cavalry', 'archer']);
  expect(near.health).toBe(FIGHTERS.habsburg.footknight!.health / 2);
  expect(sim.units.get(near.id)).toBe(near);
  // for a moment they are covered as well, so the call is worth something without riders too
  expect(archer.shield).toBe(near.shield);
  expect(near.shield).toBeGreaterThanOrEqual(BANNER.ticks);
});

test('against pikes a knight is better off on foot', () => {
  const share = (kind: string) => damageOf(FIGHTERS.swiss.pikeman!, FIGHTERS.habsburg[kind]!) / FIGHTERS.habsburg[kind]!.health;
  expect(share('footknight')).toBeLessThan((share('cavalry') * MOUNTED) / 100 / 2);
});

test('games saved before there was Habsburg go on', () => {
  const sim = new Sim(empty);
  add(sim, 'england', 'citizen', 0);
  run(sim, 5);
  const old = JSON.parse(JSON.stringify(sim.save()), (_, value: unknown) => {
    if (value && typeof value === 'object' && !Array.isArray(value)) for (const name of ['habsburg']) delete (value as Record<string, unknown>)[name];
    return value;
  }) as SavedSim;
  const again = Sim.restore(empty, old);
  run(again, 20);
  expect(again.stock.england).toEqual(sim.stock.england);
  expect(again.population('habsburg').now).toBe(0);
  expect(again.stock.habsburg.food).toBeGreaterThanOrEqual(0);
});
