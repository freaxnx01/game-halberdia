import { expect, test } from 'vitest';
import { FIGHTERS, isPeaceful, SCALE, SEARCHLIGHT, TRAINING } from './rules';
import { Sim } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const field = (dark = true) => new Sim({ halfSize: at(24), circles: [], boxes: [], deposits: [], from: 4, dark });
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };

test('a searchlight shows at night what is far away, unless it is put out', () => {
  expect(TRAINING.france.searchlight).toMatchObject({ building: 'siege_workshop', age: 4 });
  expect(isPeaceful('searchlight')).toBe(true);
  const sees = (dark: boolean, out = false) => {
    const sim = field(dark);
    const lamp = sim.addUnit('england', 'searchlight', 0, 0);
    if (out) lamp.dimmed = true;
    run(sim, 2);
    return sim.sight.england.sees(at(SEARCHLIGHT.sight - 1), 0);
  };
  expect(sees(true)).toBe(true);
  expect(sees(true, true)).toBe(false);
  expect(sees(false)).toBe(false); // of no use by day
});

test('soldiers beside it notice enemies as far away as by day', () => {
  const notices = (lamp: boolean) => {
    const sim = field();
    const man = sim.addUnit('england', 'fusilier', 0, 0);
    if (lamp) sim.addUnit('england', 'searchlight', at(-2), 0);
    sim.addUnit('france', 'citizen', at(FIGHTERS.england.fusilier!.sight - 0.6), 0);
    run(sim, 1.5);
    return man.foe !== null;
  };
  expect(notices(false)).toBe(false);
  expect(notices(true)).toBe(true);
});

test('the enemy sees the light from afar as well', () => {
  const sim = field();
  sim.addUnit('england', 'searchlight', 0, 0);
  sim.addUnit('france', 'fusilier', at(9), 0);
  run(sim, 2);
  expect(sim.sight.france.sees(0, 0)).toBe(true);
});
