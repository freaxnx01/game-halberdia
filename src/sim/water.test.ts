import { beforeEach, describe, expect, test } from 'vitest';
import { BOAT_CAPACITY, FIGHTERS, GATHERERS, SCALE, START_STOCK } from './rules';
import { Sim, type SimEvent, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const LAKE = { x: 0, z: at(10), r: at(6) };
const fish = (key: string, x: number, z: number, amount = 300): Terrain['deposits'][number] => ({ key, resource: 'food', source: 'fish', x: at(x), z: at(z), r: at(0.4), amount });
const terrain = (...deposits: Terrain['deposits']): Terrain => ({ halfSize: at(32), circles: [], boxes: [], deposits, water: [LAKE] });
const wet = (u: { x: number; z: number }) => Math.hypot(u.x - LAKE.x, u.z - LAKE.z) < LAKE.r;
let sim: Sim;
let events: SimEvent[];
const run = (seconds: number, each: () => void = () => {}) => { for (let i = 0; i < seconds * 10; i++) { sim.tick(); events.push(...sim.takeEvents()); each(); } };
/** On the shore towards the origin: the front looks to +z, over the water. */
const DOCK = [0, at(3.5), 0] as const;
beforeEach(() => {
  events = [];
  sim = new Sim(terrain(fish('fish:0', 0, 10), fish('fish:1', 2, 11)));
});

describe('a lake', () => {
  test('citizens walk around it', () => {
    const unit = sim.addUnit('england', 'citizen', 0, at(1));
    sim.issue({ type: 'move', owner: 'england', units: [unit.id], targets: [[0, at(20)]] });
    run(80, () => expect(wet(unit)).toBe(false));
    expect(unit.z).toBe(at(20));
  });

  test('nothing but a dock can be built there', () => {
    expect(sim.canPlace('england', 'house', 0, at(10), 0)).toBe(false);
    expect(sim.canPlace('england', 'house', 0, at(4), 0)).toBe(false);
    expect(sim.canPlace('england', 'house', 0, at(1), 0)).toBe(true);
  });

  test('a dock stands on the shore and looks at the water', () => {
    expect(sim.canPlace('england', 'dock', ...DOCK)).toBe(true);
    expect(sim.canPlace('england', 'dock', DOCK[0], DOCK[1], 2)).toBe(false);
    expect(sim.canPlace('england', 'dock', 0, at(10), 0)).toBe(false);
    expect(sim.canPlace('england', 'dock', 0, 0, 0)).toBe(false);
    expect(sim.canPlace('england', 'dock', at(6.5), at(10), 3)).toBe(true);
  });
});

describe('fishing boats', () => {
  const launch = (count = 1) => {
    const dock = sim.addBuilding('england', 'dock', ...DOCK);
    sim.issue({ type: 'train', owner: 'england', building: dock.id, kind: 'fishing_boat', count });
    run(24 * count + 3);
    return { dock, boats: [...sim.units.values()].filter((u) => u.kind === 'fishing_boat') };
  };

  test('citizens build the dock, and it sends boats out on the water', () => {
    const unit = sim.addUnit('england', 'citizen', 0, 0);
    sim.issue({ type: 'place', owner: 'england', building: 'dock', x: DOCK[0], z: DOCK[1], turns: DOCK[2], units: [unit.id], queue: false });
    run(80);
    const dock = [...sim.buildings.values()][0]!;
    expect(dock.done).toBe(true);
    sim.issue({ type: 'train', owner: 'england', building: dock.id, kind: 'fishing_boat', count: 1 });
    run(27);
    const boat = [...sim.units.values()].find((u) => u.kind === 'fishing_boat')!;
    expect(wet(boat)).toBe(true);
    expect(sim.stock.england.wood).toBe(START_STOCK.wood - 150);
  });

  test('never leave the water, even when they are sent ashore', () => {
    const [boat] = launch().boats;
    for (const goal of [[0, at(20)], [at(20), at(10)], [0, 0]] as [number, number][]) {
      sim.issue({ type: 'move', owner: 'england', units: [boat!.id], targets: [goal] });
      run(20, () => expect(wet(boat!)).toBe(true));
    }
    expect(boat!.state).toBe('idle');
  });

  test('bring fish to the dock, again and again', () => {
    const [boat] = launch().boats;
    const before = sim.stock.england.food;
    sim.issue({ type: 'gather', owner: 'england', units: [boat!.id], deposit: [...sim.deposits.keys()][0]! });
    run(150, () => expect(wet(boat!)).toBe(true));
    expect(sim.stock.england.food).toBeGreaterThanOrEqual(before + 2 * BOAT_CAPACITY);
    expect((sim.stock.england.food - before) % BOAT_CAPACITY).toBe(0);
  });

  test('go on to the next shoal when one is full or empty', () => {
    sim = new Sim(terrain(fish('fish:0', 0, 10, 10), fish('fish:1', 2, 11)));
    sim.stock.england.wood = 1000;
    const { boats } = launch(GATHERERS.england.fish + 1);
    const [first, second] = [...sim.deposits.keys()];
    sim.issue({ type: 'gather', owner: 'england', units: boats.map((u) => u.id), deposit: first! });
    run(1);
    expect(boats.map((b) => b.gather)).toContain(second);
    run(60);
    expect(sim.deposits.has(first!)).toBe(false);
    expect(boats.every((b) => b.gather === second || b.state === 'idle')).toBe(true);
  });

  test('a rally point at a shoal lets them start by themselves', () => {
    const dock = sim.addBuilding('england', 'dock', ...DOCK);
    const shoal = [...sim.deposits.values()][0]!;
    sim.issue({ type: 'rally', owner: 'england', building: dock.id, x: shoal.x, z: shoal.z, deposit: shoal.id });
    sim.issue({ type: 'train', owner: 'england', building: dock.id, kind: 'fishing_boat', count: 1 });
    run(26);
    expect([...sim.units.values()][0]!.gather).toBe(shoal.id);
  });

  test('citizens cannot fish and boats cannot do the work of citizens', () => {
    sim = new Sim(terrain(fish('fish:0', 0, 10), { key: 'oak:0', resource: 'wood', x: at(3), z: 0, r: at(0.35), amount: 100 }));
    const [boat] = launch().boats;
    const citizen = sim.addUnit('england', 'citizen', 0, 0);
    const [shoal, tree] = [...sim.deposits.keys()];
    sim.issue({ type: 'gather', owner: 'england', units: [citizen.id], deposit: shoal! });
    sim.issue({ type: 'gather', owner: 'england', units: [boat!.id], deposit: tree! });
    sim.issue({ type: 'place', owner: 'england', building: 'house', x: at(8), z: 0, turns: 0, units: [boat!.id], queue: false });
    run(2);
    expect(citizen.gather).toBeNull();
    expect(boat!.gather).toBeNull();
    expect(sim.buildings.size).toBe(1);
  });

  test('do not fight; archers can hit them from the shore, swords cannot reach them', () => {
    const boat = sim.addUnit('england', 'fishing_boat', 0, at(7));
    const [archer, sword] = [sim.addUnit('france', 'archer', 0, at(-2)), sim.addUnit('france', 'infantry', at(1), at(-2))];
    sim.issue({ type: 'attack', owner: 'france', units: [archer.id, sword.id], target: boat.id });
    run(20);
    expect(boat.health).toBeLessThan(FIGHTERS.england.fishing_boat!.health);
    expect(boat.foe).toBeNull();
    expect(sword.foe).toBeNull();
    expect(wet(archer) || wet(sword)).toBe(false);
    expect(events.some((e) => e.type === 'refused' && e.reason === 'way')).toBe(true);
  });

  test('go on alike after saving', () => {
    const [boat] = launch().boats;
    sim.issue({ type: 'gather', owner: 'england', units: [boat!.id], deposit: [...sim.deposits.keys()][0]! });
    run(12);
    const other = Sim.restore(terrain(fish('fish:0', 0, 10), fish('fish:1', 2, 11)), JSON.parse(JSON.stringify(sim.save())));
    for (let i = 0; i < 600; i++) { sim.tick(); other.tick(); }
    expect(other.checksum()).toBe(sim.checksum());
  });
});

test('a burning ball goes out in the water', () => {
  sim = new Sim({ ...terrain(), hills: [{ x: 0, z: at(-4), top: at(1), r: at(5), height: at(2) }] });
  const ball = sim.addBuilding('england', 'fireball', 0, at(-3), 0);
  sim.issue({ type: 'roll', owner: 'england', building: ball.id, x: 0, z: at(10) });
  run(20, () => expect(sim.rollers.every((r) => r.z < at(6))).toBe(true));
  expect(events.some((e) => e.type === 'burst')).toBe(true);
});
