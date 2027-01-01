import { expect, test } from 'vitest';
import { SCALE, WINTER, type Civ, type Source } from './rules';
import { Sim } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const field = (winter: boolean, source: Source = 'forage') => new Sim({ halfSize: at(24), circles: [], boxes: [], winter,
  deposits: [{ key: 'x:0', resource: 'food', source, x: at(2), z: 0, r: at(0.3), amount: 5000 }] });
/** Seconds for ten map units. */
function walk(winter: boolean, civ: Civ, kind: string): number {
  const sim = field(winter);
  const unit = sim.addUnit(civ, kind, at(-10), at(6));
  sim.issue({ type: 'move', owner: civ, units: [unit.id], targets: [[0, at(6)]] });
  let ticks = 0;
  do sim.tick(); while (++ticks < 1000 && unit.state === 'walk');
  return ticks / 10;
}
function gathered(winter: boolean): number {
  const sim = field(winter);
  const unit = sim.addUnit('england', 'citizen', at(1), 0);
  sim.issue({ type: 'gather', owner: 'england', units: [unit.id], deposit: [...sim.deposits.keys()][0]! });
  for (let i = 0; i < 120; i++) sim.tick();
  return unit.load!.amount;
}

test('snow slows down, riders most, and those who are used to it on foot not at all', () => {
  expect(walk(true, 'england', 'infantry') / walk(false, 'england', 'infantry')).toBeCloseTo(100 / WINTER.foot, 1);
  expect(walk(true, 'france', 'cavalry') / walk(false, 'france', 'cavalry')).toBeCloseTo(100 / WINTER.heavy, 1);
  expect(walk(true, 'vikings', 'infantry')).toBe(walk(false, 'vikings', 'infantry'));
  expect(walk(true, 'vikings', 'ram')).toBeGreaterThan(walk(false, 'vikings', 'ram'));
});

test('berries and fields give less', () => {
  expect(gathered(true)).toBeLessThan(gathered(false) * 0.7);
  expect(gathered(true)).toBeGreaterThan(gathered(false) * 0.4);
});
