import { expect, test } from 'vitest';
import { SCALE, SPY, TRAINING, type BuildingType } from './rules';
import { Opponent } from './opponent';
import { Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const field = (more: Partial<Terrain> = {}) => new Sim({ halfSize: at(14), circles: [], boxes: [], deposits: [], ...more });
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };
const spyIn = (sim: Sim, x = -6, z = 0) => sim.addUnit('england', 'spy', at(x), at(z));
const send = (sim: Sim, id: number, target: number) => sim.issue({ type: 'sabotage', owner: 'england', units: [id], target });
/** A wall from one end of the map to the other, with a gate in the middle. */
const walled = (sim: Sim) => {
  for (let i = -14; i < 14; i++) if (i !== 0 && i !== -1) sim.addBuilding('france', 'wall', 0, at(i + 0.5), 0);
  return sim.addBuilding('france', 'gate', 0, 0, 0);
};

test('nobody sees a spy until a soldier comes too close, and not for long after that', () => {
  const sim = field();
  const spy = spyIn(sim);
  run(sim, 1);
  expect(sim.isUnseen(spy)).toBe(true);
  const peasant = sim.addUnit('france', 'citizen', at(-6), at(0.8));
  run(sim, 2);
  expect(sim.isUnseen(spy)).toBe(true);
  sim.units.delete(peasant.id);
  const guard = sim.addUnit('france', 'archer', at(-6), at(1.2));
  run(sim, 1);
  expect(sim.isUnseen(spy)).toBe(false);
  expect(sim.takeEvents()).toContainEqual(expect.objectContaining({ type: 'exposed', owner: 'england', by: 'france' }));
  run(sim, 2);
  expect(spy.health).toBeLessThan(sim.fighter('england', 'spy').health);
  sim.units.delete(guard.id);
  run(sim, SPY.found + 1);
  expect(sim.isUnseen(spy)).toBe(true);
});

test('he walks in through the gate of the enemy, his friends do not', () => {
  const sim = field();
  walled(sim);
  const [spy, man] = [spyIn(sim, -4), sim.addUnit('england', 'citizen', at(-4), at(2))];
  for (const u of [spy, man]) sim.issue({ type: 'move', owner: 'england', units: [u.id], targets: [[at(5), 0]] });
  run(sim, 20);
  expect(spy.x).toBeGreaterThan(at(3));
  expect(man.x).toBeLessThan(0);
});

test('he sets fire to what burns, and has to lie low afterwards', () => {
  const sim = field();
  const [mill, other] = [sim.addBuilding('france', 'mill', 0, 0, 0), sim.addBuilding('france', 'market', at(8), at(8), 0)];
  const spy = spyIn(sim);
  expect(sim.plotFor('england', mill)).toBe('burn');
  send(sim, spy.id, mill.id);
  run(sim, 30);
  expect(mill.blaze ?? mill.charred).toBeTruthy();
  expect(sim.takeEvents()).toContainEqual(expect.objectContaining({ type: 'sabotaged', owner: 'england', victim: 'france', deed: 'burn' }));
  send(sim, spy.id, other.id);
  run(sim, 1);
  expect(spy.plot).toBeUndefined();
  expect(sim.takeEvents()).toContainEqual({ type: 'refused', owner: 'england', reason: 'lielow' });
});

test('a poisoned well makes those around it ill, but kills nobody', () => {
  const sim = field();
  const home = sim.addBuilding('france', 'town_center', 0, 0, 0);
  const [near, far, own] = [sim.addUnit('france', 'citizen', at(3), 0), sim.addUnit('france', 'citizen', at(12), at(12)), spyIn(sim)];
  expect(sim.plotFor('england', home)).toBe('poison');
  send(sim, own.id, home.id);
  run(sim, 30);
  const full = sim.fighter('france', 'citizen').health;
  expect(near.health).toBeLessThan(full * 0.8);
  expect(far.health).toBe(full);
  expect(own.health).toBe(sim.fighter('england', 'spy').health);
  near.health = 0.3 * full;
  run(sim, 5);
  expect(near.health).toBeGreaterThanOrEqual(0.3 * full);
});

test('an unlocked gate lets everybody in for a while', () => {
  const sim = field();
  const gate = walled(sim);
  const [spy, man] = [spyIn(sim, -4), sim.addUnit('england', 'infantry', at(-8), at(1))];
  expect(sim.plotFor('england', gate)).toBe('unlock');
  send(sim, spy.id, gate.id);
  for (let i = 0; i < 300 && !gate.unlocked; i++) sim.tick();
  expect(gate.unlocked).toBeGreaterThan(sim.time);
  sim.issue({ type: 'move', owner: 'england', units: [man.id], targets: [[at(5), 0]] });
  run(sim, SPY.gate - 1);
  expect(man.x).toBeGreaterThan(at(2));
  run(sim, 3);
  expect(gate.unlocked).toBeUndefined();
  const late = sim.addUnit('england', 'infantry', at(-4), at(1));
  sim.issue({ type: 'move', owner: 'england', units: [late.id], targets: [[at(5), 0]] });
  run(sim, 15);
  expect(late.x).toBeLessThan(0);
});

test('a wood burns from tree to tree, but not all of it, never in the snow, and a loaded game goes on alike', () => {
  const trees = Array.from({ length: 144 }, (_, i) => ({ key: `oak:${i}`, resource: 'wood' as const, source: 'wood' as const, amount: 100, x: at((i % 12) - 2), z: at(Math.floor(i / 12) - 6), r: 2000 }));
  const terrain: Terrain = { halfSize: at(14), circles: [], boxes: [], deposits: trees };
  const sim = new Sim(terrain);
  const spy = spyIn(sim);
  const tree = [...sim.deposits.values()].find((d) => d.x === at(-2) && d.z === 0)!;
  const chopper = sim.addUnit('france', 'citizen', at(-3), at(1));
  sim.issue({ type: 'gather', owner: 'france', units: [chopper.id], deposit: tree.id });
  expect(sim.plotFor('england', tree)).toBe('wood');
  send(sim, spy.id, tree.id);
  for (let i = 0; i < 300 && !tree.burns; i++) sim.tick();
  expect(tree.burns).toBeDefined();
  const again = Sim.restore(terrain, structuredClone(sim.save()));
  run(sim, 40);
  run(again, 40);
  expect(again.checksum()).toBe(sim.checksum());
  expect(sim.deposits.has(tree.id)).toBe(false);
  expect(sim.deposits.size).toBeLessThan(135);
  expect(sim.deposits.size).toBeGreaterThan(80);
  expect(new Sim({ ...terrain, winter: true }).plotFor('england', tree)).toBeNull();
});

test('nothing for him to do at walls, at home and with allies; every people can train one', () => {
  const sim = field();
  expect(sim.plotFor('england', sim.addBuilding('france', 'wall', 0, 0, 0))).toBeNull();
  expect(sim.plotFor('england', sim.addBuilding('england', 'mill' as BuildingType, at(5), at(5), 0))).toBeNull();
  for (const civ of ['vikings', 'swiss', 'ottomans'] as const) expect(TRAINING[civ].spy?.building).toBe('market');
});

test('the computer trains one and sends him where nobody is on guard', () => {
  const sim = field({ halfSize: at(24) });
  sim.age.france = 2;
  for (const [type, x] of [['town_center', 14], ['market', 9], ['house', 19]] as const) sim.addBuilding('france', type, at(x), at(14), 0);
  sim.addBuilding('england', 'town_center', at(-14), at(-14), 0);
  sim.addBuilding('england', 'mill', at(-8), at(-8), 0);
  Object.assign(sim.stock.france, { food: 3000, wood: 3000, gold: 3000, stone: 3000 });
  for (let i = 0; i < 9; i++) sim.addUnit('france', 'infantry', at(12 + (i % 3)), at(18 + Math.floor(i / 3)));
  const computer = new Opponent('france', 'normal');
  let done = 0;
  for (let i = 0; i < 2400 && !done; i++) {
    computer.think(sim);
    sim.tick();
    done += sim.takeEvents().filter((e) => e.type === 'sabotaged' && e.owner === 'france').length;
  }
  expect(done).toBe(1);
});
