export interface Point { x: number; z: number }

const TURN_RATE = 9; // radians per second

/** New heading (radians around y, 0 looks along +z) of a unit that wants to look along (dx, dz). */
export function turnTowards(heading: number, dx: number, dz: number, dt: number): number {
  const wanted = Math.atan2(dx, dz) - heading;
  const turn = Math.atan2(Math.sin(wanted), Math.cos(wanted));
  const limit = TURN_RATE * dt;
  return heading + Math.max(-limit, Math.min(limit, turn));
}

/** Grid of slots around `centre`, rows facing `heading`. */
export function formation(centre: Point, count: number, spacing: number, heading: number): Point[] {
  const columns = Math.ceil(Math.sqrt(count * 1.6));
  const rows = Math.ceil(count / columns);
  const slots: Point[] = [];
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / columns);
    const inRow = row === rows - 1 ? count - row * columns : columns;
    const side = ((i % columns) - (inRow - 1) / 2) * spacing;
    const depth = ((rows - 1) / 2 - row) * spacing;
    slots.push({
      x: centre.x + side * Math.cos(heading) + depth * Math.sin(heading),
      z: centre.z - side * Math.sin(heading) + depth * Math.cos(heading),
    });
  }
  return slots;
}

/** Direction that a line from its left to its right wing looks in. */
export const lineHeading = (left: Point, right: Point): number => Math.atan2(right.z - left.z, left.x - right.x);

/**
 * Rows as wide as the line from `left` to `right`, the first one on it, the others behind.
 * `ranks`: who stands further back has the higher number. Within a row everybody
 * keeps to the side he comes from, so that they do not cross.
 */
export function lineUp(left: Point, right: Point, troop: (Point & { rank: number })[], spacing: number): Point[] {
  const width = Math.hypot(right.x - left.x, right.z - left.z);
  if (!width) return troop.map(() => ({ ...left }));
  const along = { x: (right.x - left.x) / width, z: (right.z - left.z) / width };
  const heading = lineHeading(left, right);
  const columns = Math.max(1, Math.floor(width / spacing + 1e-6) + 1);
  const gap = Math.min(columns, troop.length) > 1 ? Math.min(width / (Math.min(columns, troop.length) - 1), spacing * 1.6) : 0;
  const side = (i: number) => troop[i]!.x * along.x + troop[i]!.z * along.z;
  const order = troop.map((_, i) => i).sort((a, b) => troop[a]!.rank - troop[b]!.rank || a - b);
  const slots: Point[] = [];
  for (let row = 0; row * columns < order.length; row++) {
    const men = order.slice(row * columns, (row + 1) * columns).sort((a, b) => side(a) - side(b));
    men.forEach((man, k) => {
      const across = width / 2 + (k - (men.length - 1) / 2) * gap;
      slots[man] = {
        x: left.x + along.x * across - Math.sin(heading) * row * spacing,
        z: left.z + along.z * across - Math.cos(heading) * row * spacing,
      };
    });
  }
  return slots;
}

/** From so many wagons on they form a ring. */
export const RING_FROM = 4;
/** Room that a wagon takes along the ring, and what those inside need. */
const [WAGON, MAN] = [1.5, 0.36];

/**
 * A ring of wagons around `centre`, their left sides out, everybody else inside.
 * Each wagon keeps to the side it comes from; who finds no room stands behind, seen from `heading`.
 */
export function wagonRing(centre: Point, wagons: Point[], others: number, heading: number): { wagons: (Point & { heading: number })[]; others: Point[] } {
  const r = Math.max(1.6, (wagons.length * WAGON) / (2 * Math.PI));
  const middle = { x: wagons.reduce((s, w) => s + w.x, 0) / wagons.length, z: wagons.reduce((s, w) => s + w.z, 0) / wagons.length };
  const order = wagons.map((w, i) => ({ i, turn: Math.atan2(w.x - middle.x, w.z - middle.z) })).sort((a, b) => a.turn - b.turn || a.i - b.i);
  const ring: (Point & { heading: number })[] = [];
  order.forEach(({ i }, k) => {
    const turn = order[0]!.turn + (k * 2 * Math.PI) / order.length;
    ring[i] = { x: centre.x + r * Math.sin(turn), z: centre.z + r * Math.cos(turn), heading: turn - Math.PI / 2 };
  });
  const room = Math.floor(((r - 0.75) / MAN) ** 2);
  const inside = Array.from({ length: Math.min(room, others) }, (_, i) => ({ x: centre.x + MAN * Math.sqrt(i + 0.3) * Math.sin(i * 2.4), z: centre.z + MAN * Math.sqrt(i + 0.3) * Math.cos(i * 2.4) }));
  const back = { x: centre.x - Math.sin(heading) * (r + 2), z: centre.z - Math.cos(heading) * (r + 2) };
  return { wagons: ring, others: [...inside, ...formation(back, others - inside.length, 0.5, heading)] };
}
