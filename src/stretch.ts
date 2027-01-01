import { BARRIERS } from './sim/rules';
import type { SimBuilding } from './sim/sim';

const DRAWN = new Set<string>(['wall', 'trench', ...BARRIERS]);

/** The whole line a piece belongs to: all of its kind and side that touch one another, also over a corner. Anything else stands alone. */
export function stretchOf(from: SimBuilding, buildings: Iterable<SimBuilding>): SimBuilding[] {
  if (!DRAWN.has(from.type)) return [from];
  const left = new Set([...buildings].filter((b) => b.id !== from.id && b.type === from.type && b.owner === from.owner));
  const line = [from];
  for (const b of line) for (const other of left) {
    if (Math.abs(b.x - other.x) > b.halfX + other.halfX || Math.abs(b.z - other.z) > b.halfZ + other.halfZ) continue;
    left.delete(other);
    line.push(other);
  }
  return line;
}
