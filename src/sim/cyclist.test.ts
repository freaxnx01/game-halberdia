import { expect, test } from 'vitest';
import { FIGHTERS, SCALE, TRAINING } from './rules';
import { Sim } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const way = (kind: string, more: object = {}) => {
  const sim = new Sim({ halfSize: at(24), circles: [], boxes: [], deposits: [], from: 4, ...more });
  const unit = sim.addUnit('france', kind, at(-15), 0);
  sim.issue({ type: 'move', owner: 'france', units: [unit.id], targets: [[at(20), 0]] });
  for (let i = 0; i < 100; i++) sim.tick();
  return (unit.x + at(15)) / SCALE;
};

test('cyclists come from the barracks of the industrial age and shoot', () => {
  expect(TRAINING.england.cyclist).toMatchObject({ building: 'barracks', age: 4 });
  expect(FIGHTERS.england.cyclist!.range).toBeGreaterThan(5);
  expect(FIGHTERS.england.cyclist!.mounted).toBeFalsy(); // pikes have no advantage over them
});

test('they are much faster than infantry, but snow holds them up more', () => {
  expect(way('cyclist')).toBeGreaterThan(way('fusilier') * 1.4);
  expect(way('cyclist', { winter: true }) / way('cyclist')).toBeLessThan(way('fusilier', { winter: true }) / way('fusilier'));
});
