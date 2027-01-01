import { beforeEach, expect, test, vi } from 'vitest';

const load = async (search = '') => {
  Object.assign(globalThis, { location: { search } });
  vi.resetModules();
  const custom = await import('./custom');
  return { ...custom, rules: await import('./sim/rules'), sim: await import('./sim/sim') };
};
beforeEach(() => { Object.assign(globalThis, { location: { search: '' } }); });

const wild = { stock: { food: 1000, gold: 0 }, work: { gather: 200 }, units: { archer: { cost: 50, health: 200, attack: 300, pace: 150 }, cavalry: { off: true as const } }, buildings: { tower: { cost: 25, health: 300 }, stable: { off: true as const } }, names: { england: 'Bärenland' }, colours: { france: 7 } };

test('rules go into the address and come back the same', async () => {
  const { readCustom, writeCustom, usual, countChanges } = await load();
  const code = writeCustom(wild);
  expect(code).toMatch(/^[a-z0-9]+$/);
  expect(readCustom(code)).toEqual(wild);
  expect(writeCustom(usual())).toBe('');
  // what is as usual need not be said
  expect(writeCustom({ ...usual(), stock: { food: 400 }, work: { build: 100 }, units: { archer: { cost: 100 } } })).toBe('');
  expect(countChanges(code)).toBe(13);
});

test('what nobody can have written is refused', async () => {
  const { readCustom, writeCustom, usual } = await load();
  for (const wrong of ['x', 's', 'sf', 'sf9', 'sq1', 'tg9', 'u00x0', 'uzzc1', 'u01q1', 'b06x0', 'b00a1', 'n0', 'n010', 'n01003c', 'n0h', 'k0', 'kz1', 'u01c8']) expect(readCustom(wrong), wrong).toBeNull();
  expect(writeCustom({ ...usual(), names: { england: '<b>x</b>&' } })).toBe(writeCustom({ ...usual(), names: { england: 'bxb' } }));
});

test('the game plays by them, and only this one', async () => {
  const before = (await load()).rules;
  const usual = { archer: before.FIGHTERS.england.archer!, cost: before.TRAINING.england.archer!.cost, tower: before.healthOfType('france', 'tower'), wood: before.GATHER_MS.england.wood, infantry: before.FIGHTERS.england.infantry };
  const { writeCustom } = await load();
  const { rules, sim: { Sim }, custom } = await load(`?rules=${writeCustom(wild)}`);
  expect(custom?.names.england).toBe('Bärenland');
  expect(rules.FIGHTERS.england.archer).toMatchObject({ health: usual.archer.health * 2, attack: usual.archer.attack * 3 });
  expect(rules.TRAINING.england.archer!.cost.food ?? 0).toBe(Math.round((usual.cost.food ?? 0) / 2));
  expect(rules.healthOfType('france', 'tower')).toBe(usual.tower * 3);
  expect(rules.GATHER_MS.england.wood).toBe(Math.round(usual.wood / 2));
  expect(rules.FIGHTERS.england.infantry).toEqual(usual.infantry);
  const sim = new Sim({ halfSize: 32 * rules.SCALE, circles: [], deposits: [], boxes: [] });
  expect(sim.stock.england).toEqual({ food: 1000, wood: 300, gold: 0, stone: 200 });
  expect(sim.knows('england', rules.TRAINING.england.cavalry!)).toBe(false);
  expect(sim.knows('england', rules.BUILDINGS.england.stable)).toBe(false);
  expect(sim.knows('england', rules.TRAINING.england.archer!)).toBe(true);
  // every kind and every building has its place in the lists
  for (const civ of rules.ALL_CIVS) for (const kind of Object.keys(rules.TRAINING[civ])) expect(writeCustom({ ...wild, units: { [kind]: { cost: 50 } } }), kind).not.toContain('-');
});
