import { snapToGrid } from './layout';
import { HOSTS, SCALE, type BuildingType } from './sim/rules';

/** Where pieces of a wall go. Map places in simulation steps, pointer places in map units. */
export interface Piece { type: BuildingType; x: number; z: number; turns: number }
type Place = { x: number; z: number };

/** Within this distance (map units) new pieces keep in step with a wall that stands already. */
const NEAR = 1.75;

/** One corner at most: first along the longer side. */
export function wallCells(from: Place, to: Place): [number, number][] {
  const [i, k] = [Math.round((to.x - from.x) / SCALE), Math.round((to.z - from.z) / SCALE)];
  const cells: [number, number][] = [[from.x, from.z]];
  const go = (dx: number, dz: number, count: number) => {
    for (let n = 0; n < count; n++) {
      const [x, z] = cells.at(-1)!;
      cells.push([x + dx * SCALE, z + dz * SCALE]);
    }
  };
  const alongX = () => go(Math.sign(i), 0, Math.abs(i));
  const alongZ = () => go(0, Math.sign(k), Math.abs(k));
  if (Math.abs(i) >= Math.abs(k)) { alongX(); alongZ(); } else { alongZ(); alongX(); }
  return cells;
}

const isJoint = (p: Piece) => p.type === 'wall' || p.type === 'tower' || p.type === 'postern';

export function alignToWalls(at: Place, pieces: Piece[]): Place {
  let best: Piece | undefined;
  let bestDistance = NEAR;
  for (const p of pieces) {
    const away = Math.hypot(p.x / SCALE - at.x, p.z / SCALE - at.z);
    if (!isJoint(p) || away >= bestDistance) continue;
    best = p;
    bestDistance = away;
  }
  if (!best) return { x: snapToGrid(at.x), z: snapToGrid(at.z) };
  const step = (n: number, base: number) => base + Math.round(n - base / SCALE) * SCALE;
  return { x: step(at.x, best.x), z: step(at.z, best.z) };
}

/** Into the nearest wall, turned with it; on open ground as the player turned it. */
export function gateSpot(at: Place, pieces: Piece[], turns: number, over?: BuildingType): Place & { turns: number } {
  const walls = pieces.filter((p) => p.type === 'wall');
  const standing = new Set(walls.map((p) => `${p.x}|${p.z}`));
  let best: (Place & { turns: number }) | undefined;
  let bestDistance = NEAR;
  // what stands already and may be replaced comes first
  for (const p of pieces) {
    const away = Math.hypot(p.x / SCALE - at.x, p.z / SCALE - at.z);
    if (p.type !== over || away >= Math.min(bestDistance, 1)) continue;
    best = { x: p.x, z: p.z, turns: p.turns };
    bestDistance = away;
  }
  if (best) return best;
  for (const { x, z } of walls) {
    for (const [dx, dz, turned] of [[SCALE, 0, 1], [0, SCALE, 0]] as const) {
      if (!standing.has(`${x + dx}|${z + dz}`)) continue;
      const spot = { x: x + dx / 2, z: z + dz / 2, turns: turned };
      const away = Math.hypot(spot.x / SCALE - at.x, spot.z / SCALE - at.z);
      if (away >= bestDistance) continue;
      best = spot;
      bestDistance = away;
    }
  }
  return best ?? { x: snapToGrid(at.x), z: snapToGrid(at.z), turns };
}

/** Into a straight piece of the nearest wall, never into a corner; on open ground as the player turned it. */
export function posternSpot(at: Place, pieces: Piece[], turns: number): Place & { turns: number } {
  const sides = neighbours(pieces);
  let best: (Place & { turns: number }) | undefined;
  let bestDistance = NEAR;
  for (const p of pieces) {
    const away = Math.hypot(p.x / SCALE - at.x, p.z / SCALE - at.z);
    if (p.type !== 'wall' || away >= bestDistance) continue;
    const [north, east, south, west] = sides(p);
    if ((north || south) && (east || west)) continue;
    best = { x: p.x, z: p.z, turns: east || west ? 1 : north || south ? 0 : turns };
    bestDistance = away;
  }
  return best ?? { x: snapToGrid(at.x), z: snapToGrid(at.z), turns };
}

/** The pieces of this kind as if they were walls; walls join with towers and gates as well. */
export const likeWalls = (pieces: Piece[], type: BuildingType): Piece[] => (type === 'wall' ? pieces : pieces.filter((p) => p.type === type || HOSTS[p.type] === type).map((p) => ({ x: p.x, z: p.z, turns: p.turns, type: p.type === type ? 'wall' : 'gate' })));

/** Is there something to join to in the north, east, south and west? For the pieces of one side. */
export function neighbours(pieces: Piece[]): (piece: Place) => [boolean, boolean, boolean, boolean] {
  const taken = new Set<string>();
  for (const { type, x, z, turns } of pieces) {
    if (type === 'wall' || type === 'tower' || type === 'postern') taken.add(`${x}|${z}`);
    if (type !== 'gate' && type !== 'towngate') continue;
    const [dx, dz] = turns % 2 ? [SCALE / 2, 0] : [0, SCALE / 2];
    taken.add(`${x + dx}|${z + dz}`).add(`${x - dx}|${z - dz}`);
  }
  const has = (x: number, z: number) => taken.has(`${x}|${z}`);
  return ({ x, z }) => [has(x, z - SCALE), has(x + SCALE, z), has(x, z + SCALE), has(x - SCALE, z)];
}
