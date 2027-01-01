import { t } from './i18n';
import { BUILDINGS, GRID, isTurn, SCALE, TURN_STEPS, turnedBy, type BuildingType } from './sim/rules';

/** One building of a stamp: where it stands, seen from the piece by which the stamp is held. In steps of the simulation. */
export interface StampPart { type: BuildingType; x: number; z: number; turns: number }
export interface Stamp { name: string; parts: StampPart[] }
export type Piece = { building: BuildingType; x: number; z: number; turns: number };

export const STAMPS_KEY = 'rts.stamps';
export const MOST_STAMPS = 24;
export const LONGEST_STAMP = 24;
/** So many buildings in one stamp. */
export const STAMP_LIMIT = 150;
/** Nobody frames more of the map than this. */
const FAR = 100 * SCALE;
/** There is only one of them, they belong to one place, or they are gone after use. */
const NEVER: BuildingType[] = ['wonder', 'bridge', 'powder', 'petard', 'sap', 'fireball'];
export const canStamp = (type: BuildingType): boolean => !NEVER.includes(type);
const isJoint = (type: BuildingType) => ['wall', 'tower', 'postern'].includes(type);

/** What stands there, as a stamp. It is held by the piece nearest to its middle, by one of a wall if there is any. */
export function stampOf(buildings: readonly StampPart[]): StampPart[] | null {
  const all = buildings.filter((b) => canStamp(b.type)).slice(0, STAMP_LIMIT);
  if (!all.length) return null;
  const middle = { x: all.reduce((sum, b) => sum + b.x, 0) / all.length, z: all.reduce((sum, b) => sum + b.z, 0) / all.length };
  const away = (b: StampPart) => Math.hypot(b.x - middle.x, b.z - middle.z);
  const walls = all.filter((b) => isJoint(b.type));
  const held = (walls.length ? walls : all).reduce((best, b) => (away(b) < away(best) ? b : best));
  // the houses of the first village stand between the lines of the grid, on which everything else is built
  const onGrid = (n: number) => Math.round(n / GRID) * GRID + 0;
  return all.map(({ type, x, z, turns }) => ({ type, x: onGrid(x - held.x), z: onGrid(z - held.z), turns: turnedBy(turns, 0) }));
}

/** Without a front, whichever way they run. */
const isPiece = (type: BuildingType) => ['wall', 'trench', 'palisade', 'rampart', 'stakes', 'caltrops', 'wire', 'moat'].includes(type);
/** By so many quarters, the places as well as the houses on them. */
export function turnStamp(parts: readonly StampPart[], quarters: number): StampPart[] {
  let now = parts.map((p) => ({ ...p }));
  for (let i = 0; i < quarters % 4; i++) now = now.map((p) => ({ ...p, x: p.z + 0, z: -p.x + 0, turns: isPiece(p.type) ? 0 : turnedBy(p.turns, TURN_STEPS) }));
  return now;
}

/** What is to be built when the stamp comes down here. The moat below a drawbridge is dug before it. */
export function layStamp(parts: readonly StampPart[], at: { x: number; z: number }): Piece[] {
  const pieces = parts.map(({ type, x, z, turns }): Piece => ({ building: type, x: at.x + x, z: at.z + z, turns }));
  const below = pieces.filter((p) => p.building === 'drawbridge').flatMap((p): Piece[] => [-1, 1].map((side) => (p.turns % 2
    ? { building: 'moat', x: p.x + side * GRID, z: p.z, turns: 0 } : { building: 'moat', x: p.x, z: p.z + side * GRID, turns: 0 })));
  const first = (p: Piece) => p.building === 'moat';
  return [...below, ...pieces.filter(first), ...pieces.filter((p) => !first(p))];
}

const isPlace = (n: unknown): n is number => Number.isInteger(n) && Math.abs(n as number) <= FAR && (n as number) % GRID === 0;
function readPart(raw: unknown): StampPart | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const { type, x, z, turns } = raw as StampPart;
  if (typeof type !== 'string' || !Object.values(BUILDINGS).some((all) => Object.hasOwn(all, type)) || !canStamp(type) || !isPlace(x) || !isPlace(z) || !isTurn(turns)) return null;
  return { type, x, z, turns };
}
const isName = (name: unknown): name is string => typeof name === 'string' && name.trim().length > 0 && name.length <= LONGEST_STAMP;

export function readStamps(text: string | null): Stamp[] {
  try {
    const all: unknown = JSON.parse(text ?? '[]');
    return (Array.isArray(all) ? all : []).flatMap((one): Stamp[] => {
      if (!isName(one?.name) || !Array.isArray(one.parts) || !one.parts.length || one.parts.length > STAMP_LIMIT) return [];
      const parts = one.parts.map(readPart);
      return parts.includes(null) ? [] : [{ name: one.name, parts }];
    }).slice(0, MOST_STAMPS);
  } catch { return []; }
}

/** What the player has saved to build it again, kept in the browser. */
export class Stamps {
  constructor(private readonly store: Pick<Storage, 'getItem' | 'setItem'> | null) {}

  list(): Stamp[] {
    try { return readStamps(this.store?.getItem(STAMPS_KEY) ?? null); } catch { return []; }
  }
  /** Says under which name it is kept, null when there is no room. */
  add(parts: StampPart[], wanted?: string): string | null {
    const all = this.list();
    if (all.length >= MOST_STAMPS) return null;
    const taken = (name: string) => all.some((s) => s.name === name);
    let name = wanted ?? '';
    for (let n = 1; !name || taken(name); n++) name = t`Stempel ${n}`;
    return this.keep([...all, { name, parts }]) ? name : null;
  }
  /** Two of the same name could not be told apart. */
  rename(old: string, name: string): boolean {
    const all = this.list();
    const one = all.find((s) => s.name === old);
    const wanted = name.trim();
    if (!one || !isName(wanted) || (wanted !== old && all.some((s) => s.name === wanted))) return false;
    one.name = wanted;
    return this.keep(all);
  }
  remove(name: string): void { this.keep(this.list().filter((s) => s.name !== name)); }

  private keep(all: Stamp[]): boolean {
    if (!this.store) return false;
    try { this.store.setItem(STAMPS_KEY, JSON.stringify(all)); return true; } catch { return false; }
  }
}
