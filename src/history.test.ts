import { beforeEach, expect, test } from 'vitest';
import { History } from './history';
import { GOALS, Goals, countAll } from './goals';
import { ALL_CIVS, BUILDINGS, SCALE, TRAINING, type BuildingType } from './sim/rules';
import { Sim } from './sim/sim';
import { DECORATION } from './layout';
import { KINDS } from './petLife';

const at = (n: number) => Math.round(n * SCALE);
let sim: Sim;
let history: History;
const ids = () => sim.things().map((t) => t.it.id).sort((a, b) => a - b);
const tree = (x: number) => sim.plant('oak', 'wood', at(x), at(5), at(0.3));
beforeEach(() => {
  sim = new Sim({ halfSize: at(24), circles: [], boxes: [], deposits: [{ key: 'oak:0', resource: 'wood', source: 'wood', x: at(-9), z: 0, r: at(0.3), amount: 100 }] });
  sim.gifts = true;
  history = new History(sim, (id) => void sim.takeOut(id));
});

test('one stroke is one step back, and forth again', () => {
  const start = ids();
  history.begin();
  for (const x of [1, 3, 5]) history.record(() => void tree(x));
  history.begin();
  history.record(() => sim.put('england', 'house', 0, 0, 0));
  const all = ids();
  history.undo();
  expect(sim.buildings.size).toBe(0);
  expect(sim.deposits.size).toBe(4);
  history.undo();
  expect(ids()).toEqual(start);
  expect(history.undo()).toBe(false);
  history.redo();
  history.redo();
  expect(ids()).toEqual(all);
  expect(history.redo()).toBe(false);
});

test('brings back what was taken away or replaced: trees, fields, walls below a gate, people', () => {
  sim.put('england', 'farm', at(4), at(4), 0);
  for (const z of [0, 1]) sim.put('england', 'wall', at(10), at(z), 0);
  const man = sim.addUnit('england', 'citizen', at(-3), 0);
  sim.keep('cow', at(-5), at(-5));
  const start = ids();
  for (const { it } of sim.things()) {
    if (!sim.things().some((t) => t.it.id === it.id)) continue; // the field goes with the farm
    history.begin();
    history.record(() => void sim.takeOut(it.id));
  }
  expect(ids()).toEqual([]);
  while (history.undo());
  expect(ids()).toEqual(start);
  expect(sim.units.get(man.id)).toBe(man);
  history.begin();
  history.record(() => sim.put('england', 'gate', at(10), at(0.5), 0));
  expect([...sim.buildings.values()].some((b) => b.type === 'wall')).toBe(false);
  history.undo();
  expect(ids()).toEqual(start);
  // and the game goes on with it
  for (let i = 0; i < 50; i++) sim.tick();
});

test('something new makes the old future go away, and a click on nothing is no step', () => {
  history.record(() => void tree(1));
  history.undo();
  history.begin();
  history.record(() => void tree(3));
  expect(history.canRedo).toBe(false);
  history.begin();
  history.record(() => {});
  history.undo();
  expect(history.canUndo).toBe(false);
});

test('goals ask only for things that exist', () => {
  const known = new Set<string>(['wood', 'deer', 'roe', 'boar', 'people', 'soldiers', ...KINDS, ...Object.keys(DECORATION), ...ALL_CIVS.flatMap((c) => [...Object.keys(BUILDINGS[c] as Record<BuildingType, unknown>), ...Object.keys(TRAINING[c])])]);
  for (const { id, needs } of GOALS) for (const [what] of needs) expect(known.has(what), `${id}: ${what}`).toBe(true);
  expect(new Set(GOALS.map((g) => g.id)).size).toBe(GOALS.length);
});

test('a goal counts what is new, is reached once, and stays reached', () => {
  const count = () => countAll(sim, 'england', () => false);
  const goals = new Goals(count(), { water: false, winter: false });
  expect(goals.all.some((g) => g.water || g.season === 'winter')).toBe(false);
  expect(goals.update(count()).open[0]!.steps[0]!.have).toBe(0);
  for (let i = 0; i < 15; i++) tree(-14 + i * 2);
  expect(goals.update(count()).reached.map((g) => g.id)).toEqual(['trees']);
  expect(goals.update(count()).reached).toEqual([]);
  const again = new Goals(count(), { water: false, winter: false }, goals.save());
  sim.takeOut(sim.things()[0]!.it.id);
  expect(again.won).toEqual(['trees']);
  expect(again.update(count()).open.some((g) => g.id === 'trees')).toBe(false);
});
