import { beforeEach, expect, test } from 'vitest';
import { BUILDINGS, SCALE } from './sim/rules';
import { Sim } from './sim/sim';
import { readCommand } from './net/commands';
import { Workshop, type Deed } from './workshop';

const at = (n: number) => Math.round(n * SCALE);
const terrain = () => ({ halfSize: at(24), circles: [], boxes: [], deposits: [{ key: 'oak:0', resource: 'wood' as const, source: 'wood' as const, x: at(-9), z: 0, r: at(0.3), amount: 100 }] });
let sim: Sim;
let gone: number[];
let shop: Workshop;
beforeEach(() => {
  sim = new Sim(terrain());
  sim.gifts = true;
  gone = [];
  shop = new Workshop(sim, 'england', (id) => gone.push(id));
});

test('puts and takes away everything there is', () => {
  const kinds: Deed[] = [
    { do: 'build', building: 'house', cells: [[0, 0]], turns: 0 }, { do: 'build', building: 'wall', cells: [[at(6), 0], [at(7), 0]], turns: 0 }, { do: 'castle', x: at(-8), z: at(10) },
    { do: 'people', kind: 'citizen', spots: [[at(3), at(3)], [at(4), at(3)]] }, { do: 'plant', name: 'oak', x: at(12), z: at(12) }, { do: 'plant', name: 'cow', x: at(14), z: at(-4) }, { do: 'adorn', name: 'well', x: at(-4), z: at(-6), turns: 1 },
  ];
  for (const deed of kinds) {
    const before = sim.things().length;
    expect(shop.can(deed), JSON.stringify(deed)).toBe(true);
    shop.do({ ...deed, fresh: true }, 0);
    expect(sim.things().length, JSON.stringify(deed)).toBeGreaterThan(before);
  }
  const all = sim.things().map((t) => t.it.id);
  shop.do({ do: 'remove', ids: all, fresh: true }, 0);
  expect(sim.things()).toEqual([]);
  expect(gone).toEqual(expect.arrayContaining(all));
});

test('what does not fit is not put there, also when it was free a moment ago', () => {
  const house: Deed = { do: 'build', building: 'house', cells: [[0, 0]], turns: 0 };
  shop.do(house, 0);
  expect(shop.can(house)).toBe(false);
  shop.do(house, 1);
  expect(sim.buildings.size).toBe(1);
  expect(shop.can({ do: 'people', kind: 'dragon', spots: [[0, 0]] })).toBe(false);
  expect(shop.can({ do: 'plant', name: 'cow', x: 0, z: 0 })).toBe(false);
});

test('each of two takes back only what they did', () => {
  shop.do({ do: 'plant', name: 'oak', x: at(3), z: at(3), fresh: true }, 0);
  shop.do({ do: 'plant', name: 'oak', x: at(6), z: at(3), fresh: true }, 1);
  shop.do({ do: 'undo' }, 0);
  expect([...sim.deposits.values()].map((d) => d.x)).toEqual([at(-9), at(6)]);
  expect(shop.history(0).canUndo).toBe(false);
  expect(shop.history(1).canUndo).toBe(true);
  shop.do({ do: 'redo' }, 0);
  expect(sim.deposits.size).toBe(3);
});

test('taking back does not bring anything into what the other one has built there since', () => {
  shop.do({ do: 'plant', name: 'oak', x: at(3), z: at(3), fresh: true }, 0);
  const oak = [...sim.deposits.values()].at(-1)!.id;
  shop.do({ do: 'remove', ids: [oak], fresh: true }, 0);
  shop.do({ do: 'build', building: 'house', cells: [[at(3), at(3)]], turns: 0, fresh: true }, 1);
  shop.do({ do: 'undo' }, 0);
  expect(sim.deposits.has(oak)).toBe(false);
  expect(sim.buildings.size).toBe(1);
});

test('two browsers end up with the same village', () => {
  const other = new Sim(terrain());
  other.gifts = true;
  const theirs = new Workshop(other, 'england', () => undefined);
  const deeds: [Deed, 0 | 1][] = [[{ do: 'build', building: 'farm', cells: [[at(4), at(4)]], turns: 0, fresh: true }, 0], [{ do: 'plant', name: 'deer', x: at(12), z: at(9) }, 1], [{ do: 'undo' }, 0], [{ do: 'people', kind: 'citizen', spots: [[0, at(2)]] }, 1], [{ do: 'redo' }, 0], [{ do: 'undo' }, 1]];
  for (const [deed, by] of deeds) {
    shop.do(deed, by);
    theirs.do(JSON.parse(JSON.stringify(deed)), by);
    for (const s of [sim, other]) for (let i = 0; i < 30; i++) s.tick();
  }
  expect(other.checksum()).toBe(sim.checksum());
});

test('travels as an order, and odd ones do not get through', () => {
  const order = (deed: unknown) => readCommand({ type: 'deed', owner: 'england', by: 1, deed }, 'england', 1);
  expect(order({ do: 'plant', name: 'oak_1', x: 5, z: 6, fresh: true })).toEqual({ type: 'deed', owner: 'england', by: 1, deed: { do: 'plant', name: 'oak_1', x: 5, z: 6, fresh: true } });
  for (const odd of [null, {}, { do: 'constructor' }, { do: 'plant', name: '__proto__', x: 0, z: 0 }, { do: 'plant', name: 'x', x: 0.5, z: 0 }, { do: 'build', building: 'nope', cells: [], turns: 0 }, { do: 'remove', ids: ['1'] }]) expect(order(odd), JSON.stringify(odd)).toBeNull();
  // only in the name of the one who sent it, and only where it is allowed
  expect(readCommand({ type: 'deed', owner: 'england', by: 0, deed: { do: 'undo' } }, 'england', 1)).toBeNull();
  expect(readCommand({ type: 'deed', owner: 'england', by: 1, deed: { do: 'undo' } }, 'england')).toBeNull();
});

test('goes through the ages in a circle', () => {
  const seen = [1, 2, 3, 4].map(() => { shop.do({ do: 'age' }, 1); return sim.age.england; });
  expect(seen).toEqual([2, 3, 4, 1]);
});

test('names that only look like a thing are refused by the workshop as well', () => {
  for (const name of ['nothing_here', 'house', 'toString']) {
    expect(shop.can({ do: 'adorn', name, x: 0, z: 0, turns: 0 }), name).toBe(false);
    shop.do({ do: 'adorn', name, x: 0, z: 0, turns: 0 }, 0);
  }
  expect(sim.ornaments.size).toBe(0);
  expect(Object.keys(BUILDINGS.england)).toContain('house');
});
