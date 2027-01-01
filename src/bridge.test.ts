import { expect, test, vi } from 'vitest';
import { inWinter, terrainFor } from './layout';
import { SCALE, SPAN } from './sim/rules';
import { Sim } from './sim/sim';

vi.hoisted(() => { Object.assign(globalThis, { location: { search: '?map=river&own=england&rival=france' } }); });
const at = (n: number) => Math.round(n * SCALE);
const terrain = terrainFor({ trees: ['oak'], bush: true, ores: ['gold', 'stone'] });
const run = (sim: Sim, ticks: number) => { for (let i = 0; i < ticks; i++) sim.tick(); };
function blowUp(sim: Sim): void {
  sim.ignite(sim.addBuilding('england', 'powder', at(0.5), at(0.5), 0), 1);
  run(sim, 3);
}
/** How far from the straight line somebody goes to get over. */
function detour(sim: Sim, kind = 'infantry'): number {
  const unit = sim.addUnit('england', kind, at(-4), 0);
  sim.issue({ type: 'move', owner: 'england', units: [unit.id], targets: [[at(4), 0]] });
  let far = 0;
  for (let i = 0; i < 1500 && unit.x < at(3.8); i++) { sim.tick(); far = Math.max(far, Math.abs(unit.z / SCALE)); }
  expect(unit.x).toBeGreaterThan(at(3.5));
  return far;
}

test('kegs may stand on the bridge, but nothing else', () => {
  const sim = new Sim(terrain);
  expect(sim.canPlace('england', 'powder', at(0.5), at(0.5), 0)).toBe(true);
  expect(sim.canPlace('england', 'petard', at(-0.5), at(-0.5), 0)).toBe(true);
  for (const type of ['wall', 'house', 'trench', 'bridge'] as const) expect(sim.canPlace('england', type, 0, 0, 0), type).toBe(false);
  expect(sim.canPlace('england', 'powder', at(0.5), at(2), 0)).toBe(false); // in the river
});

test('a blast brings it down with all who stand on it, and everybody has to go round', () => {
  const sim = new Sim(terrain);
  expect(detour(sim)).toBeLessThan(1.5);
  const poor = sim.addUnit('france', 'cavalry', at(-1.5), at(-0.8));
  const lucky = sim.addUnit('france', 'infantry', at(6), 0);
  blowUp(sim);
  expect(sim.bridgeDown).toBe(true);
  expect(sim.takeEvents().filter((e) => e.type === 'bridge')).toEqual([{ type: 'bridge', down: true, x: 0, z: 0 }]);
  expect([sim.units.has(poor.id), sim.units.has(lucky.id)]).toEqual([false, true]);
  expect(detour(sim)).toBeGreaterThan(8);
});

test('stones wear it down', () => {
  const sim = new Sim(terrain);
  const catapult = sim.addUnit('england', 'catapult', at(-6), 0);
  for (let i = 0; i < 1500 && !sim.bridgeDown; i++) {
    const foe = [...sim.units.values()].find((u) => u.owner === 'france') ?? sim.addUnit('france', 'infantry', 0, 0);
    if (i % 20 === 0) sim.issue({ type: 'attack', owner: 'england', units: [catapult.id], target: foe.id });
    if (foe.foe !== null) { foe.foe = null; }
    Object.assign(foe, { x: 0, z: 0, target: null, path: null, hold: true });
    sim.tick();
  }
  expect(sim.bridgeDown).toBe(true);
  expect(SPAN).toBeGreaterThan(200);
});

test('citizens build it again for everybody, also after loading', () => {
  let sim = new Sim(terrain);
  blowUp(sim);
  sim = Sim.restore(terrain, structuredClone(sim.save()));
  expect(sim.bridgeDown).toBe(true);
  expect(sim.canPlace('france', 'bridge', at(0.5), 0, 0)).toBe(false);
  expect(sim.canPlace('france', 'bridge', 0, 0, 0)).toBe(true);
  const crew = [0, 1, 2].map((i) => sim.addUnit('france', 'citizen', at(5), at(i - 1)).id);
  const wood = sim.stock.france.wood;
  sim.issue({ type: 'place', owner: 'france', building: 'bridge', x: 0, z: 0, turns: 0, units: crew, queue: false });
  run(sim, 600);
  expect(sim.stock.france.wood).toBe(wood - 150);
  expect(sim.bridgeDown).toBe(false);
  expect(sim.buildings.size).toBe(0);
  expect(crew.map((id) => sim.units.get(id)!.state)).toEqual(['idle', 'idle', 'idle']);
  expect(detour(sim)).toBeLessThan(1.5);
});

test('in winter one walks over the ice below, but engines have to go round', () => {
  const sim = new Sim(inWinter(terrain));
  blowUp(sim);
  sim.holes.length = 0; // frozen again
  expect(sim.onIce(0, 0)).toBe(true);
  expect(detour(sim)).toBeLessThan(1.5);
  expect(detour(sim, 'ram')).toBeGreaterThan(8);
});
