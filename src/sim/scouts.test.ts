import { expect, test } from 'vitest';
import { ALL_CIVS, isPeaceful, NOSE, SCALE, SPEEDS, TRAINING } from './rules';
import { Sim } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const made = () => new Sim({ halfSize: at(40), circles: [], boxes: [], deposits: [] });
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };

test('every people has a scout, who is quick and does not fight', () => {
  for (const civ of ALL_CIVS) {
    expect(TRAINING[civ].scout?.building, civ).toBe('town_center');
    expect(SPEEDS[civ].scout!, civ).toBeGreaterThan(SPEEDS[civ].infantry!);
  }
  expect(isPeaceful('scout')).toBe(true);
});

test('he sets out on his own, unless a flag tells him where to go', () => {
  for (const flag of [false, true]) {
    const sim = made();
    const { id } = sim.addBuilding('england', 'town_center', 0, 0, 0);
    if (flag) sim.issue({ type: 'rally', owner: 'england', building: id, x: at(12), z: at(12), deposit: null });
    sim.issue({ type: 'train', owner: 'england', building: id, kind: 'scout', count: 1 });
    run(sim, TRAINING.england.scout!.seconds + 4);
    const scout = [...sim.units.values()].find((u) => u.kind === 'scout')!;
    expect(!!scout.scout).toBe(!flag);
  }
});

test('his dog smells whoever lies in ambush', () => {
  const sim = made();
  sim.addUnit('england', 'scout', 0, 0);
  const [near, far] = [NOSE - 1, NOSE + 2].map((x) => Object.assign(sim.addUnit('picts', 'infantry', at(x), 0), { unseen: 1e6 }));
  run(sim, 2);
  expect([sim.isUnseen(near!), sim.isUnseen(far!)]).toEqual([false, true]);
  expect(sim.takeEvents().filter((e) => e.type === 'scented')).toHaveLength(1);
});

test('he goes with somebody, and his dog smells a pit before they fall into it', () => {
  const health = [true, false].map((guided) => {
    const sim = made();
    const soldier = sim.addUnit('england', 'infantry', 0, 0);
    const before = soldier.health;
    const scout = sim.addUnit('england', 'scout', at(1), at(guided ? 0 : -30));
    sim.addBuilding('france', 'pit', at(14), 0, 0);
    if (guided) sim.issue({ type: 'guard', owner: 'england', units: [scout.id], ward: soldier.id });
    sim.issue({ type: 'move', owner: 'england', units: [soldier.id], targets: [[at(25), 0]] });
    run(sim, 60);
    if (guided) expect(Math.hypot(scout.x - soldier.x, scout.z - soldier.z)).toBeLessThan(at(4));
    return before - soldier.health;
  });
  expect(health[0]).toBe(0);
  expect(health[1]).toBeGreaterThan(0);
});
