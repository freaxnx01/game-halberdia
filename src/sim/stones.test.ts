import { expect, test } from 'vitest';
import { SCALE } from './rules';
import { Sim } from './sim';
import { HENGE_LIFE, LINTELS, STONES } from './stones';

const at = (n: number) => Math.round(n * SCALE);
const field = () => new Sim({ halfSize: at(30), circles: [], deposits: [], boxes: [], stones: { x: 0, z: 0 } });
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };

test('what lies across rests on two stones of the same height', () => {
  for (const [a, b] of LINTELS) {
    expect(STONES[a]!.h).toBe(STONES[b]!.h);
    expect(Math.hypot(STONES[a]!.x - STONES[b]!.x, STONES[a]!.z - STONES[b]!.z)).toBeLessThan(SCALE);
  }
});

test('the wounded of every side get well between the stones, but not beside them, and no engines', () => {
  const sim = field();
  const [ours, theirs, outside, ram] = [sim.addUnit('england', 'infantry', 0, 0), sim.addUnit('england', 'citizen', at(0.5), at(0.5)), sim.addUnit('england', 'infantry', at(8), 0), sim.addUnit('england', 'ram', at(0.4), 0)];
  for (const u of [ours, theirs, outside, ram]) u.health = 20;
  run(sim, 4);
  expect(ours.health).toBe(20 + 4 * HENGE_LIFE);
  expect(theirs.health).toBe(20 + 4 * HENGE_LIFE);
  expect(outside.health).toBe(20);
  expect(ram.health).toBe(20);
  const foe = field();
  const french = foe.addUnit('france', 'infantry', 0, 0);
  french.health = 20;
  run(foe, 4);
  expect(french.health).toBe(20 + 4 * HENGE_LIFE);
});

test('one gets into the middle, and nobody builds there', () => {
  const sim = field();
  const unit = sim.addUnit('england', 'infantry', at(9), at(1));
  sim.issue({ type: 'move', owner: 'england', units: [unit.id], targets: [[0, 0]] });
  run(sim, 40);
  expect(Math.hypot(unit.x, unit.z)).toBeLessThan(SCALE);
  expect(sim.canPlace('england', 'house', 0, 0, 0)).toBe(false);
  expect(sim.canPlace('england', 'house', at(3), at(1), 0)).toBe(false);
  expect(sim.canPlace('england', 'house', at(8), 0, 0)).toBe(true);
});

test('in the creative mode it can be put up and taken away again', () => {
  const sim = new Sim({ halfSize: at(30), circles: [], deposits: [], boxes: [] });
  const stones = sim.adorn('stonehenge', 0, 0, at(6.6), at(6.6), 0)!;
  expect(sim.henges).toHaveLength(1);
  const unit = sim.addUnit('england', 'infantry', 0, 0);
  unit.health = 20;
  run(sim, 2);
  expect(unit.health).toBe(20 + 2 * HENGE_LIFE);
  const again = Sim.restore({ halfSize: at(30), circles: [], deposits: [], boxes: [] }, JSON.parse(JSON.stringify(sim.save())));
  expect(again.henges).toHaveLength(1);
  sim.takeOut(stones.id);
  expect(sim.henges).toHaveLength(0);
});
