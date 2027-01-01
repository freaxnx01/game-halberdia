import { describe, expect, test } from 'vitest';
import { buildingsOf } from '../guide';
import { ALL_CIVS, BUILDINGS, USELESS, type BuildingType, type Civ } from '../sim/rules';
import { readCommand } from './commands';

const place = (owner: Civ, building: BuildingType) => readCommand({ type: 'place', owner, building, x: 0, z: 0, turns: 0, units: [1], queue: false }, owner);

describe('what the other side may build', () => {
  test('only what its own buttons offer', () => {
    for (const civ of ALL_CIVS) for (const type of Object.keys(BUILDINGS[civ]) as BuildingType[]) expect(place(civ, type) !== null, `${civ} ${type}`).toBe(buildingsOf(civ).includes(type));
    expect(ALL_CIVS.every((civ) => USELESS[civ].every((type) => place(civ, type) === null))).toBe(true);
    expect([place('vikings', 'towngate'), place('england', 'keep')].map((c) => c !== null)).toEqual([false, true]);
  });

  test('walls and the creative mode are no way around it', () => {
    const wall = (owner: Civ, piece?: string) => readCommand({ type: 'wall', owner, units: [1], cells: [[0, 0]], queue: false, ...(piece && { piece }) }, owner);
    expect([wall('vikings', 'palisade'), wall('vikings'), wall('england', 'palisade')].map((c) => c !== null)).toEqual([false, true, true]);
    const deed = (building: string) => readCommand({ type: 'deed', owner: 'vikings', by: 1, deed: { do: 'build', building, cells: [[0, 0]], turns: 0 } }, 'vikings', 1);
    expect([deed('keep'), deed('farm')].map((c) => c !== null)).toEqual([false, true]);
  });

  test('nor is a stamp', () => {
    const stamp = (owner: Civ, pieces: unknown) => readCommand({ type: 'stamp', owner, units: [1], pieces }, owner);
    const piece = (building: string) => ({ building, x: 0, z: 0, turns: 0 });
    expect(stamp('england', [piece('wall'), piece('keep')])).toEqual({ type: 'stamp', owner: 'england', units: [1], pieces: [piece('wall'), piece('keep')] });
    expect([stamp('vikings', [piece('wall'), piece('towngate')]), stamp('england', [piece('nothing')]), stamp('england', [{ ...piece('wall'), more: 1 }]), stamp('england', [null]), stamp('england', 3)]).toEqual([null, null, null, null, null]);
  });

  test('nothing is missing from the list', () => {
    expect(Object.keys(BUILDINGS.england).filter((type) => !buildingsOf('england').includes(type as BuildingType))).toEqual([]);
  });
});
