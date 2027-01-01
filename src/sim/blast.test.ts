import { expect, test } from 'vitest';
import { BLAST, FIGHTERS, FUSE_SECONDS, SCALE, healthOfType, type BuildingType, type Civ } from './rules';
import { Sim, type SimBuilding, type SimEvent, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const empty: Terrain = { halfSize: at(24), circles: [], deposits: [], boxes: [] };
const unit = (sim: Sim, owner: Civ, kind: string, x: number, z = 0) => sim.addUnit(owner, kind, at(x), at(z));
const put = (sim: Sim, owner: Civ, type: BuildingType, x: number, z = 0): SimBuilding => sim.addBuilding(owner, type, at(x), at(z), 0);
const run = (sim: Sim, ticks: number): SimEvent[] => { const all: SimEvent[] = []; for (let i = 0; i < ticks; i++) { sim.tick(); all.push(...sim.takeEvents()); } return all; };
const blasts = (events: SimEvent[]) => events.filter((e) => e.type === 'blast').length;
const fuse = FUSE_SECONDS * 10;

test('the fuse burns for a while, then everybody near is hurt, friend and foe, the farther the less', () => {
  const sim = new Sim(empty);
  const keg = put(sim, 'england', 'powder', 0);
  const [near, middle, far, own] = [unit(sim, 'france', 'citizen', 1), unit(sim, 'france', 'citizen', 0, 2), unit(sim, 'france', 'citizen', 0, -6), unit(sim, 'england', 'citizen', -1)];
  const [a, b, c, d] = [near, middle, far, own].map((u) => u!.health);
  sim.issue({ type: 'light', owner: 'england', building: keg.id });
  expect(blasts(run(sim, fuse - 1))).toBe(0);
  expect([near!.health, own!.health]).toEqual([a, d]);
  expect(blasts(run(sim, 3))).toBe(1);
  expect(sim.buildings.has(keg.id)).toBe(false);
  expect(a! - near!.health).toBe(BLAST.powder.man);
  expect(own!.health).toBeLessThan(d!);
  expect(middle!.health).toBeLessThan(b!);
  expect(b! - middle!.health).toBeLessThan(a! - near!.health);
  expect(far!.health).toBe(c);
});

test('one keg sets off the next, one after the other', () => {
  const sim = new Sim(empty);
  const kegs = [0, 2, 4, 6].map((x) => put(sim, 'england', 'powder', x));
  const alone = put(sim, 'england', 'powder', 16);
  sim.issue({ type: 'light', owner: 'england', building: kegs[0]!.id });
  const first = run(sim, fuse + 2);
  expect(blasts(first)).toBeGreaterThan(0);
  expect(blasts(first)).toBeLessThan(4);
  expect(blasts(first) + blasts(run(sim, 20))).toBe(4);
  expect([...sim.buildings.keys()]).toEqual([alone.id]);
});

test('a petard breaks an English gate, but does little farther away', () => {
  const sim = new Sim(empty);
  const gate = put(sim, 'england', 'gate', 0);
  const house = put(sim, 'england', 'house', 5);
  const petard = put(sim, 'france', 'petard', -1);
  sim.issue({ type: 'light', owner: 'france', building: petard.id });
  const events = run(sim, fuse + 3);
  expect(BLAST.petard.wall).toBeGreaterThanOrEqual(healthOfType('england', 'gate'));
  expect(sim.buildings.has(gate.id)).toBe(false);
  expect(events.some((e) => e.type === 'destroyed' && e.building === 'gate')).toBe(true);
  expect(house.damage).toBe(0);
});

test('an own archer lights it from afar, and stops when it burns', () => {
  const sim = new Sim(empty);
  const keg = put(sim, 'england', 'powder', 0);
  const archer = unit(sim, 'england', 'archer', -5);
  const sword = unit(sim, 'england', 'infantry', -7);
  sim.issue({ type: 'attack', owner: 'england', units: [archer.id, sword.id], target: keg.id });
  expect(blasts(run(sim, 60))).toBe(1);
  expect(archer.state).toBe('idle');
  expect(archer.health).toBe(FIGHTERS.england.archer!.health);
  expect(sword.x).toBe(at(-7)); // no sword lights a fuse
});

test('arrows of the enemy set it off, swords only break it', () => {
  for (const [kind, x, expected] of [['archer', 5, 1], ['infantry', 2, 0]] as const) {
    const sim = new Sim(empty);
    const keg = put(sim, 'england', 'powder', 0);
    const foe = unit(sim, 'france', kind, x);
    sim.issue({ type: 'attack', owner: 'france', units: [foe.id], target: keg.id });
    expect(blasts(run(sim, 600))).toBe(expected);
    expect(sim.buildings.has(keg.id)).toBe(false);
  }
});

test('a burning trench beside it lights it, and the blast lights a trench', () => {
  const sim = new Sim(empty);
  const trench = put(sim, 'england', 'trench', 0);
  put(sim, 'england', 'powder', 1);
  const other = put(sim, 'england', 'trench', 2);
  sim.ignite(trench);
  expect(blasts(run(sim, 60))).toBe(1);
  expect(other.burning).toBeGreaterThan(sim.time);
});

test('only its owner can light it, only when it is finished, and only once', () => {
  const sim = new Sim(empty);
  const keg = put(sim, 'england', 'powder', 0);
  sim.issue({ type: 'light', owner: 'france', building: keg.id });
  run(sim, 1);
  expect(keg.fuse).toBeUndefined();
  keg.done = false;
  sim.issue({ type: 'light', owner: 'england', building: keg.id });
  run(sim, 1);
  expect(keg.fuse).toBeUndefined();
  keg.done = true;
  sim.issue({ type: 'light', owner: 'england', building: keg.id });
  run(sim, 1);
  const end = keg.fuse;
  sim.issue({ type: 'light', owner: 'england', building: keg.id });
  run(sim, 5);
  expect(keg.fuse).toBe(end);
});

test('it needs the age of gunpowder, and a game saved with a burning fuse goes on the same', () => {
  const sim = new Sim(empty);
  expect(sim.canPlace('england', 'powder', at(3), 0, 0)).toBe(true);
  const keg = put(sim, 'england', 'powder', 0);
  unit(sim, 'france', 'infantry', 2);
  sim.issue({ type: 'light', owner: 'england', building: keg.id });
  run(sim, 10);
  const again = Sim.restore(empty, JSON.parse(JSON.stringify(sim.save())));
  run(sim, fuse);
  run(again, fuse);
  expect(again.buildings.size).toBe(0);
  expect(again.checksum()).toBe(sim.checksum());
});

test('the blast throws people away from it, and for a moment they lie there', () => {
  const sim = new Sim(empty);
  const keg = put(sim, 'england', 'powder', 0);
  const [near, far, engine] = [unit(sim, 'france', 'cavalry', 1.6)!, unit(sim, 'france', 'infantry', 0, 9)!, unit(sim, 'france', 'ram', -1.6)!];
  sim.issue({ type: 'light', owner: 'england', building: keg.id });
  const events = run(sim, fuse + 2);
  const thrown = events.filter((e) => e.type === 'thrown');
  expect(thrown.map((e) => e.unit)).toEqual([near.id]);
  expect(near.x).toBeGreaterThan(at(1.9));
  expect(near.z).toBe(0);
  expect(far.z).toBe(at(9));
  expect(engine.x).toBe(at(-1.6));
  // an order has to wait until he is up again
  const { x } = near;
  sim.issue({ type: 'move', owner: 'france', units: [near.id], targets: [[at(10), 0]] });
  run(sim, 5);
  expect(near.x).toBe(x);
  run(sim, 40);
  expect(near.x).toBeGreaterThan(x + at(1));
});

test('nobody flies through a wall', () => {
  const sim = new Sim(empty);
  const keg = put(sim, 'england', 'powder', 0);
  for (const z of [-1, 0, 1]) put(sim, 'england', 'wall', 2.5, z);
  const man = unit(sim, 'france', 'cavalry', 1.5)!;
  sim.issue({ type: 'light', owner: 'england', building: keg.id });
  run(sim, fuse + 2);
  expect(man.x).toBeLessThan(at(2.5));
});

test('wild animals run from a blast, also those that nobody hunts, but not from one far away', () => {
  const names = ['deer', 'roe', 'sheep', 'boar'];
  const sim = new Sim({ ...empty, deposits: names.flatMap((name, i) => [
    { key: `${name}:0`, resource: 'food', source: 'hunt', x: at(4), z: at(i * 0.5 - 1), r: at(0.3), amount: 100 },
    { key: `${name}:1`, resource: 'food', source: 'hunt', x: at(20), z: at(i * 0.5 - 1), r: at(0.3), amount: 100 },
  ]) as Terrain['deposits'] });
  const keg = put(sim, 'england', 'powder', 0);
  sim.issue({ type: 'light', owner: 'england', building: keg.id });
  run(sim, fuse + 2);
  const wild = [...sim.deposits.values()].filter((d) => d.animal);
  expect(wild).toHaveLength(8);
  for (const d of wild) expect(d.animal!.fleeing, `${d.key} ${d.x}`).toBe(d.x < at(12));
  const before = new Map(wild.map((d) => [d.id, d.x]));
  run(sim, 40);
  for (const d of wild) if (before.get(d.id)! < at(12)) expect(d.x - before.get(d.id)!, d.key).toBeGreaterThan(at(1.5));
});
