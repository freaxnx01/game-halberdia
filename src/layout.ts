import type { Manifest } from './assets';
import { allOf, sides } from './sides';
import { seededRandom } from './random';
import { formation } from './movement';
import { startOf, upToDate, type Start } from './era';
import { FORAGE, SPECIES, AMOUNTS, BUILDINGS, GRID, SCALE, TRAINING, periodOf, USELESS, type Age, type BuildingType, type Civ, type Resource, type Source } from './sim/rules';
import type { Hill } from './sim/heights';
import type { Terrain } from './sim/sim';
import { forestMap, thicket } from './forest';
import { inland, islandsMap } from './islands';
import { randomMap, type RandomMap } from './randomMap';
import { HENGE_SIZE } from './sim/stones';
import { isWinter } from './season';
import { beastsOf, fieldsOfPlan, planMap, treesOf, type Plan } from './plan';
import { fieldsOf, mapSeed, mapSize, isDesert, isDry, isSavanna, plan, waterMap } from './water';
import { CAMP_ONLY, isClearing, isInCamp, play, ring, sieging } from './siege';
import { isChristmas, TREE_AT } from './xmas';

/** Where everything stands at the start of the game. No graphics in here. */
/** The sides of this game; the first one is the player's. */
export const CIVS = allOf(sides);
/** Three or four have a corner each on a bigger map; the one for two stays as it always was, for the saved games. */
const CROWDED = CIVS.length > 2;
export const MAP_SIZE = plan ? fieldsOfPlan(plan) : fieldsOf(mapSize, CIVS.length);
const ISLANDS = waterMap === 'islands' ? islandsMap(mapSeed, CIVS.length, MAP_SIZE) : null;
const FOREST = waterMap === 'forest' ? forestMap(mapSeed, CIVS.length, MAP_SIZE) : null;
let RANDOM = (plan && planMap(plan)) ?? ISLANDS ?? FOREST ?? (waterMap === 'random' ? randomMap(mapSeed, CIVS.length, MAP_SIZE) : null);
const CORNERS: readonly (readonly [number, number])[] = RANDOM ? RANDOM.villages.map((v) => [v.x, v.z] as const) : CROWDED ? [[-17, 15], [17, -15], [17, 15], [-17, -15]] as const : isDry ? [[-15, 5], [15, -5]] as const : [[-12, 4], [12, -4]] as const;
/** Only for these. */
export const VILLAGES = Object.fromEntries(CIVS.map((civ, i) => [civ, { x: CORNERS[i]![0], z: CORNERS[i]![1] }])) as Record<Civ, { x: number; z: number }>;
/** Around each village of a big map: x points at the middle, z away from it. */
const around = <T>(make: (at: (x: number, z: number) => { x: number; z: number }) => T[]): T[] =>
  CORNERS.slice(0, CIVS.length).flatMap(([vx, vz]) => make((x, z) => ({ x: vx - Math.sign(vx) * x, z: vz + Math.sign(vz) * z })));

/** Something lies between the villages, so there is no field with hills. */
const PARTED = !CROWDED && (waterMap === 'moor' || waterMap === 'strait' || waterMap === 'pass' || waterMap === 'river');

/** Middle, flat top, foot and height in map units. Two in the field between the villages, one behind each village, one in two corners. */
const HILL_PLACES: [x: number, z: number, top: number, foot: number, height: number][] = [
  [1.5, 7.5, 1.7, 5, 1.4], [-26, 6, 2, 5.5, 1.6], [20, 22, 2.6, 7.5, 2.2],
];
/** Dunes: broad and soft. */
const DUNES: typeof HILL_PLACES = [[3.5, 14, 0.7, 6, 1.2], [-26, 6, 1.4, 6, 1.5], [20, 22, 1.8, 8, 2], [-13, 20, 0.6, 5, 0.9]];
/** For the other side turned by half a circle. */
/** On a big map one behind each village, and two in the field between those in the north and in the south. */
const MANY_HILLS = () => [...around((at) => [{ ...at(-14.5, 1), top: 2, r: 5.5, height: 1.6 }]), ...[1, -1].map((side) => ({ x: side, z: side * 15, top: 1.8, r: 5.2, height: 1.5 }))]
  .map((h) => ({ x: h.x * SCALE, z: h.z * SCALE, top: h.top * SCALE, r: h.r * SCALE, height: h.height * SCALE }));
const hillsOf = (map: RandomMap): Hill[] => map.hills.map((h) => ({ x: Math.round(h.x * SCALE), z: Math.round(h.z * SCALE), top: Math.round(h.top * SCALE), r: Math.round(h.foot * SCALE), height: Math.round(h.height * SCALE) }));
export const HILLS: Hill[] = RANDOM ? hillsOf(RANDOM) : CROWDED ? MANY_HILLS() : (isDry ? DUNES : PARTED ? HILL_PLACES.slice(1) : waterMap === 'ground' ? HILL_PLACES.slice(0, 2) : HILL_PLACES).flatMap(([x, z, top, foot, height]) => [1, -1].map((side) => ({
  x: side * x * SCALE, z: side * z * SCALE, top: top * SCALE, r: foot * SCALE, height: height * SCALE,
})));

/** One lake for each side, behind the village. Circles that overlap: middle and radius in map units. */
const LAKE = [[-11.5, 23, 3.8], [-7.5, 24.6, 3], [-15, 25, 3.2]] as const;
/** Half of a strait from edge to edge, from the middle to the north. */
const STRAIT = [
  [0.9, 3, 3.5], [1, 6, 3.5], [0.5, 9, 3.6], [-0.3, 12, 3.8], [-1.2, 15, 4], [-1.8, 18, 4.2], [-2, 21, 4.4], [-1.8, 24, 4.6], [-1.2, 27, 4.8], [-0.6, 30, 5], [-0.3, 33, 5.2],
] as const;
/** Half of a river that winds from edge to edge, with a gap for the bridge in the middle and one for a ford. The small ones keep people on the bridge. */
const RIVER = [[1.1, 1.7, 0.5], [-1.1, 1.7, 0.5], [-0.09, 2.7, 1.5], [-0.26, 3.9, 1.5], [-0.54, 5.1, 1.5], [-0.9, 6.3, 1.5], [-1.32, 7.5, 1.5], [-1.45, 8.7, 1.5], [-1.31, 9.9, 1.5], [-1.09, 11.1, 1.5], [-0.9, 11.9, 1.5], [0.92, 18.1, 1.5], [1.19, 19.3, 1.6], [1.38, 20.5, 1.6], [1.48, 21.7, 1.6], [1.49, 22.9, 1.6], [1.41, 24.1, 1.6], [1.24, 25.3, 1.6], [0.99, 26.5, 1.6], [0.67, 27.7, 1.6], [0.32, 28.9, 1.6], [-0.06, 30.1, 1.6], [-0.43, 31.3, 1.6], [-0.77, 32.5, 1.6], [-1.07, 33.7, 1.6]] as const;
const FORD_AT = [0.01, 15] as const;
/** The one on the practice ground lies on one side only, big enough for a battle between fleets. */
const BIG_LAKE = [[-17, 20, 6], [-10, 20.5, 7.2], [-2, 21.5, 7.6], [6, 21.5, 7], [12, 22.5, 5.6]] as const;
const HALF = { ground: [], river: [...LAKE, ...RIVER], lakes: LAKE, strait: STRAIT, pass: [], oasis: [[2.1, -0.9, 2.6]] as const, savanna: [[1.5, 0.8, 2.3]] as const, forest: [], moor: [...LAKE, [5.2, 14.6, 1.5], [6.6, 15.6, 1.1], [-24.6, -7.4, 1.2]] as const, islands: [], random: [], drawn: [], off: [] }[waterMap];
/** For the other side turned by half a circle. */
const inSteps = (list: { x: number; z: number; r: number }[]) => list.map((c) => ({ x: Math.round(c.x * SCALE), z: Math.round(c.z * SCALE), r: Math.round(c.r * SCALE) }));
export const WATER: { x: number; z: number; r: number }[] = RANDOM ? inSteps([...RANDOM.lakes, ...RANDOM.river, ...RANDOM.strait]) : CROWDED && waterMap !== 'off' ? around((at) => LAKE.map(([x, z, r]) => ({ ...at(x + 12, z - 5.5), r })))
  .map((c) => ({ x: Math.round(c.x * SCALE), z: Math.round(c.z * SCALE), r: Math.round(c.r * SCALE) })) : [
  ...[1, -1].flatMap((side) => HALF.map(([x, z, r]) => ({ x: Math.round(side * x * SCALE), z: Math.round(side * z * SCALE), r: Math.round(r * SCALE) }))),
  ...(waterMap === 'strait' ? [{ x: 0, z: 0, r: 3.4 * SCALE }] : waterMap === 'oasis' ? [{ x: 0, z: 0, r: 3 * SCALE }] : waterMap === 'savanna' ? [{ x: 0, z: 0, r: 2.4 * SCALE }] : waterMap === 'ground' ? inSteps(BIG_LAKE.map(([x, z, r]) => ({ x, z, r }))) : []),
];
/** Half of the swamps, in map units: a big one beside the way to the other village, a small one behind the own one. */
const MIRES = [[4.6, 12.6, 3.4], [6.9, 15.2, 3.7], [3.2, 16.8, 3], [5.4, 19, 2.6], [-24, -6.2, 2.9], [-26.4, -8.6, 2.7]] as const;
/** The brook winds from edge to edge between the villages. */
const brookAt = (z: number) => 2.1 * Math.sin(z * 0.27) + 0.7 * Math.sin(z * 0.71);
const BROOK_STEP = 0.2;
const softOf = ({ soft = [] }: RandomMap) => inSteps(soft).map((c, i) => ({ ...c, kind: soft[i]!.kind }));
/** Where one gets on slowly, and nobody can build; circles as for the water. */
export const SOFT_GROUND: { x: number; z: number; r: number; kind: 'mire' | 'brook' }[] = RANDOM ? softOf(RANDOM) : waterMap !== 'moor' ? [] : [
  ...inSteps([1, -1].flatMap((side) => MIRES.map(([x, z, r]) => ({ x: side * x, z: side * z, r })))).map((c) => ({ ...c, kind: 'mire' as const })),
  ...inSteps(Array.from({ length: 2 * Math.ceil(MAP_SIZE / 2 / BROOK_STEP) + 1 }, (_, i) => (i - Math.ceil(MAP_SIZE / 2 / BROOK_STEP)) * BROOK_STEP).map((z) => ({ x: brookAt(z), z, r: 0.62 + 0.1 * Math.cos(z * 1.3) + 0.05 * Math.cos(z * 2.3) }))).map((c) => ({ ...c, kind: 'brook' as const })),
];
/** How far out at sea this place is, below 0; the circles alone would leave shallows wherever they meet. */
export const offshore: ((x: number, z: number) => number) | null = ISLANDS && ((x, z) => inland(ISLANDS.land, { x, z }));
/** The part of the water that is the open sea, in map units; of the sea around islands the lane in the middle, from edge to edge. */
export const SEA = (ISLANDS ? inSteps(ISLANDS.lane) : RANDOM ? inSteps(RANDOM.strait) : waterMap === 'strait' && !CROWDED ? WATER : []).map((c) => ({ x: c.x / SCALE, z: c.z / SCALE, r: c.r / SCALE }));
/** Where one gets over the river, in map units: over the bridge, or slowly through the shallow water. Nothing can be built there. */
export const CROSSINGS: { kind: 'bridge' | 'ford'; x: number; z: number; long: number; wide: number }[] = RANDOM ? RANDOM.crossings : !CROWDED && waterMap === 'river' ? [
  { kind: 'bridge', x: 0, z: 0, long: 4.8, wide: 2.4 },
  ...[1, -1].map((side) => ({ kind: 'ford' as const, x: side * FORD_AT[0], z: side * FORD_AT[1], long: 4, wide: 3.2 })),
] : [];
/** All that is under water, for the eye: also what lies between the circles where one can cross. */
export const RIVERBED: typeof WATER = CROSSINGS.length && !plan ? [...WATER, ...CROSSINGS.flatMap(({ x, z, wide }) => [-1, 0, 1].map((k) => ({ x: Math.round(x * SCALE), z: Math.round((z + (k * wide) / 2) * SCALE), r: 1.5 * SCALE })))] : WATER;
/** The river freezes in winter, also at the fords and below the bridge; the lakes are too deep. */
export const ICE_FIELD: typeof WATER = RANDOM ? (CROSSINGS.length && !plan ? RIVERBED.slice(RANDOM.lakes.length) : []) : CROSSINGS.length ? RIVERBED.filter((c) => !LAKE.some(([x, z, r]) => Math.abs(c.x) === Math.round(Math.abs(x) * SCALE) && Math.abs(c.z) === Math.round(z * SCALE) && c.r === Math.round(r * SCALE))) : [];
/** In the winter of the north reindeer stand where deer are elsewhere. */
export const HAS_REINDEER = isWinter && CIVS.some((civ) => civ === 'sweden' || civ === 'vikings');
export const inWinter = (t: Terrain): Terrain => ({ ...t, winter: true, ...(ICE_FIELD.length ? { water: t.water?.filter((c) => !ICE_FIELD.includes(c)), ice: ICE_FIELD } : {}) });
/** Half of a chain of mountains from edge to edge, with a pass in it and one in the middle, and a massif in a corner. */
const CHAIN = [
  [0.6, 4.6, 2.8], [0.9, 7.6, 3.2], [0.5, 10.6, 3.3], [0, 13.4, 2.9],
  [-0.8, 21.6, 2.8], [-1.2, 24.7, 3.3], [-1, 28, 3.4], [-0.5, 31.5, 3.5],
  [-26, 25, 4.4], [-22, 28, 3.4], [-29.5, 20.5, 2.8],
] as const;
/** Nobody gets over these; circles as for the water. */
export const ROCKS: { x: number; z: number; r: number }[] = RANDOM ? inSteps(RANDOM.rocks) : waterMap === 'pass' ? [1, -1].flatMap((side) => CHAIN.map(([x, z, r]) => ({ x: Math.round(side * x * SCALE), z: Math.round(side * z * SCALE), r: Math.round(r * SCALE) }))) : [];
/** The ways through, in map units; no trees grow there. */
export const PASSES: { x: number; z: number; width: number }[] = RANDOM ? RANDOM.passes : waterMap === 'pass' ? [{ x: 0, z: 0, width: 3.6 }, { x: -0.4, z: 17.5, width: 2.6 }, { x: 0.4, z: -17.5, width: 2.6 }] : [];
/** Shoals, clear of the shore. */
const SHOALS = waterMap === 'strait' ? [[1.6, 5], [-0.7, 11.5], [-2.4, 17], [-0.6, 21.5], [-2.2, 26]] as const : waterMap === 'oasis' ? [[2.7, -1.1], [0.5, 0.9]] as const : isSavanna ? [] : waterMap === 'ground' ? [[-16, 19], [-9, 23], [-1, 19.5], [5, 24], [11, 21]] as const : [[-12.4, 21.6], [-10.2, 24.4], [-7.1, 24.2], [-15.3, 25.4], [-12.8, 24.8]] as const;

/** The drawn map as it is now. */
let sheet = plan;
/** Another drawing of the same size, landscape and number of villages; whoever keeps something about the old one has to ask again. */
export function redraw(next: Plan): void {
  const map = planMap(next);
  [sheet, RANDOM] = [next, map];
  const refill = <T>(list: T[], now: T[]) => { list.length = 0; for (const one of now) list.push(one); };
  refill(HILLS, hillsOf(map));
  refill(WATER, inSteps(map.lakes));
  refill(ROCKS, inSteps(map.rocks));
  refill(SOFT_GROUND, softOf(map));
  refill(CROSSINGS, map.crossings);
  CIVS.forEach((civ, i) => Object.assign(VILLAGES[civ], next.villages[i]));
}

export interface Placement {
  name: string;
  /** Set for buildings that belong to the game rules, not for decoration. */
  type: BuildingType | null;
  x: number;
  z: number;
  turns: number;
}

/** Village layout relative to its centre; +x points at the other village. */
const LAYOUT: [building: string, x: number, z: number, quarterTurns: number][] = [
  ['town_center', 0, 0, 0],
  ['house', -2.6, 0.3, 0],
  ['house', -2.8, 1.9, 1],
  ['house', -2.4, -1.4, 0],
  ['house', -1.1, -2.7, 0],
  ['barracks', 3.4, 1.4, 0],
  ['stable', 3.2, -2, 0],
  ['temple', -4.6, -3.4, 0],
  ['settlement', -4.9, 4.6, 0],
  // a wall towards the enemy
  ['gate', 6.5, 0, 0],
  ...[1.5, 2.5, 3.5].flatMap((z): [string, number, number, number][] => [['wall', 6.5, z, 0], ['wall', 6.5, -z, 0]]),
  ['tower', 6.5, 4.5, 0],
  ['tower', 6.5, -4.5, 0],
  // small things that only our own look has
  ['well', 0.4, 2.3, 0],
  ['haystack', -3.6, 4.6, 0],
  ['haystack', -3.3, 5.1, 0],
  ['woodpile', -1.8, 1.3, 0],
  ['woodpile', 1.65, -1.3, 1],
  ['brazier', -0.3, 2.4, 0],
  ['trough', -4.3, 6.4, 0],
  ['fence', -4.9, 5.9, 0],
  ['fence', -3.9, 5.9, 0],
  ['fence', -2.9, 5.9, 0],
  // nobody decorated a tree yet when the vikings came, and nobody does in Istanbul
  ...(isChristmas && !isDry && periodOf(sides.own) === 'late' && sides.own !== 'ottomans' ? [['christmas_tree', ...TREE_AT, 0] as [string, number, number, number]] : []),
];

/** Ground that decoration takes, in map units. */
export const DECORATION: Record<string, [number, number]> = {
  fountain: [1.05, 0.9], statue: [0.5, 0.5], lantern: [0.2, 0.2], well: [0.6, 0.5], haystack: [0.5, 0.5], woodpile: [0.4, 0.4], fence: [1, 0.1], christmas_tree: [0.4, 0.4], snowman: [0.4, 0.4], flowers: [0.5, 0.5], brazier: [0.24, 0.24], stonehenge: [HENGE_SIZE, HENGE_SIZE], trough: [0.7, 0.3],
};

/** Their towns put a painted figure on the fountain. */
const RICH: Civ[] = ['swiss', 'habsburg'];

/** 1 when the enemy is towards +x, else -1. */
export const facing = (civ: Civ) => (VILLAGES[civ].x < 0 ? 1 : -1);

/** What there is at the beginning. */
export const START = globalThis.location ? startOf(globalThis.location.search) : 'village';
export const villagePlacements = (civ: Civ): Placement[] => placementsFor(civ, START);
export function placementsFor(civ: Civ, start: Start): Placement[] {
  if (start === 'nothing') return [];
  const { x: cx, z: cz } = VILLAGES[civ];
  // no monks in a village of the viking age
  const all = play === 'battle' ? LAYOUT : (civ === sides.own) === sieging ? [...LAYOUT, ...ring()] : [...LAYOUT.filter(([name]) => isInCamp(name)), ...CAMP_ONLY];
  const plan = all.filter(([name]) => start !== 'centre' || name === 'town_center').filter(([name]) => name !== 'temple' || !USELESS[civ].includes('temple'));
  return plan.map(([planned, usualX, usualZ, turns]) => {
    // around the big fountain there has to be more room, and nothing in front of it
    const [x, z] = !RICH.includes(civ) ? [usualX, usualZ] : planned === 'christmas_tree' ? [-1.1 * facing(civ), 3.7] : planned === 'brazier' ? [-1.05, 2.1] : [usualX, usualZ];
    // no stable without riders
    const name = USELESS[civ].includes('stable') && planned === 'stable' ? 'house' : planned === 'well' && RICH.includes(civ) ? 'fountain' : planned;
    return {
    name, type: name in BUILDINGS[civ] ? (name as BuildingType) : null, x: cx + facing(civ) * x, z: cz + z, turns,
    };
  });
}

/** What the current look can show. Things that are not visible must not block anything. */
export interface MapContent { trees: string[]; bush: boolean; ores: string[]; decoration?: string[] }

const ORES = ['gold', 'stone'];
/** Scenery that is not a tree, and what citizens do there. */
const SOURCES: Record<string, Exclude<Source, 'farm'>> = { gold: 'gold', stone: 'stone', berries: 'forage', mushroom: 'forage', deer: 'hunt', roe: 'hunt', sheep: 'hunt', boar: 'hunt', fish: 'fish' };
export const sourceOf = (name: string): Exclude<Source, 'farm'> => SOURCES[name] ?? 'wood';
/** Ground that a deposit takes. */
export const RADII: Record<Exclude<Source, 'farm'>, number> = { wood: 0.35, gold: 0.5, stone: 0.5, forage: 0.28, hunt: 0.2, fish: 0.4 };
/** Berry bushes behind each village, near the settlement. */
const BERRIES = [[-6.7, 3.5], [-7.3, 3.1], [-7.4, 3.9], [-6.8, 4.3], [-7.1, 5]] as const;
/** Two herds per side, one to the north and one to the south of the village. */
const HERDS = [[2, 10], [2, -10]] as const;
const HERD_SIZE = 4;
/** Behind the houses: food for the first minutes. */
const FLOCK = [[-1, 6.4], [-0.5, 7], [-1.5, 7], [-0.1, 6.4], [-2, 6.5]] as const;
/** One old boar on either side of the village, much further out. */
const BOARS = [[-7.5, 12], [-6.5, -11.5]] as const;
/** So many places with mushrooms around each village. */
const MUSHROOMS = 4;
/** A buck, a doe and a fawn of last year, at the edge of the wood. */
const ROES = [[-3.5, 13], [-4.2, 13.3], [-3.7, 13.7]] as const;

export function contentOf(manifest: Manifest): MapContent {
  const names = Object.keys(manifest.scenery);
  const buildings = manifest.buildings[CIVS[0]]!;
  return {
    trees: names.filter((n) => n !== 'bush' && !(n in SOURCES)),
    bush: names.includes('bush'),
    ores: names.filter((n) => ORES.includes(n)),
    decoration: Object.keys(DECORATION).filter((n) => n in buildings),
  };
}

export interface Spot { x: number; z: number; size: number; turn: number }

/** Further away: two for each side behind and beside the village, one between them on either edge of the map. For the other side turned by half a circle. */
const MINES: [ore: string, x: number, z: number][] = [
  ['gold', -21, 13], ['stone', -18, 15], ['gold', -20, -12], ['stone', -23, -11],
  // between the villages, or on the own side of what parts them
  ...(PARTED ? [['gold', -10, -20], ['stone', -12, -21.5]] : [['gold', -1, 21], ['stone', 2, 22]]) as [string, number, number][],
];

/** The same around each village of a big map, and rich ground in the middle that nobody owns. */
const MANY_MINES = (): [ore: string, x: number, z: number][] => [
  ...around((at) => ([['gold', -9, 9], ['stone', -6, 11], ['gold', -7, -13], ['stone', -10, -12]] as const).map(([ore, x, z]): [string, number, number] => [ore, at(x, z).x, at(x, z).z])),
  ['gold', 3, 2], ['gold', -3, -2], ['stone', 2.5, -3], ['stone', -2.5, 3],
];

/** The nearest place without trees around it. */
function clearing(x: number, z: number, taken: Spot[]): { x: number; z: number } {
  for (let ring = 0; ring < 20; ring++) {
    for (let i = -ring; i <= ring; i++) {
      for (let k = -ring; k <= ring; k++) {
        if (Math.max(Math.abs(i), Math.abs(k)) !== ring) continue;
        const place = { x: x + i / 2, z: z + k / 2 };
        if (taken.every((s) => Math.hypot(s.x - place.x, s.z - place.z) > 1.5)) return place;
      }
    }
  }
  return { x, z };
}

/** Palms around the pond, and two groves near each village. */
function palmGrounds(add: (name: string, x: number, z: number) => void, free: (x: number, z: number) => boolean, random: () => number, trees: string[]): void {
  const palm = trees.find((name) => name === 'palm') ?? trees[0]!;
  const dry = (x: number, z: number) => Math.min(...WATER.map((c) => Math.hypot(x - c.x / SCALE, z - c.z / SCALE) - c.r / SCALE));
  const [placed, taken]: [number, { x: number; z: number }[]] = [44, []];
  for (let tries = 0; taken.length < placed && tries < 4000; tries++) {
    const [x, z] = [(random() - 0.5) * 15, (random() - 0.5) * 12];
    const away = dry(x, z);
    // in clumps, so that one can get to the water between them; nothing hides the shore in front
    if (away < 0.7 || away > 3.4 || (away < 2.2 && x + z > 0) || Math.sin(Math.atan2(z, x) * 5 + 1) < 0.1 || taken.some((t) => Math.hypot(t.x - x, t.z - z) < 0.6)) continue;
    taken.push({ x, z });
    add(palm, x, z);
  }
  for (const civ of CIVS) for (const [gx, gz] of [[-8.5, -5.5], [-6, 9.5], [3, -11.5]] as const) for (let i = 0; i < 17; i++) {
    const [turn, r] = [random() * Math.PI * 2, Math.sqrt(random()) * 2.6];
    const [x, z] = [VILLAGES[civ].x + facing(civ) * gx + Math.cos(turn) * r, VILLAGES[civ].z + gz + Math.sin(turn) * r];
    if (free(x, z)) add(palm, x, z);
  }
}

/** Acacias stand far apart, a little closer near the villages, and here and there a baobab alone. */
function acaciaGrounds(add: (name: string, x: number, z: number) => void, free: (x: number, z: number) => boolean, random: () => number, trees: string[]): void {
  const acacia = trees.find((name) => name === 'acacia') ?? trees[0]!, baobab = trees.find((name) => name === 'baobab') ?? acacia;
  const taken: { x: number; z: number }[] = [];
  const put = (name: string, x: number, z: number, gap: number) => {
    if (!free(x, z) || taken.some((t) => Math.hypot(t.x - x, t.z - z) < gap)) return;
    taken.push({ x, z });
    add(name, x, z);
  };
  for (const [x, z] of [[4.5, -7.5], [9, 14], [21, 9], [13, -21], [25, -14]] as const) for (const side of [1, -1]) put(baobab, side * x, side * z, 2);
  for (const civ of CIVS) for (const [gx, gz] of [[-9, -5.5], [-6.5, 9.5], [3, -11.5], [-12, 3]] as const) for (let i = 0; i < 26; i++) {
    const [turn, r] = [random() * Math.PI * 2, Math.sqrt(random()) * 3.6];
    put(acacia, VILLAGES[civ].x + facing(civ) * gx + Math.cos(turn) * r, VILLAGES[civ].z + gz + Math.sin(turn) * r, 0.95);
  }
  for (let i = 0; i < 190; i++) put(acacia, (random() - 0.5) * MAP_SIZE * 0.94, (random() - 0.5) * MAP_SIZE * 0.94, 1.9);
}

/** For games saved when the trees did not yet stand the same on both sides: they need the trees they know. */
export const OLD_WOODS = new URLSearchParams(globalThis.location?.search ?? '').get('woods') === 'old';

const chanceAt = (x: number, z: number) => { const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return n - Math.floor(n); };
export function scenerySpots(content: MapContent): Map<string, Spot[]> {
  const random = seededRandom(RANDOM && !plan ? mapSeed : 7);
  const spots = new Map<string, Spot[]>();
  const add = (name: string, x: number, z: number) => {
    if (!spots.has(name)) spots.set(name, []);
    // on a drawn map each has its own, so that nothing changes far away from the brush
    const [size, turn] = plan ? [chanceAt(x, z), chanceAt(z, x + 7)] : [random(), random()];
    spots.get(name)!.push({ x, z, size: 0.85 + size * 0.35, turn: turn * Math.PI * 2 });
  };
  const { trees } = content;
  // Two villages find the same around them, or one gets rich faster: what grows here also grows over there, mirrored
  // the way the villages themselves are, or not at all.
  const turned = ISLANDS ?? FOREST;
  const even = !!turned || (play === 'battle' && !CROWDED && !RANDOM && !OLD_WOODS);
  const free = (x: number, z: number) =>
    Object.values(VILLAGES).every((v) => Math.hypot(x - v.x, z - v.z) > 8.6 && (!even || Math.hypot(Math.abs(x - v.x) - 6.5, Math.abs(z - v.z) - 4.5) > 2) && !(play !== 'battle' && isClearing(x - v.x, z - v.z)))
    && (!!FOREST || !!plan || Math.hypot(x / 1.3, z) > 6.5) // keep the field between the villages open
    && (!ISLANDS || (inland(ISLANDS.land, { x, z }) > 0.5 && ISLANDS.mines.every((m) => Math.hypot(m.x - x, m.z - z) > 1.6)));
  const more = (MAP_SIZE / 64) ** 2;
  const desert = isDry;
  /** The same place as seen from the other village. */
  const twin = (x: number, z: number) => {
    const [here, there] = [VILLAGES[CIVS[x < 0 ? 0 : 1]!], VILLAGES[CIVS[x < 0 ? 1 : 0]!]];
    const over = z - here.z + there.z;
    // the villages do not lie at the same height: what would fall off the map stands at the opposite end, just as far from the village
    return { x: -x, z: Math.abs(over) > MAP_SIZE * 0.47 ? -z : over };
  };
  /** On all the other islands, or in the other half. */
  const twins = (x: number, z: number) => (!turned ? [twin(x, z)] : CROWDED ? [{ x: -x, z: -z }, { x: -x, z }, { x, z: -z }] : [{ x: -x, z: -z }]);
  const grow = (name: string, x: number, z: number) => {
    if (!free(x, z)) return;
    if (!even) return add(name, x, z);
    const others = twins(x, z);
    if (!others.every((other) => free(other.x, other.z))) return;
    add(name, x, z);
    for (const other of others) add(name, other.x, other.z);
  };
  /** All trees are to stand on dry land, and each grove has one like it on every other island. */
  const share = ISLANDS ? (CROWDED ? 0.2 : 0.36) : even ? 0.55 : 1;
  const ashore = (x: number, z: number) => !ISLANDS || inland(ISLANDS.land, { x, z }) > 0.5;
  if (FOREST && trees.length) for (const { x, z, kind } of thicket(FOREST, MAP_SIZE, random)) grow(trees[Math.floor(kind * trees.length)]!, x, z);
  if (plan && trees.length) for (const { x, z, kind } of treesOf(sheet!)) grow(isSavanna ? trees[kind > 0.93 ? trees.length - 1 : 0]! : trees[Math.floor(kind * trees.length)]!, x, z);
  if (isDesert && !plan && trees.length) palmGrounds(add, free, random, trees);
  if (isSavanna && !plan && trees.length) acaciaGrounds(add, free, random, trees);
  for (let grove = 0; trees.length && grove < (isSavanna || FOREST || plan ? 0 : desert ? 13 : 34 * more) * share; grove++) {
    let gx = (random() - 0.5) * MAP_SIZE * 0.92;
    let gz = (random() - 0.5) * MAP_SIZE * 0.92;
    while (!ashore(gx, gz)) [gx, gz] = [(random() - 0.5) * MAP_SIZE * 0.92, (random() - 0.5) * MAP_SIZE * 0.92];
    const main = trees[Math.floor(random() * trees.length)]!;
    for (let i = 0; i < 16; i++) {
      const angle = random() * Math.PI * 2;
      const radius = Math.sqrt(random()) * 3.2;
      const x = gx + Math.cos(angle) * radius;
      const z = gz + Math.sin(angle) * radius;
      if (!even && !free(x, z)) continue;
      grow(random() < 0.75 ? main : trees[Math.floor(random() * trees.length)]!, x, z);
    }
  }
  if (content.bush) {
    for (let i = 0; i < (isSavanna ? 420 * (plan ? more : 1) : desert ? 130 * (plan ? more : 1) : 90 * more) * share; i++) {
      const [x, z] = [(random() - 0.5) * MAP_SIZE * 0.9, (random() - 0.5) * MAP_SIZE * 0.9];
      grow('bush', x, z);
    }
  }
  for (const civ of CIVS) {
    const v = VILLAGES[civ];
    const offsets: Record<string, [number, number]> = { gold: [5.4, 0.4], stone: [5.2, 2.6] };
    for (const ore of content.ores) add(ore, v.x - facing(civ) * offsets[ore]![0], v.z + offsets[ore]![1]);
  }
  // after everything else, so that the rest of the map stays as it was
  const taken = [...spots.values()].flat();
  for (const side of CROWDED || RANDOM ? [1] : [1, -1]) {
    for (const [ore, x, z] of RANDOM ? RANDOM.mines.map((m) => [m.ore, m.x, m.z] as const) : CROWDED ? MANY_MINES() : MINES) {
      if (!content.ores.includes(ore)) continue;
      const place = clearing(side * x, side * z, taken);
      add(ore, place.x, place.z);
      taken.push(spots.get(ore)!.at(-1)!);
    }
  }
  // the same goes for these, so that the rest of the map stays as it was
  const obstacles = [...spots.values()].flat();
  for (const civ of CIVS) {
    const v = VILLAGES[civ];
    for (const [x, z] of BERRIES) add('berries', v.x + facing(civ) * x, v.z + z);
    for (const [hx, hz] of HERDS) {
      for (let found = 0, tries = 0; found < HERD_SIZE && tries < 500; tries++) {
        const reach = 1.2 + tries * 0.01;
        const x = v.x + facing(civ) * hx + (random() - 0.5) * 2 * reach;
        const z = v.z + hz + (random() - 0.5) * 2 * reach;
        if (obstacles.some((o) => Math.hypot(o.x - x, o.z - z) < 0.75)) continue;
        if (spots.get('deer')?.some((o) => Math.hypot(o.x - x, o.z - z) < 0.6)) continue;
        add('deer', x, z);
        found++;
      }
    }
  }
  if (plan) for (const { name, x, z } of beastsOf(sheet!)) {
    // a little aside when something grows there
    const spot = Array.from({ length: 80 }, (_, i) => ({ x: x + Math.cos(i * 2.4) * i * 0.02, z: z + Math.sin(i * 2.4) * i * 0.02 }))
      .find((p) => [...obstacles, ...(spots.get(name) ?? [])].every((o) => Math.hypot(o.x - p.x, o.z - p.z) > 0.6) && Math.max(Math.abs(p.x), Math.abs(p.z)) < MAP_SIZE / 2 - 0.7);
    if (spot) add(name, spot.x, spot.z);
  }
  if (ROCKS.length) {
    const clear = (s: Spot) => ROCKS.every((c) => Math.hypot(s.x - c.x / SCALE, s.z - c.z / SCALE) > c.r / SCALE + 0.6) && PASSES.every((p) => Math.abs(s.z - p.z) > p.width / 2 + 0.6 || Math.abs(s.x - p.x) > 5);
    for (const [name, list] of spots) spots.set(name, list.filter(clear));
  }
  if (CROSSINGS.length) for (const [name, list] of spots) spots.set(name, list.filter((s) => CROSSINGS.every((c) => Math.abs(s.x - c.x) > c.long / 2 + 1.5 || Math.abs(s.z - c.z) > c.wide / 2 + 0.6)));
  if (SOFT_GROUND.length) {
    const firm = (s: { x: number; z: number }) => SOFT_GROUND.every((c) => Math.hypot(s.x - c.x / SCALE, s.z - c.z / SCALE) > c.r / SCALE + (c.kind === 'mire' ? 0.2 : 0.45));
    for (const [name, list] of spots) spots.set(name, list.filter((s) => firm(s) && (!even || !trees.includes(name) || twins(s.x, s.z).every(firm))));
  }
  if (WATER.length) {
    // taken away at the end, so that the rest of the map is the same with and without lakes
    const dry = (s: { x: number; z: number }) => (even ? [...WATER, ...RIVERBED] : WATER).every((c) => Math.hypot(s.x - c.x / SCALE, s.z - c.z / SCALE) > c.r / SCALE + 0.5);
    // where a lake takes a tree from one side, the other loses it as well
    for (const [name, list] of spots) spots.set(name, list.filter((s) => dry(s) && (!even || !trees.includes(name) || twins(s.x, s.z).every(dry))));
    if (RANDOM) for (const { x, z } of RANDOM.shoals) add('fish', x, z);
    else if (CROWDED) for (const { x, z } of around((at) => SHOALS.map(([x, z]) => at(x + 12, z - 5.5)))) add('fish', x, z);
    else for (const side of waterMap === 'ground' ? [1] : [1, -1]) for (const [x, z] of SHOALS) add('fish', side * x, side * z);
  }
  // later still
  const wet = [...WATER, ...ROCKS, ...SOFT_GROUND].map((c) => ({ x: c.x / SCALE, z: c.z / SCALE, r: c.r / SCALE }));
  const things = [...spots.values()].flat();
  for (const civ of CIVS) {
    const v = VILLAGES[civ];
    for (const [x, z] of FLOCK) add('sheep', v.x + facing(civ) * x, v.z + z);
    const graze = (name: string, [dx, dz]: readonly [number, number], gap: number) => {
      const [x, z] = [v.x + facing(civ) * dx, v.z + dz];
      const tries = Array.from({ length: 400 }, (_, i) => ({ x: x + Math.cos(i * 2.4) * i * 0.012, z: z + Math.sin(i * 2.4) * i * 0.012 }));
      const spot = tries.find((p) => Math.max(Math.abs(p.x), Math.abs(p.z)) < MAP_SIZE / 2 - 2 && things.every((o) => Math.hypot(o.x - p.x, o.z - p.z) > gap) && wet.every((c) => Math.hypot(c.x - p.x, c.z - p.z) > c.r + 1));
      if (spot) add(name, spot.x, spot.z);
    };
    if (desert) continue; // too dry for them
    for (const at of BOARS) graze('boar', at, 0.9);
    for (const at of ROES) graze('roe', at, 0.75);
  }
  // mushrooms beside the trees that stand nearest to each village, on the side one sees, with no tree before them; none in the snow
  if (!isWinter && !desert) for (const civ of CIVS) {
    const v = VILLAGES[civ];
    const far = (s: Spot) => Math.hypot(s.x - v.x, s.z - v.z);
    let found = 0;
    for (const tree of content.trees.flatMap((name) => spots.get(name) ?? []).filter((s) => far(s) > 9).sort((a, b) => far(a) - far(b))) {
      if (found >= MUSHROOMS) break;
      if (spots.get('mushroom')?.some((m) => Math.hypot(m.x - tree.x, m.z - tree.z) < 2)) continue;
      const others = [...spots.values()].flat();
      const place = Array.from({ length: 12 }, (_, i) => Math.PI / 4 + (i % 2 ? i + 1 : -i) * 0.13).map((turn) => ({ x: tree.x + Math.sin(turn) * 0.75, z: tree.z + Math.cos(turn) * 0.75 }))
        .find((p) => others.every((o) => Math.hypot(o.x - p.x, o.z - p.z) > 0.7 && Math.hypot(o.x - p.x - 1.1, o.z - p.z - 1.1) > 1.2) && wet.every((c) => Math.hypot(c.x - p.x, c.z - p.z) > c.r + 0.6));
      if (!place) continue;
      add('mushroom', place.x, place.z);
      found++;
    }
  }
  const stones = stonesPlace(spots);
  if (stones) spots.set('bush', (spots.get('bush') ?? []).filter((s) => Math.hypot(s.x - stones.x, s.z - stones.z) > CLEAR));
  return spots;
}

/** Peoples of the British Isles. The stone circle stands where one of them is at home: their own side, or anybody's in the viking age. */
const ISLANDERS: Civ[] = ['england', 'scots', 'irish', 'saxons', 'picts'];
const HAS_STONES = !isDry && waterMap !== 'off' && CIVS.some((civ) => ISLANDERS.includes(civ) && (civ === sides.own || periodOf(civ) === 'viking'))
  && new URLSearchParams(globalThis.location?.search ?? '').get('mode') !== 'practice';
/** Free on all sides, clear of the trees that hide things from the usual view. */
const [CLEAR, BEFORE] = [HENGE_SIZE / 2 + 0.6, 1.8];

/** An open and level place that lies as far from one side as from the other; null where there is none. */
function searchStones(spots: Map<string, Spot[]>): { x: number; z: number } | null {
  const still = [...spots].filter(([name]) => name !== 'bush' && sourceOf(name) !== 'hunt').flatMap(([, list]) => list);
  const round = [...WATER, ...ROCKS, ...SOFT_GROUND].map((c) => ({ x: c.x / SCALE, z: c.z / SCALE, r: c.r / SCALE }));
  const hills = HILLS.map((h) => ({ x: h.x / SCALE, z: h.z / SCALE, r: h.r / SCALE }));
  const villages = Object.values(VILLAGES);
  const places: { x: number; z: number; cost: number }[] = [];
  const edge = MAP_SIZE / 2 - CLEAR - 1.5;
  for (let x = -Math.floor(edge); x <= edge; x += 0.5) for (let z = -Math.floor(edge); z <= edge; z += 0.5) {
    const far = villages.map((v) => Math.hypot(v.x - x, v.z - z));
    if (Math.min(...far) < 12.5) continue;
    // the way from one side to the other stays open
    const between = villages.length === 2 ? Math.abs(x * (villages[1]!.z - villages[0]!.z) - z * (villages[1]!.x - villages[0]!.x)) / Math.hypot(villages[1]!.x - villages[0]!.x, villages[1]!.z - villages[0]!.z) : Math.hypot(x, z);
    if (between < 6) continue;
    places.push({ x, z, cost: Math.max(...far) - Math.min(...far) + Math.hypot(x, z) * 0.3 });
  }
  // the best place first, so that few have to be looked at
  const found = places.sort((a, b) => a.cost - b.cost).find(({ x, z }) =>
    !round.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + CLEAR + 0.4) && !hills.some((h) => Math.hypot(h.x - x, h.z - z) < h.r + CLEAR - 1.2)
    && !CROSSINGS.some((c) => Math.abs(c.x - x) < c.long / 2 + CLEAR + 1 && Math.abs(c.z - z) < c.wide / 2 + CLEAR + 1) && !PASSES.some((p) => Math.abs(p.z - z) < p.width / 2 + CLEAR && Math.abs(p.x - x) < 8)
    && !still.some((s) => Math.hypot(s.x - x, s.z - z) < CLEAR || (s.x + s.z > x + z && Math.hypot(s.x - x - BEFORE, s.z - z - BEFORE) < CLEAR)));
  return found ? { x: found.x, z: found.z } : null;
}
/** Asked for twice for every map. */
const stonesOf = new WeakMap<Map<string, Spot[]>, { x: number; z: number } | null>();
export function stonesPlace(spots: Map<string, Spot[]>): { x: number; z: number } | null {
  if (!HAS_STONES) return null;
  if (!stonesOf.has(spots)) stonesOf.set(spots, searchStones(spots));
  return stonesOf.get(spots)!;
}

/**
 * Everything that blocks building, for the simulation. The spots come from
 * Math.cos and friends; before multiplayer the map must be stored as whole
 * numbers and sent to the other player instead of being computed on both sides.
 */
export function terrainFor(content: MapContent, decorated: Civ[] = CIVS, spots = scenerySpots(content)): Terrain {
  const whole = (n: number) => Math.round(n * SCALE);
  const stones = decorated.length ? stonesPlace(spots) : null;
  const circle = (s: Spot, radius: number) => ({ x: whole(s.x), z: whole(s.z), r: whole(radius * s.size) });
  const circles = (spots.get('bush') ?? []).map((s) => circle(s, 0.2));
  const deposits = [...spots].filter(([name]) => name !== 'bush').flatMap(([name, list]) => {
    const source = sourceOf(name);
    const resource: Resource = source === 'forage' || source === 'hunt' || source === 'fish' ? 'food' : source;
    const radius = RADII[source];
    return list.map((s, i) => ({ key: `${name}:${i}`, resource, source, amount: SPECIES[name]?.food ?? FORAGE[name] ?? AMOUNTS[source], ...circle(s, radius) }));
  });
  // the simulation numbers them in this order, and saved games know them by number: the mines came later
  const isLater = (d: { key: string }) => { const [name, i] = d.key.split(':') as [string, string]; return name === 'mushroom' ? 4 : name === 'roe' ? 3 : name === 'sheep' || name === 'boar' ? 2 : ORES.includes(name) && Number(i) > 1 ? 1 : 0; };
  deposits.sort((a, b) => isLater(a) - isLater(b));
  const boxes = decorated.flatMap((civ) => {
    return villagePlacements(civ).flatMap((p) => {
      const size = DECORATION[p.name];
      if (!size || content.decoration?.includes(p.name) === false) return [];
      const [w, d] = p.turns % 2 ? [size[1], size[0]] : size;
      return [{ x: whole(p.x), z: whole(p.z), w: whole(w), d: whole(d) }];
    });
  });
  return { ...(stones && { stones: { x: whole(stones.x), z: whole(stones.z) } }), halfSize: whole(MAP_SIZE / 2), rocks: ROCKS, passes: PASSES.map((p) => ({ x: whole(p.x), z: whole(p.z), width: whole(p.width) })), circles: [...circles, ...ROCKS], deposits, boxes, hills: HILLS, water: WATER, ...(SOFT_GROUND.length ? { soft: SOFT_GROUND } : {}),
    ...(CROSSINGS.length ? { crossings: CROSSINGS.map((c) => ({ x: whole(c.x), z: whole(c.z), w: whole(c.long), d: whole(c.wide), slow: c.kind === 'ford', ...(plan ? { cut: true } : {}) })) } : {}) };
}

/** Map units to the nearest place on the building grid, in simulation steps. */
export function snapToGrid(value: number): number {
  return Math.round((value * SCALE) / GRID) * GRID + 0; // + 0 turns -0 into 0
}

/** Units at the start: soldiers in front of the wall, citizens in the village. */
export function startUnits(civ: Civ, age: Age = 1): { kind: string; x: number; z: number; heading: number }[] {
  const village = VILLAGES[civ];
  const side = facing(civ);
  const heading = (side * Math.PI) / 2;
  // in a siege behind the wall; modern rifles see so far that they would shoot at once
  const front = play !== 'battle' ? 5.2 : PARTED || age > 3 ? 7.4 : 8.6;
  const groups: [string, number, number, number][] = [
    // the archers stand on the far side, or they would shoot at once
    [TRAINING[civ].pikeman ? 'pikeman' : 'infantry', 3, front, side * -1.6], ['archer', 2, front, side * 1.6], ['citizen', 5, -4.6, 1.6],
  ];
  return groups.map(([kind, ...rest]): typeof groups[0] => [upToDate(civ, kind, age), ...rest]).flatMap(([kind, count, dx, dz]) =>
    formation({ x: village.x + side * dx, z: village.z + dz }, count, kind === 'cavalry' ? 0.75 : 0.5, heading).map((slot) => ({ kind, ...slot, heading })));
}
