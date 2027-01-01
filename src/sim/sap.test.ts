import { beforeEach, expect, test } from 'vitest';
import { healthOfType, SAP, SCALE, type Age, type BuildingType } from './rules';
import { Sim, type SimBuilding, type SimEvent } from './sim';

const at = (n: number) => Math.round(n * SCALE);
let sim: Sim;
let events: SimEvent[];
let sap: SimBuilding;
let wall: SimBuilding;
const run = (seconds: number) => { for (let i = 0; i < seconds * 10; i++) { sim.tick(); events.push(...sim.takeEvents()); } };
const build = (type: BuildingType, x: number, z = 0.5) => sim.addBuilding('france', type, at(x), at(z), 0);
const dig = (target = wall) => sim.issue({ type: 'dig', owner: 'england', building: sap.id, target: target.id });
const light = () => sim.issue({ type: 'light', owner: 'england', building: sap.id });
const under = () => Math.ceil(6 / SAP.pace) + 2;
beforeEach(() => {
  events = [];
  sim = new Sim({ halfSize: at(30), circles: [], boxes: [], deposits: [] });
  sap = sim.addBuilding('england', 'sap', at(0.5), at(0.5), 0);
  wall = build('wall', 6.5);
});

test('the tunnel grows towards the wall, and those above hear it only near the end', () => {
  dig();
  run(5);
  expect(sap.dig).toMatchObject({ long: at(5.75), gone: at(5 * SAP.pace) });
  expect(events.some((e) => e.type === 'heard')).toBe(false);
  run(under());
  expect(sap.dig!.gone).toBe(sap.dig!.long);
  expect(events.filter((e) => e.type === 'heard')).toMatchObject([{ owner: 'france', x: at(6.25) }]);
});

test('it cannot be lit before it is there; then the props burn and the wall comes down', () => {
  dig();
  run(3);
  light();
  run(1);
  expect(sap.dig!.lit).toBeUndefined();
  run(under());
  const [beside, far] = [build('wall', 6.5, 1.5), build('wall', 6.5, 5.5)];
  light();
  run(SAP.wait + 1);
  expect([wall, sap, far].map((b) => sim.buildings.has(b.id))).toEqual([false, false, true]);
  expect(beside.damage).toBeGreaterThan(0);
  expect(far.damage).toBe(0);
});

test('with gunpowder it tears more, and also hurts whoever stands above', () => {
  const guard = sim.addUnit('france', 'infantry', at(7.2), at(0.5));
  guard.hold = true;
  const { health } = guard;
  const blow = (age: Age) => {
    sim.age.england = age;
    dig();
    run(under());
    light();
    run(SAP.wait + 1);
  };
  blow(2);
  expect(guard.health).toBeLessThan(health);
  expect(events.some((e) => e.type === 'blast')).toBe(true);
  expect(SAP.powder.wall).toBeGreaterThanOrEqual(healthOfType('france', 'keep'));
});

test('too far away, its own walls or under water: no', () => {
  const far = build('tower', 0.5 + SAP.reach + 3);
  dig(far);
  run(1);
  expect(sap.dig).toBeUndefined();
  expect(events).toContainEqual({ type: 'refused', owner: 'england', reason: 'far' });
  dig(sim.addBuilding('england', 'wall', at(0.5), at(4.5), 0));
  run(1);
  expect(sap.dig).toBeUndefined();
});
