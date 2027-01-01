import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Giraffes and camels: long legs that are led by their feet, and a neck that bends. Sizes in metres, looking along +z. */

type P = readonly [number, number, number];
/** Middle of a slice, half its width and half its depth across the way of the tube. */
interface Ring { at: P; wide: number; deep: number }
interface Skin { index: [number, number]; weight: [number, number] }
/** Joints of a leg from top to bottom, for x > 0, and slices: height, z, width, depth. */
interface LegPlan { joints: [P, P, P]; rings: [y: number, z: number, wide: number, deep: number][] }
export interface Plan {
  /** z, y, half width, half height */
  body: [number, number, number, number][];
  /** Five joints, the last one is where the head begins. */
  neck: P[]; neckRings: [wide: number, deep: number][];
  /** Along the head from its joint: forward, up, half width, half height; and how far it points down, in radians. */
  head: [number, number, number, number][]; nod: number; ears: number; horns: boolean;
  front: LegPlan; hind: LegPlan; tail: [P, P, P];
  colours: { coat: number; pale: number; dark: number; mane: number | null };
  /** Net of patches: how many to the metre on body, neck and legs; without it a plain coat. */
  net?: [number, number, number];
}

const GIRAFFE: Plan = {
  body: [[-0.86, 2.05, 0, 0], [-0.83, 2.04, 0.14, 0.2], [-0.66, 1.99, 0.265, 0.37], [-0.35, 1.93, 0.32, 0.44], [0, 1.92, 0.345, 0.49], [0.32, 1.99, 0.345, 0.56], [0.58, 2.1, 0.3, 0.56], [0.78, 2.17, 0.215, 0.43], [0.9, 2.2, 0.12, 0.24], [0.94, 2.2, 0, 0]],
  neck: [[0, 2.32, 0.62], [0, 2.75, 0.89], [0, 3.17, 1.13], [0, 3.59, 1.34], [0, 3.98, 1.5]],
  neckRings: [[0.175, 0.33], [0.13, 0.22], [0.105, 0.165], [0.09, 0.135], [0.082, 0.118]],
  head: [[-0.1, 0.02, 0, 0], [-0.08, 0.02, 0.06, 0.08], [0, 0.03, 0.098, 0.122], [0.13, 0.025, 0.1, 0.118], [0.27, -0.005, 0.074, 0.088], [0.41, -0.035, 0.054, 0.06], [0.53, -0.05, 0.056, 0.055], [0.6, -0.055, 0.04, 0.038], [0.62, -0.055, 0, 0]],
  nod: 0.5, ears: 0.2, horns: true,
  front: { joints: [[0.17, 1.95, 0.52], [0.17, 0.97, 0.56], [0.17, 0.17, 0.55]], rings: [[2.05, 0.5, 0.1, 0.24], [1.8, 0.52, 0.115, 0.2], [1.45, 0.54, 0.085, 0.125], [1.12, 0.56, 0.062, 0.078], [0.97, 0.57, 0.068, 0.082], [0.84, 0.555, 0.05, 0.06], [0.45, 0.55, 0.041, 0.047], [0.24, 0.55, 0.05, 0.056], [0.13, 0.565, 0.047, 0.055]] },
  hind: { joints: [[0.17, 1.86, -0.52], [0.17, 0.98, -0.7], [0.17, 0.17, -0.62]], rings: [[2.0, -0.5, 0.1, 0.27], [1.7, -0.5, 0.125, 0.25], [1.4, -0.56, 0.095, 0.165], [1.12, -0.66, 0.058, 0.088], [0.98, -0.7, 0.054, 0.08], [0.84, -0.69, 0.045, 0.06], [0.45, -0.645, 0.04, 0.047], [0.24, -0.622, 0.05, 0.055], [0.13, -0.605, 0.047, 0.055]] },
  tail: [[0, 2.22, -0.83], [0, 1.65, -0.93], [0, 1.0, -0.92]],
  colours: { coat: 0x8a4a1e, pale: 0xe9d3a4, dark: 0x2a1c14, mane: 0x7a4520 }, net: [3.6, 4.4, 5.2],
};
/** Young ones: much leg, a short neck, a big head. */
const CALF: Plan = {
  ...GIRAFFE,
  body: GIRAFFE.body.map(([z, y, w, h]) => [z * 0.86, y + 0.04, w * 0.86, h * 0.82]),
  neck: [[0, 2.32, 0.52], [0, 2.63, 0.71], [0, 2.94, 0.88], [0, 3.24, 1.03], [0, 3.52, 1.14]],
  neckRings: [[0.15, 0.27], [0.115, 0.19], [0.1, 0.15], [0.09, 0.13], [0.085, 0.118]],
  head: GIRAFFE.head.map(([f, u, w, h]) => [f, u, w * 1.14, h * 1.14]), ears: 0.24,
  tail: [[0, 2.22, -0.71], [0, 1.75, -0.8], [0, 1.25, -0.8]],
  net: [4.4, 5.2, 6],
};
const CAMEL: Plan = {
  // the hump is part of the back
  body: [[-0.82, 1.42, 0, 0], [-0.78, 1.42, 0.13, 0.17], [-0.62, 1.4, 0.25, 0.33], [-0.4, 1.42, 0.3, 0.4], [-0.2, 1.48, 0.31, 0.51], [-0.02, 1.53, 0.3, 0.59], [0.14, 1.51, 0.3, 0.56], [0.32, 1.43, 0.3, 0.45], [0.54, 1.38, 0.27, 0.38], [0.74, 1.4, 0.18, 0.27], [0.86, 1.42, 0, 0]],
  // hangs down first, then rises
  neck: [[0, 1.42, 0.62], [0, 1.24, 0.95], [0, 1.3, 1.24], [0, 1.6, 1.42], [0, 1.92, 1.5]],
  neckRings: [[0.17, 0.27], [0.125, 0.19], [0.105, 0.155], [0.09, 0.125], [0.085, 0.11]],
  head: [[-0.1, 0.02, 0, 0], [-0.08, 0.02, 0.06, 0.07], [0, 0.03, 0.092, 0.105], [0.14, 0.02, 0.085, 0.1], [0.28, -0.01, 0.065, 0.075], [0.4, -0.035, 0.062, 0.068], [0.47, -0.045, 0.045, 0.045], [0.49, -0.045, 0, 0]],
  nod: 0.18, ears: 0.09, horns: false,
  front: { joints: [[0.16, 1.3, 0.46], [0.16, 0.72, 0.5], [0.16, 0.15, 0.49]], rings: [[1.42, 0.45, 0.1, 0.2], [1.2, 0.47, 0.105, 0.16], [0.95, 0.49, 0.075, 0.1], [0.72, 0.51, 0.07, 0.08], [0.58, 0.49, 0.045, 0.052], [0.32, 0.49, 0.042, 0.046], [0.18, 0.49, 0.052, 0.056], [0.1, 0.51, 0.07, 0.085]] },
  hind: { joints: [[0.16, 1.3, -0.5], [0.16, 0.74, -0.66], [0.16, 0.15, -0.58]], rings: [[1.42, -0.5, 0.1, 0.21], [1.2, -0.49, 0.115, 0.2], [0.95, -0.56, 0.08, 0.12], [0.74, -0.65, 0.052, 0.074], [0.58, -0.64, 0.042, 0.054], [0.32, -0.6, 0.04, 0.046], [0.18, -0.58, 0.052, 0.056], [0.1, -0.56, 0.07, 0.085]] },
  tail: [[0, 1.52, -0.79], [0, 1.2, -0.86], [0, 0.92, -0.85]],
  colours: { coat: 0xb98a52, pale: 0xd2ab74, dark: 0x3d2a1b, mane: 0x8a6034 },
};
export const PLANS = { giraffe: GIRAFFE, calf: CALF, camel: CAMEL };
export type Species = keyof typeof PLANS;

/** Bones: the body, four of the neck, the head, three for each leg, two for the tail, the ears. */
const NECK = 1, HEAD = 5, LEGS = 6, TAIL = 18, EARS = 20;
/** Order of the legs: left front, right front, left hind, right hind. */
const SIDES = [1, -1, 1, -1] as const;

const catmull = (a: number, b: number, c: number, d: number, t: number) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
/** A round tube through the slices, `steps` between two of them. `skin` and `paint` are asked with 0 to 1 from end to end; `paint` also with how far up the side is, -1 to 1. */
function tube(rings: Ring[], steps: number, sides: number, skin: (t: number) => Skin, paint: (t: number, up: number) => { colour: THREE.Color; net: number }, density: number): THREE.BufferGeometry {
  const [places, colours, coat, bones, weights, index]: number[][] = [[], [], [], [], [], []];
  const rows = (rings.length - 1) * steps;
  const slice = (row: number) => {
    const at = row / steps, i = Math.min(rings.length - 2, Math.floor(at)), t = at - i;
    const four = [rings[Math.max(0, i - 1)]!, rings[i]!, rings[i + 1]!, rings[Math.min(rings.length - 1, i + 2)]!];
    const read = (get: (r: Ring) => number) => catmull(get(four[0]!), get(four[1]!), get(four[2]!), get(four[3]!), t);
    return { x: read((r) => r.at[0]), y: read((r) => r.at[1]), z: read((r) => r.at[2]), wide: Math.max(0.0005, read((r) => r.wide)), deep: Math.max(0.0005, read((r) => r.deep)) };
  };
  for (let row = 0; row <= rows; row++) {
    const s = slice(row), before = slice(Math.max(0, row - 0.5)), after = slice(Math.min(rows, row + 0.5));
    // across the way, in the plane of the animal; the width is always along x
    const [dy, dz] = [after.y - before.y, after.z - before.z], long = Math.hypot(dy, dz) || 1;
    const { index: joints, weight } = skin(row / rows);
    for (let k = 0; k <= sides; k++) {
      const turn = (k / sides) * 2 * Math.PI, [u, v] = [Math.sin(turn) * s.wide, Math.cos(turn) * s.deep];
      const p = [s.x + u, s.y + (v * dz) / long, s.z - (v * dy) / long];
      places!.push(...p);
      const { colour, net } = paint(row / rows, Math.cos(turn));
      colours!.push(colour.r, colour.g, colour.b);
      coat!.push(p[0]! * density, p[1]! * density, p[2]! * density, net);
      bones!.push(...joints, 0, 0);
      weights!.push(...weight, 0, 0);
      const [a, b] = [row * (sides + 1) + k, row * (sides + 1) + k + 1];
      if (row < rows && k < sides) index!.push(a, a + sides + 1, b, b, a + sides + 1, b + sides + 1);
    }
  }
  const shape = new THREE.BufferGeometry().setIndex(index!);
  shape.setAttribute('position', new THREE.Float32BufferAttribute(places!, 3));
  shape.setAttribute('color', new THREE.Float32BufferAttribute(colours!, 3));
  shape.setAttribute('aCoat', new THREE.Float32BufferAttribute(coat!, 4));
  shape.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(bones!, 4));
  shape.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights!, 4));
  shape.computeVertexNormals();
  return shape;
}

const one = (bone: number): Skin => ({ index: [bone, 0], weight: [1, 0] });
const soft = (t: number) => { const s = Math.min(1, Math.max(0, t)); return s * s * (3 - 2 * s); };

function shapeOf(plan: Plan): THREE.BufferGeometry {
  const [coat, pale, dark] = [plan.colours.coat, plan.colours.pale, plan.colours.dark].map((c) => new THREE.Color(c)) as [THREE.Color, THREE.Color, THREE.Color];
  const base = plan.net ? pale : coat;
  const net = plan.net ?? [1, 1, 1];
  const parts: THREE.BufferGeometry[] = [];
  // the belly is paler
  parts.push(tube(plan.body.map(([z, y, w, h]) => ({ at: [0, y, z], wide: w, deep: h })), 4, 24, () => one(0),
    (t, up) => ({ colour: base.clone().lerp(pale, soft((-up - 0.5) * 2)).lerp(dark, plan.net ? 0 : 0.28 * soft(up * 2 - 0.9) * Math.sin(t * Math.PI)), net: 1 - soft((-up - 0.62) * 3) }), net[0]));
  // neck: each bone takes over around its joint
  const joints = plan.neck.length - 1;
  parts.push(tube(plan.neck.map((at, i) => ({ at, wide: plan.neckRings[i]![0], deep: plan.neckRings[i]![1] })), 7, 18, (t) => {
    const s = t * joints, i = Math.round(s), k = soft(s - i + 0.5);
    return i >= joints ? { index: [NECK + joints - 1, HEAD], weight: [1 - k, k] } : { index: [i === 0 ? 0 : NECK + i - 1, NECK + i], weight: [1 - k, k] };
  }, () => ({ colour: base, net: 1 }), net[1]));
  if (plan.colours.mane !== null) {
    const mane = new THREE.Color(plan.colours.mane);
    const edge = plan.neck.map((at, i): Ring => {
      const [a, b] = [plan.neck[Math.max(0, i - 1)]!, plan.neck[Math.min(joints, i + 1)]!], [dy, dz] = [b[1] - a[1], b[2] - a[2]], long = Math.hypot(dy, dz);
      const off = plan.neckRings[i]![1] * (plan.net ? 1.02 : -0.98);
      return { at: [0, at[1] + (off * dz) / long, at[2] - (off * dy) / long], wide: 0.014, deep: plan.net ? 0.05 : 0.07 };
    });
    parts.push(tube(edge, 7, 6, (t) => { const s = t * joints, i = Math.round(s), k = soft(s - i + 0.5); return i >= joints ? { index: [NECK + joints - 1, HEAD], weight: [1 - k, k] } : { index: [i === 0 ? 0 : NECK + i - 1, NECK + i], weight: [1 - k, k] }; }, () => ({ colour: mane, net: 0 }), 1));
  }
  // the head hangs from its joint, tilted down
  const top = plan.neck[joints]!, [c, s] = [Math.cos(plan.nod), Math.sin(plan.nod)];
  const onHead = (x: number, up: number, ahead: number): P => [x, top[1] + up * c - ahead * s, top[2] + ahead * c + up * s];
  parts.push(tube(plan.head.map(([ahead, up, w, h]) => ({ at: onHead(0, up, ahead), wide: w, deep: h })), 4, 16, () => one(HEAD),
    (t) => ({ colour: base.clone().lerp(plan.net ? new THREE.Color(0xc9a77a) : pale, soft((t - 0.55) * 3)), net: 0.75 * (1 - soft((t - 0.42) * 5)) }), net[1] * 2));
  const knob = (at: P, to: P, r0: number, r1: number, colour: THREE.Color, bone = HEAD) => tube([0, 0.33, 0.66, 1].map((t) => ({ at: [0, 1, 2].map((k) => at[k]! + (to[k]! - at[k]!) * t) as unknown as P, wide: (r0 + (r1 - r0) * t) * (t === 1 ? 0.3 : 1), deep: (r0 + (r1 - r0) * t) * (t === 1 ? 0.3 : 1) })), 2, 8, () => one(bone), () => ({ colour, net: 0 }), 1);
  const ball = (at: P, r: number, colour: THREE.Color) => tube([-1, -0.7, 0, 0.7, 1].map((t) => ({ at: [at[0], at[1], at[2] + t * r], wide: r * Math.sqrt(1 - t * t), deep: r * Math.sqrt(1 - t * t) })), 2, 8, () => one(HEAD), () => ({ colour, net: 0 }), 1);
  const wide = plan.head[3]![2];
  for (const side of [1, -1]) {
    parts.push(ball(onHead(side * wide * 0.88, 0.05, 0.13), 0.026, dark), ball(onHead(side * 0.03, -0.025, plan.head.at(-2)![0] - 0.012), 0.012, dark));
    if (plan.horns) parts.push(knob(onHead(side * 0.05, 0.1, 0.0), onHead(side * 0.062, 0.25, -0.05), 0.03, 0.024, new THREE.Color(0x9a6a3a)), knob(onHead(side * 0.061, 0.23, -0.043), onHead(side * 0.064, 0.285, -0.06), 0.029, 0.03, dark));
    // ears like leaves, made along z and turned to the side
    const leaf = tube([0, 0.2, 0.45, 0.75, 1].map((t) => ({ at: [0, 0, t * plan.ears], wide: 0.008, deep: 0.012 + plan.ears * 0.2 * Math.sin(Math.min(1, t * 0.9 + 0.1) * Math.PI) })), 3, 8, () => one(EARS + (side > 0 ? 0 : 1)), (_, up) => ({ colour: base.clone().lerp(dark, up < -0.2 ? 0.25 : 0.08), net: 0 }), 1);
    leaf.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.25, side * 1.85, 0, 'YXZ')).setPosition(...onHead(side * wide * 0.8, 0.07, -0.05)));
    parts.push(leaf);
  }
  // legs
  [plan.front, plan.front, plan.hind, plan.hind].forEach(({ joints: j, rings }, n) => {
    const side = SIDES[n]!, bone = LEGS + n * 3;
    const height = (t: number) => { const s = t * (rings.length - 1), i = Math.min(rings.length - 2, Math.floor(s)); return rings[i]![0] + (rings[i + 1]![0] - rings[i]![0]) * (s - i); };
    parts.push(tube(rings.map(([y, z, w, d]) => ({ at: [side * j[0][0], y, z], wide: w, deep: d })), 5, 14, (t) => {
      const y = height(t), knee = j[1][1], ankle = j[2][1];
      if (y > (knee + ankle) / 2) { const k = soft((knee + 0.09 - y) / 0.18); return { index: [bone, bone + 1], weight: [1 - k, k] }; }
      const k = soft((ankle + 0.05 - y) / 0.1);
      return { index: [bone + 1, bone + 2], weight: [1 - k, k] };
    }, (t) => { const y = height(t) / rings[0]![0]; return { colour: plan.net ? pale : coat.clone().lerp(pale, soft((0.45 - y) * 3) * 0.7), net: soft((y - 0.4) * 5) }; }, net[2]));
    const [y, z, w, d] = rings.at(-1)!;
    parts.push(tube([[y + 0.03, z, w * 0.98, d * 0.98], [y * 0.6, z + 0.012, w * 1.15, d * 1.2], [0.012, z + 0.022, w * 1.35, d * 1.42], [0, z + 0.022, 0.001, 0.001]].map(([h, a, b, e]) => ({ at: [side * j[0][0], h!, a!], wide: b!, deep: e! })), 2, 12, () => one(bone + 2), () => ({ colour: plan.net ? dark : new THREE.Color(0x8a6a48), net: 0 }), 1));
  });
  const [a, b, e] = plan.tail;
  parts.push(tube([a, [0, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 - 0.03], b].map((at, i) => ({ at: at as P, wide: 0.03 - i * 0.008, deep: 0.03 - i * 0.008 })), 4, 8, (t) => ({ index: [TAIL, TAIL + 1], weight: [1 - soft((t - 0.6) * 2.5), soft((t - 0.6) * 2.5)] }), () => ({ colour: base, net: 0.4 }), net[2]));
  parts.push(tube([b, [0, (b[1] + e[1]) / 2, (b[2] + e[2]) / 2], e].map((at, i) => ({ at: at as P, wide: [0.012, 0.045, 0.004][i]!, deep: [0.012, 0.045, 0.004][i]! })), 4, 8, () => one(TAIL + 1), () => ({ colour: dark, net: 0 }), 1));
  return mergeGeometries(parts);
}

/** Every animal has a net of its own: many-sided patches with pale lines between them. */
const NET = `
        if (vCoat.w > 0.02) {
          vec3 p = vCoat.xyz + uSeed, cell = floor(p), f = p - cell;
          float near = 9.0, next = 9.0; vec3 mine = vec3(0.0);
          for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
            vec3 o = vec3(float(x), float(y), float(z)), id = cell + o;
            vec3 r = fract(sin(vec3(dot(id, vec3(127.1, 311.7, 74.7)), dot(id, vec3(269.5, 183.3, 246.1)), dot(id, vec3(113.5, 271.9, 124.6)))) * 43758.5453);
            float d = length(o + 0.12 + 0.76 * r - f);
            if (d < near) { next = near; near = d; mine = r; } else if (d < next) next = d;
          }
          float patchy = smoothstep(0.05, 0.13, next - near) * smoothstep(0.02, 0.4, vCoat.w);
          vec3 brown = uPatch * (0.8 + 0.4 * mine.x) * (1.12 - 0.35 * smoothstep(0.0, 0.5, next - near));
          diffuseColor.rgb = mix(diffuseColor.rgb, brown, patchy);
        }`;

const shapes = new Map<Species, THREE.BufferGeometry>();
export const geometryOf = (species: Species): THREE.BufferGeometry => {
  if (!shapes.has(species)) shapes.set(species, shapeOf(PLANS[species]));
  return shapes.get(species)!;
};

export interface Foot { x: number; y: number; z: number }
/** What the body does; feet in metres on the ground around the animal. */
export interface Pose {
  feet: [Foot, Foot, Foot, Foot];
  /** The body: lifted, leaning forward around its hips, and to the side. */
  up: number; pitch: number; roll: number;
  /** Bends the neck forward and down, sideways, and the head on top of it. */
  neck: number; look: number; head: number;
  tail: number; ears: number;
}

/** Bends the joints of a leg so that its foot gets to `to`, seen from the upper joint. Angles are forward from straight down. */
export function reach(to: P, upper: number, lower: number, bend: 1 | -1): { out: number; upper: number; lower: number } {
  const [x, y, z] = to;
  const down = Math.hypot(x, y);
  const far = Math.min(upper + lower - 0.0005, Math.max(Math.abs(upper - lower) + 0.001, Math.hypot(down, z)));
  const aim = Math.atan2(z, down);
  const a = Math.acos(Math.min(1, Math.max(-1, (upper * upper + far * far - lower * lower) / (2 * upper * far))));
  const b = Math.acos(Math.min(1, Math.max(-1, (lower * lower + far * far - upper * upper) / (2 * lower * far))));
  return { out: Math.atan2(x, -y), upper: aim + bend * a, lower: aim - bend * b };
}

/** One animal with its bones. */
export class LongLegs {
  readonly mesh: THREE.SkinnedMesh;
  private readonly bones: THREE.Bone[];
  private readonly plan: Plan;
  private readonly lengths: { upper: number; lower: number; restUpper: number; restLower: number; pivot: P; ankle: P }[];

  constructor(readonly species: Species, seed: number) {
    const plan = (this.plan = PLANS[species]);
    const at: P[] = [[0, 0, 0], ...plan.neck.slice(0, 4), plan.neck[4]!, ...[plan.front, plan.front, plan.hind, plan.hind].flatMap(({ joints }, n) => joints.map(([x, y, z]): P => [x * SIDES[n]!, y, z])), plan.tail[0], plan.tail[1]];
    const parent = [-1, 0, 1, 2, 3, 4, ...[0, 1, 2, 3].flatMap((n) => [0, LEGS + n * 3, LEGS + n * 3 + 1]), 0, TAIL];
    const top = plan.neck[4]!;
    for (const side of [1, -1]) { at.push([side * plan.head[3]![2] * 0.8, top[1] + 0.07, top[2] - 0.05]); parent.push(HEAD); }
    this.bones = at.map(([x, y, z], i) => {
      const bone = new THREE.Bone(), p = at[parent[i]!] ?? [0, 0, 0];
      bone.position.set(x - p[0], y - p[1], z - p[2]);
      return bone;
    });
    parent.forEach((p, i) => { if (p >= 0) this.bones[p]!.add(this.bones[i]!); });
    for (let n = 0; n < 4; n++) this.bones[LEGS + n * 3]!.rotation.order = 'ZXY';
    this.lengths = [plan.front, plan.front, plan.hind, plan.hind].map(({ joints: [a, b, c] }, n) => ({
      upper: Math.hypot(b[1] - a[1], b[2] - a[2]), lower: Math.hypot(c[1] - b[1], c[2] - b[2]),
      restUpper: Math.atan2(b[2] - a[2], a[1] - b[1]), restLower: Math.atan2(c[2] - b[2], b[1] - c[1]),
      pivot: [a[0] * SIDES[n]!, a[1], a[2]], ankle: [c[0] * SIDES[n]!, c[1], c[2]],
    }));
    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    if (plan.net) {
      const patch = new THREE.Color(plan.colours.coat).multiplyScalar(0.85 + ((seed * 0.37) % 1) * 0.35);
      material.onBeforeCompile = (shader) => {
        shader.uniforms.uSeed = { value: new THREE.Vector3(seed * 7.3, seed * 3.1, seed * 5.7) };
        shader.uniforms.uPatch = { value: patch };
        shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aCoat;\nvarying vec4 vCoat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCoat = aCoat;');
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vCoat;\nuniform vec3 uSeed, uPatch;').replace('#include <color_fragment>', `#include <color_fragment>${NET}`);
      };
    }
    this.mesh = new THREE.SkinnedMesh(geometryOf(species), material);
    this.mesh.add(this.bones[0]!);
    this.mesh.bind(new THREE.Skeleton(this.bones));
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
  }

  /** Where the feet are when it just stands there. */
  stand(): Pose['feet'] {
    return this.lengths.map(({ ankle: [x, , z] }) => ({ x, y: 0, z })) as Pose['feet'];
  }
  /** From the ground to the shoulder, for the length of a step. */
  get leg(): number { return this.plan.front.joints[0][1]; }

  set(pose: Pose): void {
    const [body] = this.bones as [THREE.Bone];
    const hip = this.plan.hind.joints[0];
    // leaning around the hips: they stay where they are
    body.rotation.set(pose.pitch, 0, pose.roll);
    const [c, s] = [Math.cos(pose.pitch), Math.sin(pose.pitch)];
    body.position.set(0, pose.up + hip[1] - (hip[1] * c - hip[2] * s), hip[2] - (hip[1] * s + hip[2] * c));
    body.updateMatrix();
    const back = new THREE.Matrix4().copy(body.matrix).invert(), at = new THREE.Vector3();
    this.lengths.forEach(({ upper, lower, restUpper, restLower, pivot, ankle }, n) => {
      const foot = pose.feet[n]!, [a, b, e] = [0, 1, 2].map((k) => this.bones[LEGS + n * 3 + k]!) as [THREE.Bone, THREE.Bone, THREE.Bone];
      at.set(foot.x, foot.y + ankle[1], foot.z).applyMatrix4(back);
      // front knees point forward, hocks backward
      const bent = reach([at.x - pivot[0], at.y - pivot[1], at.z - pivot[2]], upper, lower, n < 2 ? 1 : -1);
      a.rotation.set(-(bent.upper - restUpper), 0, bent.out);
      b.rotation.x = -(bent.lower - restLower) - a.rotation.x;
      // the hoof stays flat on the ground, and hangs when it is lifted
      e.rotation.x = -pose.pitch - a.rotation.x - b.rotation.x + Math.min(0.9, foot.y * 3.2);
    });
    for (let i = 0; i < 4; i++) this.bones[NECK + i]!.rotation.set((pose.neck * [0.5, 0.2, 0.16, 0.14][i]!), pose.look * 0.25, 0);
    this.bones[HEAD]!.rotation.set(pose.head, pose.look * 0.5, 0);
    this.bones[TAIL]!.rotation.z = pose.tail;
    this.bones[TAIL + 1]!.rotation.z = pose.tail * 1.4;
    this.bones[EARS]!.rotation.y = pose.ears;
    this.bones[EARS + 1]!.rotation.y = -pose.ears;
  }

  /** Where the mouth is now, in metres seen from the animal. */
  muzzle(out = new THREE.Vector3()): THREE.Vector3 {
    const [ahead, up] = this.plan.head.at(-2)!, [c, s] = [Math.cos(this.plan.nod), Math.sin(this.plan.nod)];
    out.set(0, up * c - ahead * s, ahead * c + up * s);
    for (let bone: THREE.Object3D | null = this.bones[HEAD]!; bone && bone !== this.mesh; bone = bone.parent) { bone.updateMatrix(); out.applyMatrix4(bone.matrix); }
    return out;
  }

  /** How far the neck has to bend so that the mouth gets down to this height. */
  bendTo(height: number, pose: Pose): number {
    // first roughly, until it is down for the first time: further on it would come up again below the chest
    let high = 0, best = 0, lowest = Infinity;
    const deep = (neck: number) => { this.set({ ...pose, neck }); const { y } = this.muzzle(); if (y < lowest) [best, lowest] = [neck, y]; return y <= height; };
    while (high < 3 && !deep(high)) high += 0.15;
    if (high >= 3) return best; // it cannot get there
    let low = high - 0.15;
    for (let i = 0; i < 9; i++) {
      const middle = (low + high) / 2;
      if (deep(middle)) high = middle;
      else low = middle;
    }
    return high;
  }
}
