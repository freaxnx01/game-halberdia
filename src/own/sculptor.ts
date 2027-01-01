import * as THREE from 'three';
import type { P3 } from './skeleton';

/** Cells of figure.png, all nearly white; the vertex colour gives the actual colour. */
export type Fabric = 'cloth' | 'mail' | 'plain' | 'steel';
const CELL: Record<Fabric, [number, number]> = { cloth: [0, 0.5], mail: [0.5, 0.5], plain: [0, 0], steel: [0.5, 0] };

export type Weights = [bone: string, weight: number][];
export interface Ring { at: P3; /** radius sideways and front to back */ r: [number, number]; on?: string | Weights }
export interface Skin {
  fabric?: Fabric;
  colour: number | ((angle: number, ring: number) => number);
  /** Paint in the team colour instead; `colour` then only sets light and dark. */
  team?: boolean;
  on?: string | Weights | ((point: THREE.Vector3) => Weights);
  sides?: number;
  /** Tools and weapons do not decide where the ground is. */
  prop?: boolean;
}

/** What citizens carry, of which only one tool and one load is shown; 0 is always there. */
export const PIECES = ['', 'axe', 'pick', 'sickle', 'hammer', 'spear', 'logs', 'ore', 'stones', 'sack', 'bucket', 'knife', 'mug', 'grown', 'young', 'horse', 'rider'] as const;
export type Piece = (typeof PIECES)[number];

export class Mould {
  readonly position: number[] = [];
  readonly uv: number[] = [];
  readonly colour: number[] = [];
  readonly weights: Weights[] = [];
  readonly prop: boolean[] = [];
  /** Number in PIECES, for each vertex. */
  readonly piece: number[] = [];
  now = 0;
  /** Triangles for near and far view. */
  readonly fine: number[] = [];
  readonly coarse: number[] = [];
  /** Pairs of vertices in the same place, where a tube closes. */
  readonly seams: [number, number][] = [];

  /** Closed tube through rings, with an even number of sides. */
  tube(rings: Ring[], skin: Skin): void {
    const sides = skin.sides ?? 8;
    const first = this.position.length / 3;
    const centres = rings.map((r) => new THREE.Vector3(...r.at));
    const [cu, cv] = CELL[skin.fabric ?? 'cloth'];
    rings.forEach((ring, k) => {
      const along = centres[Math.min(k + 1, rings.length - 1)]!.clone().sub(centres[Math.max(k - 1, 0)]!).normalize();
      const side = new THREE.Vector3(1, 0, 0);
      if (Math.abs(along.x) > 0.8) side.set(0, 0, 1);
      side.addScaledVector(along, -side.dot(along)).normalize();
      const front = side.clone().cross(along).normalize();
      if (front.z < 0 || (Math.abs(front.z) < 1e-6 && front.y < 0)) front.negate();
      for (let i = 0; i <= sides; i++) {
        const angle = (i * 2 * Math.PI) / sides; // 0 = front, a quarter = left
        const p = centres[k]!.clone().addScaledVector(side, Math.sin(angle) * ring.r[0]).addScaledVector(front, Math.cos(angle) * ring.r[1]);
        this.position.push(p.x, p.y, p.z);
        this.uv.push(cu + 0.03 + (0.44 * i) / sides, cv + 0.03 + (0.44 * k) / Math.max(1, rings.length - 1));
        const c = new THREE.Color(typeof skin.colour === 'number' ? skin.colour : skin.colour(i === sides ? 0 : angle, k));
        this.colour.push(c.r, c.g, c.b);
        const on = ring.on ?? (typeof skin.on === 'function' ? skin.on(p) : skin.on) ?? 'hips';
        this.weights.push(typeof on === 'string' ? [[on, 1]] : on);
        this.prop.push(skin.prop ?? false);
      this.piece.push(this.now);
      }
      this.seams.push([first + k * (sides + 1), first + k * (sides + 1) + sides]);
    });
    // the winding depends on the direction of the tube: test it on one face
    const at = (k: number, i: number) => first + k * (sides + 1) + i;
    const flip = this.looksInward(rings, at, sides);
    const add = (list: number[], stride: number) => {
      for (let k = 0; k + 1 < rings.length; k++) {
        for (let i = 0; i < sides; i += stride) {
          const [a, b, c, d] = [at(k, i), at(k, i + stride), at(k + 1, i + stride), at(k + 1, i)];
          list.push(...(flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d]));
        }
      }
    };
    add(this.fine, 1);
    add(this.coarse, sides % 2 === 0 && sides >= 8 ? 2 : 1);
  }

  private looksInward(rings: Ring[], at: (k: number, i: number) => number, sides: number): boolean {
    let sum = 0;
    const p = (i: number) => new THREE.Vector3().fromArray(this.position, i * 3);
    for (let k = 0; k + 1 < rings.length; k++) {
      const centre = new THREE.Vector3(...rings[k]!.at).add(new THREE.Vector3(...rings[k + 1]!.at)).multiplyScalar(0.5);
      for (let i = 0; i < sides; i++) {
        const [a, b, d] = [p(at(k, i)), p(at(k, i + 1)), p(at(k + 1, i))];
        sum += b.clone().sub(a).cross(d.sub(a)).dot(a.sub(centre));
      }
    }
    return sum < 0;
  }

  /** Flat-sided bar, for blades, shafts and boards. */
  bar(from: P3, to: P3, width: number, thick: number, skin: Skin): void {
    const end = (p: P3, q: P3): P3 => p.map((v, i) => v + (q[i]! - v) * 0.001) as P3;
    this.tube([{ at: from, r: [0, 0] }, { at: end(from, to), r: [width, thick] }, { at: end(to, from), r: [width, thick] }, { at: to, r: [0, 0] }], { sides: 4, ...skin });
  }

  /** Curved plate standing upright, its outside looking along +z: rows from top to bottom. */
  plate(centre: P3, rows: { y: number; half: number }[], bulge: number, thick: number, paint: (row: number, column: number) => Skin): void {
    const columns = 4;
    const point = (row: number, column: number, back: number): P3 => {
      const t = column / columns * 2 - 1;
      const { y, half } = rows[row]!;
      return [centre[0] + t * half, centre[1] + y, centre[2] - bulge * t * t - back];
    };
    for (let row = 0; row + 1 < rows.length; row++) {
      for (let column = 0; column < columns; column++) {
        const skin = paint(row, column);
        this.face([point(row + 1, column, 0), point(row + 1, column + 1, 0), point(row, column + 1, 0), point(row, column, 0)], skin);
        this.face([point(row + 1, column + 1, thick), point(row + 1, column, thick), point(row, column, thick), point(row, column + 1, thick)],
          { ...skin, team: false, colour: 0x5a4229, fabric: 'plain' });
      }
    }
  }

  /** Take over everything from another mould, hung on bones with another ending. */
  add(other: Mould, ending: string): void {
    const first = this.position.length / 3;
    const push = <T>(to: T[], from: T[]) => { for (const v of from) to.push(v); };
    push(this.position, other.position);
    push(this.uv, other.uv);
    push(this.colour, other.colour);
    push(this.prop, other.prop);
    push(this.piece, other.piece);
    push(this.weights, other.weights.map((w): Weights => w.map(([bone, share]) => [bone + ending, share])));
    push(this.fine, other.fine.map((i) => i + first));
    push(this.coarse, other.coarse.map((i) => i + first));
    push(this.seams, other.seams.map(([a, b]): [number, number] => [a + first, b + first]));
  }

  face(corners: [P3, P3, P3, P3], skin: Skin, picture?: [u: number, v: number][]): void {
    const first = this.position.length / 3;
    const [cu, cv] = CELL[skin.fabric ?? 'plain'];
    corners.forEach((p, i) => {
      this.position.push(...p);
      this.uv.push(...(picture?.[i] ?? [cu + (i === 1 || i === 2 ? 0.4 : 0.1), cv + (i > 1 ? 0.4 : 0.1)]));
      const c = new THREE.Color(typeof skin.colour === 'number' ? skin.colour : skin.colour(0, i));
      this.colour.push(c.r, c.g, c.b);
      const on = typeof skin.on === 'function' ? skin.on(new THREE.Vector3(...p)) : skin.on ?? 'hips';
      this.weights.push(typeof on === 'string' ? [[on, 1]] : on);
      this.prop.push(skin.prop ?? false);
      this.piece.push(this.now);
    });
    for (const list of [this.fine, this.coarse]) list.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
}

/** Two moulds, because the team colour is a material of its own. */
export class Sculptor {
  readonly body = new Mould();
  readonly team = new Mould();
  /** Shows the banner of the side. */
  readonly flag = new Mould();
  /** The barrel of a gun has burst, see fieldGun. */
  burst = false;
  /** Everything drawn meanwhile belongs to this piece. */
  as(piece: Piece, draw: () => void): void {
    this.body.now = this.team.now = this.flag.now = PIECES.indexOf(piece);
    draw();
    this.body.now = this.team.now = this.flag.now = 0;
  }
  tube(rings: Ring[], skin: Skin): void { (skin.team ? this.team : this.body).tube(rings, skin); }
  add(other: Sculptor, ending: string): void {
    this.body.add(other.body, ending);
    this.team.add(other.team, ending);
    this.flag.add(other.flag, ending);
  }
  face(corners: [P3, P3, P3, P3], skin: Skin): void { (skin.team ? this.team : this.body).face(corners, skin); }
  /** The flag of the side, blowing backwards from the top of a pole. `lean`: how far the pole leans back for each step up. */
  ensign([x, y, z]: P3, long: number, high: number, lean = 0, on = 'gun'): void {
    const parts = 6;
    const { coarse } = this.flag;
    const kept = coarse.length;
    const first = this.flag.position.length / 3;
    for (const back of [false, true]) {
      const at = (u: number, v: number): P3 => [
        x + Math.sin(u * 6.5) * 0.07 * long * u + (back ? -0.004 : 0.004), y - (1 - v) * high - u * u * 0.1 * long, z - u * long + (1 - v) * high * lean];
      for (let i = 0; i < parts; i++) {
        const [a, b] = [i / parts, (i + 1) / parts];
        const corners: [number, number][] = back ? [[a, 0], [a, 1], [b, 1], [b, 0]] : [[a, 0], [b, 0], [b, 1], [a, 1]];
        this.flag.face(corners.map(([u, v]) => at(u, v)) as [P3, P3, P3, P3], { on, colour: 0xffffff }, corners);
      }
    }
    // from afar every other fold is enough
    coarse.length = kept;
    for (let i = 0; i < parts * 2; i += 2) {
      const [p, q] = [first + i * 4, first + i * 4 + 4];
      coarse.push(...(i < parts ? [p, q + 1, q + 2, p, q + 2, p + 3] : [p, p + 1, q + 2, p, q + 2, q + 3]));
    }
  }
  bar(from: P3, to: P3, width: number, thick: number, skin: Skin): void { (skin.team ? this.team : this.body).bar(from, to, width, thick, skin); }
  plate(centre: P3, rows: { y: number; half: number }[], bulge: number, thick: number, paint: (row: number, column: number) => Skin): void {
    for (const team of [false, true]) {
      const mould = team ? this.team : this.body;
      const pick = new Mould();
      pick.plate(centre, rows, bulge, thick, paint);
      // sort the faces of the plate into the right mould
      const quads = pick.fine.length / 6;
      for (let q = 0; q < quads; q++) {
        const isBack = q % 2 === 1;
        const cell = (q - (q % 2)) / 2;
        const skin = paint(Math.floor(cell / 4), cell % 4);
        if ((!isBack && !!skin.team) !== team) continue;
        const base = q * 4;
        const corners = [0, 1, 2, 3].map((i) => pick.position.slice((base + i) * 3, (base + i) * 3 + 3) as P3) as [P3, P3, P3, P3];
        mould.face(corners, isBack ? { ...skin, colour: 0x5a4229, fabric: 'plain' } : skin);
      }
    }
  }
}
