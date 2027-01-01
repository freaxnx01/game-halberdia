import { expect, test } from 'vitest';
import { ALL_CIVS, FIGHTERS, isPeaceful, isSoldier, MUSIC, SCALE, SPEEDS, TICKS_PER_SECOND, TRAINING, type Civ } from './rules';
import { Sim } from './sim';

const field = () => new Sim({ halfSize: 40 * SCALE, circles: [], boxes: [], deposits: [] });
const add = (sim: Sim, owner: Civ, kind: string, x: number, z = 0) => sim.addUnit(owner, kind, x * SCALE, z * SCALE);

/** How far a soldier gets in six seconds, in map units, with somebody marching beside him. */
function way(owner: Civ, kind: string, beside: string, of: Civ = owner, off = 1): number {
  const sim = field();
  const man = add(sim, owner, kind, 0);
  const other = add(sim, of, beside, 0, off);
  sim.issue({ type: 'move', owner, units: [man.id], targets: [[20 * SCALE, 0]] });
  sim.issue({ type: 'move', owner: of, units: [other.id], targets: [[20 * SCALE, off * SCALE]] });
  for (let i = 0; i < 6 * TICKS_PER_SECOND; i++) sim.tick();
  return man.x / SCALE;
}

test('every people has a musician, who fights nobody and is trained at the barracks', () => {
  for (const civ of ALL_CIVS) {
    expect(TRAINING[civ].musician!.building, civ).toBe('barracks');
    expect(FIGHTERS[civ].musician!.attack).toBe(0);
    expect(isSoldier(civ, 'musician')).toBe(false);
  }
  expect(isPeaceful('musician')).toBe(true);
});

test('he keeps up with the men on foot he plays for', () => {
  for (const civ of ALL_CIVS) expect(SPEEDS[civ].musician! * 100, civ).toBeGreaterThanOrEqual(SPEEDS[civ].infantry! * MUSIC.pace);
});

test('soldiers on foot near him march a little faster', () => {
  const [usual, played] = [way('england', 'infantry', 'citizen'), way('england', 'infantry', 'musician')];
  expect(played / usual).toBeGreaterThan(1.05);
  expect(played / usual).toBeLessThan(1.15);
});

test('it helps neither riders, nor engines, nor citizens, nor the enemy, nor who is far away', () => {
  for (const kind of ['cavalry', 'ram', 'citizen']) expect(way('england', kind, 'musician'), kind).toBe(way('england', kind, 'citizen'));
  expect(way('england', 'infantry', 'musician', 'france', 1)).toBeLessThanOrEqual(way('england', 'infantry', 'citizen', 'france', 1));
  expect(way('england', 'infantry', 'musician', 'england', MUSIC.reach + 3)).toBe(way('england', 'infantry', 'citizen', 'england', MUSIC.reach + 3));
});

test('two of them are no faster than one', () => {
  const run = (count: number) => {
    const sim = field();
    const all = [add(sim, 'scots', 'infantry', 0), ...Array.from({ length: count }, (_, i) => add(sim, 'scots', 'musician', 0, 1 + i))];
    sim.issue({ type: 'move', owner: 'scots', units: all.map((u) => u.id), targets: all.map((_, i) => [20 * SCALE, i * SCALE]) });
    for (let i = 0; i < 60; i++) sim.tick();
    return all[0]!.x;
  };
  expect(run(2)).toBe(run(1));
});

test('he goes with a soldier whom he is told to follow', () => {
  const sim = field();
  const [man, piper] = [add(sim, 'irish', 'infantry', 0), add(sim, 'irish', 'musician', -2)];
  sim.issue({ type: 'guard', owner: 'irish', units: [piper.id], ward: man.id });
  sim.issue({ type: 'move', owner: 'irish', units: [man.id], targets: [[15 * SCALE, 0]] });
  for (let i = 0; i < 400; i++) sim.tick();
  expect(Math.abs(piper.x - man.x)).toBeLessThan(3 * SCALE);
});
