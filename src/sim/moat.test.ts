import { expect, test } from 'vitest';
import { SCALE, TRAINING, type BuildingType, type Civ } from './rules';
import { Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const field = (more: Partial<Terrain> = {}) => new Sim({ halfSize: at(12), circles: [], boxes: [], deposits: [], ...more });
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };
const go = (sim: Sim, owner: Civ, id: number, x: number, z = 0) => sim.issue({ type: 'move', owner, units: [id], targets: [[at(x), at(z)]] });
/** From one end of the map to the other, with a gap for a gate of two pieces around z = 0 if wanted. */
const line = (sim: Sim, type: BuildingType, gap = false) => {
  for (let i = -12; i < 12; i++) if (!gap || (i !== 0 && i !== -1)) sim.addBuilding('england', type, 0, at(i + 0.5), 0);
};

test('nobody gets across a moat, not even its owner, but men on foot can fill it up', () => {
  const sim = field();
  line(sim, 'moat');
  const [mine, foe] = [sim.addUnit('england', 'citizen', at(-4), 0), sim.addUnit('france', 'infantry', at(-3), at(1))];
  sim.pacts.ask('england', 'france', 'truce', 0);
  sim.pacts.ask('france', 'england', 'truce', 0);
  go(sim, 'england', mine.id, 4);
  go(sim, 'france', foe.id, 4);
  run(sim, 15);
  expect(mine.x).toBeLessThan(0);
  expect(foe.x).toBeLessThan(0);
  const [piece] = [...sim.buildings.values()].filter((b) => Math.abs(b.z) < SCALE);
  for (const [civ, kind, able] of [['france', 'infantry', true], ['france', 'citizen', true], ['france', 'archer', false], ['france', 'cavalry', false], ['france', 'ram', false], ['france', 'catapult', false]] as [Civ, string, boolean][]) {
    expect(TRAINING[civ][kind]).toBeDefined();
    expect([kind, sim.canAttack(sim.addUnit(civ, kind, at(-8), at(8)), piece!)]).toEqual([kind, able]);
  }
  const war = field();
  line(war, 'moat');
  const men = [0, 1, 2, 3].map((i) => war.addUnit('france', 'infantry', at(-3), at(i - 1.5)));
  const goal = [...war.buildings.values()].find((b) => b.z === at(0.5))!;
  war.issue({ type: 'attack', owner: 'france', units: men.map((u) => u.id), target: goal.id });
  run(war, 60);
  expect(war.buildings.has(goal.id)).toBe(false);
  go(war, 'france', men[0]!.id, 4, 0.5);
  run(war, 15);
  expect(men[0]!.x).toBeGreaterThan(at(2));
});

test('a drawbridge goes only into a moat, lets the own people across, and nobody once it is held up', () => {
  const sim = field();
  expect(sim.canPlace('england', 'drawbridge', 0, 0, 0)).toBe(false);
  line(sim, 'moat');
  expect(sim.canPlace('england', 'drawbridge', 0, 0, 0)).toBe(true);
  expect(sim.canPlace('england', 'gate', 0, 0, 0)).toBe(false);
  const builder = sim.addUnit('england', 'citizen', at(-2), 0);
  sim.issue({ type: 'place', owner: 'england', building: 'drawbridge', x: 0, z: 0, turns: 0, units: [builder.id], queue: false });
  run(sim, 60);
  const bridge = [...sim.buildings.values()].find((b) => b.type === 'drawbridge')!;
  expect(bridge.done).toBe(true);
  expect([...sim.buildings.values()].filter((b) => b.type === 'moat')).toHaveLength(22);
  go(sim, 'england', builder.id, 4);
  run(sim, 15);
  expect(builder.x).toBeGreaterThan(at(2));
  const foe = sim.addUnit('france', 'citizen', at(-4), 0);
  go(sim, 'france', foe.id, 4);
  run(sim, 15);
  expect(foe.x).toBeLessThan(0);
  sim.issue({ type: 'hoist', owner: 'france', building: bridge.id, up: true });
  sim.tick();
  expect(bridge.raised).toBeFalsy();
  const late = sim.addUnit('england', 'infantry', 0, 0);
  sim.issue({ type: 'hoist', owner: 'england', building: bridge.id, up: true });
  go(sim, 'england', builder.id, -4);
  run(sim, 15);
  expect(builder.x).toBeGreaterThan(0);
  expect(Math.abs(late.x)).toBeGreaterThan(SCALE / 2);
  sim.issue({ type: 'hoist', owner: 'england', building: bridge.id, up: false });
  go(sim, 'england', builder.id, -4, 1);
  run(sim, 15);
  expect(builder.x).toBeLessThan(at(-2));
});

test('a wicket goes into a palisade like a gate into a wall', () => {
  const sim = field();
  line(sim, 'palisade');
  expect(sim.canPlace('england', 'gate', 0, 0, 0)).toBe(false);
  expect(sim.canPlace('england', 'wicket', 0, 0, 0)).toBe(true);
  const builder = sim.addUnit('england', 'citizen', at(-2), 0);
  sim.issue({ type: 'place', owner: 'england', building: 'wicket', x: 0, z: 0, turns: 0, units: [builder.id], queue: false });
  run(sim, 40);
  const foe = sim.addUnit('france', 'citizen', at(-4), at(3));
  go(sim, 'england', builder.id, 4);
  go(sim, 'france', foe.id, 4);
  run(sim, 15);
  expect(builder.x).toBeGreaterThan(at(2));
  expect(foe.x).toBeLessThan(0);
});

test('water in the moat stops miners, and frozen ground stops the diggers', () => {
  const sim = field();
  const wall = sim.addBuilding('england', 'wall', at(2), at(0), 0);
  const sap = sim.addBuilding('france', 'sap', at(-3), at(0), 0);
  line(sim, 'moat');
  sim.issue({ type: 'dig', owner: 'france', building: sap.id, target: wall.id });
  sim.tick();
  expect(sap.dig).toBeUndefined();
  expect(sim.takeEvents()).toContainEqual({ type: 'refused', owner: 'france', reason: 'flooded' });
  expect(field({ winter: true }).canPlace('england', 'moat', 0, 0, 0)).toBe(false);
});
