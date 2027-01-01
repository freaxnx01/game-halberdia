import { expect, test } from 'vitest';
import { ALL_CIVS, DRUID, FIGHTERS, SCALE, TICKS_PER_SECOND, TRAINING, isPeaceful, type Civ } from './rules';
import { Sim, type SimEvent, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const land = (): Terrain => ({ halfSize: at(24), circles: [], deposits: [], boxes: [] });
const add = (sim: Sim, owner: Civ, kind: string, x: number, z = 0) => sim.addUnit(owner, kind, at(x), at(z))!;
const run = (sim: Sim, seconds: number): SimEvent[] => { const all: SimEvent[] = []; for (let i = 0; i < seconds * TICKS_PER_SECOND; i++) { sim.tick(); all.push(...sim.takeEvents()); } return all; };

test('only Picts and Irish have druids, and these do not fight', () => {
  expect(ALL_CIVS.filter((civ) => 'druid' in TRAINING[civ]).sort()).toEqual(['irish', 'picts']);
  expect(isPeaceful('druid')).toBe(true);
  const sim = new Sim(land());
  const [druid, foe] = [add(sim, 'irish', 'druid', 0), add(sim, 'vikings', 'citizen', 1)];
  run(sim, 8);
  expect(druid.foe).toBeNull();
  expect(foe.health).toBe(FIGHTERS.vikings.citizen!.health);
});

test('he heals the wounded beside him, two of them no faster than one', () => {
  const heal = (druids: number) => {
    const sim = new Sim(land());
    for (let i = 0; i < druids; i++) add(sim, 'picts', 'druid', 0, i * 0.6);
    const [near, far, foe] = [add(sim, 'picts', 'infantry', 1.5), add(sim, 'picts', 'infantry', 9), add(sim, 'irish', 'citizen', -1.5)];
    for (const u of [near, far, foe]) Object.assign(u, { health: 100, hold: true });
    run(sim, 10);
    expect(far.health).toBe(100);
    expect(foe.health).toBe(100);
    return near.health;
  };
  expect(heal(1)).toBe(100 + 10 * DRUID.life);
  expect(heal(2)).toBe(heal(1));
});

const siege = (withDruid: boolean, inside = false) => {
  const sim = new Sim(land());
  const man = add(sim, 'picts', 'pikeman', 0);
  if (withDruid) add(sim, 'picts', 'druid', -1);
  man.hold = true;
  man.health = 100000;
  for (let i = 0; i < 4; i++) add(sim, 'saxons', 'archer', inside ? 1.5 : 3.8, i * 0.5 - 0.8).hold = true;
  const events = run(sim, 3);
  const before = man.health;
  run(sim, 7);
  return { sim, events, lost: before - man.health };
};

test('when they are shot at he calls a fog, in which arrows do much less', () => {
  const [open, hidden] = [siege(false), siege(true)];
  expect(open.events.some((e) => e.type === 'mist')).toBe(false);
  expect(hidden.events.filter((e) => e.type === 'mist')).toHaveLength(1);
  expect(open.lost).toBeGreaterThan(0);
  expect(hidden.lost).toBeLessThan(open.lost * 0.55);
  // whoever has come into the fog sees them
  expect(siege(true, true).lost).toBeGreaterThan(hidden.lost);
});

test('the fog lifts, and it takes a while until he can do it again', () => {
  const { sim } = siege(true);
  expect(sim.mists).toHaveLength(1);
  run(sim, DRUID.fog.lasts);
  expect(sim.mists).toHaveLength(0);
  expect(run(sim, DRUID.fog.rest).filter((e) => e.type === 'mist')).toHaveLength(1);
});

test('he stays with whom he is told to, and a saved game goes on alike', () => {
  const sim = new Sim(land());
  const [druid, man] = [add(sim, 'irish', 'druid', 0), add(sim, 'irish', 'infantry', 2)];
  sim.issue({ type: 'guard', owner: 'irish', units: [druid.id], ward: man.id });
  run(sim, 1);
  sim.issue({ type: 'move', owner: 'irish', units: [man.id], targets: [[at(12), 0]] } as never);
  run(sim, 30);
  expect(Math.hypot(druid.x - man.x, druid.z - man.z)).toBeLessThan(at(3));
  const { sim: fight } = siege(true);
  const copy = Sim.restore(land(), JSON.parse(JSON.stringify(fight.save())));
  expect(copy.mists).toEqual(fight.mists);
  for (let i = 0; i < 100; i++) { fight.tick(); copy.tick(); }
  expect(copy.checksum()).toBe(fight.checksum());
});
