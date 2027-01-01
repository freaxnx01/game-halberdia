import { SCALE } from './rules';

/** Two cells per map unit. */
const CELL = SCALE / 2;
/** Scouts think in squares of this many cells. */
const BLOCK = 8;
/** A square with fewer unknown cells than this is done. */
const ENOUGH = (BLOCK * BLOCK) / 4;

type Place = { x: number; z: number };
export type Rock = Place & { r: number };
/** Whoever stands at the foot of a mountain still looks past it. */
const FOOT = Math.round(SCALE * 0.6);

/** Is the middle of this mountain in the way from one place to the other? */
export function isBetween({ x, z, r }: Rock, ax: number, az: number, bx: number, bz: number): boolean {
  const [dx, dz] = [bx - ax, bz - az];
  const length = dx * dx + dz * dz;
  const part = length ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / length)) : 0;
  const [ox, oz] = [ax + dx * part - x, az + dz * part - z];
  return ox * ox + oz * oz < (r - FOOT) * (r - FOOT);
}

/** What one side sees at the moment and what it has ever seen. */
export class Sight {
  /** Cells per side of the map; the first ones are at the smallest x and z. */
  readonly side: number;
  readonly seen: Uint8Array;
  readonly known: Uint8Array;
  /** Goes up with every look, so that others know when to draw it again. */
  version = 0;

  constructor(private readonly halfSize: number, private readonly rocks: readonly Rock[] = []) {
    this.side = Math.ceil((2 * halfSize) / CELL);
    this.seen = new Uint8Array(this.side * this.side);
    this.known = new Uint8Array(this.side * this.side);
  }

  /** Lengths of the runs of equal cells, starting with unseen ones. */
  save(): { version: number; seen: number[]; known: number[] } {
    const pack = (cells: Uint8Array) => {
      const runs = [0];
      let value = 0;
      for (const cell of cells) {
        if (cell !== value) {
          runs.push(0);
          value = cell;
        }
        runs[runs.length - 1]!++;
      }
      return runs;
    };
    return { version: this.version, seen: pack(this.seen), known: pack(this.known) };
  }

  restore(saved: ReturnType<Sight['save']>): void {
    this.version = saved.version;
    for (const [runs, cells] of [[saved.seen, this.seen], [saved.known, this.known]] as const) {
      let start = 0;
      runs.forEach((length, i) => {
        cells.fill(i % 2, start, start + length);
        start += length;
      });
    }
  }

  sees(x: number, z: number): boolean {
    return this.seen[this.cell(z) * this.side + this.cell(x)] === 1;
  }

  knows(x: number, z: number): boolean {
    return this.known[this.cell(z) * this.side + this.cell(x)] === 1;
  }

  begin(): void {
    this.seen.fill(0);
    this.version++;
  }

  /** Everything within `radius` of this place is seen, apart from what is behind a mountain; from `above` that as well. */
  look(x: number, z: number, radius: number, above = false): void {
    const { side } = this;
    const [cx, cz] = [this.cell(x), this.cell(z)];
    const reach = Math.floor(radius / CELL);
    const near = above ? [] : this.rocks.filter((c) => (c.x - x) ** 2 + (c.z - z) ** 2 < (radius + c.r + CELL) ** 2);
    for (let dz = -reach; dz <= reach; dz++) {
      const row = cz + dz;
      if (row < 0 || row >= side) continue;
      const half = Math.floor(Math.sqrt(reach * reach - dz * dz));
      const [from, to] = [row * side + Math.max(0, cx - half), row * side + Math.min(side - 1, cx + half) + 1];
      if (near.length) {
        const pz = (row + 0.5) * CELL - this.halfSize;
        for (let i = from; i < to; i++) {
          if (this.seen[i]) continue;
          const px = (i - row * side + 0.5) * CELL - this.halfSize;
          if (near.some((c) => this.hides(c, x, z, px, pz))) continue;
          this.seen[i] = this.known[i] = 1;
        }
        continue;
      }
      this.seen.fill(1, from, to);
      this.known.fill(1, from, to);
    }
  }

  /** One sees the near half of a mountain itself. */
  private hides(rock: Rock, x: number, z: number, px: number, pz: number): boolean {
    const [dx, dz] = [px - rock.x, pz - rock.z];
    if (dx * dx + dz * dz < rock.r * rock.r) return dx * (x - rock.x) + dz * (z - rock.z) < 0;
    return isBetween(rock, x, z, px, pz);
  }

  /** Middles of the squares that are still mostly unknown. */
  unknown(): [number, number][] {
    const places: [number, number][] = [];
    for (let row = 0; row < this.side; row += BLOCK) {
      for (let column = 0; column < this.side; column += BLOCK) {
        if (this.isUnknown(column, row)) places.push([(column + BLOCK / 2) * CELL - this.halfSize, (row + BLOCK / 2) * CELL - this.halfSize]);
      }
    }
    return places;
  }

  /** Is the square around this place still mostly unknown? */
  isUnknownAround(x: number, z: number): boolean {
    return this.isUnknown(this.cell(x) - (this.cell(x) % BLOCK), this.cell(z) - (this.cell(z) % BLOCK));
  }

  private isUnknown(column: number, row: number): boolean {
    let count = 0;
    for (let j = row; j < Math.min(this.side, row + BLOCK); j++) {
      for (let i = column; i < Math.min(this.side, column + BLOCK); i++) if (!this.known[j * this.side + i]) count++;
    }
    return count >= ENOUGH;
  }

  private cell(value: number): number {
    return Math.max(0, Math.min(this.side - 1, Math.floor((value + this.halfSize) / CELL)));
  }
}
