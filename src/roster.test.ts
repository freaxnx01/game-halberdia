import { expect, test } from 'vitest';
import { musterOf } from './roster';
import { FIGHTERS, SCALE } from './sim/rules';
import { Sim } from './sim/sim';

test('the muster counts everybody of one side, also those inside, and puts citizens first and ships last', () => {
  const sim = new Sim({ halfSize: 24 * SCALE, circles: [], boxes: [], deposits: [] });
  const put = (owner: 'england' | 'france', kind: string, n: number) => Array.from({ length: n }, (_, i) => sim.addUnit(owner, kind, (i - 5) * SCALE, 0));
  put('england', 'archer', 2);
  const men = put('england', 'infantry', 4);
  put('england', 'catapult', 1); put('england', 'warship', 1); put('england', 'citizen', 1); put('england', 'hero', 1);
  put('france', 'infantry', 9);
  const tower = sim.addBuilding('england', 'tower', 10 * SCALE, 10 * SCALE, 0);
  tower.aboard = [men[3]!];
  sim.units.delete(men[3]!.id);
  men[0]!.health = 0;
  const muster = musterOf(sim, 'england', (kind) => FIGHTERS.england[kind]!.health);
  expect(muster.map((r) => r.kind)).toEqual(['citizen', 'hero', 'infantry', 'archer', 'catapult', 'warship']);
  expect(muster[2]).toEqual({ kind: 'infantry', ids: men.slice(0, 3).map((u) => u.id), inside: 1, health: 75 });
});
