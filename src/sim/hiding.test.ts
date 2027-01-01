import { beforeEach, expect, test } from 'vitest';
import { FIGHTERS, HIDING, PIT, SCALE } from './rules';
import { Sim, type SimEvent } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const tree = (id: string, x: number, z: number) => ({ key: id, resource: 'wood' as const, source: 'wood' as const, x: at(x), z: at(z), r: at(0.2), amount: 100 });
let sim: Sim;
let events: SimEvent[];
const run = (seconds: number) => { for (let i = 0; i < seconds * 10; i++) { sim.tick(); events.push(...sim.takeEvents()); } };
beforeEach(() => {
  events = [];
  sim = new Sim({ halfSize: at(40), circles: [], boxes: [], deposits: [tree('tree:0', -1, 0), tree('tree:1', 1, 0), tree('tree:2', 0, 1)] });
  sim.addBuilding('england', 'town_center', at(-20), at(20), 0);
  sim.addBuilding('france', 'town_center', at(20), at(20), 0);
});

test('light troops who stand still among trees are not seen, others are', () => {
  const [archer, knight, outside] = [sim.addUnit('england', 'archer', 0, 0), sim.addUnit('england', 'cavalry', 0, at(-0.8)), sim.addUnit('england', 'archer', at(10), 0)];
  run(1);
  expect(sim.isUnseen(archer)).toBe(false);
  run(HIDING.still);
  expect([archer, knight, outside].map((u) => sim.isUnseen(u))).toEqual([true, false, false]);
  sim.issue({ type: 'move', owner: 'england', units: [archer.id], targets: [[at(-10), 0]] });
  run(3);
  expect(sim.isUnseen(archer)).toBe(false);
});

test('whoever comes too close finds them, and a shot gives them away', () => {
  const archer = sim.addUnit('england', 'archer', 0, 0);
  run(HIDING.still + 1);
  const foe = sim.addUnit('france', 'citizen', at(0), at(-4));
  run(3);
  expect(foe.health).toBeLessThan(FIGHTERS.france.citizen!.health);
  expect(sim.isUnseen(archer)).toBe(false);
});

test('a scout smells him, and he stays found for a while', () => {
  // another scout, for he does not give himself away by shooting
  const archer = sim.addUnit('england', 'scout', 0, 0);
  run(HIDING.still + 1);
  sim.addUnit('france', 'scout', at(5.5), 0);
  run(2);
  expect(sim.isUnseen(archer)).toBe(false);
  expect(events.filter((e) => e.type === 'scented')).toHaveLength(1);
});

test('a pit hurts the first enemy who steps on it, riders more, and is open then', () => {
  const pit = sim.addBuilding('england', 'pit', at(10), at(-10), 0);
  const own = sim.addUnit('england', 'infantry', at(10), at(-10));
  run(1);
  expect([pit.done, own.health]).toEqual([true, FIGHTERS.england.infantry!.health]);
  sim.units.delete(own.id);
  expect(sim.isCoveredPit(pit)).toBe(true);
  const rider = sim.addUnit('france', 'cavalry', at(10), at(-10));
  run(1);
  expect(FIGHTERS.france.cavalry!.health - rider.health).toBe(PIT.rider);
  expect([pit.done, sim.isCoveredPit(pit)]).toEqual([false, false]);
  expect(events.filter((e) => e.type === 'trapped')).toMatchObject([{ owner: 'england', victim: 'france' }]);
});

test('the dog finds a pit too, then nobody falls in any more', () => {
  const pit = sim.addBuilding('england', 'pit', at(10), at(-10), 0);
  const scout = sim.addUnit('france', 'scout', at(14), at(-10));
  run(1);
  expect(sim.isCoveredPit(pit)).toBe(false);
  Object.assign(scout, { x: pit.x, z: pit.z });
  const { health } = scout;
  run(1);
  expect([scout.health, pit.done]).toEqual([health, true]);
});
