import { describe, expect, test } from 'vitest';
import { BUILDINGS, healthOfType, SCALE, TOWERS, type Civ } from './rules';
import { healthOf, Sim, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(16), circles: [], deposits: [], boxes: [] };
const add = (sim: Sim, owner: Civ, kind: string, x: number, z = 0) => sim.addUnit(owner, kind, at(x), at(z));
const run = (sim: Sim, seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };
const line = (x: number, from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i): [number, number] => [at(x), at(from + i)]);
/** A wall across the whole map at x = 0, with a gate in the middle. */
function closed(owner: Civ, gate = true): Sim {
  const sim = new Sim(empty);
  for (const [x, z] of line(0, -16, 15)) if (!gate || Math.abs(z + at(0.5)) > at(1)) sim.addBuilding(owner, 'wall', x, z + at(0.5), 0);
  if (gate) sim.addBuilding(owner, 'gate', 0, 0, 0);
  return sim;
}

describe('walls', () => {
  test('a line is one order: every free piece is paid and built one after the other', () => {
    const sim = new Sim(empty);
    const builder = add(sim, 'france', 'citizen', -2);
    sim.addBuilding('france', 'house', at(4), at(3), 0);
    sim.issue({ type: 'wall', owner: 'france', units: [builder.id], cells: line(4, -2, 4), queue: false });
    const { stone } = sim.stock.france;
    sim.tick();
    const walls = () => [...sim.buildings.values()].filter((b) => b.type === 'wall');
    expect(walls().map((b) => b.z / SCALE)).toEqual([-2, -1, 0, 1]);
    expect(stone - sim.stock.france.stone).toBe(4 * BUILDINGS.france.wall.cost.stone!);
    run(sim, 80);
    expect(walls().every((b) => b.done)).toBe(true);
  });

  test('without stone the line ends early', () => {
    const sim = new Sim(empty);
    const builder = add(sim, 'england', 'citizen', -2);
    sim.stock.england.stone = 25;
    sim.issue({ type: 'wall', owner: 'england', units: [builder.id], cells: line(4, -2, 4), queue: false });
    sim.tick();
    expect(sim.buildings.size).toBe(2);
    expect(sim.takeEvents()).toContainEqual({ type: 'refused', owner: 'england', reason: 'resources' });
  });

  test('only the own side gets through the gate', () => {
    const sim = closed('england');
    const [own, foe] = [add(sim, 'england', 'infantry', -3, 6), add(sim, 'france', 'infantry', -3, -6)];
    for (const u of [own, foe]) sim.issue({ type: 'move', owner: u.owner, units: [u.id], targets: [[at(4), u.z]] });
    foe.hold = own.hold = true;
    run(sim, 30);
    expect(own.x).toBe(at(4));
    expect(foe.x).toBeLessThan(0);
  });

  test('a gate still being built is closed for everybody', () => {
    const sim = closed('england');
    const gate = [...sim.buildings.values()].find((b) => b.type === 'gate')!;
    Object.assign(gate, { done: false, work: 0 });
    const own = add(sim, 'england', 'infantry', -3);
    sim.issue({ type: 'move', owner: 'england', units: [own.id], targets: [[at(4), 0]] });
    run(sim, 10);
    expect(own.x).toBeLessThan(0);
    gate.work = gate.needed - 1;
    run(sim, 1);
    sim.issue({ type: 'move', owner: 'england', units: [own.id], targets: [[at(4), 0]] });
    run(sim, 20);
    expect(own.x).toBe(at(4));
  });

  test('a breach lets the enemy in', () => {
    const sim = closed('england');
    const gate = [...sim.buildings.values()].find((b) => b.type === 'gate')!;
    const foe = add(sim, 'france', 'infantry', -3);
    gate.damage = healthOfType('england', 'gate') - 1;
    sim.issue({ type: 'attack', owner: 'france', units: [foe.id], target: gate.id });
    run(sim, 10);
    expect(sim.buildings.has(gate.id)).toBe(false);
    sim.issue({ type: 'move', owner: 'france', units: [foe.id], targets: [[at(4), 0]] });
    run(sim, 20);
    expect(foe.x).toBe(at(4));
  });

  test('gates and towers replace the own wall below them, nothing else', () => {
    const sim = closed('england', false);
    const place = (building: 'gate' | 'tower' | 'house', x: number, z: number, turns = 0) => sim.canPlace('england', building, at(x), at(z), turns);
    expect(place('gate', 0, 0)).toBe(true);
    expect(place('gate', 0, 0, 1)).toBe(false); // across the wall: covers no piece whole
    expect(place('tower', 0, 3.5)).toBe(true);
    expect(place('tower', 0, 3)).toBe(false);
    expect(place('house', 0, 3.5)).toBe(false);
    expect(sim.canPlace('france', 'gate', 0, 0, 0)).toBe(false);
    const builder = add(sim, 'england', 'citizen', -2);
    const before = sim.buildings.size;
    sim.issue({ type: 'place', owner: 'england', building: 'gate', x: 0, z: 0, turns: 0, units: [builder.id], queue: false });
    sim.tick();
    expect(sim.buildings.size).toBe(before - 1);
  });

  test('French walls take more, and the own side can tear them down', () => {
    expect(healthOfType('france', 'wall')).toBeGreaterThan(2 * healthOfType('england', 'wall'));
    const sim = closed('england');
    const [wall] = sim.buildings.values();
        sim.issue({ type: 'demolish', owner: 'france', building: wall!.id });
    sim.tick();
    expect(sim.buildings.has(wall!.id)).toBe(true);
    sim.issue({ type: 'demolish', owner: 'england', building: wall!.id });
    sim.tick();
    expect(sim.buildings.has(wall!.id)).toBe(false);
    expect(healthOf(wall!)).toBe(0);
  });

  test('do not save anybody from defeat', () => {
    const sim = closed('england');
    sim.addBuilding('england', 'tower', at(5), 0, 0);
    expect(sim.isBeaten('england')).toBe(true);
  });
});

describe('towers', () => {
  test('shoot at the nearest enemy in range by themselves, over and over', () => {
    const sim = new Sim(empty);
    sim.addBuilding('england', 'tower', 0, 0, 0);
    const [near, far] = [add(sim, 'france', 'citizen', 5), add(sim, 'france', 'citizen', 9)];
    const own = add(sim, 'england', 'citizen', 2);
    const { health } = near;
    run(sim, 3);
    expect(health - near.health).toBe(TOWERS.england.attack);
    expect([far.health, own.health]).toEqual([health, 400]);
    run(sim, 30);
    expect(sim.units.has(near.id)).toBe(false);
    expect(sim.units.has(far.id)).toBe(true);
  });

  test('hit every kind of soldier alike', () => {
    for (const kind of ['infantry', 'archer', 'cavalry']) {
      const sim = new Sim(empty);
      sim.addBuilding('england', 'tower', 0, 0, 0);
      const foe = add(sim, 'france', kind, 5);
      foe.hold = true;
      const { health } = foe;
      run(sim, 3);
      expect(health - foe.health).toBe(60);
    }
  });

  test('do nothing before they are finished', () => {
    const sim = new Sim(empty);
    const tower = sim.addBuilding('england', 'tower', 0, 0, 0);
    Object.assign(tower, { done: false, work: 0 });
    const foe = add(sim, 'france', 'citizen', 3);
    run(sim, 3);
    expect(foe.health).toBe(325);
  });

  test('are attacked by soldiers they hit, and by those who fight their way', () => {
    const sim = new Sim(empty);
    const tower = sim.addBuilding('england', 'tower', 0, 0, 0);
    const idle = add(sim, 'france', 'infantry', 5);
    const passing = add(sim, 'france', 'cavalry', -12, 2);
    sim.issue({ type: 'move', owner: 'france', units: [passing.id], targets: [[at(12), at(2)]], fight: true });
    run(sim, 14);
    expect(idle.foe ?? tower.id).toBe(tower.id);
    expect(passing.foe).toBe(tower.id);
  });
});
