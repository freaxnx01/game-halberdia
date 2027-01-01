import { describe, expect, test } from 'vitest';
import { SCALE } from './sim/rules';
import { posternSpot, alignToWalls, gateSpot, neighbours, wallCells, type Piece } from './walls';

const p = (x: number, z: number) => ({ x: x * SCALE, z: z * SCALE });
const wall = (x: number, z: number): Piece => ({ type: 'wall', turns: 0, ...p(x, z) });
const units = (cells: [number, number][]) => cells.map(([x, z]) => [x / SCALE, z / SCALE]);

describe('drawing walls', () => {
  test('a line follows the longer side first and turns one corner', () => {
    expect(units(wallCells(p(0, 0), p(2.4, 1)))).toEqual([[0, 0], [1, 0], [2, 0], [2, 1]]);
    expect(units(wallCells(p(0, 0), p(-0.4, -2)))).toEqual([[0, 0], [0, -1], [0, -2]]);
    expect(units(wallCells(p(1, 1), p(1, 1)))).toEqual([[1, 1]]);
  });

  test('starts in step with a wall nearby, otherwise on the grid', () => {
    expect(alignToWalls({ x: 0.3, z: 3.4 }, [wall(0.5, 2.5)])).toEqual(p(0.5, 3.5));
    expect(alignToWalls({ x: 0.3, z: 9.2 }, [wall(0.5, 2.5)])).toEqual(p(0.5, 9));
  });

  test('gates jump into the wall and turn with it', () => {
    const along = [wall(0.5, 0.5), wall(1.5, 0.5), wall(2.5, 0.5)];
    expect(gateSpot({ x: 1.8, z: 0.8 }, along, 0)).toEqual({ ...p(2, 0.5), turns: 1 });
    expect(gateSpot({ x: 9.1, z: 0.8 }, along, 0)).toEqual({ ...p(9, 1), turns: 0 });
    expect(gateSpot({ x: 0.4, z: 1.2 }, [wall(0.5, 0.5), wall(0.5, 1.5)], 1)).toEqual({ ...p(0.5, 1), turns: 0 });
  });

  test('a postern takes a straight piece, never a corner', () => {
    const corner = [wall(0.5, 0.5), wall(1.5, 0.5), wall(2.5, 0.5), wall(0.5, 1.5), wall(0.5, 2.5)];
    expect(posternSpot({ x: 1.6, z: 0.8 }, corner, 0)).toEqual({ ...p(1.5, 0.5), turns: 1 });
    expect(posternSpot({ x: 0.5, z: 0.7 }, corner, 0)).not.toMatchObject(p(0.5, 0.5));
    expect(posternSpot({ x: 0.4, z: 1.6 }, corner, 1)).toEqual({ ...p(0.5, 1.5), turns: 0 });
  });

  test('a gate tower jumps onto a gate', () => {
    const gate: Piece = { type: 'gate', turns: 1, ...p(4, 0.5) };
    const along = [wall(0.5, 0.5), wall(1.5, 0.5), wall(2.5, 0.5), gate];
    expect(gateSpot({ x: 3.6, z: 0.8 }, along, 0, 'gate')).toEqual({ ...p(4, 0.5), turns: 1 });
    expect(gateSpot({ x: 1.8, z: 0.8 }, along, 0, 'gate')).toEqual({ ...p(2, 0.5), turns: 1 });
  });

  test('pieces know what they are joined to: north, east, south, west', () => {
    const gate: Piece = { type: 'gate', turns: 0, ...p(0.5, 3) };
    const tower: Piece = { type: 'tower', turns: 0, ...p(1.5, 1.5) };
    const joined = neighbours([wall(0.5, 0.5), wall(0.5, 1.5), gate, tower]);
    expect(joined(wall(0.5, 1.5))).toEqual([true, true, true, false]);
    expect(joined(wall(0.5, 0.5))).toEqual([false, false, true, false]);
  });
});
