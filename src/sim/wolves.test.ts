import { expect, test } from 'vitest';
import { FIGHTERS, SCALE, TICKS_PER_SECOND, WOLVES, isWolf, type Civ } from './rules';
import { Sim, type SimEvent, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const wood = (x: number) => Array.from({ length: 9 }, (_, i) => ({ key: `tree:${x}:${i}`, resource: 'wood' as const, source: 'wood' as const, x: at(x + (i % 3) * 1.6), z: at((Math.floor(i / 3) - 1) * 1.6), r: at(0.2), amount: 100 }));
const land = (): Terrain => ({ halfSize: at(40), circles: [], deposits: [...wood(-9), ...wood(5.8)] as never, boxes: [] });
const add = (sim: Sim, owner: Civ, kind: string, x: number, z = 0) => sim.addUnit(owner, kind, at(x), at(z))!;
const run = (sim: Sim, seconds: number): SimEvent[] => { const all: SimEvent[] = []; for (let i = 0; i < seconds * TICKS_PER_SECOND; i++) { sim.tick(); all.push(...sim.takeEvents()); } return all; };
const pack = (sim: Sim) => [...sim.deposits.values()].filter((d) => isWolf(d.key));
function start(): Sim {
  const sim = new Sim(land());
  for (const [civ, x] of [['england', -22], ['france', 22]] as const) sim.addBuilding(civ, 'town_center', at(x), 0, 0)!.done = true;
  sim.issue({ type: 'wolves', on: true });
  run(sim, 0.1);
  return sim;
}

test('a pack for each village, equally far away, and none when they are switched off', () => {
  const sim = start();
  expect(pack(sim)).toHaveLength(2 * WOLVES.pack);
  const [a, b] = [pack(sim)[0]!.animal!.home, pack(sim).at(-1)!.animal!.home];
  expect(Math.abs(Math.abs(a[0] + at(22)) - Math.abs(b[0] - at(22)))).toBeLessThan(at(3));
  sim.issue({ type: 'wolves', on: false });
  run(sim, 0.1);
  expect(pack(sim)).toHaveLength(0);
  expect(pack(new Sim(land()))).toHaveLength(0);
});

test('they go for a citizen who comes too near, and he runs home', () => {
  const sim = start();
  const [x, z] = pack(sim)[0]!.animal!.home;
  const man = sim.addUnit('england', 'citizen', x - at(1.5), z)!;
  const far = sim.addUnit('england', 'citizen', x, z + at(14))!;
  const events = run(sim, 25);
  expect(events.some((e) => e.type === 'wolves' && e.owner === 'england')).toBe(true);
  const full = FIGHTERS.england.citizen!.health;
  expect(man.health).toBeLessThan(full);
  expect(man.health).toBeGreaterThan(0);
  expect(Math.hypot(man.x + at(22), man.z)).toBeLessThan(at(5));
  expect(far.health).toBe(full);
  expect(pack(sim).every((d) => d.animal!.angry === undefined)).toBe(true);
});

test('they leave a troop alone, and soldiers drive them away for good', () => {
  const sim = start();
  const [wolf] = pack(sim);
  const [x, z] = wolf!.animal!.home;
  const men = Array.from({ length: WOLVES.fear }, (_, i) => sim.addUnit('england', 'infantry', x - at(2.2), z + at((i - 2) * 0.5))!);
  expect(run(sim, 8).some((e) => e.type === 'wolves')).toBe(false);
  const key = wolf!.key;
  const events: SimEvent[] = [];
  for (let i = 0; i < 12 && pack(sim).some((d) => d.key === key); i++) {
    const next = pack(sim).find((d) => d.key === key && d.animal!.leaves === undefined);
    if (next) sim.issue({ type: 'stalk', owner: 'england', units: men.map((u) => u.id), deposit: next.id });
    events.push(...run(sim, 5));
  }
  expect(pack(sim).filter((d) => d.key === key)).toHaveLength(0);
  expect(events.filter((e) => e.type === 'wolvesGone')).toHaveLength(1);
  expect(sim.dens()).toHaveLength(WOLVES.pack);
  expect(men.every((u) => u.health > 0)).toBe(true);
});

test('nobody hunts them for meat, and nobody works beside them on his own', () => {
  const sim = start();
  const man = add(sim, 'england', 'citizen', -20);
  sim.issue({ type: 'gather', owner: 'england', units: [man.id], deposit: pack(sim)[0]!.id });
  run(sim, 1);
  expect(man.gather).toBeNull();
});

test('a saved game goes on alike', () => {
  const sim = start();
  const [x, z] = pack(sim)[0]!.animal!.home;
  sim.addUnit('england', 'infantry', x - at(1.5), z);
  run(sim, 3);
  const copy = Sim.restore(land(), JSON.parse(JSON.stringify(sim.save())));
  for (let i = 0; i < 200; i++) { sim.tick(); copy.tick(); }
  expect(copy.wolves).toBe(true);
  expect(copy.checksum()).toBe(sim.checksum());
});
