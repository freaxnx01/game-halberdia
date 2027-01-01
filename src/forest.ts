import { NEWER, randomMap, type RandomMap } from './randomMap';

type At = { x: number; z: number };
const away = (a: At, b: At) => Math.hypot(a.x - b.x, a.z - b.z);

/** Hills, lakes or rocks and mines as on a random map, but the villages in opposite corners, and no river, mountains or sea between the sides: here it is the woods that part them. */
export const forestMap = (seed: number, players: number, size: number): RandomMap => randomMap(seed % NEWER || 1, players, size, true);

/** On a small map trees stand so far from each other, on a bigger one a little further, or there would be too many to draw. One can walk between them, but not build there. */
const gapOn = (size: number) => (size > 80 ? 1.5 : 1.3);
/** Room for houses and fields around each village; the edge of the wood is uneven. */
const HOME = 12;
/** Half of the width of a way through the woods. */
const TRACK = 1.5;

/** Where trees stand in one half of the map, or in one quarter with three or four sides; whoever plants them does the same for the others. `kind`: from 0 to 1. */
export function thicket(map: RandomMap, size: number, random: () => number): (At & { kind: number })[] {
  const crowded = map.villages.length > 2;
  const half = size / 2;
  const GAP = gapOn(size);
  const [home] = map.villages as [At];
  const wave = Array.from({ length: 6 }, () => random() * Math.PI * 2);
  /** From -1 to 1, slowly changing from place to place. */
  const rough = (p: At, long: number, i: number) => (Math.sin(p.x / long + wave[i]!) + Math.sin(p.z / long + wave[i + 1]!)) / 2;
  const mines = map.mines.filter((m) => m.ore === 'gold');
  // a winding way to the middle, where all of them meet, and one to every mine
  const goals: At[] = [{ x: 0, z: 0 }, ...mines.filter((m) => map.villages.every((v) => away(m, home) <= away(m, v) + 1e-9))];
  const ways = goals.map((goal) => {
    const [bend, long] = [(random() - 0.5) * 7, away(home, goal) || 1];
    const steps = Math.ceil(long / 0.8);
    return Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps;
      const side = bend * Math.sin(t * Math.PI * 2) * Math.min(1, long / 14);
      return { x: home.x + (goal.x - home.x) * t - ((goal.z - home.z) / long) * side, z: home.z + (goal.z - home.z) * t + ((goal.x - home.x) / long) * side };
    });
  }).flat();
  // glades, some of them big enough for a second village
  const glades = Array.from({ length: Math.round((size / 64) ** 2 * (crowded ? 2 : 4)) }, () => ({ x: (random() - 0.5) * size, z: (random() - 0.5) * size, r: 1.8 + random() * 2.6 }));
  const isWood = (p: At) => away(p, home) > HOME + rough(p, 2.3, 0) * 2
    && ways.every((w) => away(p, w) > TRACK + rough(p, 1.7, 2) * 0.4)
    && glades.every((g) => away(p, g) > g.r + rough(p, 1.1, 4) * 0.5)
    && map.mines.every((m) => away(p, m) > 2.4);
  const trees: (At & { kind: number })[] = [];
  // rows that are shifted against each other, and then everybody a little out of line
  for (let i = 0, x = -half + 1; x < 0; x += GAP * 0.87, i++) for (let z = (crowded ? 0 : -half) + 1 + (i % 2) * GAP * 0.5; z < half - 0.8; z += GAP) {
    const p = { x: x + (random() - 0.5) * 0.5, z: z + (random() - 0.5) * 0.5 };
    // the same kind stands together
    const kind = Math.min(0.999, Math.max(0, 0.5 + rough(p, 4, 0) * 0.45 + (random() - 0.5) * 0.5));
    if (p.x < -GAP * 0.4 && (!crowded || p.z > GAP * 0.4) && isWood(p)) trees.push({ ...p, kind });
  }
  return trees;
}
