import * as THREE from 'three';
import { seededRandom } from '../random';

export type Surface =
  | 'thatch' | 'slate' | 'shingle' | 'tile' | 'brick' | 'ashlar' | 'redstone' | 'ochre' | 'falu' | 'verdigris' | 'plaster' | 'stone' | 'timber' | 'planks' | 'bark' | 'leaves'
  /** Boards and cloth in the team colour. */
  | 'team'
  /** The banner of the side, one picture over the whole cloth. */
  | 'banner'
  /** Shiny lumps in the gold deposit. */
  | 'ore'
  /** Gun barrels. */
  | 'bronze'
  /** Painted plates of ships, wagons and guns. */
  | 'steel'
  /** Fields and berry bushes: plain colours where a look has no textures. */
  | 'earth' | 'pitch' | 'ember' | 'crop' | 'green' | 'berry' | 'fir' | 'snow' | 'straw' | 'carrot' | 'turf' | 'cap' | 'stem' | 'sarsen'
  /** Sails of a wind mill, and the water that drives the other kind. */
  | 'cloth' | 'stream' | 'pool'
  /** Openings such as windows and doorways. */
  | 'dark';

type P3 = [number, number, number];

/** World size covered by one repeat of the texture. */
const REPEAT: Record<Surface, number> = {
  thatch: 0.9, slate: 0.8, shingle: 0.8, tile: 0.75, brick: 0.7, ashlar: 0.85, redstone: 0.85, ochre: 1.2, falu: 0.45, verdigris: 0.8, plaster: 1.2, stone: 0.75, timber: 0.6, planks: 0.45, bark: 0.5,
  leaves: 1, team: 0.45, banner: 1, ore: 0.3, bronze: 1, steel: 1, dark: 1, earth: 1.4, pitch: 1, ember: 1, crop: 0.5, green: 1, berry: 1, fir: 1, snow: 1, straw: 1, carrot: 1, turf: 0.9, cap: 1, stem: 1, sarsen: 0.7, cloth: 1, stream: 1, pool: 1,
};

interface Buffers { position: number[]; normal: number[]; uv: number[]; colour: number[] }

/** Collects simple shapes, one buffer per surface. Everything is y-up, the ground is y = 0. */
export class Builder {
  readonly buffers = new Map<Surface, Buffers>();
  readonly random: () => number;
  /** Mouths of the chimneys. */
  readonly smoke: P3[] = [];
  private matrix = new THREE.Matrix4();

  constructor(seed: number) {
    this.random = seededRandom(seed);
  }

  /** Draw something moved to (x, y, z) and turned by `turn` radians. */
  at(x: number, y: number, z: number, turn: number, draw: () => void): void {
    const before = this.matrix.clone();
    this.matrix.multiply(new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z));
    draw();
    this.matrix = before;
  }

  /** Smoke may rise here. */
  hearth(x: number, y: number, z: number): void {
    this.smoke.push(new THREE.Vector3(x, y, z).applyMatrix4(this.matrix).toArray());
  }

  /** Corners counter-clockwise seen from outside, starting bottom left. */
  quad(surface: Surface, corners: [P3, P3, P3, P3], options: { uv?: number[]; shade?: number; normal?: P3 } = {}): void {
    const [a, b, c, d] = corners.map((p) => new THREE.Vector3(...p)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3];
    const right = b.clone().sub(a);
    const up = d.clone().sub(a);
    const normal = options.normal ? new THREE.Vector3(...options.normal) : right.clone().cross(up).normalize();
    let uv = options.uv;
    if (!uv) {
      const u0 = this.random();
      const v0 = this.random();
      const u = right.length() / REPEAT[surface];
      const v = up.length() / REPEAT[surface];
      uv = [u0, v0, u0 + u, v0, u0 + u, v0 + v, u0, v0 + v];
    }
    const at = [0, 1, 2, 0, 2, 3];
    this.push(surface, at.map((i) => [a, b, c, d][i]!), at.map(() => normal), at.flatMap((i) => uv.slice(i * 2, i * 2 + 2)), options.shade ?? 1);
  }

  triangle(surface: Surface, corners: [P3, P3, P3], shade = 1): void {
    const points = corners.map((p) => new THREE.Vector3(...p));
    const right = points[1]!.clone().sub(points[0]!);
    const normal = right.clone().cross(points[2]!.clone().sub(points[0]!)).normalize();
    const u = right.clone().normalize();
    const v = normal.clone().cross(u);
    const uv = points.flatMap((p) => {
      const from = p.clone().sub(points[0]!);
      return [from.dot(u) / REPEAT[surface], from.dot(v) / REPEAT[surface]];
    });
    this.push(surface, points, points.map(() => normal), uv, shade);
  }

  /** Box standing on height y, centred on (x, z). */
  box(surface: Surface, x: number, y: number, z: number, sx: number, sy: number, sz: number, shade = 1): void {
    const [x0, x1, y0, y1, z0, z1] = [x - sx / 2, x + sx / 2, y, y + sy, z - sz / 2, z + sz / 2];
    const o = { shade };
    this.quad(surface, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], o);
    this.quad(surface, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], o);
    this.quad(surface, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], o);
    this.quad(surface, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], o);
    this.quad(surface, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], o);
  }

  /** Square beam between two points, its grain along the length. */
  beam(surface: Surface, from: P3, to: P3, width: number, shade = 1): void {
    const p = new THREE.Vector3(...from);
    const q = new THREE.Vector3(...to);
    const along = q.clone().sub(p);
    const length = along.length();
    along.normalize();
    const helper = Math.abs(along.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const side = helper.cross(along).normalize().multiplyScalar(width / 2);
    const face = along.clone().cross(side.clone().normalize()).multiplyScalar(width / 2);
    const corner = (base: THREE.Vector3, s: number, f: number): P3 =>
      base.clone().addScaledVector(side, s).addScaledVector(face, f).toArray() as P3;
    const ring: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const u0 = this.random();
    const v = length / REPEAT[surface];
    ring.forEach(([s, f], i) => {
      const [s2, f2] = ring[(i + 1) % 4]!;
      this.quad(surface, [corner(p, s, f), corner(p, s2, f2), corner(q, s2, f2), corner(q, s, f)],
        { shade, uv: [u0, 0, u0 + 0.12, 0, u0 + 0.12, v, u0, v] });
    });
    this.quad(surface, [corner(p, -1, 1), corner(p, 1, 1), corner(p, 1, -1), corner(p, -1, -1)], { shade });
    this.quad(surface, [corner(q, -1, -1), corner(q, 1, -1), corner(q, 1, 1), corner(q, -1, 1)], { shade });
  }

  /** Raw triangles with their own normals (tree crowns, trunks). */
  push(surface: Surface, points: THREE.Vector3[], normals: THREE.Vector3[], uv: number[], shade: number | number[]): void {
    let buffers = this.buffers.get(surface);
    if (!buffers) this.buffers.set(surface, (buffers = { position: [], normal: [], uv: [], colour: [] }));
    const target = buffers;
    points.forEach((point, i) => {
      const p = point.clone().applyMatrix4(this.matrix);
      const n = normals[i]!.clone().transformDirection(this.matrix);
      target.position.push(p.x, p.y, p.z);
      target.normal.push(n.x, n.y, n.z);
      // darker towards the ground, a cheap stand-in for soft contact shadow
      const ground = 0.68 + 0.32 * THREE.MathUtils.smoothstep(p.y, 0, 0.3);
      const light = (typeof shade === 'number' ? shade : shade[i]!) * ground;
      target.colour.push(light, light, light);
    });
    target.uv.push(...uv);
  }

  build(material: (surface: Surface) => THREE.Material): THREE.Group {
    const group = new THREE.Group();
    for (const [surface, b] of this.buffers) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(b.position, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(b.normal, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(b.colour, 3));
      group.add(new THREE.Mesh(geometry, material(surface)));
    }
    if (this.smoke.length) group.userData.smoke = this.smoke;
    return group;
  }
}
