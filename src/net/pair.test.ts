import { expect, test } from 'vitest';
import { SCALE } from '../sim/rules';
import { Sim } from '../sim/sim';
import { Workshop, type Deed } from '../workshop';
import { Lockstep, type Turn } from './lockstep';

const terrain = () => ({ halfSize: 24 * SCALE, circles: [], boxes: [], deposits: [] });

test('two build the same village at the same time, and it stays the same', () => {
  const [one, two] = [new Sim(terrain()), new Sim(terrain())];
  for (const sim of [one, two]) { sim.gifts = true; sim.workshop = new Workshop(sim, 'england', () => undefined); }
  const post: Turn[][] = [[], []];
  let splits = 0;
  const ends = [one, two].map((sim, i) => new Lockstep(sim, 'england', 'england', i === 0, (turn) => post[1 - i]!.push(JSON.parse(JSON.stringify(turn))), () => splits++, true));
  const order = (by: 0 | 1, deed: Deed) => [one, two][by]!.issue({ type: 'deed', owner: 'england', by, deed });
  const go = (rounds: number) => { for (let r = 0; r < rounds; r++) [0, 1].forEach((i) => { for (const turn of post[i]!.splice(0)) ends[i]!.receive(turn); if (ends[i]!.ready) ends[i]!.step(); }); };
  // both want the same place in the same moment
  const house = { do: 'build', building: 'house', cells: [[0, 0]], turns: 0, fresh: true } as Deed;
  order(0, house);
  order(1, house);
  go(10);
  expect(one.buildings.size).toBe(1);
  order(1, { do: 'people', kind: 'citizen', spots: [[4 * SCALE, 0], [5 * SCALE, 0]], fresh: true });
  order(1, { do: 'plant', name: 'sheep', x: -5 * SCALE, z: 0 });
  order(0, { do: 'adorn', name: 'well', x: 0, z: 6 * SCALE, turns: 0, fresh: true });
  go(30);
  order(0, { do: 'undo' });
  order(1, { do: 'undo' });
  order(0, { do: 'age' });
  go(60);
  // the well, the people and the sheep are gone again; the house belongs to the first one
  expect(one.things().map((t) => t.sort)).toEqual(['building']);
  expect(two.things().map((t) => t.it.id)).toEqual(one.things().map((t) => t.it.id));
  expect(two.age.england).toBe(2);
  expect(splits).toBe(0);
  // somebody who sends as the other one is not heard
  one.issue({ type: 'deed', owner: 'england', by: 1, deed: { ...house, cells: [[8 * SCALE, 8 * SCALE]] } as Deed });
  go(10);
  expect(two.buildings.size).toBe(1);
});
