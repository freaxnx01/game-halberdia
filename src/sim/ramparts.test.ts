import { beforeEach, describe, expect, test } from 'vitest';
import { FIGHTERS, SCALE } from './rules';
import { Sim, type SimBuilding, type SimUnit, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(16), circles: [], deposits: [], boxes: [] };
let sim: Sim;
let walls: SimBuilding[];
const add = (kind: string, x: number, z = 0, owner: 'england' | 'france' = 'england') => sim.addUnit(owner, kind, at(x), at(z));
const run = (seconds: number) => { for (let i = 0; i < seconds * 10; i++) sim.tick(); };
const climb = (wall: SimBuilding, ...units: SimUnit[]) => { sim.issue({ type: 'board', owner: 'england', units: units.map((u) => u.id), ship: wall.id }); run(8); };
const lost = (u: SimUnit) => FIGHTERS[u.owner][u.kind]!.health - u.health;

beforeEach(() => {
  sim = new Sim(empty);
  walls = Array.from({ length: 5 }, (_, i) => sim.addBuilding('england', 'wall', 0, at(i - 2), 0));
});

describe('archers on a wall', () => {
  test('climb up, two on each piece, the others beside them', () => {
    const men = Array.from({ length: 6 }, (_, i) => add('archer', -2, i * 0.5 - 1));
    climb(walls[2]!, ...men);
    const on = men.map((u) => u.post!.wall);
    expect(on.filter((id) => id === walls[2]!.id)).toHaveLength(2);
    expect(new Set(on).size).toBe(3);
    expect(new Set(men.map((u) => `${u.x},${u.z}`)).size).toBe(6);
    for (const u of men) expect(u.x).toBe(0);
    expect(sim.population('england').now).toBe(6);
  });

  test('swordsmen, riders and others do not, and there is an end to the room', () => {
    const [sword, rider, citizen] = [add('infantry', -2), add('cavalry', -3), add('citizen', -2, 1)];
    climb(walls[2]!, sword, rider, citizen);
    for (const u of [sword, rider, citizen]) expect(u.post ?? null).toBeNull();
    sim.takeEvents();
    climb(walls[2]!, ...Array.from({ length: 11 }, (_, i) => add('archer', -2 - (i % 2), i * 0.5 - 2.5)));
    expect([...sim.units.values()].filter((u) => u.post)).toHaveLength(10);
    expect(sim.takeEvents()).toContainEqual({ type: 'refused', owner: 'england', reason: 'rampart' });
  });

  test('stay up there while they shoot, further than from the ground', () => {
    const archer = add('archer', -1);
    climb(walls[2]!, archer);
    const { x, z } = archer;
    const foe = add('infantry', FIGHTERS.england.archer!.range + 0.7, 0, 'france');
    foe.hold = true;
    run(8);
    expect(lost(foe)).toBeGreaterThan(0);
    foe.x = foe.lastX = at(12);
    run(3);
    expect([archer.x, archer.z, archer.state]).toEqual([x, z, 'idle']);
    sim.issue({ type: 'stop', owner: 'england', units: [archer.id] });
    run(1);
    expect(archer.post).toBeTruthy();
  });

  test('shoot at whom they are told to, and only climb down for one out of reach', () => {
    const archer = add('archer', -1);
    climb(walls[2]!, archer);
    const [near, far] = [add('infantry', 2, 0, 'france'), add('infantry', 5, 0, 'france')];
    near.hold = far.hold = true;
    near.health = far.health = 1e6;
    sim.issue({ type: 'attack', owner: 'england', units: [archer.id], target: far.id });
    run(5);
    expect(archer.post).toBeTruthy();
    expect(far.health).toBeLessThan(1e6);
    expect(near.health).toBe(1e6);
  });

  test('no sword reaches them: whoever tries has to take the wall down', () => {
    const archer = add('archer', -1);
    climb(walls[2]!, archer);
    const foe = add('infantry', 2, 0, 'france');
    foe.health = 1e6;
    sim.issue({ type: 'attack', owner: 'france', units: [foe.id], target: archer.id });
    run(12);
    expect(lost(archer)).toBe(0);
    expect(walls.some((w) => w.damage > 0)).toBe(true);
    for (const w of walls) if (w.damage) w.damage = 1e6;
    run(4);
    expect(archer.post ?? null).toBeNull();
    expect(sim.units.has(archer.id)).toBe(true);
  });

  test('arrows do only half the harm to them', () => {
    const shot = (up: boolean) => {
      sim = new Sim(empty);
      const wall = sim.addBuilding('england', 'wall', 0, 0, 0);
      const man = add('archer', -1);
      if (up) climb(wall, man);
      man.struck = 1e9; // does not shoot back
      man.hold = true;
      const foe = add('archer', 3, 0, 'france');
      foe.hold = true;
      run(12);
      return lost(man);
    };
    const below = shot(false);
    expect(below).toBeGreaterThan(0);
    expect(shot(true)).toBeLessThanOrEqual(Math.ceil(below * 0.6));
  });

  test('climb down on the side they came from when they are sent somewhere', () => {
    const archer = add('archer', -2);
    climb(walls[2]!, archer);
    sim.issue({ type: 'move', owner: 'england', units: [archer.id], targets: [[at(-6), 0]] });
    run(0.3);
    expect(archer.post ?? null).toBeNull();
    expect(archer.x).toBeLessThan(at(-0.5));
    run(8);
    expect(archer.x).toBeLessThan(at(-5));
    climb(walls[2]!, archer);
    run(3);
    expect(archer.post).toBeTruthy();
    sim.issue({ type: 'leave', owner: 'england', building: walls[2]!.id });
    run(0.3);
    expect(archer.x).toBeLessThan(at(-0.5));
  });

  test('a saved game goes on with them up there', () => {
    climb(walls[2]!, add('archer', -1), add('archer', -1, 1));
    add('infantry', 5, 0, 'france');
    const later = Sim.restore(empty, JSON.parse(JSON.stringify(sim.save())));
    for (let i = 0; i < 80; i++) { sim.tick(); later.tick(); }
    expect(later.checksum()).toBe(sim.checksum());
    expect([...later.units.values()].filter((u) => u.post)).toHaveLength(2);
  });
});

describe('archers on a gate', () => {
  let gate: SimBuilding;
  beforeEach(() => {
    sim = new Sim(empty);
    gate = sim.addBuilding('england', 'gate', 0, 0, 0);
    walls = [-1.5, 1.5].map((z) => sim.addBuilding('england', 'wall', 0, at(z), 0));
  });

  test('four stand above it side by side, the next ones on the wall beside it', () => {
    const men = Array.from({ length: 6 }, (_, i) => add('archer', -2, i * 0.5 - 1));
    climb(gate, ...men);
    const above = men.filter((u) => u.post?.wall === gate.id);
    expect(above).toHaveLength(4);
    expect(new Set(above.map((u) => u.z)).size).toBe(4);
    for (const u of above) expect([u.x, Math.abs(u.z) < at(1)]).toEqual([0, true]);
    expect(men.filter((u) => walls.some((w) => w.id === u.post?.wall))).toHaveLength(2);
  });

  test('from the wall it goes on to the gate as well', () => {
    const men = Array.from({ length: 4 }, (_, i) => add('archer', -2, i * 0.5 - 2));
    climb(walls[0]!, ...men);
    expect(men.filter((u) => u.post?.wall === gate.id)).toHaveLength(2);
  });

  test('people still walk through below them, and the archers come down again', () => {
    const archer = add('archer', -2);
    climb(gate, archer);
    const walker = add('infantry', -3);
    sim.issue({ type: 'move', owner: 'england', units: [walker.id], targets: [[at(3), 0]] });
    let aside = 0;
    for (let i = 0; i < 120; i++) { sim.tick(); aside = Math.max(aside, Math.abs(walker.z)); }
    expect(walker.x).toBe(at(3));
    expect(aside).toBeLessThan(at(1));
    expect(archer.post).toBeTruthy();
    sim.issue({ type: 'leave', owner: 'england', building: gate.id });
    run(0.3);
    expect(archer.x).toBeLessThan(0);
  });
});
