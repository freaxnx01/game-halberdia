import { seededRandom } from './random';

export interface Round { x: number; z: number; r: number }
/** All in map units. Every side has the same, turned or mirrored. */
export interface RandomMap {
  villages: { x: number; z: number }[];
  hills: { x: number; z: number; top: number; foot: number; height: number }[];
  lakes: Round[];
  rocks: Round[];
  mines: { ore: 'gold' | 'stone'; x: number; z: number }[];
  shoals: { x: number; z: number }[];
  /** A river from edge to edge, or mountains with passes, lies between two villages on some of the newer maps. */
  river: Round[];
  /** The sea from edge to edge on some of the newest maps: only ships get over it. */
  strait: Round[];
  crossings: { kind: 'bridge' | 'ford'; x: number; z: number; long: number; wide: number }[];
  passes: { x: number; z: number; width: number }[];
  /** Swamps, and a brook from edge to edge. */
  soft?: (Round & { kind: 'mire' | 'brook' })[];
}
/** Numbers from here on may have a river or passes. Those below stay as they were, for saved games and links. */
export const NEWER = 1_000_000;
/** From here on there may be a strait as well. */
export const NEWEST = 2 * NEWER;
/** And from here on swamps and brooks. */
export const MOORS = 3 * NEWER;

/** Room that every village needs around it, and a wall in front of it. */
const HOME = 10;
/** So far in front of their village the first soldiers stand. */
const SENTRIES = 8.6;
/** Where the deer and the boars graze, as seen from a village; x points at the enemy. */
const PASTURES = [[2, 10], [2, -10], [-7.5, 12], [-6.5, -11.5]] as const;

/** A new map for every `seed`: hills, lakes or mountains, and mines. Two sides are turned by half a circle, three or four have a corner each; with `corners` two as well. */
export function randomMap(seed: number, players: number, size: number, corners = false): RandomMap {
  const random = seededRandom(seed * 7919 + 13);
  const between = (from: number, to: number) => from + random() * (to - from);
  const whole = (from: number, to: number) => Math.floor(between(from, to + 1));
  const crowded = players > 2;
  /** On bigger maps everything lies further apart, and there is more of it. */
  const wide = size / (crowded ? 80 : 64);
  const more = Math.round(wide * wide) - 1;
  const half = size / 2;
  const kind = seed >= NEWER && !crowded ? random() : 1;
  const border = seed >= NEWEST ? (kind < 0.2 ? 'strait' : kind < 0.45 ? 'river' : kind < 0.65 ? 'pass' : null) : kind < 0.3 ? 'river' : kind < 0.5 ? 'pass' : null;
  const first = crowded ? { x: -17, z: 15 } : { x: -whole(border === 'pass' || border === 'strait' ? 14 : border ? 13 : 12, 16), z: whole(-9, 9) };
  // the soldiers in front of the walls must not see each other at once
  if (Math.hypot(2 * (-first.x - SENTRIES), 2 * first.z) < 11) first.x = -15;
  if (corners && !crowded) [first.x, first.z] = [-17, first.z < 0 ? -whole(11, 16) : whole(11, 16)];
  first.x = Math.round(first.x * wide);
  first.z = Math.round(first.z * wide);
  type At = { x: number; z: number };
  const copies = ({ x, z }: At): At[] => (crowded ? [{ x, z }, { x: -x, z: -z }, { x: -x, z }, { x, z: -z }] : [{ x, z }, { x: -x, z: -z }]);
  const everyVillage = copies(first);
  const taken: Round[] = [];
  const away = (a: At, b: At) => Math.hypot(a.x - b.x, a.z - b.z);
  /** Free of the villages, of everything that is there already, and of its own copies. */
  const fits = (circles: Round[], gap: number, home: number) => {
    const all = circles.map((c) => copies(c).map((at) => ({ ...at, r: c.r })));
    const mine = all.map((c) => c[0]!);
    return mine.every((c) => Math.abs(c.x) < half - 1 && Math.abs(c.z) < half - 1
      && everyVillage.every((v) => away(c, v) > home + c.r)
      && taken.every((t) => away(c, t) > c.r + t.r + gap)
      && all.every((other) => other.slice(1).every((o) => away(c, o) > c.r + o.r + gap)));
  };
  const place = (make: (at: At) => Round[], gap: number, home: number, ok: (circles: Round[]) => boolean = () => true): Round[] | null => {
    for (let tries = 0; tries < 300; tries++) {
      const circles = make({ x: between(-half + 2, half - 2), z: between(-half + 2, half - 2) });
      if (!ok(circles) || !fits(circles, gap, home)) continue;
      for (const c of circles) taken.push(...copies(c).map((at) => ({ ...at, r: c.r })));
      return circles;
    }
    return null;
  };
  const spread = <T extends At>(list: T[]): T[] => list.flatMap((one) => copies(one).map((at) => ({ ...one, ...at })));

  const pastures = everyVillage.flatMap((v) => PASTURES.map(([x, z]) => ({ x: v.x - Math.sign(v.x) * x, z: v.z + z })));
  const offPastures = (circles: Round[]) => circles.every((c) => pastures.every((p) => away(c, p) > c.r + 2.5));
  /** One big circle and two smaller ones that overlap with it. */
  const cluster = (from: number, to: number) => ({ x, z }: At): Round[] => {
    const r = between(from, to);
    const turn = between(0, Math.PI * 2);
    return [{ x, z, r }, ...[0, between(2, 4)].map((more) => ({ x: x + Math.cos(turn + more) * r, z: z + Math.sin(turn + more) * r, r: r * between(0.65, 0.85) }))];
  };
  const lakes: Round[] = [];
  const rocks: Round[] = [];
  const shoals: At[] = [];
  const river: Round[] = [];
  const crossings: RandomMap['crossings'] = [];
  const passes: RandomMap['passes'] = [];
  /** One half of it, the other one is the same turned round: straight at the way in the middle, and at the other way where it turns back. */
  const across = (make: (bend: (z: number) => number, way: number) => Round[], most: number) => {
    const way = between(12, 18);
    const side = random() < 0.5 ? 1 : -1;
    for (let wide = between(0.5, most); ; wide *= 0.8) {
      const bend = (z: number) => side * wide * Math.sin((Math.max(0, z - 2.2) / (way - 2.2)) * (Math.PI / 2));
      const circles = make(bend, way);
      if (wide > 0.2 && circles.some((c) => copies(c).some((at) => away(at, first) < c.r + 8.8))) continue;
      taken.push(...circles.flatMap((c) => copies(c).map((at) => ({ ...at, r: c.r }))), { x: 0, z: 0, r: 4 }, ...copies({ x: bend(way), z: way }).map((at) => ({ ...at, r: 4 })));
      return { circles, at: { x: bend(way), z: way } };
    }
  };
  if (border === 'river') {
    const { circles, at } = across((bend, way) => {
      // the small ones keep people on the bridge
      const made = [{ x: 1.1, z: 1.7, r: 0.5 }, { x: -1.1, z: 1.7, r: 0.5 }];
      const steps = Math.ceil((way - 3.1 - 2.7) / 1.2);
      for (let i = 0; i <= steps; i++) made.push({ x: 0, z: 2.7 + ((way - 5.8) * i) / steps, r: 1.5 });
      for (let z = way + 3.1; z < half + 2; z += 1.2) made.push({ x: 0, z, r: 1.55 });
      return made.map((c) => ({ ...c, x: c.x + bend(c.z) }));
    }, 3.8);
    river.push(...circles);
    crossings.push({ kind: 'bridge', x: 0, z: 0, long: 4.8, wide: 2.4 }, ...copies(at).map((place) => ({ kind: 'ford' as const, ...place, long: 4, wide: 3.2 })));
  } else if (border === 'pass') {
    const { circles, at } = across((bend, way) => {
      const made: Round[] = [];
      const [from, to] = [1.8 + 2.8, way - 1.3 - 2.9];
      const steps = Math.ceil((to - from) / 3);
      for (let i = 0; i <= steps; i++) made.push({ x: 0, z: from + ((to - from) * i) / steps, r: i === 0 ? 2.8 : i === steps ? 2.9 : between(2.9, 3.3) });
      for (let z = way + 1.3 + 2.8; z < half + 3; z += 3.1) made.push({ x: 0, z, r: z < way + 5 ? 2.8 : between(3.1, 3.5) });
      return made.map((c) => ({ ...c, x: bend(c.z) }));
    }, 2);
    rocks.push(...circles);
    passes.push({ x: 0, z: 0, width: 3.6 }, ...copies(at).map((place) => ({ ...place, width: 2.6 })));
  }
  /** Where the middle of the sea is at this height of the map. */
  let coast: ((z: number) => number) | null = null;
  const strait: Round[] = [];
  if (border === 'strait') {
    const side = random() < 0.5 ? 1 : -1;
    const [long, narrow, broad] = [between(7, 13), between(3.2, 3.7), between(4.4, 5.4)];
    for (let wide = between(1.2, 4); ; wide *= 0.8) {
      const bend = (z: number) => side * wide * Math.sin(z / long);
      const half1 = Array.from({ length: Math.ceil(half / 2) + 1 }, (_, i) => ({ x: bend(i * 2), z: i * 2, r: narrow + ((broad - narrow) * i * 2) / half }));
      if (wide > 0.2 && half1.some((c) => copies(c).some((at) => away(at, first) < c.r + 9.5))) continue;
      strait.push(...half1);
      coast = bend;
      break;
    }
    taken.push(...strait.flatMap((c) => copies(c).map((at) => ({ ...at, r: c.r }))));
    for (let tries = 0; shoals.length < 5 && tries < 200; tries++) {
      const z = between(4, half - 3);
      const spot = { x: coast!(z) + between(-1.8, 1.8), z };
      if (shoals.every((s) => away(s, spot) > 3)) shoals.push(spot);
    }
  }
  const soft: NonNullable<RandomMap['soft']> = [];
  // it winds between the villages; everything else keeps away from it
  if (seed >= MOORS && !border && !crowded && random() < 0.6) for (let tries = 0; tries < 60; tries++) {
    const [broad, long, small, short] = [between(-3.5, 3.5), between(0.16, 0.3), between(-0.8, 0.8), between(0.6, 0.8)];
    const steps = Math.ceil(half / 0.4);
    const brook = Array.from({ length: 2 * steps + 1 }, (_, i) => (i - steps) * 0.4).map((z) => ({ x: broad * Math.sin(z * long) + small * Math.sin(z * short), z, r: 0.62 + 0.1 * Math.cos(z * 1.3) }));
    if (!brook.every((c) => everyVillage.every((v) => away(c, v) > 11) && pastures.every((p) => away(c, p) > c.r + 1.5))) continue;
    taken.push(...brook);
    soft.push(...brook.map((c) => ({ ...c, kind: 'brook' as const })));
    break;
  }
  const theme = random();
  // on a lake of its own nobody would go to sea
  if (theme < 0.6 && !coast) {
    for (let i = (crowded ? 1 : whole(1, 2)) + more; i > 0; i--) {
      const lake = place(cluster(3, 4), 3, HOME, offPastures);
      if (!lake) continue;
      lakes.push(...lake);
      const here: At[] = [];
      for (let tries = 0; here.length < 5 && tries < 200; tries++) {
        const c = lake[tries % 3]!;
        const [turn, out] = [between(0, Math.PI * 2), between(0, c.r - 1.1)];
        const spot = { x: c.x + Math.cos(turn) * out, z: c.z + Math.sin(turn) * out };
        if (Math.max(Math.abs(spot.x), Math.abs(spot.z)) < half - 1 && here.every((s) => away(s, spot) > 1.3)) here.push(spot);
      }
      shoals.push(...here);
    }
  } else if (theme < 0.85 && border !== 'pass') {
    for (let i = whole(1, crowded ? 2 : 3) + more; i > 0; i--) rocks.push(...(place(cluster(2.4, 3.4), 4, HOME, offPastures) ?? []));
  }
  const hills: RandomMap['hills'] = [];
  for (let i = whole(2, theme < 0.85 ? 3 : 4) + 2 * more; i > 0; i--) {
    const top = between(1.6, 2.6);
    const [spot] = place((at) => [{ ...at, r: top + between(3.2, 4.8) }], 0.5, HOME - 1.5) ?? [];
    if (spot) hills.push({ x: spot.x, z: spot.z, top, foot: spot.r, height: between(1.3, 2.2) });
  }
  // the mines may lie on a hill, but not in the water
  const wet = [...spread([...lakes, ...rocks, ...river, ...strait]), ...soft];
  const mines: RandomMap['mines'] = [];
  const pits: At[] = [];
  const nearest = (p: At) => Math.min(...everyVillage.map((v) => away(v, p)));
  const isFree = (p: At) => Math.max(Math.abs(p.x), Math.abs(p.z)) < half - 3 && wet.every((c) => away(c, p) > c.r + 3) && pastures.every((q) => away(q, p) > 2);
  // two close to home, one further out
  for (const [near, far] of [[11.5, 16], [11.5, 16], [17, 26], ...Array.from({ length: more }, () => [18, 26 * wide])] as [number, number][]) {
    for (let tries = 0; tries < 2000; tries++) {
      const gold = { x: between(-half, half), z: between(-half, half) };
      const turn = between(0, Math.PI * 2);
      const stone = { x: gold.x + Math.cos(turn) * 2.8, z: gold.z + Math.sin(turn) * 2.8 };
      // on the own side of the sea
      if (coast && [gold, stone].some((p) => p.x < coast!(p.z) !== away(p, everyVillage[0]!) < away(p, everyVillage[1]!))) continue;
      if (nearest(gold) < near || nearest(gold) > far || nearest(stone) < near || !isFree(gold) || !isFree(stone)) continue;
      if (pits.some((p) => away(p, gold) < 7) || copies(gold).slice(1).some((p) => away(p, gold) < 6)) continue;
      pits.push(...copies(gold));
      mines.push({ ore: 'gold', ...gold }, { ore: 'stone', ...stone });
      break;
    }
  }
  if (seed >= MOORS) {
    const ores = spread(mines);
    const firm = (circles: Round[]) => circles.every((c) => ores.every((p) => away(p, c) > c.r + 1.2) && pastures.every((p) => away(p, c) > c.r + 1.5));
    if (random() < 0.55) for (let i = 1 + Math.floor(more / 2); i > 0; i--) {
      soft.push(...spread(place(cluster(2.1, 3.2), 0.4, HOME, firm) ?? []).map((c) => ({ ...c, kind: 'mire' as const })));
    }
  }
  return { ...(soft.length ? { soft } : {}), villages: everyVillage.slice(0, players), hills: spread(hills), lakes: spread(lakes), rocks: spread(rocks), mines: spread(mines), shoals: spread(shoals), river: spread(river), strait: spread(strait), crossings, passes };
}
