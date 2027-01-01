import { FIGHTERS, SCALE, TRAINING, isPeaceful, isBoat, type Civ, type FighterRule } from './rules';

/** How soldiers stand together: shield wall, hedgehog or square, wedge, open order. */
export type Shape = 'wall' | 'hedge' | 'wedge' | 'loose';
export const SHAPES: readonly Shape[] = ['wall', 'hedge', 'wedge', 'loose'];

/** Who carries a shield large enough for the wall. */
const SHIELDS: Partial<Record<Civ, readonly string[]>> = { vikings: ['infantry', 'shieldmaid'], saxons: ['pikeman'] };

/**
 * What it does, in percent: `pace` while marching, `attack` on foes of any kind. The rest is what a hit still takes.
 * `ahead`: against whoever comes from in front, a cosine in per mille. `over`: so much further, in map units, he strikes past the men in front of him. `friends` of the same shape within `reach` map units, or it is none.
 */
export const FORMS = {
  wall: { friends: 3, reach: 1, pace: 50, attack: 90, over: 0.4, ahead: 200, shots: 40, blows: 50, stones: 130, behind: 120 },
  hedge: { friends: 5, reach: 1.6, pace: 40, over: 0.6, riders: 30, blows: 65, shots: 130, stones: 140, back: 200 },
  /** `first` is for the first blow after a run of at least `run` map units; it also goes through a wall of shields. */
  wedge: { friends: 3, reach: 1.8, first: 160, run: 3, shots: 125 },
  /** Only as long as nobody stands closer than `apart`. */
  loose: { apart: 0.5, shots: 80, stones: 50, blows: 120 },
} as const;

export function canForm(owner: Civ, kind: string, shape: Shape, rule: FighterRule | undefined = FIGHTERS[owner][kind]): boolean {
  if (!rule || isPeaceful(kind) || isBoat(kind) || kind === 'wagon' || TRAINING[owner][kind]?.building === 'siege_workshop') return false;
  if (shape === 'loose') return true;
  if (shape === 'wall') return SHIELDS[owner]?.includes(kind) ?? false;
  if (shape === 'hedge') return !rule.mounted && (rule.weapon === 'pike' || rule.bayonet !== undefined) && !SHIELDS[owner]?.includes(kind);
  return rule.weapon === 'sword' || (rule.mounted === true && rule.weapon === 'lance');
}

export interface Place { x: number; z: number; /** Where he looks, in per mille. */ toward: [number, number] }
interface Man { x: number; z: number; /** Stands further back the higher it is. */ rank?: number; mounted?: boolean }

/** Room between two men, in map units: in a row, and between the rows. */
const ROOM: Record<Shape, { foot: [number, number]; horse: [number, number] }> = {
  wall: { foot: [0.23, 0.28], horse: [0.23, 0.28] },
  hedge: { foot: [0.33, 0.33], horse: [0.33, 0.33] },
  wedge: { foot: [0.38, 0.36], horse: [0.64, 0.6] },
  loose: { foot: [0.95, 0.85], horse: [1.25, 1.1] },
};

/** How many stand in each row, from the front. */
function rowsOf(shape: Shape, count: number, width?: number): number[] {
  const rows: number[] = [];
  const wide = shape === 'wall' ? Math.ceil(count / (count < 6 ? 1 : count < 25 ? 2 : 3)) : Math.ceil(Math.sqrt(count * 2));
  const columns = Math.max(1, width === undefined ? wide : Math.min(count, width));
  for (let left = count; left > 0;) {
    const row = Math.min(left, shape === 'wedge' ? rows.length + 1 : columns);
    rows.push(row);
    left -= row;
  }
  return rows;
}

const PER = 1000;
/** Only roots, no angles: every browser has to come to the same places. */
function straight(x: number, z: number): [number, number] {
  const long = Math.sqrt(x * x + z * z);
  return long ? [x / long, z / long] : [0, 1];
}
const mille = (n: number): number => Math.round(n * PER) + 0;

/**
 * A place for everybody, in map units, around `centre` and looking along `ahead`.
 * `width`: so far a line has been drawn, for shapes made of rows.
 */
export function places(shape: Shape, men: readonly Man[], centre: { x: number; z: number }, ahead: { x: number; z: number }, width?: number): Place[] {
  if (!men.length) return [];
  const [fx, fz] = straight(ahead.x, ahead.z);
  const [sx, sz] = [fz, -fx];
  const [across, deep] = ROOM[shape][men.some((m) => m.mounted) ? 'horse' : 'foot'];
  const at = (side: number, front: number) => ({ x: centre.x + sx * side + fx * front, z: centre.z + sz * side + fz * front });
  const side = (i: number) => men[i]!.x * sx + men[i]!.z * sz;
  const front = (i: number) => men[i]!.x * fx + men[i]!.z * fz;
  const all: Place[] = [];
  if (shape === 'hedge') {
    const spots = square(men.length, across).map(({ x, z, out }) => ({ ...at(x, z), toward: [mille(sx * out[0] + fx * out[1]), mille(sz * out[0] + fz * out[1])] as [number, number] }));
    // everybody goes to the side he comes from
    const middle = { x: men.reduce((s, m) => s + m.x, 0) / men.length, z: men.reduce((s, m) => s + m.z, 0) / men.length };
    const free = new Set(men.keys());
    for (const spot of spots) {
      let best = -1;
      let least = Infinity;
      for (const i of free) {
        const [dx, dz] = [men[i]!.x - middle.x - (spot.x - centre.x), men[i]!.z - middle.z - (spot.z - centre.z)];
        if (dx * dx + dz * dz < least) [best, least] = [i, dx * dx + dz * dz];
      }
      free.delete(best);
      all[best] = spot;
    }
    return all;
  }
  const rows = rowsOf(shape, men.length, width === undefined ? undefined : Math.floor(width / across + 1e-6) + 1);
  const order = [...men.keys()].sort((a, b) => (men[a]!.rank ?? 0) - (men[b]!.rank ?? 0) || front(b) - front(a) || a - b);
  const toward: [number, number] = [mille(fx), mille(fz)];
  let from = 0;
  rows.forEach((count, row) => {
    const here = order.slice(from, from += count).sort((a, b) => side(a) - side(b) || a - b);
    const shift = shape === 'loose' && row % 2 ? across / 2 : 0;
    here.forEach((man, k) => { all[man] = { ...at((k - (count - 1) / 2) * across + shift, ((rows.length - 1) / 2 - row) * deep), toward }; });
  });
  return all;
}

/** An empty square, everybody looks out; from 28 men on with a second row inside, which has room for eight less. */
function square(count: number, room: number): { x: number; z: number; out: [number, number] }[] {
  const outer = outerOf(count);
  const ring = (n: number, half: number) => Array.from({ length: n }, (_, i) => {
    const t = ((i + 0.5) / n) * 4;
    const edge = Math.min(3, Math.floor(t));
    const along = (t - edge - 0.5) * 2 * half;
    const [x, z] = [[along, half], [half, -along], [-along, -half], [-half, along]][edge] as [number, number];
    // who stands at a corner looks out over it
    const corner = Math.abs(along) > half - room / 2;
    const out = [[0, 1], [1, 0], [0, -1], [-1, 0]][edge] as [number, number];
    return { x, z, out: corner ? straight(x, z) : out };
  });
  const half = halfOf(count, room);
  return [...ring(outer, half), ...ring(count - outer, half - room)];
}
const outerOf = (count: number): number => (count < 28 ? count : Math.ceil((count + 8) / 2));
const halfOf = (count: number, room: number): number => Math.max(0.42, (outerOf(count) * room) / 8);

/** Places inside the square for those who cannot hold a pike, as many as there is room for. */
export function sheltered(count: number, others: number, centre: { x: number; z: number }): { x: number; z: number }[] {
  const room = 0.36;
  const half = halfOf(count, ROOM.hedge.foot[0]) - (count < 28 ? 0 : ROOM.hedge.foot[0]);
  const columns = Math.max(0, Math.floor((half * 2) / room) - 1);
  const n = Math.min(others, columns * columns);
  return Array.from({ length: n }, (_, i) => ({ x: centre.x + ((i % columns) - (columns - 1) / 2) * room, z: centre.z + (Math.floor(i / columns) - (columns - 1) / 2) * room }));
}

/** How far the shape reaches to the back, from its middle. */
export function depthOf(shape: Shape, count: number, mounted = false): number {
  const [across, deep] = ROOM[shape][mounted ? 'horse' : 'foot'];
  return shape === 'hedge' ? halfOf(count, across) : ((rowsOf(shape, count).length - 1) / 2) * deep;
}

/** In steps of the simulation. */
export const inSteps = ({ x, z }: { x: number; z: number }): [number, number] => [Math.round(x * SCALE), Math.round(z * SCALE)];
