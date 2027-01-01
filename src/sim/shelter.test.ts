import { beforeEach, describe, expect, test } from 'vitest';
import { Opponent } from './opponent';
import { FIGHTERS, ROOM, SCALE, SHELTER } from './rules';
import { Sim, type SimBuilding, type SimUnit, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
let sim: Sim;
let terrain: Terrain;
let centre: SimBuilding;
let tree: number;
const run = (seconds: number, each: () => void = () => {}) => { for (let i = 0; i < seconds * 10; i++) { each(); sim.tick(); } };
const citizens = (n: number, x = -6) => Array.from({ length: n }, (_, i) => sim.addUnit('england', 'citizen', at(x), at(i * 0.5 - 2)));
const bell = (calm = false) => sim.issue({ type: 'bell', owner: 'england', calm });
const inside = (b = centre) => b.aboard?.length ?? 0;
beforeEach(() => {
  const deposits = [-1, 0, 1].map((k) => ({ key: `oak:${k + 1}`, resource: 'wood' as const, source: 'wood' as const, x: at(-9), z: at(k * 2), r: at(0.3), amount: 5000 }));
  terrain = { halfSize: at(24), circles: [], boxes: [], deposits };
  sim = new Sim(terrain);
  centre = sim.addBuilding('england', 'town_center', 0, 0, 0);
  tree = [...sim.deposits.keys()][0]!;
});

describe('the bell', () => {
  test('sends citizens inside with what they carry, and afterwards back to their work', () => {
    const [cutter, builder, idle] = citizens(3) as [SimUnit, SimUnit, SimUnit];
    const site = sim.addBuilding('england', 'house', at(-6), at(7), 0);
    site.damage = 700;
    sim.issue({ type: 'gather', owner: 'england', units: [cutter.id], deposit: tree });
    sim.issue({ type: 'construct', owner: 'england', units: [builder.id], building: site.id, queue: false });
    run(12);
    const { wood } = sim.stock.england;
    const load = cutter.load?.amount ?? 0;
    expect(load).toBeGreaterThan(0);
    bell();
    run(20);
    expect(inside()).toBe(3);
    expect(sim.units.size).toBe(0);
    expect(sim.sheltered('england')).toBe(3);
    expect(sim.population('england').now).toBe(3);
    expect(sim.stock.england.wood).toBeGreaterThanOrEqual(wood + load);
    bell(true);
    run(1);
    expect(inside()).toBe(0);
    expect(cutter.gather).not.toBeNull();
    expect(builder.jobs).toEqual([site.id]);
    expect(idle.state).toBe('idle');
    run(22);
    expect(cutter.load?.amount ?? 0).toBeGreaterThan(0);
  });

  test('also fills the towers when the centre is full, and says when there is no room; soldiers stay in the tower', () => {
    const tower = sim.addBuilding('england', 'tower', at(-4), at(8), 0);
    const archer = sim.addUnit('england', 'archer', at(-4), at(6));
    sim.issue({ type: 'board', owner: 'england', units: [archer.id], ship: tower.id });
    run(4);
    citizens(SHELTER.room + ROOM + 2);
    bell();
    run(30);
    expect(inside()).toBe(SHELTER.room);
    expect(inside(tower)).toBe(ROOM);
    expect(sim.units.size).toBe(3);
    expect(sim.takeEvents()).toContainEqual({ type: 'refused', owner: 'england', reason: 'shelter' });
    bell(true);
    run(1);
    expect(inside()).toBe(0);
    expect(tower.aboard!.map((u) => u.id)).toEqual([archer.id]);
  });

  test('calls back those who are still on their way', () => {
    const [cutter] = citizens(1, -8) as [SimUnit];
    sim.issue({ type: 'gather', owner: 'england', units: [cutter.id], deposit: tree });
    run(5);
    bell();
    run(1);
    expect(cutter.boards).toBe(centre.id);
    bell(true);
    run(5);
    expect(inside()).toBe(0);
    expect(cutter.gather).toBe(tree);
  });

  test('is not heard on the water nor by soldiers', () => {
    const sword = sim.addUnit('england', 'infantry', at(-3), 0);
    bell();
    run(10);
    expect(sim.units.has(sword.id)).toBe(true);
    sim.issue({ type: 'board', owner: 'england', units: [sword.id], ship: centre.id });
    run(10);
    expect(inside()).toBe(0);
  });
});

test('citizens shoot from the windows, an empty town centre does not', () => {
  const foe = sim.addUnit('france', 'infantry', at(5), 0);
  foe.hold = true;
  run(10);
  expect(foe.health).toBe(FIGHTERS.france.infantry!.health);
  citizens(6);
  bell();
  run(25);
  expect(foe.health).toBeLessThan(FIGHTERS.france.infantry!.health);
});

test('they come out when it falls, and a saved game remembers their work', () => {
  const [cutter] = citizens(1) as [SimUnit];
  sim.issue({ type: 'gather', owner: 'england', units: [cutter.id], deposit: tree });
  run(3);
  bell();
  run(12);
  expect(inside()).toBe(1);
  const again = Sim.restore(terrain, JSON.parse(JSON.stringify(sim.save())));
  expect(again.checksum()).toBe(sim.checksum());
  again.issue({ type: 'bell', owner: 'england', calm: true });
  again.tick();
  again.tick();
  expect(again.units.get(cutter.id)?.gather).toBe(tree);
});

test('the computer hides its citizens from raiders and sends them back to work', () => {
  const people = citizens(8);
  const player = new Opponent('england', 'normal');
  run(10, () => player.think(sim));
  const raiders = Array.from({ length: 5 }, (_, i) => sim.addUnit('france', 'cavalry', at(-8), at(i - 2)));
  let hidden = 0;
  run(25, () => { player.think(sim); hidden = Math.max(hidden, inside()); });
  expect(hidden).toBeGreaterThan(2);
  for (const r of raiders) sim.units.delete(r.id);
  run(6, () => player.think(sim));
  expect(inside()).toBe(0);
  expect(people.filter((u) => sim.units.has(u.id)).length).toBeGreaterThan(2);
});
