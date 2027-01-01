import { SCALE } from './rules';

type Point = [number, number];

/** Edge of one cell. Half the building grid, so that footprints fill whole cells. */
const CELL = SCALE / 4;
/** More than the largest map has cells. */
const CELL_LIMIT = 2 ** 21;
const STRAIGHT = 10;
const DIAGONAL = 14;
/** Neighbours this close, at the start and at the goal, may share a way. */
const GROUP = 6 * SCALE;
const REMEMBERED = 8;
const NEARBY = 20_000;

/**
 * Where units can walk, and the way from one place to another (A* on square
 * cells, then shortened to straight lines). Whole numbers in and out; the few
 * divisions in between are exact by standard, so all browsers agree.
 */
export class PathGrid {
  private readonly size: number;
  private readonly blocked: Uint8Array;
  /** Cells with the same label can reach each other; 0 = blocked. */
  private readonly region: Int32Array;
  private regionsKnown = false;
  private regions = 0;
  // scratch space of the search, reused by comparing `seen` with the number of the search
  private readonly seen: Uint32Array;
  private readonly closed: Uint32Array;
  private readonly cost: Int32Array;
  private readonly from: Int32Array;
  private readonly heap: number[] = [];
  private search = 0;
  /** The latest long ways, so that a group does not search the same one again and again. */
  private known: { start: Point; path: Point[] }[] = [];

  /** The nearest free cell to others, as ships ask again and again how close they get to a house on land. */
  private readonly nearby = new Map<number, number>();

  constructor(private readonly halfSize: number) {
    this.size = Math.ceil((2 * halfSize) / CELL);
    const cells = this.size * this.size;
    this.blocked = new Uint8Array(cells);
    this.region = new Int32Array(cells);
    this.seen = new Uint32Array(cells);
    this.closed = new Uint32Array(cells);
    this.cost = new Int32Array(cells);
    this.from = new Int32Array(cells);
  }

  clear(): void {
    this.blocked.fill(0);
    this.changed();
  }

  /** The same places are blocked as there. */
  copy(other: PathGrid): void {
    this.blocked.set(other.blocked);
    this.changed();
  }

  /** Nothing is free, until openCircle() makes room: for boats. */
  blockAll(): void {
    this.blocked.fill(1);
    this.changed();
  }

  openCircle(x: number, z: number, r: number): void {
    this.fillCircle(x, z, r, 0);
  }

  /** Centre and half size. */
  blockBox(x: number, z: number, halfX: number, halfZ: number): void {
    this.fill(x, z, halfX, halfZ, 1);
  }

  /** Make a passage through something that is blocked. */
  open(x: number, z: number, halfX: number, halfZ: number): void {
    this.fill(x, z, halfX, halfZ, 0);
  }

  blockCircle(x: number, z: number, r: number): void {
    this.fillCircle(x, z, r, 1);
  }

  private fillCircle(x: number, z: number, r: number, value: 0 | 1): void {
    const [i0, i1] = this.range(x, r);
    const [k0, k1] = this.range(z, r);
    for (let k = k0; k <= k1; k++) {
      for (let i = i0; i <= i1; i++) {
        const [dx, dz] = [this.middle(i) - x, this.middle(k) - z];
        if (dx * dx + dz * dz < r * r || (i0 === i1 && k0 === k1)) this.blocked[k * this.size + i] = value;
      }
    }
    this.changed();
  }

  private changed(): void {
    this.regionsKnown = false;
    this.known = [];
    this.nearby.clear();
  }

  /** Can somebody at the first place walk to the second one? */
  connected(x0: number, z0: number, x1: number, z1: number): boolean {
    this.label();
    const start = this.nearestCell(this.cellAt(x0, z0), 0);
    return start >= 0 && this.region[this.cellAt(x1, z1)] === this.region[start];
  }

  /** Corner points up to the goal, or to the nearest reachable place. `effort` counts the cells looked at. */
  find(x0: number, z0: number, x1: number, z1: number): { path: Point[]; effort: number } {
    this.label();
    const here = this.cellAt(x0, z0);
    const start = this.nearestCell(here, 0);
    if (start < 0) return { path: [[x0, z0]], effort: 0 };
    const wanted = this.cellAt(x1, z1);
    const goal = this.nearestCell(wanted, this.region[start]!);
    const end: Point = goal === wanted ? [x1, z1] : this.centre(goal);
    const first: Point = start === here ? [x0, z0] : this.centre(start);
    const lead: Point[] = start === here ? [] : [first];
    if (this.sees(first[0], first[1], end[0], end[1])) return { path: [...lead, end], effort: 0 };
    const shared = this.share(first, end);
    if (shared) return { path: [...lead, ...shared], effort: 0 };
    const effort = this.run(start, goal);
    const cells: Point[] = [end];
    for (let c = this.from[goal]!; c !== start && c >= 0; c = this.from[c]!) cells.push(this.centre(c));
    cells.reverse();
    const path = this.shorten(first, cells);
    this.known.unshift({ start: first, path });
    this.known.length = Math.min(this.known.length, REMEMBERED);
    return { path: [...lead, ...path], effort };
  }

  /** The way of a neighbour, if one can see its first corner from here and the goal from its last. */
  private share(start: Point, end: Point): Point[] | null {
    const near = (a: Point, b: Point) => Math.abs(a[0] - b[0]) < GROUP && Math.abs(a[1] - b[1]) < GROUP;
    for (const { start: other, path } of this.known) {
      if (path.length < 2 || !near(start, other) || !near(end, path.at(-1)!)) continue;
      const corners = path.slice(0, -1);
      const [first, last] = [corners[0]!, corners.at(-1)!];
      if (this.sees(...start, ...first) && this.sees(...last, ...end)) return [...corners, end];
    }
    return null;
  }

  /** Is the straight line free? Touching a blocked cell counts as blocked. */
  sees(x0: number, z0: number, x1: number, z1: number): boolean {
    if (x0 > x1) return this.sees(x1, z1, x0, z0);
    const [left, right] = [this.index(x0 - 1), this.index(x1 + 1)];
    for (let i = left; i <= right; i++) {
      const from = Math.max(x0, i * CELL - this.halfSize);
      const to = Math.min(x1, (i + 1) * CELL - this.halfSize);
      const at = (x: number) => (x1 === x0 ? z0 : z0 + ((z1 - z0) * (x - x0)) / (x1 - x0));
      const [a, b] = x1 === x0 ? [z0, z1] : [at(Math.min(from, x1)), at(Math.max(to, x0))];
      const last = this.index(Math.max(a, b) + 1);
      for (let k = this.index(Math.min(a, b) - 1); k <= last; k++) if (this.blocked[k * this.size + i]) return false;
    }
    return true;
  }

  private shorten(start: Point, points: Point[]): Point[] {
    const path: Point[] = [];
    let at = start;
    for (let i = 0; i < points.length;) {
      // jump as far ahead as one can see, in growing strides and then exactly
      let far = i;
      for (let stride = 1; stride > 0;) {
        const point = points[far + stride];
        if (point && this.sees(at[0], at[1], point[0], point[1])) {
          far += stride;
          stride *= 2;
        } else stride >>= 1;
      }
      at = points[far]!;
      path.push(at);
      i = far + 1;
    }
    return path;
  }

  private run(start: number, goal: number): number {
    const { size, blocked, seen, closed, cost, from, heap } = this;
    const search = ++this.search;
    const gx = goal % size;
    const gz = Math.floor(goal / size);
    const estimate = (i: number, k: number) => {
      const dx = i > gx ? i - gx : gx - i;
      const dz = k > gz ? k - gz : gz - k;
      return dx > dz ? STRAIGHT * dx + (DIAGONAL - STRAIGHT) * dz : STRAIGHT * dz + (DIAGONAL - STRAIGHT) * dx;
    };
    heap.length = 0;
    seen[start] = search;
    cost[start] = 0;
    from[start] = -1;
    this.push(0, start);
    let effort = 0;
    while (heap.length) {
      const cell = this.pop();
      if (closed[cell] === search) continue;
      closed[cell] = search;
      effort++;
      if (cell === goal) break;
      const i = cell % size;
      const k = (cell - i) / size;
      for (let dk = -1; dk <= 1; dk++) {
        const nk = k + dk;
        if (nk < 0 || nk >= size) continue;
        for (let di = -1; di <= 1; di++) {
          const ni = i + di;
          if ((di === 0 && dk === 0) || ni < 0 || ni >= size) continue;
          const next = nk * size + ni;
          if (blocked[next] || closed[next] === search) continue;
          const diagonal = di !== 0 && dk !== 0;
          // no cutting corners
          if (diagonal && (blocked[k * size + ni] || blocked[nk * size + i])) continue;
          const total = cost[cell]! + (diagonal ? DIAGONAL : STRAIGHT);
          if (seen[next] === search && total >= cost[next]!) continue;
          seen[next] = search;
          cost[next] = total;
          from[next] = cell;
          this.push(total + estimate(ni, nk), next);
        }
      }
    }
    return effort;
  }

  /**
   * Entries are guess * 2^17 + cell: the smallest guess comes first, equal ones
   * in the order of the cells, so the result never depends on chance.
   */
  private push(guess: number, cell: number): void {
    const { heap } = this;
    const entry = guess * CELL_LIMIT + cell;
    let at = heap.length;
    heap.push(entry);
    while (at > 0) {
      const parent = (at - 1) >> 1;
      const above = heap[parent]!;
      if (above <= entry) break;
      heap[at] = above;
      at = parent;
    }
    heap[at] = entry;
  }

  private pop(): number {
    const { heap } = this;
    const top = heap[0]!;
    const last = heap.pop()!;
    const { length } = heap;
    if (length) {
      let at = 0;
      for (;;) {
        let child = at * 2 + 1;
        if (child >= length) break;
        if (child + 1 < length && heap[child + 1]! < heap[child]!) child++;
        if (heap[child]! >= last) break;
        heap[at] = heap[child]!;
        at = child;
      }
      heap[at] = last;
    }
    return top % CELL_LIMIT;
  }

  /** Number the connected areas. */
  private label(): void {
    if (this.regionsKnown) return;
    this.regionsKnown = true;
    const { size, blocked, region, from: open } = this; // `from` is free to use between searches
    region.fill(0);
    const { length } = region;
    let name = 0;
    for (let first = 0; first < length; first++) {
      if (blocked[first] || region[first]) continue;
      region[first] = ++name;
      let waiting = 0;
      open[waiting++] = first;
      while (waiting) {
        const cell = open[--waiting]!;
        const i = cell % size;
        for (let side = 0; side < 4; side++) {
          if ((side === 0 && i === 0) || (side === 1 && i === size - 1)) continue;
          const next = side === 0 ? cell - 1 : side === 1 ? cell + 1 : side === 2 ? cell - size : cell + size;
          if (next < 0 || next >= length || blocked[next] || region[next]) continue;
          region[next] = name;
          open[waiting++] = next;
        }
      }
    }
    this.regions = name;
  }

  /** Nearest free cell of an area (0 = any), -1 if there is none. */
  private nearestCell(cell: number, area: number): number {
    const { region } = this;
    const fits = (c: number) => (area ? region[c] === area : region[c] !== 0);
    if (fits(cell)) return cell;
    if (!this.regions) return -1; // a boat on a map without water: do not look everywhere
    const key = area * CELL_LIMIT + cell;
    let found = this.nearby.get(key);
    if (found === undefined) {
      if (this.nearby.size >= NEARBY) this.nearby.clear();
      this.nearby.set(key, (found = this.searchAround(cell, fits)));
    }
    return found;
  }

  private searchAround(cell: number, fits: (cell: number) => boolean): number {
    const { size } = this;
    const [ci, ck] = [cell % size, Math.floor(cell / size)];
    let best = -1;
    let bestDistance = Infinity;
    for (let ring = 1; ring < size && ring * ring <= bestDistance; ring++) {
      for (let k = Math.max(0, ck - ring); k <= Math.min(size - 1, ck + ring); k++) {
        const edge = Math.abs(k - ck) === ring;
        for (let i = ci - ring; i <= ci + ring; i += edge ? 1 : 2 * ring) {
          if (i < 0 || i >= size || !fits(k * size + i)) continue;
          const away = (i - ci) * (i - ci) + (k - ck) * (k - ck);
          if (away >= bestDistance) continue;
          best = k * size + i;
          bestDistance = away;
        }
      }
    }
    return best;
  }

  private fill(x: number, z: number, halfX: number, halfZ: number, value: 0 | 1): void {
    const [i0, i1] = this.range(x, halfX);
    const [k0, k1] = this.range(z, halfZ);
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) this.blocked[k * this.size + i] = value;
    this.changed();
  }

  /** Cells whose middle lies inside; thin things take at least the cell they stand in. */
  private range(centre: number, half: number): [number, number] {
    const low = Math.max(0, Math.ceil((centre - half + this.halfSize) / CELL - 0.5));
    const high = Math.min(this.size - 1, Math.floor((centre + half + this.halfSize) / CELL - 0.5));
    return low <= high ? [low, high] : [this.index(centre), this.index(centre)];
  }

  private index(value: number): number {
    return Math.max(0, Math.min(this.size - 1, Math.floor((value + this.halfSize) / CELL)));
  }

  private cellAt(x: number, z: number): number {
    return this.index(z) * this.size + this.index(x);
  }

  private middle(index: number): number {
    return index * CELL + CELL / 2 - this.halfSize;
  }

  private centre(cell: number): Point {
    return [this.middle(cell % this.size), this.middle(Math.floor(cell / this.size))];
  }
}
