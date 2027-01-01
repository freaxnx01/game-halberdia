import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { groundHeight } from './ground';
import { Fawns, roleOf, type Deer } from './herd';
import { HAS_REINDEER } from './layout';
import { isWinter } from './season';
import { turnTowards } from './movement';
import { shapeOfPet, shapeOfYoung } from './pets';
import { SCALE } from './sim/rules';
import { isDry } from './water';
import type { Sim } from './sim/sim';

const FUR = 0x8a5a34;
const BELLY = 0xc9a577;
const DARK = 0x3a281b;
const ANTLER = 0xa58a62;
const LIMIT = 64;
const HIP = 0.27;
const NECK = new THREE.Vector3(0, 0.4, 0.17);
const LEGS = [[0.05, 0.15, 0], [-0.05, 0.15, Math.PI], [0.05, -0.15, Math.PI], [-0.05, -0.15, 0]] as const;

function painted(shape: THREE.BufferGeometry, colour: number): THREE.BufferGeometry {
  const { r, g, b } = new THREE.Color(colour);
  const count = shape.getAttribute('position').count;
  shape.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: count }, () => [r, g, b]).flat(), 3));
  return shape;
}
export const oval = (colour: number, [x, y, z]: number[], [sx, sy, sz]: number[]) =>
  painted(new THREE.SphereGeometry(1, 10, 8).scale(sx!, sy!, sz!).translate(x!, y!, z!), colour);
/** Thin tapering limb between two points. */
export function limb(colour: number, from: number[], to: number[], r0: number, r1: number): THREE.BufferGeometry {
  const [a, b] = [new THREE.Vector3(...from), new THREE.Vector3(...to)];
  const along = b.clone().sub(a);
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.clone().normalize());
  const middle = a.add(b).multiplyScalar(0.5);
  return painted(new THREE.CylinderGeometry(r1, r0, along.length(), 6).applyQuaternion(turn).translate(middle.x, middle.y, middle.z), colour);
}

/** A smooth body along +z through rings of [z, y, half width, half height]. `rough` makes a fleece of it, `below` is the colour of the belly, `patches` that of large spots. */
export function trunk(colour: number, rings: [number, number, number, number][], { rough = 0, below = colour, patches, stripes }: { rough?: number; below?: number; patches?: number; /** Their colour, and how many. */ stripes?: [number, number] } = {}): THREE.BufferGeometry {
  const [sides, steps] = stripes ? [14, stripes[1] * 5] : rough || patches !== undefined ? [20, 22] : [12, 14];
  const spots = new THREE.Color(patches ?? colour);
  const curve = (at: number, k: number) => {
    const i = Math.min(rings.length - 2, Math.floor(at));
    const [a, b, c, d] = [rings[Math.max(0, i - 1)]![k]!, rings[i]![k]!, rings[i + 1]![k]!, rings[Math.min(rings.length - 1, i + 2)]![k]!];
    const t = at - i;
    return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  };
  const [places, colours, uvs, index]: number[][] = [[], [], [], []];
  const [top, under] = [new THREE.Color(colour), new THREE.Color(below)];
  for (let i = 0; i <= steps; i++) {
    const at = (i / steps) * (rings.length - 1);
    const [z, y, rx, ry] = [0, 1, 2, 3].map((k) => curve(at, k)) as [number, number, number, number];
    for (let k = 0; k < sides; k++) {
      const turn = (k / sides) * 2 * Math.PI;
      // locks of wool: flat waves that do not line up
      const lock = rough ? Math.sin(i * 1.9 + Math.sin(k * 2.3) * 1.4) * Math.cos(k * 1.57 + i * 0.8) : 0;
      const wide = 1 + rough * lock;
      const up = Math.cos(turn);
      places!.push(Math.sin(turn) * Math.max(0, rx) * wide, y + up * Math.max(0, ry) * wide, z);
      const spotted = patches === undefined ? 0 : THREE.MathUtils.smoothstep(Math.sin(i * 0.62 + 0.9 * Math.sin(k * 0.63)) + 0.8 * Math.cos(k * 0.33 + i * 0.21), 0.2, 0.45);
      const shade = top.clone().lerp(spots, spotted).lerp(under, THREE.MathUtils.smoothstep(-up, 0, 0.8)).multiplyScalar(1 + rough * 1.6 * (lock - 0.5));
      if (stripes && i % 5 < (up < -0.55 ? 0 : 3) && i > 2) shade.set(stripes[0]);
      colours!.push(shade.r, shade.g, shade.b);
      uvs!.push(0, 0);
      const [a, b] = [i * sides + k, i * sides + ((k + 1) % sides)];
      if (i < steps) index!.push(a, a + sides, b, b, a + sides, b + sides);
    }
  }
  const shape = new THREE.BufferGeometry().setIndex(index!);
  for (const [name, list, size] of [['position', places!, 3], ['uv', uvs!, 2], ['color', colours!, 3]] as const) shape.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  shape.computeVertexNormals();
  return shape;
}

/** Our own deer, looking along +z. */
const body = () => mergeGeometries([
  trunk(FUR, [[-0.225, 0.37, 0, 0], [-0.215, 0.37, 0.035, 0.05], [-0.15, 0.365, 0.066, 0.08], [-0.03, 0.352, 0.066, 0.074], [0.08, 0.348, 0.068, 0.092], [0.15, 0.372, 0.052, 0.08], [0.2, 0.4, 0.03, 0.05], [0.21, 0.405, 0, 0]], { below: BELLY }),
  ...[1, -1].map((side) => oval(FUR, [side * 0.045, 0.325, -0.14], [0.028, 0.075, 0.055])),
  oval(0xe9dcc0, [0, 0.372, -0.212], [0.026, 0.04, 0.012]), limb(DARK, [0, 0.4, -0.215], [0, 0.345, -0.232], 0.011, 0.006),
]);
/** Relative to the root of the neck. */
const head = (antlers = true) => mergeGeometries([
  oval(FUR, [0, -0.012, -0.012], [0.048, 0.048, 0.048]), limb(FUR, [0, -0.012, -0.012], [0, 0.075, 0.035], 0.048, 0.037), limb(FUR, [0, 0.07, 0.032], [0, 0.19, 0.092], 0.037, 0.028),
  trunk(FUR, [[0.06, 0.2, 0, 0], [0.068, 0.2, 0.026, 0.028], [0.1, 0.2, 0.032, 0.034], [0.14, 0.188, 0.025, 0.026], [0.19, 0.17, 0.016, 0.017], [0.212, 0.165, 0.012, 0.013], [0.216, 0.165, 0, 0]], { below: BELLY }),
  oval(DARK, [0, 0.17, 0.212], [0.01, 0.008, 0.008]), ...[1, -1].map((side) => oval(DARK, [side * 0.0285, 0.205, 0.125], [0.005, 0.007, 0.007])),
  ...[1, -1].flatMap((side) => [
    ...(antlers ? [oval(FUR, [side * 0.05, 0.225, 0.085], [0.03, 0.014, 0.012])] : [limb(FUR, [side * 0.022, 0.222, 0.082], [side * 0.058, 0.262, 0.066], 0.008, 0.019), limb(FUR, [side * 0.058, 0.262, 0.066], [side * 0.08, 0.3, 0.06], 0.019, 0.003)]),
    ...(antlers ? [
    limb(ANTLER, [side * 0.018, 0.22, 0.095], [side * 0.075, 0.33, 0.05], 0.009, 0.007),
    limb(ANTLER, [side * 0.075, 0.33, 0.05], [side * 0.07, 0.42, 0.09], 0.007, 0.003),
    limb(ANTLER, [side * 0.05, 0.28, 0.07], [side * 0.06, 0.33, 0.13], 0.007, 0.003),
    ] : []),
  ]),
]);
/** Relative to the hip. */
const leg = () => mergeGeometries([limb(FUR, [0, 0.03, 0], [0, -0.13, 0], 0.03, 0.015), limb(FUR, [0, -0.13, 0], [0, -0.25, 0], 0.014, 0.011), limb(DARK, [0, -0.25, 0], [0, -HIP, 0], 0.013, 0.015)]);

/** What an animal is made of; everything looks along +z. */
interface Beast { body: THREE.BufferGeometry; head: THREE.BufferGeometry; neck: [number, number, number]; leg: THREE.BufferGeometry; legs: readonly (readonly [number, number, number])[]; hip: number; bow: number; pace: number; lies: number; coats?: number[] }

const [BRISTLE, SNOUT, TUSK] = [0x4b3a2c, 0x7a5f4c, 0xf0e6cf];
/** An old boar: all shoulders, with a crest of bristles. */
const boar = (): Beast => ({
  body: mergeGeometries([
    trunk(BRISTLE, [[-0.25, 0.26, 0, 0], [-0.24, 0.258, 0.05, 0.06], [-0.13, 0.245, 0.088, 0.108], [0, 0.258, 0.1, 0.122], [0.09, 0.27, 0.105, 0.136], [0.17, 0.275, 0.085, 0.11], [0.22, 0.275, 0.05, 0.07], [0.23, 0.275, 0, 0]], { rough: 0.05, below: 0x5d4937 }),
    ...Array.from({ length: 9 }, (_, i) => limb(DARK, [0, 0.37 - Math.abs(i - 3) * 0.009, 0.15 - i * 0.04], [0, 0.435 - Math.abs(i - 3) * 0.013, 0.125 - i * 0.04], 0.018, 0.002)),
    limb(DARK, [0, 0.28, -0.24], [0.01, 0.17, -0.27], 0.008, 0.005),
  ]),
  head: mergeGeometries([
    trunk(BRISTLE, [[-0.08, 0.02, 0, 0], [-0.07, 0.02, 0.08, 0.09], [0, 0.008, 0.078, 0.084], [0.06, -0.012, 0.058, 0.064], [0.1, -0.03, 0.045, 0.048], [0.11, -0.032, 0, 0]], { rough: 0.04 }),
    trunk(SNOUT, [[0.07, -0.022, 0, 0], [0.075, -0.022, 0.05, 0.05], [0.13, -0.043, 0.039, 0.038], [0.195, -0.056, 0.033, 0.03], [0.2, -0.057, 0, 0]]), oval(0x9a7565, [0, -0.057, 0.202], [0.034, 0.03, 0.01]),
    ...[1, -1].flatMap((s) => [
      limb(TUSK, [s * 0.034, -0.062, 0.15], [s * 0.062, 0, 0.175], 0.01, 0.002), oval(DARK, [s * 0.048, 0.012, 0.078], [0.008, 0.01, 0.01]),
      limb(DARK, [s * 0.05, 0.045, 0.0], [s * 0.085, 0.12, -0.02], 0.026, 0.003),
    ]),
  ]),
  neck: [0, 0.27, 0.18], hip: 0.16, legs: [[0.06, 0.12, 0], [-0.06, 0.12, Math.PI], [0.055, -0.15, Math.PI], [-0.055, -0.15, 0]], bow: 0.75, pace: 9, lies: 0.1,
  leg: mergeGeometries([limb(BRISTLE, [0, 0.03, 0], [0, -0.1, 0], 0.036, 0.02), limb(DARK, [0, -0.1, 0], [0, -0.16, 0], 0.019, 0.02)]),
});
const deer = (): Beast => ({ body: body(), head: head(), neck: [NECK.x, NECK.y, NECK.z], leg: leg(), legs: LEGS, hip: HIP, bow: 1.75, pace: 7, lies: 0.08 });
/** Slimmer than a stag, with large ears instead of antlers. */
const hind = (): Beast => {
  const slim = (shape: THREE.BufferGeometry) => shape.scale(0.88, 0.95, 0.94);
  return { ...deer(), body: slim(body()), head: slim(head(false)), neck: [NECK.x, NECK.y * 0.95, NECK.z * 0.94], leg: leg().scale(0.88, 0.97, 0.88), hip: HIP * 0.97, legs: LEGS.map(([x, z, phase]) => [x * 0.88, z * 0.94, phase]) };
};
/** Half as tall, all legs and ears; white spots in summer, none in winter. */
const fawn = (): Beast => {
  const spots = isWinter ? [] : [1, -1].flatMap((side) => Array.from({ length: 11 }, (_, i) => {
    const [z, up] = [-0.17 + (i % 6) * 0.055 + (i > 5 ? 0.027 : 0), i > 5 ? 0.35 : 0.85];
    const round = 0.063 + 0.004 * Math.cos(z * 9);
    return oval(0xf3e6cd, [side * round * Math.cos(up), 0.353 + 0.078 * Math.sin(up), z], [0.006, 0.008, 0.009]);
  }));
  const small = 0.56;
  return {
    body: mergeGeometries([body(), ...spots]).scale(small * 0.86, small * 0.9, small * 0.86).translate(0, 0.022, 0), head: head(false).scale(small * 1.12, small, small * 1.05),
    neck: [0, 0.232, 0.085], leg: leg().scale(small * 0.8, small * 1.1, small * 0.8), hip: HIP * small * 1.1, legs: LEGS.map(([x, z, phase]) => [x * small * 0.8, z * small * 0.86, phase]), bow: 1.6, pace: 9, lies: 0.05,
  };
};
/** Smaller than a deer, higher behind, without a tail but with a white rump; the coat is red in summer and grey in winter. */
const roe = (buck: boolean): Beast => slender(...(isWinter ? [0x7b6a59, 0xa89a88] : [0xa9602f, 0xcfa075]) as [number, number], buck ? 'antlers' : 'none');
/** In the desert they live where the deer are elsewhere: sandy with a white belly, a dark stripe, and horns bent like a lyre. */
const gazelle = (): Beast => slender(0xc48a4e, 0xf6ead2, 'lyre');
function slender(coat: number, under: number, horns: 'none' | 'antlers' | 'lyre'): Beast {
  const HORN = 0x6f5a42;
  return {
    body: mergeGeometries([
      trunk(coat, [[-0.158, 0.288, 0, 0], [-0.15, 0.288, 0.03, 0.04], [-0.1, 0.284, 0.049, 0.06], [-0.02, 0.268, 0.046, 0.053], [0.06, 0.262, 0.046, 0.062], [0.11, 0.276, 0.034, 0.052], [0.14, 0.292, 0.02, 0.034], [0.147, 0.296, 0, 0]], { below: under }),
      ...[1, -1].map((side) => oval(coat, [side * 0.032, 0.25, -0.1], [0.02, 0.055, 0.04])), oval(0xf4ead6, [0, 0.284, -0.15], [0.026, 0.034, 0.01]),
      ...(horns === 'lyre' ? [1, -1].map((side) => limb(DARK, [side * 0.046, 0.262, -0.07], [side * 0.043, 0.252, 0.07], 0.0085, 0.0085)) : []),
    ]),
    head: mergeGeometries([
      oval(coat, [0, -0.007, -0.006], [0.031, 0.031, 0.031]), limb(coat, [0, -0.007, -0.006], [0, 0.06, 0.022], 0.031, 0.023), limb(coat, [0, 0.056, 0.02], [0, 0.135, 0.052], 0.023, 0.018),
      trunk(coat, [[0.028, 0.142, 0, 0], [0.034, 0.142, 0.019, 0.021], [0.06, 0.142, 0.023, 0.025], [0.09, 0.132, 0.017, 0.019], [0.122, 0.119, 0.011, 0.012], [0.128, 0.118, 0, 0]], { below: 0xe6d6bd }),
      oval(0x1d1714, [0, 0.122, 0.125], [0.009, 0.008, 0.006]),
      ...[1, -1].flatMap((side) => [
        limb(coat, [side * 0.017, 0.158, 0.048], [side * 0.044, 0.19, 0.036], 0.006, 0.0135), limb(coat, [side * 0.044, 0.19, 0.036], [side * 0.058, 0.215, 0.032], 0.0135, 0.002), oval(0x1d1714, [side * 0.02, 0.146, 0.076], [0.004, 0.006, 0.006]),
        ...(horns === 'lyre' ? [limb(DARK, [side * 0.011, 0.162, 0.05], [side * 0.03, 0.225, 0.02], 0.0075, 0.006), limb(DARK, [side * 0.03, 0.225, 0.02], [side * 0.036, 0.28, 0.0], 0.006, 0.0045), limb(DARK, [side * 0.036, 0.28, 0.0], [side * 0.026, 0.32, 0.016], 0.0045, 0.0015), oval(0xf6ead2, [side * 0.015, 0.142, 0.085], [0.007, 0.007, 0.022])] : []),
        ...(horns === 'antlers' ? [limb(HORN, [side * 0.011, 0.162, 0.056], [side * 0.022, 0.235, 0.05], 0.006, 0.0045), limb(HORN, [side * 0.022, 0.235, 0.05], [side * 0.024, 0.268, 0.038], 0.0045, 0.0015), limb(HORN, [side * 0.02, 0.215, 0.052], [side * 0.022, 0.24, 0.076], 0.004, 0.001)] : []),
      ]),
    ]),
    neck: [0, 0.29, 0.115], hip: 0.21, legs: [[0.027, 0.09, 0], [-0.027, 0.09, Math.PI], [0.029, -0.105, Math.PI], [-0.029, -0.105, 0]], bow: 1.75, pace: 9, lies: 0.06,
    leg: mergeGeometries([limb(coat, [0, 0.03, 0], [0, -0.095, 0], 0.021, 0.0095), limb(coat, [0, -0.095, 0], [0, -0.195, 0], 0.0088, 0.0065), limb(DARK, [0, -0.195, 0], [0, -0.21, 0.002], 0.008, 0.009)]),
  };
};
/** Stockier than a deer, grey-brown with a pale mane at the throat and wide hooves. The cows carry antlers as well, smaller ones; calves have none. */
function reindeer(who: 'bull' | 'cow' | 'calf'): Beast {
  const [COAT, PALE, HORN, NOSE] = [0x74655a, 0xd9d0c3, 0xb9a283, 0x4a3d35];
  const [size, crown] = { bull: [1, 1], cow: [0.9, 0.62], calf: [0.6, 0] }[who] as [number, number];
  const antler = (side: number) => {
    const at = (x: number, y: number, z: number) => [side * (0.017 + (x - 0.017) * crown), 0.135 + (y - 0.135) * crown, 0.115 + (z - 0.115) * crown];
    // back and outwards, then in a wide bow up and forward; a shovel over the face
    const beam = [at(0.017, 0.135, 0.115), at(0.075, 0.2, 0.03), at(0.125, 0.3, -0.03), at(0.135, 0.4, 0.0), at(0.1, 0.485, 0.075)];
    return [
      ...beam.slice(1).map((to, i) => limb(HORN, beam[i]!, to, 0.0105 - i * 0.0015, 0.009 - i * 0.0015)),
      limb(HORN, at(0.03, 0.15, 0.1), at(0.03, 0.2, 0.19), 0.007, 0.006), oval(HORN, at(0.024, 0.213, 0.207), [0.006, 0.026, 0.02]),
      limb(HORN, at(0.09, 0.23, 0.01), at(0.085, 0.29, 0.1), 0.007, 0.003), limb(HORN, at(0.125, 0.3, -0.03), at(0.15, 0.33, -0.09), 0.006, 0.002),
      ...[[0.12, 0.49, 0.02], [0.115, 0.525, 0.05], [0.075, 0.53, 0.09]].map(([x, y, z]) => limb(HORN, at(0.12, 0.44, 0.035), at(x!, y!, z!), 0.0065, 0.002)),
    ];
  };
  const [body, head, leg] = [
    mergeGeometries([
      trunk(COAT, [[-0.235, 0.335, 0, 0], [-0.225, 0.335, 0.04, 0.055], [-0.15, 0.325, 0.077, 0.092], [-0.03, 0.31, 0.08, 0.092], [0.08, 0.312, 0.08, 0.105], [0.155, 0.33, 0.06, 0.09], [0.2, 0.345, 0.036, 0.06], [0.21, 0.35, 0, 0]], { rough: 0.025, below: PALE }),
      ...[1, -1].map((side) => oval(COAT, [side * 0.05, 0.285, -0.14], [0.034, 0.08, 0.06])), oval(PALE, [0, 0.33, -0.222], [0.036, 0.048, 0.014]), oval(PALE, [0, 0.365, -0.236], [0.014, 0.028, 0.012]),
    ]),
    // carried low and stretched forward
    mergeGeometries([
      trunk(0xb5a898, [[-0.05, -0.02, 0, 0], [-0.04, -0.02, 0.05, 0.07], [0.03, 0.02, 0.044, 0.062], [0.09, 0.068, 0.034, 0.045], [0.12, 0.09, 0, 0]], { rough: 0.05, below: PALE }),
      limb(PALE, [0, -0.02, 0.035], [0, -0.1, 0.045], 0.036, 0.006), limb(PALE, [0, 0.015, 0.07], [0, -0.055, 0.085], 0.028, 0.004),
      trunk(COAT, [[0.065, 0.1, 0, 0], [0.075, 0.1, 0.032, 0.034], [0.115, 0.098, 0.038, 0.04], [0.165, 0.08, 0.03, 0.032], [0.215, 0.06, 0.024, 0.026], [0.242, 0.052, 0.019, 0.02], [0.247, 0.052, 0, 0]], { below: PALE }),
      oval(NOSE, [0, 0.058, 0.243], [0.015, 0.012, 0.008]), ...[1, -1].flatMap((side) => [oval(DARK, [side * 0.034, 0.108, 0.14], [0.005, 0.007, 0.007]), limb(COAT, [side * 0.03, 0.12, 0.09], [side * 0.075, 0.138, 0.07], 0.016, 0.004), ...(crown ? antler(side) : [])]),
    ]),
    mergeGeometries([limb(COAT, [0, 0.03, 0], [0, -0.115, 0], 0.034, 0.018), limb(NOSE, [0, -0.115, 0], [0, -0.215, 0], 0.017, 0.014), limb(PALE, [0, -0.21, 0], [0, -0.228, 0], 0.016, 0.018), limb(DARK, [0, -0.225, 0.003], [0, -0.245, 0.006], 0.019, 0.024)]),
  ];
  for (const shape of [body, head, leg]) shape.scale(size, size, size);
  return { body, head, leg, neck: [0, 0.355 * size, 0.175 * size], hip: 0.245 * size, legs: LEGS.map(([x, z, phase]) => [x * 1.08 * size, z * 0.98 * size, phase]), bow: 1.1, pace: who === 'calf' ? 9 : 7, lies: 0.08 * size };
}
const herd = (): Record<string, () => Beast> => isDry ? { deer: gazelle } : HAS_REINDEER ? { deer: () => reindeer('bull'), hind: () => reindeer('cow'), fawn: () => reindeer('calf') } : { deer, hind, fawn };
const BEASTS: Record<string, () => Beast> = { ...herd(), roe: () => roe(false), roebuck: () => roe(true), boar, sheep: () => ({ ...shapeOfPet('sheep'), lies: 0.09 }), wolf: () => ({ ...shapeOfPet('wolf'), lies: 0.09 }), lamb: () => ({ ...shapeOfYoung('sheep'), lies: 0.05 }) };

interface View { heading: number; pace: number; head: number; fallen: number }
interface Drawn { beast: Beast; body: THREE.InstancedMesh; head: THREE.InstancedMesh; leg: THREE.InstancedMesh; count: number }

/** Draws deer, sheep and boars: they graze, trot, run, and lie on the ground until the meat is gone. */
export class AnimalViews {
  private readonly kinds = new Map<string, Drawn>();
  private readonly views = new Map<number, View>();
  private readonly fawns = new Fawns();
  private readonly lambs = new Fawns();

  constructor(scene: THREE.Scene) {
    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    for (const [kind, make] of Object.entries(BEASTS)) {
      const beast = make();
      const mesh = (shape: THREE.BufferGeometry, count: number) => {
        const made = new THREE.InstancedMesh(shape, material, count);
        if (beast.coats) for (let i = 0; i < count; i++) made.setColorAt(i, new THREE.Color(0xffffff));
        made.castShadow = made.receiveShadow = true;
        made.frustumCulled = false;
        made.count = 0;
        scene.add(made);
        return made;
      };
      this.kinds.set(kind, { beast, body: mesh(beast.body, LIMIT), head: mesh(beast.head, LIMIT), leg: mesh(beast.leg, LIMIT * beast.legs.length), count: 0 });
    }
  }

  update(sim: Sim, alpha: number, dt: number, sees: (x: number, z: number) => boolean): void {
    for (const drawn of this.kinds.values()) drawn.count = 0;
    const place = new THREE.Matrix4();
    const part = new THREE.Matrix4();
    const [herd, flock]: [Deer[], Deer[]] = [[], []];
    for (const d of sim.deposits.values()) {
      if (d.source !== 'hunt') continue;
      // one in three roe deer is a buck
      const name = d.key.split(':')[0]!;
      const shape = name === 'roe' && d.id % 3 === 0 ? 'roebuck' : name === 'deer' && !isDry && roleOf(d.id) !== 'stag' ? 'hind' : name;
      const drawn = this.kinds.get(shape) ?? this.kinds.get('deer')!;
      if ((name === 'deer' && !isDry) || name === 'sheep') (name === 'deer' ? herd : flock).push({ id: d.id, x: d.x / SCALE, z: d.z / SCALE, heading: this.views.get(d.id)?.heading ?? d.id * 2.4, alive: Boolean(d.animal) });
      if (drawn.count >= LIMIT || !sees(d.x, d.z)) continue;
      const { beast, body, head, leg } = drawn;
      const i = drawn.count++;
      let view = this.views.get(d.id);
      if (!view) this.views.set(d.id, (view = { heading: d.id * 2.4, pace: 0, head: 0, fallen: 0 }));
      const [dx, dz] = d.animal ? [d.x - d.lastX, d.z - d.lastZ] : [0, 0];
      const step = Math.hypot(dx, dz) / SCALE;
      const enemy = sim.units.get(d.animal?.angry ?? -1);
      const fast = Boolean((d.animal?.fleeing || enemy) && step);
      if (enemy) view.heading = turnTowards(view.heading, enemy.x - d.x, enemy.z - d.z, dt);
      else if (step) view.heading = turnTowards(view.heading, dx, dz, fast ? dt : dt * 0.4);
      view.pace = step ? view.pace + dt * beast.pace * (fast ? 2.4 : 1) : 0;
      if (!d.animal) view.fallen = Math.min(1, view.fallen + dt * 2.5);
      const grazes = d.animal && !enemy && !step && Math.sin(sim.time * 0.035 + d.id * 1.7) > -0.3;
      // tosses its head when it bites
      const since = enemy && d.animal?.bitten !== undefined ? sim.time + alpha - d.animal.bitten : 99;
      const toss = since < 5 ? -0.9 * Math.sin((since / 5) * Math.PI) : 0;
      view.head += ((grazes ? beast.bow : fast ? 0.35 : 0) - view.head) * Math.min(1, dt * 4);
      const [x, z] = [(d.lastX + (d.x - d.lastX) * alpha) / SCALE, (d.lastZ + (d.z - d.lastZ) * alpha) / SCALE];
      const swing = step ? Math.sin(view.pace) * (fast ? 0.75 : 0.35) : 0;
      place.makeRotationFromEuler(new THREE.Euler(0, view.heading, (view.fallen * Math.PI) / 2, 'YXZ')).setPosition(
        x, groundHeight(x, z) + beast.lies * view.fallen + (fast ? 0.05 * Math.abs(Math.sin(view.pace / 2)) : 0), z,
      );
      // slips away between the trees
      if (d.animal?.leaves !== undefined) place.scale(new THREE.Vector3().setScalar(Math.min(1, Math.max(0.01, (d.animal.leaves - sim.time - alpha) / 8))));
      body.setMatrixAt(i, place);
      head.setMatrixAt(i, part.makeRotationX(view.head + toss).setPosition(...beast.neck).premultiply(place));
      const legs = beast.legs.length;
      beast.legs.forEach(([x, z, phase], k) => leg.setMatrixAt(i * legs + k, part.makeRotationX(phase ? -swing : swing).setPosition(x, beast.hip, z).premultiply(place)));
      if (beast.coats) {
        const coat = new THREE.Color(beast.coats[d.id % beast.coats.length]!);
        body.setColorAt(i, coat);
        head.setColorAt(i, coat);
        for (let k = 0; k < legs; k++) leg.setColorAt(i * legs + k, coat);
      }
    }
    this.drawYoung('fawn', this.fawns, herd, dt, sees);
    this.drawYoung('lamb', this.lambs, flock, dt, sees);
    for (const { beast, body, head, leg, count } of this.kinds.values()) {
      body.count = head.count = count;
      leg.count = count * beast.legs.length;
      for (const mesh of [body, head, leg]) {
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    }
  }

  private drawYoung(kind: string, young: Fawns, herd: Deer[], dt: number, sees: (x: number, z: number) => boolean): void {
    const drawn = this.kinds.get(kind);
    if (!drawn) return;
    young.update(herd, dt);
    const { beast, body, head, leg } = drawn;
    const [place, part] = [new THREE.Matrix4(), new THREE.Matrix4()];
    for (const { mother, x, z, heading, speed, pace, lost } of young.all) {
      if (drawn.count >= LIMIT || !sees(x * SCALE, z * SCALE)) continue;
      const i = drawn.count++;
      const fast = speed > 1.2;
      const swing = speed > 0.05 ? Math.sin(pace) * (fast ? 0.8 : 0.4) : 0;
      // looks around, and now and then nibbles at the grass
      const nibbles = !speed && Math.sin(performance.now() / 2600 + mother) > 0.35;
      place.makeRotationY(heading).setPosition(x, groundHeight(x, z) + (fast ? 0.07 * Math.abs(Math.sin(pace / 2)) : 0), z);
      if (lost > 3.5) place.scale(new THREE.Vector3().setScalar(Math.max(0.01, (4 - lost) * 2)));
      body.setMatrixAt(i, place);
      head.setMatrixAt(i, part.makeRotationX(nibbles ? beast.bow : fast ? 0.3 : 0.08 * Math.sin(performance.now() / 700 + mother)).setPosition(...beast.neck).premultiply(place));
      beast.legs.forEach(([lx, lz, phase], k) => leg.setMatrixAt(i * beast.legs.length + k, part.makeRotationX(phase ? -swing : swing).setPosition(lx, beast.hip, lz).premultiply(place)));
      if (beast.coats) {
        const coat = new THREE.Color(beast.coats[mother % beast.coats.length]!);
        body.setColorAt(i, coat);
        head.setColorAt(i, coat);
        for (let k = 0; k < beast.legs.length; k++) leg.setColorAt(i * beast.legs.length + k, coat);
      }
    }
  }
}

export const isBeast = (name: string) => name in BEASTS;
/** One that stands still, for a picture; `anywhere`: a stag is a stag, also where gazelles or reindeer take its place. */
export function beastFigure(name: string, anywhere = false): THREE.Object3D {
  // for the reference book also those that do not live here
  const { body, head, neck, leg, legs, hip } = ((anywhere && { gazelle, deer, reindeer: () => reindeer('bull') }[name]) || BEASTS[name]!)();
  const standing = legs.map(([x, z]) => leg.clone().translate(x, hip, z));
  return new THREE.Mesh(mergeGeometries([body, head.translate(...neck), ...standing]), new THREE.MeshLambertMaterial({ vertexColors: true }));
}
