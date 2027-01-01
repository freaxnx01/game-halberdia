import { seededRandom } from './random';
import type { RandomMap, Round } from './randomMap';

type At = { x: number; z: number };
const away = (a: At, b: At) => Math.hypot(a.x - b.x, a.z - b.z);

/** Where the deer and the boars graze, as seen from a village; x points at the enemy. */
const PASTURES = [[2, 10], [2, -10], [-7.5, 12], [-6.5, -11.5]] as const;
/** So much water lies between two islands, and between them and the edge of the map. */
const CHANNEL = 4.5;
/** Free from one edge of the map to the other: whales need room, and so do fleets. */
const LANE = 4.5;

export interface Islands extends RandomMap {
  /** What rises out of the sea: circles that overlap, one list for each island. */
  land: Round[][];
  /** The open lane in the middle, from edge to edge. */
  lane: Round[];
}

/** How far inside the land this place is, negative out at sea. */
export const inland = (land: Round[][], p: At): number => {
  let most = -Infinity;
  for (const island of land) for (const c of island) most = Math.max(most, c.r - away(c, p));
  return most;
};

/** A big island for every side, small ones with gold and stone, and the sea around them all. Everybody has the same, turned or mirrored. */
export function islandsMap(seed: number, players: number, size: number): Islands {
  const random = seededRandom(seed * 6007 + 29);
  const between = (from: number, to: number) => from + random() * (to - from);
  const crowded = players > 2;
  const half = size / 2;
  /** The big islands grow with the map, but not as fast. */
  const wide = 1 + (size / 96 - 1) * 0.6;
  const first = crowded ? { x: -half / 2, z: half / 2 } : { x: -half / 2, z: Math.round(between(-0.17, 0.17) * half) };
  const copies = <T extends At>(one: T): T[] => {
    const { x, z } = one;
    const all = crowded ? [[x, z], [-x, -z], [-x, z], [x, -z]] : [[x, z], [-x, -z]];
    return all.filter(([a, b], i) => all.findIndex(([c, d]) => c === a && d === b) === i).map(([a, b]) => ({ ...one, x: a!, z: b! }));
  };
  const villages = copies(first);
  const land: Round[][] = [];
  const settle = (island: Round[]) => {
    const sides = island.map(copies);
    // one that lies on an axis is its own mirror image
    const many = Math.max(...sides.map((s) => s.length)), whole = sides[0]!.length < many;
    if (whole) for (let i = 0; i < sides[0]!.length; i++) land.push(sides.flatMap((s) => s.filter((c) => away(c, sides[0]![i]!) < island[0]!.r + c.r)));
    else for (let i = 0; i < many; i++) land.push(sides.map((s) => s[i]!));
  };
  const home: Round[] = [{ ...first, r: 14.4 * wide }];
  const turn = between(0, Math.PI * 2);
  for (let i = 0; i < 6; i++) {
    const angle = turn + (i * Math.PI) / 3 + between(-0.3, 0.3);
    const r = between(5.5, 8.5) * wide;
    const out = Math.min(between(16, 17.6) * wide, half / 2 - 2.4) - r;
    home.push({ x: first.x + Math.cos(angle) * out, z: first.z + Math.sin(angle) * out, r });
  }
  settle(home);

  const lane: Round[] = [];
  for (let z = -half; z <= half; z += 2) lane.push({ x: 0, z, r: LANE });
  const small: Round[][] = [];
  const wanted = Math.round((crowded ? 1 : 2) * (size / 96) ** 2 + random());
  for (let tries = 0; small.length < wanted && tries < 900; tries++) {
    const r = between(4.2, 6) * wide * (tries > 500 ? 0.8 : 1);
    const at = { x: between(-half + 4, half - 4), z: crowded && random() < 0.4 ? 0 : between(-half + 4, half - 4) };
    const bend = between(0, Math.PI * 2);
    const island = [{ ...at, r }, { x: at.x + Math.cos(bend) * r * 0.7, z: at.z + Math.sin(bend) * r * 0.7, r: r * between(0.55, 0.8) }];
    const free = island.every((c) => Math.max(Math.abs(c.x), Math.abs(c.z)) + c.r < half - 2.5 && Math.abs(c.x) - c.r > LANE
      && inland(land, c) < -c.r - CHANNEL
      && (at.z === 0 || copies(island[0]!).slice(1).every((o) => away(o, c) > o.r + c.r + CHANNEL + 2)));
    if (!free) continue;
    settle(island);
    small.push(island);
  }

  const mines: RandomMap['mines'] = [];
  const pits: At[] = [];
  const pastures = PASTURES.map(([x, z]) => ({ x: first.x - Math.sign(first.x) * x, z: first.z + z }));
  // two pairs at home, one on each small island
  for (let pair = 0; pair < 2; pair++) for (let tries = 0; tries < 3000; tries++) {
    const [angle, out, beside] = [between(0, Math.PI * 2), between(10.8, 15.5) * wide, between(0, Math.PI * 2)];
    const gold = { x: first.x + Math.cos(angle) * out, z: first.z + Math.sin(angle) * out };
    const stone = { x: gold.x + Math.cos(beside) * 2.8, z: gold.z + Math.sin(beside) * 2.8 };
    if ([gold, stone].some((p) => away(p, first) < 10.8 || inland([home], p) < 1.9 || pastures.some((q) => away(p, q) < 2)) || pits.some((p) => away(p, gold) < 7)) continue;
    pits.push(gold);
    mines.push(...copies({ ore: 'gold' as const, ...gold }), ...copies({ ore: 'stone' as const, ...stone }));
    break;
  }
  const hills: RandomMap['hills'] = [];
  for (const [{ x, z, r }] of small as [Round][]) {
    const side = z === 0 ? 1.6 : 0;
    mines.push(...copies({ ore: 'gold' as const, x: x - 1.3, z: z + side }), ...copies({ ore: 'stone' as const, x: x + 1.3, z: z + side }));
    if (z !== 0 && random() < 0.5) hills.push(...copies({ x, z, top: r * 0.4, foot: r - 0.6, height: between(0.7, 1.3) }));
  }

  // a few schools of fish off every coast
  const shoals: At[] = [];
  const off = (island: Round[], from: number, to: number, many: number) => {
    const middle = island[0]!;
    for (let found = 0, tries = 0; found < many && tries < 400; tries++) {
      const angle = between(0, Math.PI * 2);
      const out = between(middle.r, middle.r + 9);
      const spot = { x: middle.x + Math.cos(angle) * out, z: middle.z + Math.sin(angle) * out };
      const depth = -inland(land, spot);
      if (depth < from || depth > to || Math.max(Math.abs(spot.x), Math.abs(spot.z)) > half - 2 || [...shoals, ...copies(spot).slice(1)].some((s) => away(s, spot) < 2.4)) continue;
      shoals.push(...copies(spot));
      found++;
    }
  };
  off(home, 1.9, 3.4, 5);
  for (const island of small) off(island, 1.9, 3, 2);

  return {
    villages: villages.slice(0, players), hills, lakes: [], rocks: [], river: [], crossings: [], passes: [], mines, shoals, land, lane,
    strait: seaAround(land, half, copies),
  };
}

/** The rules know water only as circles. So the sea is made of them: each just touches the nearest coast, the big ones first, until all of it is covered. */
function seaAround(land: Round[][], half: number, copies: (c: Round) => Round[]): Round[] {
  const STEP = 0.75;
  const side = Math.ceil((2 * half) / STEP) + 1;
  const at = (i: number) => i * STEP - half;
  const dry = new Uint8Array(side * side);
  const spots: Round[] = [];
  for (let i = 0; i < side; i++) for (let k = 0; k < side; k++) {
    const p = { x: at(i), z: at(k) };
    const r = Math.min(6, -inland(land, p));
    if (r > 0.9) dry[i * side + k] = 1;
    if (r > 1.2) spots.push({ ...p, r });
  }
  spots.sort((a, b) => b.r - a.r || a.x - b.x || a.z - b.z);
  const each = (c: Round, visit: (cell: number) => void) => {
    const reach = c.r - 0.15;
    for (let i = Math.max(0, Math.ceil((c.x - reach + half) / STEP)); i < side && at(i) <= c.x + reach; i++) {
      for (let k = Math.max(0, Math.ceil((c.z - reach + half) / STEP)); k < side && at(k) <= c.z + reach; k++) {
        if ((at(i) - c.x) ** 2 + (at(k) - c.z) ** 2 <= reach * reach) visit(i * side + k);
      }
    }
  };
  const sea: Round[] = [];
  // those that add a lot, then less, and at last whatever closes a gap
  for (const share of [0.55, 0.3, 0.12, 0]) for (const c of spots) {
    let [fresh, all] = [0, 0];
    each(c, (cell) => { all++; fresh += dry[cell]!; });
    if (!fresh || fresh < all * share) continue;
    for (const one of copies(c)) { sea.push(one); each(one, (cell) => { dry[cell] = 0; }); }
  }
  return sea;
}
