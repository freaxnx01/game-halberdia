import { expect, test } from 'vitest';
import { hullOf, SCALE } from './rules';
import { Sim, type SimUnit, type Terrain } from './sim';

const at = (n: number) => Math.round(n * SCALE);
const sea: Terrain = { halfSize: at(40), circles: [], deposits: [], boxes: [], water: [{ x: 0, z: 0, r: at(38) }], from: 4 };
/** Do the hulls overlap, seen as narrow boxes along the way they sail? */
function overlap(a: SimUnit, b: SimUnit): boolean {
  const corners = (u: SimUnit) => {
    const [long, wide] = hullOf(u.kind).map((n) => n * SCALE * 0.8) as [number, number];
    const [fx, fz] = u.bow ?? [1, 0];
    return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, k]) => [u.x + fx * long * i! - fz * wide * k!, u.z + fz * long * i! + fx * wide * k!] as const);
  };
  const [p, q] = [corners(a), corners(b)];
  return [a, b].every(({ bow: [fx, fz] = [1, 0] }) => [[fx, fz], [-fz, fx]].every(([x, z]) => {
    const [s, t] = [p, q].map((all) => all.map(([cx, cz]) => cx * x! + cz * z!));
    return Math.max(...s!) > Math.min(...t!) && Math.max(...t!) > Math.min(...s!);
  }));
}
/** The share of the time in which any two of them overlap. */
function sail(sim: Sim, ships: SimUnit[], seconds: number): number {
  let bad = 0;
  for (let i = 0; i < seconds * 10; i++) {
    sim.tick();
    if (ships.some((a, k) => ships.slice(k + 1).some((b) => sim.units.has(a.id) && sim.units.has(b.id) && overlap(a, b)))) bad++;
  }
  return bad / (seconds * 10);
}
const go = (sim: Sim, ships: SimUnit[], targets: [number, number][], fight = false) => sim.issue({ type: 'move', owner: ships[0]!.owner, units: ships.map((u) => u.id), targets: targets.map(([x, z]) => [at(x), at(z)]), ...(fight ? { fight: true } : {}) });

test('two cruisers that meet head on pass each other and both arrive', () => {
  const sim = new Sim(sea);
  const [a, b] = [sim.addUnit('england', 'cruiser', at(-12), 0), sim.addUnit('england', 'cruiser', at(12), 0)];
  go(sim, [a], [[12, 0]]);
  go(sim, [b], [[-12, 0]]);
  expect(sail(sim, [a, b], 60)).toBe(0);
  expect(Math.hypot(a.x - at(12), a.z)).toBeLessThan(at(1));
  expect(Math.hypot(b.x + at(12), b.z)).toBeLessThan(at(1));
});

test('a ship steers around one that lies there', () => {
  const sim = new Sim(sea);
  const [still, moves] = [sim.addUnit('england', 'cruiser', 0, 0), sim.addUnit('england', 'warship', at(-10), 0)];
  sim.tick();
  go(sim, [moves], [[10, 0]]);
  expect(sail(sim, [still, moves], 60)).toBeLessThan(0.02);
  expect(moves.x).toBeGreaterThan(at(9));
});

test('ships sent to one place lie side by side there and keep still', () => {
  const sim = new Sim(sea);
  const ships = [0, 1, 2, 3].map((i) => sim.addUnit('england', 'cruiser', at(-14), at(i * 3 - 4.5)));
  go(sim, ships, ships.map(() => [6, 0]));
  sail(sim, ships, 70);
  expect(sail(sim, ships, 5)).toBe(0);
  const places = ships.map((u) => [u.x, u.z]);
  sail(sim, ships, 3);
  expect(ships.map((u) => [u.x, u.z])).toEqual(places);
  expect(ships.every((u) => u.state === 'idle')).toBe(true);
});

test('fleets that fight do not sail through each other', () => {
  const sim = new Sim(sea);
  const mine = [0, 1, 2].map((i) => sim.addUnit('england', 'cruiser', at(-14), at(i * 4 - 4)));
  const theirs = [0, 1, 2].map((i) => sim.addUnit('france', 'cruiser', at(14), at(i * 4 - 4)));
  go(sim, mine, mine.map((_, i) => [14, i * 4 - 4]), true);
  go(sim, theirs, theirs.map((_, i) => [-14, i * 4 - 4]), true);
  expect(sail(sim, [...mine, ...theirs], 40)).toBeLessThan(0.02);
});

test('nobody is pushed ashore', () => {
  const sim = new Sim({ ...sea, water: [{ x: 0, z: 0, r: at(7) }] });
  const ships = Array.from({ length: 6 }, () => sim.addUnit('england', 'warship', at(3), 0));
  for (let i = 0; i < 200; i++) {
    sim.tick();
    for (const u of ships) expect(sim.isWater(u.x, u.z)).toBe(true);
  }
});

test.each(['torpedo_boat', 'cruiser', 'fishing_boat', 'transport'])('%s: whole fleets that sail past each other never touch', (kind) => {
  for (const shift of [0, 0.4, 0.9]) {
    const sim = new Sim(sea);
    const west = [0, 1, 2].map((i) => sim.addUnit('england', kind, at(-12), at(i * 2.6 - 2.6)));
    const east = [0, 1, 2].map((i) => sim.addUnit('england', kind, at(12), at(i * 2.6 - 2.6 + shift)));
    go(sim, west, west.map((_, i) => [12, i * 2.6 - 2.6]));
    go(sim, east, east.map((_, i) => [-12, i * 2.6 - 2.6 + shift]));
    expect(sail(sim, [...west, ...east], 40), `${shift}`).toBeLessThan(0.01);
  }
});

test('in a narrow strait two fleets fight without lying on top of each other', () => {
  let [bad, n] = [0, 0];
  for (const shift of [0, 0.5, 1]) {
    const sim = new Sim({ ...sea, water: Array.from({ length: 30 }, (_, i) => ({ x: at(Math.sin(i / 4) * 1.5), z: at(-22 + i * 1.5), r: at(4.6) })) });
    const fleet = (owner: 'england' | 'france', side: number) => [
      ...[-1, 1].map((k) => sim.addUnit(owner, 'cruiser', at(k * 1.6), at(side * 13))),
      ...[-1.8, 0, 1.8].map((k) => sim.addUnit(owner, 'torpedo_boat', at(k), at(side * 8 + shift))),
    ];
    const [mine, theirs] = [fleet('england', 1), fleet('france', -1)];
    go(sim, mine, mine.map((_, i) => [i - 2, -4]), true);
    go(sim, theirs, theirs.map((_, i) => [i - 2, 4]), true);
    const all = [...mine, ...theirs];
    for (let i = 0; i < 250; i++) {
      sim.tick();
      if (i < 20) continue;
      const here = all.filter((u) => sim.units.has(u.id));
      n++;
      if (here.some((a, k) => here.slice(k + 1).some((b) => overlap(a, b)))) bad++;
    }
  }
  expect(bad / n).toBeLessThan(0.05);
});
