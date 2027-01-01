import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { limb, oval, trunk } from './animals';
import { Brood, BROODS, mothersOf, type Young } from './herd';
import { PET_LIMIT } from './creative';
import { bedHeight, groundHeight, WATER_LEVEL } from './ground';
import { SWIMMERS } from './sim/rules';
import type { Point } from './movement';
import { HUNTERS, KINDS, Pet, PETS, type PetKind, type Trees, type Trough } from './petLife';
import { seededRandom } from './random';
import { isDry } from './water';

export interface Shape {
  body: THREE.BufferGeometry;
  /** Relative to the root of the neck. */
  head: THREE.BufferGeometry;
  neck: [number, number, number];
  /** Relative to the hip. */
  leg: THREE.BufferGeometry;
  /** x, z and phase of the step. */
  legs: [number, number, number][];
  hip: number;
  /** How far the head goes down to eat, in radians. */
  bow: number;
  /** Colours of the coat, which the painted ones are multiplied with. */
  coats: number[];
  /** Steps per second at a walk. */
  pace: number;
  /** What it has dug where it lives. */
  den?: THREE.BufferGeometry;
}

const four = (x: number, front: number, back: number): Shape['legs'] => [[x, front, 0], [-x, front, Math.PI], [x, back, Math.PI], [-x, back, 0]];
type P = [number, number, number];
const BLACK = 0x231e1c;
const [WHITE, DARK, PINK] = [0xffffff, 0x2a211b, 0xd9a08c];

const [DONKEY, PALE] = [0x938b84, 0xf0e8da];
/** The meerkat stands up around this place. */
const RUMP: P = [0, 0.045, -0.04];
/** How far, in radians. */
const STRAIGHT = 1.36;
/** How far it leans back when it sits, in radians, so that its rump just reaches the ground. */
const seated = ({ legs, hip }: Pick<Shape, 'legs' | 'hip'>) => Math.asin(Math.min(0.95, (0.74 * hip) / (legs[0]![1] - legs[2]![1])));

/** All look along +z and stand on 0. */
const SHAPES: Record<PetKind, () => Shape> = {
  cow: () => ({
    body: mergeGeometries([
      trunk(WHITE, [[-0.262, 0.372, 0, 0], [-0.25, 0.372, 0.06, 0.07], [-0.19, 0.368, 0.1, 0.1], [-0.05, 0.345, 0.112, 0.13], [0.08, 0.345, 0.102, 0.128], [0.17, 0.362, 0.08, 0.104], [0.24, 0.392, 0.046, 0.068], [0.255, 0.397, 0, 0]], { patches: 0x8a4a2a }),
      ...[1, -1].map((s) => oval(WHITE, [s * 0.075, 0.31, -0.19], [0.036, 0.085, 0.058])),
      oval(PINK, [0, 0.245, -0.1], [0.045, 0.04, 0.05]), limb(WHITE, [0, 0.43, -0.25], [0, 0.2, -0.285], 0.011, 0.007), oval(DARK, [0, 0.18, -0.285], [0.016, 0.03, 0.016]),
    ]),
    head: mergeGeometries([
      trunk(WHITE, [[-0.06, -0.03, 0, 0], [-0.05, -0.028, 0.06, 0.088], [0.03, 0.005, 0.048, 0.07], [0.09, 0.038, 0.046, 0.056], [0.13, 0.04, 0.048, 0.052], [0.19, 0.015, 0.034, 0.038], [0.235, -0.002, 0.031, 0.03], [0.245, -0.004, 0, 0]], { patches: 0x8a4a2a }),
      oval(PINK, [0, -0.004, 0.236], [0.029, 0.023, 0.014]),
      ...[1, -1].flatMap((s) => [oval(WHITE, [s * 0.085, 0.05, 0.1], [0.04, 0.016, 0.02]), limb(0xe9dfc2, [s * 0.03, 0.078, 0.1], [s * 0.078, 0.125, 0.115], 0.01, 0.003), oval(DARK, [s * 0.045, 0.048, 0.142], [0.007, 0.009, 0.01])]),
    ]),
    neck: [0, 0.41, 0.22], hip: 0.27, legs: four(0.052, 0.155, -0.18), bow: 1.25, pace: 5, coats: [0xf4ecdf, 0xfff6e8, 0xe6dccb, 0xf0dfc4],
    leg: mergeGeometries([limb(WHITE, [0, 0.045, 0], [0, -0.11, 0.004], 0.034, 0.02), limb(WHITE, [0, -0.11, 0.004], [0, -0.24, 0], 0.02, 0.016), limb(DARK, [0, -0.24, 0], [0, -0.27, 0], 0.021, 0.024)]),
  }),
  sheep: () => ({
    body: mergeGeometries([
      trunk(WHITE, [[-0.165, 0.215, 0, 0], [-0.155, 0.215, 0.045, 0.05], [-0.1, 0.22, 0.072, 0.076], [0, 0.212, 0.077, 0.079], [0.09, 0.218, 0.066, 0.076], [0.14, 0.235, 0.042, 0.052], [0.155, 0.24, 0, 0]], { rough: 0.07, below: 0xb9ad98 }),
      limb(0xe6e0d2, [0, 0.24, -0.15], [0, 0.165, -0.175], 0.015, 0.009),
    ]),
    head: mergeGeometries([
      trunk(WHITE, [[-0.05, -0.03, 0, 0], [-0.04, -0.025, 0.045, 0.052], [0.01, 0.015, 0.038, 0.046], [0.045, 0.052, 0.03, 0.034], [0.06, 0.056, 0, 0]], { rough: 0.05, below: 0xcfc4b0 }),
      trunk(0xb39f88, [[0.03, 0.052, 0, 0], [0.035, 0.052, 0.024, 0.028], [0.07, 0.044, 0.023, 0.027], [0.11, 0.022, 0.016, 0.018], [0.125, 0.014, 0.011, 0.012], [0.128, 0.013, 0, 0]]),
      ...[1, -1].flatMap((s) => [limb(0xb39f88, [s * 0.02, 0.062, 0.042], [s * 0.062, 0.05, 0.03], 0.012, 0.005), oval(DARK, [s * 0.0215, 0.054, 0.072], [0.004, 0.006, 0.006])]),
      oval(0x5b4a40, [0, 0.016, 0.126], [0.009, 0.006, 0.004]),
    ]),
    neck: [0, 0.255, 0.125], hip: 0.165, legs: four(0.036, 0.09, -0.1), bow: 1.25, pace: 8, coats: [0xe9e2d2, 0xe2d9c6, 0xd8ccb4, 0x6a584a],
    leg: mergeGeometries([limb(0xd8ccba, [0, 0.01, 0], [0, -0.07, 0.004], 0.024, 0.012), limb(0xa08e7a, [0, -0.07, 0.004], [0, -0.15, 0], 0.0105, 0.008), limb(DARK, [0, -0.15, 0], [0, -0.165, 0.003], 0.01, 0.012)]),
  }),
  hen: () => ({
    body: mergeGeometries([
      oval(WHITE, [0, 0.105, 0], [0.05, 0.052, 0.075]), ...[1, -1].map((s) => oval(0xd9cbb8, [s * 0.043, 0.112, -0.01], [0.014, 0.033, 0.05])),
      limb(WHITE, [0, 0.12, -0.05], [0, 0.195, -0.115], 0.034, 0.018), limb(0x8a7a6a, [0, 0.13, -0.055], [0, 0.2, -0.095], 0.026, 0.012),
    ]),
    head: mergeGeometries([limb(WHITE, [0, -0.02, -0.01], [0, 0.055, 0.02], 0.034, 0.019), oval(WHITE, [0, 0.062, 0.026], [0.02, 0.021, 0.024]), limb(0xe8a53a, [0, 0.06, 0.044], [0, 0.054, 0.068], 0.009, 0.002),
      oval(0xc42a22, [0, 0.087, 0.022], [0.006, 0.014, 0.021]), oval(0xc42a22, [0, 0.042, 0.045], [0.007, 0.012, 0.007])]),
    neck: [0, 0.135, 0.05], hip: 0.065, legs: [[0.02, 0, 0], [-0.02, 0, Math.PI]], bow: 1.5, pace: 11, coats: [0xf4efe4, 0xa5623a, 0x7a4326, 0xcf9a5c],
    leg: mergeGeometries([limb(0xe0a040, [0, 0.01, 0], [0, -0.06, 0], 0.006, 0.005), limb(0xe0a040, [0, -0.06, -0.01], [0, -0.062, 0.03], 0.006, 0.004)]),
  }),
  dog: () => ({
    // a hound: deep chest, narrow waist, long muzzle
    body: mergeGeometries([
      trunk(WHITE, [[-0.145, 0.222, 0, 0], [-0.138, 0.222, 0.026, 0.032], [-0.09, 0.224, 0.038, 0.044], [-0.03, 0.222, 0.032, 0.036], [0.04, 0.208, 0.043, 0.056], [0.09, 0.212, 0.041, 0.056], [0.125, 0.232, 0.026, 0.036], [0.135, 0.238, 0, 0]], { below: 0xf3e9d8 }),
      limb(WHITE, [0, 0.24, -0.13], [0, 0.235, -0.2], 0.011, 0.008), limb(WHITE, [0, 0.235, -0.2], [0, 0.285, -0.265], 0.008, 0.003),
      ...[1, -1].map((s) => oval(WHITE, [s * 0.031, 0.196, -0.1], [0.017, 0.045, 0.032])),
    ]),
    head: mergeGeometries([
      trunk(WHITE, [[-0.04, -0.045, 0, 0], [-0.03, -0.035, 0.028, 0.042], [0.01, 0.03, 0.021, 0.036], [0.035, 0.07, 0.025, 0.029], [0.065, 0.074, 0.024, 0.025], [0.09, 0.064, 0.014, 0.016], [0.14, 0.055, 0.01, 0.011], [0.146, 0.055, 0, 0]], { below: 0xf3e9d8 }),
      oval(DARK, [0, 0.062, 0.145], [0.007, 0.006, 0.006]),
      ...[1, -1].flatMap((s) => [limb(0x9a8a7a, [s * 0.021, 0.09, 0.04], [s * 0.036, 0.046, 0.038], 0.014, 0.007), oval(DARK, [s * 0.017, 0.08, 0.078], [0.004, 0.005, 0.005])]),
    ]),
    neck: [0, 0.245, 0.11], hip: 0.185, legs: four(0.027, 0.085, -0.115), bow: 0.5, pace: 13, coats: [0xb07a45, 0x5a4636, 0xd8c9b0, 0x8a5a36],
    leg: mergeGeometries([limb(WHITE, [0, 0.015, 0], [0, -0.08, -0.006], 0.021, 0.011), limb(WHITE, [0, -0.08, -0.006], [0, -0.175, 0], 0.01, 0.007), oval(0xe6dccb, [0, -0.178, 0.008], [0.01, 0.007, 0.015])]),
  }),
  cat: () => ({
    body: mergeGeometries([trunk(WHITE, [[-0.096, 0.122, 0, 0], [-0.09, 0.122, 0.024, 0.028], [-0.05, 0.124, 0.032, 0.035], [0, 0.12, 0.028, 0.032], [0.05, 0.121, 0.029, 0.035], [0.082, 0.13, 0.02, 0.026], [0.09, 0.132, 0, 0]]), limb(WHITE, [0, 0.135, -0.075], [0, 0.17, -0.13], 0.011, 0.01), limb(WHITE, [0, 0.17, -0.13], [0, 0.25, -0.14], 0.01, 0.007)]),
    head: mergeGeometries([oval(WHITE, [0, 0.025, 0.025], [0.034, 0.031, 0.032]), oval(0xf6efe2, [0, 0.015, 0.052], [0.014, 0.011, 0.01]), oval(PINK, [0, 0.022, 0.062], [0.004, 0.003, 0.003]),
      ...[1, -1].flatMap((s) => [limb(WHITE, [s * 0.02, 0.045, 0.018], [s * 0.024, 0.075, 0.016], 0.013, 0.001), oval(DARK, [s * 0.013, 0.031, 0.054], [0.005, 0.006, 0.004])])]),
    neck: [0, 0.14, 0.085], hip: 0.095, legs: four(0.019, 0.055, -0.055), bow: 0.4, pace: 13, coats: [0xd98b45, 0x3a332e, 0xa39a90, 0xf1ebe0],
    leg: limb(WHITE, [0, 0.015, 0], [0, -0.095, 0], 0.011, 0.009),
  }),
  goat: () => ({
    // narrow and bony, horns that bend back, a beard and a tail that stands up
    body: mergeGeometries([
      trunk(WHITE, [[-0.15, 0.232, 0, 0], [-0.143, 0.232, 0.03, 0.036], [-0.095, 0.232, 0.052, 0.058], [-0.01, 0.216, 0.056, 0.066], [0.07, 0.218, 0.047, 0.064], [0.115, 0.238, 0.034, 0.05], [0.14, 0.25, 0.02, 0.03], [0.146, 0.252, 0, 0]], { below: 0xd2c6b4 }),
      limb(WHITE, [0, 0.262, -0.135], [0, 0.305, -0.158], 0.013, 0.004), oval(PINK, [0, 0.16, -0.075], [0.024, 0.026, 0.026]),
    ]),
    head: mergeGeometries([
      oval(WHITE, [0, -0.008, -0.006], [0.034, 0.034, 0.034]), limb(WHITE, [0, -0.008, -0.006], [0, 0.07, 0.03], 0.038, 0.024),
      trunk(WHITE, [[0.005, 0.082, 0, 0], [0.012, 0.082, 0.021, 0.026], [0.045, 0.08, 0.025, 0.029], [0.085, 0.064, 0.018, 0.021], [0.118, 0.05, 0.013, 0.015], [0.125, 0.048, 0, 0]]),
      limb(WHITE, [0, 0.042, 0.092], [0, -0.008, 0.088], 0.01, 0.002), oval(0x5b4a40, [0, 0.052, 0.123], [0.008, 0.006, 0.004]),
      ...[1, -1].flatMap((s) => [
        limb(0x6b5a48, [s * 0.011, 0.1, 0.035], [s * 0.018, 0.142, 0.012], 0.009, 0.007), limb(0x6b5a48, [s * 0.018, 0.142, 0.012], [s * 0.03, 0.158, -0.032], 0.007, 0.002),
        limb(WHITE, [s * 0.02, 0.088, 0.025], [s * 0.062, 0.078, 0.022], 0.011, 0.005), oval(DARK, [s * 0.0225, 0.086, 0.056], [0.004, 0.006, 0.006]),
      ]),
    ]),
    neck: [0, 0.255, 0.12], hip: 0.175, legs: four(0.033, 0.085, -0.105), bow: 1.35, pace: 9, coats: [0xf6f0e4, 0x9a653c, 0x54433a, 0xcaa67c],
    leg: mergeGeometries([limb(WHITE, [0, 0.02, 0], [0, -0.075, 0.003], 0.022, 0.011), limb(WHITE, [0, -0.075, 0.003], [0, -0.16, 0], 0.0095, 0.0075), limb(DARK, [0, -0.16, 0], [0, -0.175, 0.003], 0.0095, 0.011)]),
  }),
  duck: () => ({
    // a drake: green head, white ring, yellow bill; the brown coat makes a duck of it
    body: mergeGeometries([
      trunk(0xb9b2a4, [[-0.115, 0.045, 0, 0], [-0.105, 0.043, 0.014, 0.012], [-0.06, 0.03, 0.044, 0.034], [0, 0.026, 0.053, 0.04], [0.05, 0.03, 0.044, 0.038], [0.08, 0.036, 0.022, 0.024], [0.086, 0.037, 0, 0]], { below: 0xd8d2c4 }),
      ...[1, -1].map((s) => oval(0x8d8272, [s * 0.041, 0.043, -0.012], [0.015, 0.022, 0.06])), oval(0x6b3f2a, [0, 0.036, 0.062], [0.03, 0.03, 0.03]),
      limb(0x25211f, [0, 0.05, -0.095], [0, 0.068, -0.125], 0.013, 0.003),
    ]),
    head: mergeGeometries([limb(0x2d6b45, [0, -0.01, 0], [0, 0.045, 0.012], 0.019, 0.015), oval(0xf4f1ea, [0, 0.004, 0.003], [0.0195, 0.005, 0.0195]), oval(0x2d6b45, [0, 0.055, 0.018], [0.02, 0.021, 0.026]),
      limb(0xe6b93a, [0, 0.052, 0.038], [0, 0.044, 0.074], 0.011, 0.009), ...[1, -1].map((s) => oval(DARK, [s * 0.0175, 0.06, 0.028], [0.004, 0.004, 0.004]))]),
    neck: [0, 0.052, 0.062], hip: 0.0, legs: [[0.02, -0.02, 0], [-0.02, -0.02, Math.PI]], bow: 1.15, pace: 9, coats: [0xffffff, 0xb08a5e, 0xffffff, 0xa67f55],
    leg: limb(0xe08a35, [0, 0, 0], [0, -0.03, -0.008], 0.005, 0.009),
  }),
  stork: () => ({
    body: mergeGeometries([
      trunk(WHITE, [[-0.12, 0.225, 0, 0], [-0.11, 0.226, 0.018, 0.018], [-0.05, 0.24, 0.041, 0.044], [0.02, 0.252, 0.044, 0.05], [0.07, 0.268, 0.028, 0.034], [0.085, 0.272, 0, 0]]),
      ...[1, -1].flatMap((s) => [oval(WHITE, [s * 0.036, 0.252, 0.005], [0.014, 0.036, 0.055]), limb(0x1e1b1b, [s * 0.035, 0.24, -0.02], [s * 0.012, 0.212, -0.15], 0.022, 0.006)]),
    ]),
    head: mergeGeometries([limb(WHITE, [0, -0.008, -0.01], [0, 0.06, 0.022], 0.024, 0.0135), limb(WHITE, [0, 0.058, 0.021], [0, 0.125, 0.018], 0.0135, 0.0115), oval(WHITE, [0, 0.135, 0.026], [0.018, 0.018, 0.024]),
      limb(0xd2402a, [0, 0.134, 0.044], [0, 0.118, 0.135], 0.0085, 0.0015), ...[1, -1].map((s) => oval(0x1e1b1b, [s * 0.0155, 0.139, 0.035], [0.004, 0.004, 0.006]))]),
    neck: [0, 0.272, 0.066], hip: 0.215, legs: [[0.018, 0.005, 0], [-0.018, 0.005, Math.PI]], bow: 1.75, pace: 6, coats: [0xfffdf8],
    leg: mergeGeometries([limb(0xd2402a, [0, 0.01, 0], [0, -0.1, -0.008], 0.006, 0.0048), oval(0xd2402a, [0, -0.1, -0.008], [0.0065, 0.0065, 0.0065]), limb(0xd2402a, [0, -0.1, -0.008], [0, -0.21, 0], 0.0048, 0.0042), limb(0xd2402a, [0, -0.211, -0.008], [0, -0.213, 0.036], 0.005, 0.003)]),
  }),
  zebra: () => ({
    body: mergeGeometries([
      trunk(WHITE, [[-0.25, 0.4, 0, 0], [-0.24, 0.4, 0.052, 0.062], [-0.17, 0.4, 0.09, 0.1], [-0.05, 0.385, 0.089, 0.104], [0.08, 0.385, 0.082, 0.104], [0.16, 0.4, 0.06, 0.092], [0.215, 0.42, 0.036, 0.062], [0.226, 0.424, 0, 0]], { stripes: [BLACK, 13] }),
      ...[1, -1].map((s) => trunk(WHITE, [[-0.255, 0.33, 0, 0], [-0.245, 0.33, 0.02, 0.07], [-0.19, 0.335, 0.035, 0.1], [-0.13, 0.35, 0.02, 0.07], [-0.12, 0.35, 0, 0]], { stripes: [BLACK, 4] }).translate(s * 0.058, 0, 0)),
      limb(WHITE, [0, 0.44, -0.238], [0, 0.3, -0.272], 0.011, 0.007), limb(BLACK, [0, 0.31, -0.27], [0, 0.19, -0.275], 0.008, 0.017),
    ]),
    head: mergeGeometries([
      trunk(WHITE, [[-0.075, -0.05, 0, 0], [-0.065, -0.045, 0.042, 0.082], [0, 0.035, 0.037, 0.08], [0.055, 0.118, 0.031, 0.068], [0.09, 0.168, 0.034, 0.054], [0.13, 0.172, 0.034, 0.047], [0.18, 0.145, 0.024, 0.034], [0.225, 0.12, 0.021, 0.026], [0.235, 0.115, 0, 0]], { stripes: [BLACK, 12] }),
      oval(0x2b2422, [0, 0.114, 0.232], [0.022, 0.026, 0.021]),
      ...[1, -1].flatMap((s) => [limb(WHITE, [s * 0.02, 0.215, 0.09], [s * 0.034, 0.262, 0.082], 0.014, 0.009), limb(BLACK, [s * 0.034, 0.26, 0.082], [s * 0.037, 0.276, 0.08], 0.009, 0.002), oval(BLACK, [s * 0.0335, 0.176, 0.137], [0.005, 0.007, 0.007])]),
      // the mane stands up like a brush
      ...Array.from({ length: 11 }, (_, i) => { const t = i / 10; return oval(i % 2 ? WHITE : BLACK, [0, 0.055 + t * 0.187, -0.058 + t * 0.13], [0.008, 0.026, 0.014]); }),
    ]),
    neck: [0, 0.42, 0.18], hip: 0.29, legs: four(0.048, 0.14, -0.185), bow: 1.45, pace: 6, coats: [0xfbf6ec, 0xf3ecdf],
    leg: mergeGeometries([...Array.from({ length: 10 }, (_, i) => { const [a, b] = [0.05 - i * 0.031, 0.05 - (i + 1) * 0.031], r = (y: number) => (y > -0.11 ? 0.0165 + (y + 0.11) * 0.115 : 0.0135); return limb(i % 2 ? BLACK : WHITE, [0, a, 0], [0, b, 0], r(a), r(b)); }), limb(0x2b2422, [0, -0.255, 0], [0, -0.29, 0.004], 0.015, 0.021)]),
  }),
  elephant: () => {
    const [skin, fold] = [0x8d8379, 0x6f665e];
    const nose = brush([[0, 0.0, 0.2], [0, -0.16, 0.285], [0, -0.36, 0.3], [0, -0.55, 0.285], [0, -0.68, 0.3], [0, -0.73, 0.35]], [0.085, 0.066, 0.054, 0.045, 0.037, 0.03], skin, 34);
    return {
      body: mergeGeometries([
        trunk(skin, [[-0.53, 0.7, 0, 0], [-0.51, 0.7, 0.12, 0.17], [-0.39, 0.72, 0.23, 0.29], [-0.15, 0.71, 0.275, 0.33], [0.1, 0.74, 0.265, 0.32], [0.29, 0.8, 0.205, 0.27], [0.4, 0.84, 0.13, 0.19], [0.42, 0.84, 0, 0]], { rough: 0.008 }),
        ...[1, -1].flatMap((s) => [oval(skin, [s * 0.15, 0.62, 0.23], [0.118, 0.3, 0.16]), oval(skin, [s * 0.145, 0.64, -0.335], [0.125, 0.32, 0.18])]), oval(skin, [0, 0.93, 0.16], [0.13, 0.13, 0.24]),
        limb(skin, [0, 0.84, -0.49], [0, 0.45, -0.545], 0.022, 0.009), oval(DARK, [0, 0.42, -0.547], [0.012, 0.05, 0.012]),
      ]),
      head: mergeGeometries([
        trunk(skin, [[-0.09, 0, 0, 0], [-0.07, 0, 0.12, 0.17], [0.02, 0.05, 0.145, 0.195], [0.1, 0.06, 0.142, 0.185], [0.18, 0.02, 0.105, 0.14], [0.235, -0.02, 0.07, 0.09], [0.25, -0.03, 0, 0]], { rough: 0.008 }),
        ...nose,
        ...[1, -1].flatMap((s) => [
          // large ears that hang down and stand out a little
          oval(skin, [0, 0, 0], [0.013, 0.17, 0.135]).rotateY(s * -0.42).translate(s * 0.195, 0.02, -0.03), oval(skin, [0, 0, 0], [0.012, 0.13, 0.08]).rotateY(s * -0.42).translate(s * 0.19, -0.12, -0.02),
          limb(0xeee3c8, [s * 0.066, -0.075, 0.185], [s * 0.088, -0.21, 0.29], 0.021, 0.017), limb(0xeee3c8, [s * 0.088, -0.208, 0.288], [s * 0.078, -0.235, 0.4], 0.017, 0.004),
          oval(DARK, [s * 0.134, 0.06, 0.13], [0.008, 0.011, 0.012]), oval(fold, [s * 0.13, 0.082, 0.128], [0.012, 0.008, 0.022]),
        ]),
        oval(skin, [0, -0.1, 0.13], [0.05, 0.05, 0.08]),
      ]),
      neck: [0, 0.87, 0.36], hip: 0.56, legs: four(0.145, 0.24, -0.33), bow: 0.22, pace: 3.4, coats: [0xffffff, 0xf0e6dc],
      leg: mergeGeometries([limb(skin, [0, 0.1, 0], [0, -0.26, 0.006], 0.115, 0.08), limb(skin, [0, -0.26, 0.006], [0, -0.53, 0], 0.08, 0.077), limb(fold, [0, -0.53, 0], [0, -0.56, 0], 0.08, 0.088), ...[-0.045, 0, 0.045].map((x) => oval(0xd8cbb5, [x, -0.545, 0.079 - Math.abs(x) * 0.35], [0.017, 0.014, 0.008]))]),
    };
  },
  fox: () => ({ ...canine({ back: 0xc0602a, below: 0xf1e6d6, legs: 0x2e211b, tip: 0xf6f1e8, ears: 0x2e211b, ear: 1.15, brush: 1.15 }), neck: [0, 0.182, 0.098], hip: 0.134, legs: four(0.022, 0.078, -0.088), bow: 0.75, pace: 13, coats: [0xffffff, 0xf2e2d6, 0xfff0df] }),
  wolf: () => {
    // half as large again, grey with a dark back, small ears, a thick neck and a thin tail
    const { body, head, leg } = canine({ back: 0x9a8f80, below: 0xe2d8c6, legs: 0xc9bba3, tip: 0x4a4038, ears: 0x6b5f52, ear: 0.72, brush: 0.78 });
    const size = 1.62;
    const collar = trunk(0x8d8272, [[0.03, 0.166, 0, 0], [0.04, 0.166, 0.034, 0.044], [0.08, 0.174, 0.04, 0.047], [0.115, 0.188, 0.034, 0.038], [0.135, 0.2, 0, 0]], { rough: 0.05, below: 0xc4baa8 });
    const saddle = oval(0x655c51, [0, 0.183, -0.01], [0.024, 0.0195, 0.1]);
    return { body: mergeGeometries([body, collar, saddle]).scale(size, size, size), head: head.scale(size * 1.08, size * 1.04, size * 1.02), leg: leg.scale(size * 1.05, size * 1.08, size * 1.05), neck: [0, 0.188 * size, 0.1 * size], hip: 0.134 * size * 1.06, legs: four(0.024 * size, 0.078 * size, -0.088 * size), bow: 0.6, pace: 9, coats: [0xffffff, 0xe9e2d8, 0xd2cdc8, 0xf6efe4] };
  },
  donkey: () => ({
    // grey with a pale belly and muzzle, a dark cross over the shoulders, and the longest ears in the village
    body: mergeGeometries([
      trunk(DONKEY, [[-0.225, 0.352, 0, 0], [-0.215, 0.352, 0.048, 0.056], [-0.155, 0.35, 0.08, 0.09], [-0.045, 0.332, 0.086, 0.102], [0.07, 0.334, 0.076, 0.097], [0.14, 0.35, 0.055, 0.082], [0.185, 0.368, 0.034, 0.056], [0.196, 0.372, 0, 0]], { below: PALE }),
      limb(0x4a423c, [0, 0.432, -0.17], [0, 0.424, -0.05], 0.012, 0.013), limb(0x4a423c, [0, 0.424, -0.05], [0, 0.425, 0.09], 0.013, 0.013), limb(0x4a423c, [0, 0.425, 0.09], [0, 0.424, 0.16], 0.013, 0.009),
      ...[1, -1].flatMap((s) => Array.from({ length: 12 }, (_, i) => { const turn = 0.05 + i * 0.125; return oval(0x4a423c, [s * 0.0735 * Math.sin(turn), 0.336 + 0.0935 * Math.cos(turn), 0.085], [0.008, 0.009, 0.0085 - i * 0.0004]); })),
      limb(DONKEY, [0, 0.385, -0.215], [0, 0.26, -0.245], 0.01, 0.006), limb(0x3d3632, [0, 0.27, -0.243], [0, 0.175, -0.246], 0.007, 0.016),
    ]),
    head: mergeGeometries([
      trunk(DONKEY, [[-0.07, -0.045, 0, 0], [-0.06, -0.04, 0.038, 0.07], [0, 0.026, 0.034, 0.066], [0.05, 0.092, 0.029, 0.056], [0.085, 0.132, 0.035, 0.05], [0.125, 0.132, 0.036, 0.046], [0.165, 0.108, 0.028, 0.035]], { below: 0xb5aca1 }),
      trunk(PALE, [[0.158, 0.112, 0, 0], [0.16, 0.111, 0.029, 0.036], [0.2, 0.086, 0.026, 0.03], [0.222, 0.073, 0.022, 0.023], [0.231, 0.068, 0, 0]]),
      ...[1, -1].flatMap((s) => [
        limb(DONKEY, [s * 0.018, 0.17, 0.08], [s * 0.036, 0.232, 0.066], 0.011, 0.018), limb(DONKEY, [s * 0.036, 0.232, 0.066], [s * 0.046, 0.286, 0.056], 0.018, 0.008), limb(0x3d3632, [s * 0.046, 0.283, 0.057], [s * 0.049, 0.304, 0.053], 0.0085, 0.001),
        oval(PALE, [s * 0.031, 0.142, 0.122], [0.0095, 0.015, 0.016]), oval(DARK, [s * 0.0375, 0.143, 0.123], [0.005, 0.0075, 0.0075]), oval(0x4a423c, [s * 0.015, 0.082, 0.219], [0.005, 0.005, 0.005]),
      ]),
      ...Array.from({ length: 9 }, (_, i) => { const t = i / 8; return oval(0x453d38, [0, 0.045 + t * 0.135, -0.05 + t * 0.105], [0.008, 0.021, 0.015]); }),
    ]),
    neck: [0, 0.368, 0.155], hip: 0.25, legs: four(0.044, 0.12, -0.165), bow: 1.45, pace: 6, coats: [0xffffff, 0xe6cdb4, 0xcfccd0],
    leg: mergeGeometries([limb(DONKEY, [0, 0.04, 0], [0, -0.1, 0.004], 0.033, 0.018), limb(0xa79e94, [0, -0.1, 0.004], [0, -0.222, 0], 0.0165, 0.0125), limb(0x2f2926, [0, -0.222, 0], [0, -0.25, 0.004], 0.014, 0.019)]),
  }),
  meerkat: () => ({
    // slim, with a pale belly, bands over the back, dark rings around the eyes; it stands up on its hind legs, see `sentry`
    body: mergeGeometries([
      trunk(WHITE, [[-0.066, 0.056, 0, 0], [-0.06, 0.056, 0.016, 0.018], [-0.035, 0.056, 0.0245, 0.026], [0.01, 0.06, 0.0215, 0.023], [0.05, 0.066, 0.018, 0.0195], [0.082, 0.073, 0.0125, 0.014], [0.092, 0.075, 0, 0]], { below: 0xfff3dc }),
      ...[-0.036, -0.018, 0, 0.018].map((z) => oval(0x9c7c5e, [0, 0.069 + z * 0.08, z], [0.0195, 0.0135, 0.0032])),
      limb(WHITE, [0, 0.055, -0.056], [0, 0.03, -0.105], 0.009, 0.006), limb(WHITE, [0, 0.03, -0.105], [0, 0.028, -0.135], 0.006, 0.0045), limb(0x4a3a30, [0, 0.028, -0.133], [0, 0.03, -0.15], 0.0045, 0.0015),
      ...[1, -1].map((s) => oval(WHITE, [s * 0.016, 0.047, -0.044], [0.0115, 0.022, 0.02])),
    ]),
    head: mergeGeometries([
      oval(WHITE, [0, 0.012, 0.004], [0.0185, 0.0185, 0.02]), limb(WHITE, [0, 0.01, 0.014], [0, 0.0045, 0.04], 0.0125, 0.0052), oval(0xfff3dc, [0, 0.0015, 0.018], [0.0115, 0.0085, 0.016]), oval(DARK, [0, 0.0058, 0.0435], [0.0045, 0.004, 0.0035]),
      ...[1, -1].flatMap((s) => [oval(0x4a3a30, [s * 0.0112, 0.0165, 0.0185], [0.0066, 0.0062, 0.0062]), oval(DARK, [s * 0.0138, 0.0175, 0.0225], [0.0031, 0.0035, 0.0033]), oval(0x4a3a30, [s * 0.0185, 0.0165, -0.004], [0.0035, 0.0075, 0.0065])]),
    ]),
    neck: [0, 0.079, 0.088], hip: 0.045, legs: [[0.013, 0.06, 0], [-0.013, 0.06, Math.PI], [0.016, RUMP[2], Math.PI], [-0.016, RUMP[2], 0]], bow: 0.95, pace: 14, coats: [0xc9a878, 0xbb9a6e, 0xd4b588],
    leg: mergeGeometries([limb(WHITE, [0, 0.008, 0], [0, -0.038, 0.002], 0.0085, 0.0055), limb(0xe8d3b0, [0, -0.0395, 0], [0, -0.041, 0.015], 0.0055, 0.0042)]),
    den: burrow(),
  }),
  frog: () => ({
    // it squats: the front end up, the long hind legs folded at its sides, the eyes on top of the head
    body: mergeGeometries([
      trunk(0x7ba03c, [[-0.05, 0.017, 0, 0], [-0.045, 0.018, 0.015, 0.011], [-0.018, 0.026, 0.0285, 0.0195], [0.012, 0.036, 0.0265, 0.021], [0.03, 0.043, 0.019, 0.016], [0.036, 0.045, 0, 0]], { below: 0xe9e6c0 }),
      limb(0xb9c860, [0, 0.0465, -0.02], [0, 0.0575, 0.014], 0.0028, 0.0028), limb(0xb9c860, [0, 0.0305, -0.042], [0, 0.0465, -0.02], 0.002, 0.0028),
      ...[1, -1].flatMap((s) => [
        ...[[0.013, 0.043, -0.018], [0.017, 0.0485, 0.004], [0.0225, 0.032, -0.022], [0.0235, 0.041, 0.012]].map(([x, y, z]) => oval(0x4b6526, [s * x!, y!, z!], [0.0042, 0.0036, 0.0052])),
        limb(0x7ba03c, [s * 0.018, 0.019, -0.034], [s * 0.041, 0.027, 0.006], 0.0125, 0.0085), limb(0x6f9236, [s * 0.041, 0.026, 0.006], [s * 0.034, 0.007, -0.036], 0.0085, 0.0052),
        oval(0x4b6526, [s * 0.036, 0.0335, -0.007], [0.0045, 0.003, 0.0042]),
        ...[-0.012, 0, 0.012].map((aside) => limb(0x93ab4a, [s * 0.035, 0.005, -0.036], [s * (0.041 + aside), 0.003, 0.004 - Math.abs(aside) * 0.5], 0.0042, 0.0024)),
      ]),
    ]),
    head: mergeGeometries([
      trunk(0x7ba03c, [[-0.012, -0.002, 0, 0], [-0.008, -0.001, 0.021, 0.0165], [0.01, 0.002, 0.0245, 0.0155], [0.026, 0.001, 0.0165, 0.01], [0.034, 0, 0, 0]], { below: 0xf2efd0 }),
      ...[1, -1].flatMap((s) => [oval(0x7ba03c, [s * 0.0145, 0.0165, 0.008], [0.0088, 0.0088, 0.0092]), oval(0xe0b43a, [s * 0.0178, 0.0185, 0.0105], [0.0068, 0.0066, 0.007]), oval(0x15100c, [s * 0.0212, 0.0188, 0.0122], [0.0042, 0.003, 0.0052]), oval(0x4b6526, [s * 0.0215, 0.0055, 0.002], [0.0035, 0.0055, 0.006])]),
    ]),
    neck: [0, 0.047, 0.032], hip: 0.026, legs: [[0.02, 0.022, 0], [-0.02, 0.022, 0.4]], bow: 0.2, pace: 9, coats: [0xffffff, 0xe8d8a8, 0xd8f0b0, 0xc9b08a],
    leg: mergeGeometries([limb(0x7ba03c, [0, 0.008, 0], [0, -0.022, 0.006], 0.0072, 0.0045), ...[-0.007, 0, 0.007].map((x) => limb(0x93ab4a, [0, -0.0225, 0.005], [x, -0.0235, 0.019], 0.0034, 0.002))]),
    den: lilies(),
  }),
  fennec: () => {
    // the smallest of the foxes, pale as the sand, with ears as long as its face
    const { body, head, leg } = canine({ back: 0xe2bd86, below: 0xfff6e2, legs: 0xf3dfba, tip: 0x3a2b21, ears: 0xd9b07c, ear: 1.95, wide: 1.6, brush: 1.05 });
    const size = 0.8;
    const inside = [1, -1].flatMap((s) => [limb(0xf6d9c0, [s * 0.021, 0.07, 0.036], [s * 0.026, 0.126, 0.0305], 0.0125, 0.0025), limb(0xfff6e2, [s * 0.0145, 0.068, 0.037], [s * 0.0215, 0.118, 0.034], 0.0045, 0.002)]);
    return { body: body.scale(size, size, size), head: mergeGeometries([head, ...inside]).scale(size * 1.12, size * 1.12, size * 0.98), leg: leg.scale(size, size, size), neck: [0, 0.182 * size, 0.098 * size], hip: 0.134 * size, legs: four(0.022 * size, 0.078 * size, -0.088 * size), bow: 0.85, pace: 14, coats: [0xffffff, 0xfff0d8, 0xf4e0c4], den: burrow().scale(1.2, 1.1, 1.2) };
  },
  lynx: () => {
    // high on its legs, with large paws, a short tail with a black end, whiskers like a beard and brushes on its ears
    const [FUR, CREAM, SPOT, INK] = [0xc09465, 0xf4e8d4, 0x5c4030, 0x241c18];
    const rings: [number, number, number, number][] = [[-0.132, 0.236, 0, 0], [-0.124, 0.237, 0.031, 0.038], [-0.08, 0.238, 0.047, 0.055], [0, 0.226, 0.043, 0.05], [0.062, 0.227, 0.045, 0.058], [0.108, 0.244, 0.034, 0.044], [0.128, 0.255, 0, 0]];
    const around = (z: number, turn: number, s: number): P => {
      const k = Math.max(1, rings.findIndex(([at]) => at > z)), [a, b] = [rings[k - 1]!, rings[k]!], t = (z - a[0]) / (b[0] - a[0]);
      const [y, w, h] = [1, 2, 3].map((n) => a[n]! + (b[n]! - a[n]!) * t) as P;
      return [s * w * 0.98 * Math.sin(turn), y + h * 0.98 * Math.cos(turn), z];
    };
    return {
      body: mergeGeometries([
        trunk(FUR, rings, { below: CREAM }),
        ...[1, -1].flatMap((s) => [oval(FUR, [s * 0.03, 0.205, -0.085], [0.021, 0.056, 0.04]), oval(FUR, [s * 0.031, 0.205, 0.075], [0.017, 0.045, 0.027]),
          ...Array.from({ length: 24 }, (_, i) => oval(SPOT, around(-0.112 + (i % 8) * 0.0285 + (Math.floor(i / 8) % 2) * 0.013, 0.42 + Math.floor(i / 8) * 0.42 + 0.09 * Math.sin(i * 5), s), [0.0052, 0.0048, 0.0075])),
          ...[[0.0495, 0.215, -0.095], [0.0505, 0.19, -0.078], [0.0465, 0.176, -0.1], [0.046, 0.2, 0.078]].map(([x, y, z]) => oval(SPOT, [s * x!, y!, z!], [0.004, 0.0055, 0.0065]))]),
        limb(FUR, [0, 0.258, -0.112], [0, 0.243, -0.156], 0.0145, 0.0135), limb(INK, [0, 0.244, -0.153], [0, 0.23, -0.18], 0.0142, 0.0095),
        limb(FUR, [0, 0.238, 0.085], [0, 0.27, 0.128], 0.041, 0.033),
      ]),
      head: mergeGeometries([
        oval(FUR, [0, 0.028, 0.024], [0.041, 0.037, 0.04]), oval(CREAM, [0, 0.012, 0.055], [0.022, 0.016, 0.017]), limb(FUR, [0, 0.04, 0.045], [0, 0.023, 0.069], 0.014, 0.009), oval(0xa8685c, [0, 0.0225, 0.0755], [0.0062, 0.0045, 0.004]), oval(CREAM, [0, -0.005, 0.042], [0.018, 0.012, 0.018]),
        ...[1, -1].flatMap((s) => [
          limb(0xe3d2b6, [s * 0.03, 0.02, 0.022], [s * 0.05, -0.03, 0.02], 0.018, 0.002), limb(CREAM, [s * 0.027, 0.012, 0.034], [s * 0.037, -0.034, 0.032], 0.013, 0.0015), limb(SPOT, [s * 0.036, 0.008, 0.036], [s * 0.044, -0.022, 0.033], 0.0032, 0.001),
          limb(FUR, [s * 0.023, 0.052, 0.014], [s * 0.035, 0.098, 0.006], 0.0165, 0.0035), limb(CREAM, [s * 0.0225, 0.06, 0.024], [s * 0.0325, 0.087, 0.0145], 0.008, 0.002), limb(INK, [s * 0.034, 0.093, 0.006], [s * 0.04, 0.13, 0], 0.0048, 0.0008),
          oval(0xdcc09a, [s * 0.0172, 0.041, 0.0525], [0.0085, 0.0068, 0.0055]), oval(INK, [s * 0.0178, 0.0385, 0.0565], [0.0074, 0.0056, 0.0052]), oval(0xb8862c, [s * 0.018, 0.0385, 0.0592], [0.0054, 0.0044, 0.0038]), oval(INK, [s * 0.0182, 0.0385, 0.0622], [0.0026, 0.0034, 0.0016]), limb(INK, [s * 0.0225, 0.0365, 0.057], [s * 0.034, 0.031, 0.044], 0.0024, 0.0015),
        ]),
      ]),
      neck: [0, 0.272, 0.128], hip: 0.185, legs: four(0.028, 0.078, -0.09), bow: 0.5, pace: 9, coats: [0xffffff, 0xf0e2d4, 0xffeedb],
      leg: mergeGeometries([limb(FUR, [0, 0.02, 0], [0, -0.08, -0.006], 0.024, 0.0145), limb(0xd2b48c, [0, -0.08, -0.006], [0, -0.17, 0], 0.0145, 0.0125), oval(CREAM, [0, -0.175, 0.009], [0.0165, 0.01, 0.022]), ...[1, -1].map((s) => oval(SPOT, [s * 0.0145, -0.06, 0], [0.004, 0.006, 0.005]))]),
    };
  },
  squirrel: () => ({
    // the tail stands up behind the back and bends over at the top
    body: mergeGeometries([
      trunk(WHITE, [[-0.052, 0.038, 0, 0], [-0.048, 0.038, 0.014, 0.017], [-0.022, 0.042, 0.021, 0.026], [0.012, 0.046, 0.017, 0.021], [0.034, 0.056, 0.011, 0.014], [0.039, 0.059, 0, 0]], { below: 0xfff4e6 }),
      ...[1, -1].flatMap((s) => [oval(WHITE, [s * 0.017, 0.03, -0.024], [0.0095, 0.019, 0.02]), limb(WHITE, [s * 0.018, 0.009, -0.036], [s * 0.019, 0.005, -0.008], 0.0055, 0.004)]),
      ...brush([[0, 0.034, -0.044], [0, 0.05, -0.068], [0, 0.085, -0.078], [0, 0.118, -0.074], [0, 0.139, -0.09], [0, 0.133, -0.108]], [0.007, 0.0155, 0.02, 0.0195, 0.0155, 0.006], 0xd9a98a),
    ]),
    head: mergeGeometries([oval(WHITE, [0, 0.01, 0.007], [0.0165, 0.0165, 0.019]), oval(WHITE, [0, 0.005, 0.022], [0.0095, 0.009, 0.0105]), oval(DARK, [0, 0.007, 0.0325], [0.003, 0.0025, 0.002]),
      ...[1, -1].flatMap((s) => [limb(WHITE, [s * 0.009, 0.021, 0.004], [s * 0.0125, 0.038, 0.001], 0.0055, 0.003), limb(0x8c5a44, [s * 0.0125, 0.037, 0.001], [s * 0.0145, 0.051, -0.002], 0.003, 0.0006), oval(DARK, [s * 0.0145, 0.014, 0.013], [0.003, 0.004, 0.004])])]),
    neck: [0, 0.062, 0.033], hip: 0.04, legs: [[0.009, 0.024, 0], [-0.009, 0.024, 0.5]], bow: 0.7, pace: 15, coats: [0x8f4a2a, 0x74402a, 0x9c5836],
    leg: limb(WHITE, [0, 0.006, 0], [0, -0.039, 0.003], 0.0055, 0.0035),
  }),
  hare: () => ({
    // long ears with black tips, high hind legs, white below the tail
    body: mergeGeometries([
      trunk(WHITE, [[-0.105, 0.09, 0, 0], [-0.1, 0.09, 0.026, 0.03], [-0.06, 0.098, 0.04, 0.046], [-0.01, 0.096, 0.036, 0.04], [0.04, 0.088, 0.029, 0.034], [0.075, 0.094, 0.018, 0.024], [0.082, 0.096, 0, 0]], { below: 0xffffff }),
      ...[1, -1].flatMap((s) => [oval(WHITE, [s * 0.032, 0.076, -0.06], [0.017, 0.04, 0.043]), limb(WHITE, [s * 0.033, 0.06, -0.075], [s * 0.034, 0.011, -0.085], 0.016, 0.008), limb(WHITE, [s * 0.034, 0.011, -0.088], [s * 0.034, 0.008, -0.03], 0.0095, 0.007)]),
      oval(0xffffff, [0, 0.112, -0.108], [0.013, 0.018, 0.014]),
    ]),
    head: mergeGeometries([
      trunk(WHITE, [[-0.02, -0.006, 0, 0], [-0.014, -0.004, 0.017, 0.022], [0.015, 0.018, 0.021, 0.025], [0.04, 0.016, 0.017, 0.019], [0.06, 0.008, 0.01, 0.012], [0.065, 0.007, 0, 0]]),
      oval(PINK, [0, 0.01, 0.064], [0.004, 0.003, 0.002]),
      ...[1, -1].flatMap((s) => [
        limb(WHITE, [s * 0.009, 0.036, 0.012], [s * 0.017, 0.078, -0.006], 0.006, 0.0115), limb(WHITE, [s * 0.017, 0.078, -0.006], [s * 0.021, 0.115, -0.022], 0.0115, 0.006), limb(DARK, [s * 0.021, 0.112, -0.021], [s * 0.022, 0.127, -0.028], 0.0068, 0.001),
        oval(DARK, [s * 0.0195, 0.022, 0.028], [0.004, 0.006, 0.006]),
      ]),
    ]),
    neck: [0, 0.11, 0.07], hip: 0.068, legs: [[0.014, 0.055, 0], [-0.014, 0.055, 0.5]], bow: 0.9, pace: 12, coats: [0xb58d5f, 0xa57f56, 0xc09a6c],
    leg: limb(WHITE, [0, 0.012, 0], [0, -0.066, 0.004], 0.009, 0.006),
  }),
};

/** A dark hole in the ground, and around it what has been dug out, most of it on one side. */
export function burrow(): THREE.BufferGeometry {
  const rings: [far: number, high: number, colour: number][] = [[0, 0.007, 0x20150d], [0.034, 0.008, 0x2a1c10], [0.05, 0.02, 0x7d6038], [0.066, 0.032, 0xb8965c], [0.09, 0.03, 0xcfae70], [0.125, 0.014, 0xd2b272], [0.165, -0.012, 0xd4b474]];
  rings.reverse(); // from the outside in, or it is seen from below only
  const made = new THREE.LatheGeometry(rings.map(([far, high]) => new THREE.Vector2(far, high)), 22);
  const at = made.getAttribute('position');
  const colours: number[] = [];
  for (let i = 0; i < at.count; i++) {
    const [far, high, colour] = rings[i % rings.length]!;
    const turn = Math.atan2(at.getX(i), at.getZ(i));
    const more = 1 + (far > 0.05 ? 0.3 * Math.cos(turn) + 0.1 * Math.sin(turn * 3 + 1) + 0.06 * Math.sin(turn * 7) : 0.07 * Math.sin(turn * 3));
    at.setXYZ(i, Math.sin(turn) * far * more, high > 0 ? high * more : high, Math.cos(turn) * far * more);
    colours.push(...new THREE.Color(colour).toArray());
  }
  made.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  made.computeVertexNormals();
  // no edge where the last slice meets the first
  const normals = made.getAttribute('normal');
  for (let i = 0, last = at.count - rings.length; i < rings.length; i++) {
    const both = new THREE.Vector3().fromBufferAttribute(normals, i).add(new THREE.Vector3().fromBufferAttribute(normals, last + i)).normalize();
    for (const k of [i, last + i]) normals.setXYZ(k, both.x, both.y || 1, both.z);
  }
  return made;
}

/** Three leaves of water lilies, each one with its cut, and a flower. */
export function lilies(): THREE.BufferGeometry {
  const leaf = (x: number, z: number, r: number, turn: number, colour: number) => {
    const made = new THREE.CircleGeometry(r, 18, 0.22, 2 * Math.PI - 0.44).toNonIndexed().rotateX(-Math.PI / 2).rotateY(turn).translate(x, 0.004, z);
    made.deleteAttribute('uv');
    const [light, dark] = [new THREE.Color(colour), new THREE.Color(colour).multiplyScalar(0.72)];
    // a pale middle and a darker edge
    made.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: made.getAttribute('position').count }, (_, i) => (i % 3 === 0 ? light : dark).toArray()).flat(), 3));
    return made;
  };
  const petals = Array.from({ length: 9 }, (_, i) => { const a = (i * 2 * Math.PI) / 9; return limb(0xf7eef0, [-0.105 + Math.cos(a) * 0.006, 0.006, 0.035 + Math.sin(a) * 0.006], [-0.105 + Math.cos(a) * 0.026, 0.021, 0.035 + Math.sin(a) * 0.026], 0.0062, 0.001); });
  const flat = [leaf(0, 0, 0.082, 0.6, 0x86a648), leaf(-0.12, -0.075, 0.06, 2.4, 0x78993e), leaf(0.05, -0.15, 0.067, 4.2, 0x8fae52)];
  const flower = mergeGeometries([...petals, oval(0xe9c24a, [-0.105, 0.013, 0.035], [0.008, 0.007, 0.008])]).toNonIndexed();
  flower.deleteAttribute('uv');
  return mergeGeometries([...flat, flower]);
}

/** A bushy tail along a bow. */
const brush = (places: P[], sizes: number[], colour: number, steps = 15) => {
  const bow = new THREE.CatmullRomCurve3(places.map((p) => new THREE.Vector3(...p)));
  return Array.from({ length: steps }, (_, i) => {
    const t = i / (steps - 1), at = t * (sizes.length - 1), k = Math.min(sizes.length - 2, Math.floor(at));
    const size = sizes[k]! + (sizes[k + 1]! - sizes[k]!) * (at - k);
    return oval(colour, bow.getPoint(t).toArray(), [size * 0.8, size, size]);
  });
};

/** Fox and wolf: a long muzzle, ears that stand, and a tail that hangs. Sizes are those of the fox. */
interface Canine { back: number; below: number; legs: number; tip: number; ears: number; /** Length of the ears and width of the tail, beside the fox. */ ear: number; /** Of the ears. */ wide?: number; brush: number }
const canine = ({ back, below, legs, tip, ears, ear, wide = 1, brush }: Canine): Pick<Shape, 'body' | 'head' | 'leg'> => ({
  body: mergeGeometries([
    trunk(back, [[-0.118, 0.158, 0, 0], [-0.112, 0.158, 0.022, 0.028], [-0.07, 0.16, 0.035, 0.041], [-0.01, 0.158, 0.033, 0.037], [0.045, 0.154, 0.037, 0.046], [0.085, 0.162, 0.034, 0.042], [0.112, 0.176, 0.022, 0.028], [0.12, 0.18, 0, 0]], { below }),
    ...[1, -1].map((s) => oval(back, [s * 0.026, 0.142, -0.082], [0.015, 0.037, 0.028])),
    // the brush
    trunk(back, [[-0.255, 0.072, 0, 0], [-0.245, 0.077, 0.012 * brush, 0.012 * brush], [-0.205, 0.098, 0.027 * brush, 0.027 * brush], [-0.16, 0.128, 0.021 * brush, 0.021 * brush], [-0.112, 0.162, 0.012, 0.013], [-0.105, 0.165, 0, 0]]),
    trunk(tip, [[-0.262, 0.069, 0, 0], [-0.256, 0.071, 0.01 * brush, 0.01 * brush], [-0.234, 0.082, 0.0205 * brush, 0.0205 * brush], [-0.214, 0.092, 0.0262 * brush, 0.0262 * brush], [-0.212, 0.094, 0, 0]]),
  ]),
  head: mergeGeometries([
    trunk(back, [[-0.045, -0.032, 0, 0], [-0.035, -0.026, 0.026, 0.036], [0.002, 0.012, 0.026, 0.034], [0.03, 0.036, 0.029, 0.029], [0.055, 0.038, 0.026, 0.025], [0.075, 0.03, 0.014, 0.016], [0.112, 0.021, 0.008, 0.009], [0.118, 0.02, 0, 0]], { below }),
    oval(DARK, [0, 0.0245, 0.116], [0.0062, 0.0055, 0.006]),
    ...[1, -1].flatMap((s) => [
      limb(back, [s * 0.017, 0.055, 0.028], [s * 0.0235, 0.058 + 0.042 * ear, 0.024], 0.014 * wide, 0.0015), limb(ears, [s * 0.0215, 0.068, 0.02], [s * 0.024, 0.06 + 0.042 * ear, 0.0205], 0.0095 * wide, 0.0008),
      oval(DARK, [s * 0.0195, 0.043, 0.066], [0.0035, 0.0045, 0.0045]), oval(below, [s * 0.019, 0.024, 0.055], [0.012, 0.012, 0.018]),
    ]),
  ]),
  leg: mergeGeometries([limb(back, [0, 0.015, 0], [0, -0.055, -0.005], 0.0165, 0.0088), limb(legs, [0, -0.053, -0.005], [0, -0.125, 0], 0.0084, 0.0062), oval(legs, [0, -0.128, 0.006], [0.0082, 0.0058, 0.0125])]),
});

export const shapeOfPet = (kind: PetKind): Shape => SHAPES[kind]();
export const shapeOfYoung = (kind: PetKind): Shape => young(kind);

/** A ball of fluff in yellow: on legs, or with a flat bill and swimming. */
function fluff(swims: boolean): Shape {
  const [down, bill] = swims ? [0xe9cf62, 0xc98a3a] : [0xf6d655, 0xe8963a];
  const size = swims ? 0.031 : 0.029;
  const high = swims ? 0.016 : 0.045;
  return {
    body: mergeGeometries([oval(down, [0, high, 0], [size, size * 0.95, size * 1.3]), limb(down, [0, high + 0.008, -0.028], [0, high + 0.02, -0.05], 0.012, 0.002), ...[1, -1].map((s) => oval(0xdcb944, [s * size * 0.9, high + 0.002, -0.004], [0.007, 0.014, 0.022]))]),
    head: mergeGeometries([oval(down, [0, 0.014, 0.008], [0.021, 0.021, 0.022]), limb(bill, [0, 0.011, 0.026], [0, 0.008, swims ? 0.05 : 0.042], swims ? 0.008 : 0.006, swims ? 0.006 : 0.001), ...[1, -1].map((s) => oval(DARK, [s * 0.0175, 0.019, 0.018], [0.004, 0.005, 0.005]))]),
    neck: [0, high + 0.022, 0.022], hip: swims ? 0 : 0.022, legs: [[0.011, 0, 0], [-0.011, 0, Math.PI]], bow: 1.2, pace: 14, coats: [WHITE],
    leg: limb(swims ? down : 0xe0a040, [0, 0.004, 0], [0, swims ? 0 : -0.022, 0], 0.004, 0.0035),
  };
}
/** All legs, with a large head and a short trunk; without horns, beard or udder nobody would miss at this size. */
function young(kind: PetKind): Shape {
  if (kind === 'hen' || kind === 'duck') return fluff(kind === 'duck');
  const { size } = BROODS[kind]!;
  const old = SHAPES[kind]();
  if (kind === 'wolf') return { ...old, body: old.body.scale(size, size, size), head: old.head.scale(size, size, size), leg: old.leg.scale(size, size, size), neck: [0, old.neck[1] * size, old.neck[2] * size], hip: old.hip * size, legs: old.legs.map(([x, z, phase]) => [x * size, z * size, phase]) };
  const tall = 1.18;
  const lift = old.hip * size * (tall - 1);
  return {
    ...old, body: old.body.scale(size * 0.86, size * 0.92, size * 0.86).translate(0, old.hip * size * 0.08 + lift, 0), head: old.head.scale(size * 1.16, size * 1.1, size * 1.02),
    neck: [0, old.neck[1] * size + lift, old.neck[2] * size * 0.86], leg: old.leg.scale(size * 0.86, size * tall, size * 0.86), hip: old.hip * size * tall, legs: old.legs.map(([x, z, phase]) => [x * size * 0.86, z * size * 0.86, phase]), pace: old.pace * 1.3,
  };
}

interface Herd { den?: THREE.InstancedMesh; shape: Shape; body: THREE.InstancedMesh; head: THREE.InstancedMesh; leg: THREE.InstancedMesh }
interface View { pet: Pet; coat: THREE.Color; pace: number; bow: number }

/** Now and then the pack howls, one after the other; in between they smell the snow. */
export const howls = (time: number, k = 0): boolean => (time - k * 0.7) % 41 > 33 && (time - k * 0.7) % 41 < 38.5;
const wolfHead = (time: number, bow: number, k = 0) => (howls(time, k) ? -1.05 : Math.sin(time * 0.5 + k * 2) > 0.55 ? bow : 0);
/** A fox that hunts mice: it listens, leaps up and comes down with its nose first. Height, and how far it leans. */
export function pounce(stood: number, seed: number): [up: number, lean: number] {
  const t = ((stood + seed) % 7) - 5.6;
  if (stood < 1.5 || t < 0 || t > 1) return [0, t > -0.7 && t < 0 && stood > 1.5 ? -0.12 : 0];
  return [0.3 * Math.sin(t * Math.PI), -0.7 + 1.75 * t];
}

const place = new THREE.Matrix4();
const part = new THREE.Matrix4();
const pose = new THREE.Euler(0, 0, 0, 'YXZ');
const YOUNG = new THREE.Color(WHITE);
/** What is under the grass is darker than sand. */
const EARTH = new THREE.Color(0x9a7a62);
const coatSeed = ({ coat }: View) => coat.getHex();

export class PetViews {
  private readonly herds = new Map<PetKind, Herd>();
  private readonly views = new Map<number | string, View>();
  private readonly nurseries = new Map<PetKind, Herd>();
  private readonly broods = new Map<number | string, Brood>();
  private time = 0;

  constructor(scene: THREE.Scene, private readonly winter = false) {
    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    const herdOf = (shape: Shape, limit: number): Herd => {
      const mesh = (geometry: THREE.BufferGeometry, count: number) => {
        const made = new THREE.InstancedMesh(geometry, material, count);
        made.setColorAt(0, new THREE.Color(WHITE)); // must be there before the first picture
        made.castShadow = made.receiveShadow = true;
        made.frustumCulled = false;
        made.count = 0;
        scene.add(made);
        return made;
      };
      return { ...(shape.den ? { den: mesh(shape.den, limit) } : {}), shape, body: mesh(shape.body, limit), head: mesh(shape.head, limit), leg: mesh(shape.leg, limit * shape.legs.length) };
    };
    for (const kind of KINDS) {
      this.herds.set(kind, herdOf(SHAPES[kind](), PET_LIMIT));
      const brood = BROODS[kind];
      if (brood && !(winter && brood.summer)) this.nurseries.set(kind, herdOf(young(kind), Math.ceil(PET_LIMIT / 2) * brood.many));
    }
  }

  /** Those with these keys live, everybody else is gone. */
  keep(homes: Map<number | string, { kind: PetKind; x: number; z: number }>): void {
    for (const key of this.views.keys()) if (!homes.has(key)) this.views.delete(key);
    for (const [key, { kind, x, z }] of homes) {
      if (this.views.has(key)) continue;
      const seed = [...String(key)].reduce((sum, c) => sum * 31 + c.charCodeAt(0), 17);
      const { coats } = this.herds.get(kind)!.shape;
      this.views.set(key, { pet: new Pet(kind, x, z, seededRandom(seed)), coat: new THREE.Color(kind === 'hare' && this.winter ? 0xf2efe8 : coats[seed % coats.length]!), pace: 0, bow: 0 });
    }
    const mothers = new Set(mothersOf(homes, this.winter));
    for (const key of this.broods.keys()) if (!mothers.has(key)) this.broods.delete(key);
    for (const key of mothers) {
      if (this.broods.has(key)) continue;
      const { pet, coat } = this.views.get(key)!;
      this.broods.set(key, new Brood(pet.kind, pet));
      // it is the brown duck, not the drake, that leads them
      if (pet.kind === 'duck') coat.set(SHAPES.duck().coats[1]!);
    }
  }

  /** Key of the animal that the ray passes nearest. */
  pick(ray: THREE.Ray): number | string | null {
    const at = new THREE.Vector3();
    let best: number | string | null = null;
    let nearest = 0.22;
    for (const [key, { pet }] of this.views) {
      const away = ray.distanceToPoint(at.set(pet.x, groundHeight(pet.x, pet.z) + 0.15 + pet.height, pet.z));
      if (away < nearest) [best, nearest] = [key, away];
    }
    return best;
  }

  /** Something blew up there; they run, whether anybody sees it or not. */
  /** Where all of a kind are now, by their keys. */
  where(kind: PetKind): { key: number | string; x: number; z: number }[] {
    return [...this.views].filter(([, { pet }]) => pet.kind === kind).map(([key, { pet }]) => ({ key, x: pet.x, z: pet.z }));
  }

  startle(blast: Point): void {
    for (const { pet } of this.views.values()) pet.startle(blast);
  }

  /** Does the pack lift its heads just now? */
  get howling(): boolean {
    return howls(this.time);
  }

  /** Where all these animals are, for their voices. */
  *whereabouts(): Generator<{ kind: PetKind; x: number; z: number }> {
    for (const { pet } of this.views.values()) yield { kind: pet.kind, x: pet.x, z: pet.z };
  }

  update(dt: number, open: (x: number, z: number, swims?: boolean) => boolean, people: Point[], sees: (x: number, z: number) => boolean, trees?: Trees, troughs?: Trough[]): void {
    this.time += dt;
    const hunters = [...this.views.values()].map(({ pet }) => pet).filter((pet) => HUNTERS.includes(pet.kind));
    const counts = new Map<PetKind, number>();
    for (const view of this.views.values()) {
      const { pet, coat } = view;
      const near = (p: Point) => Math.abs(p.x - pet.x) < 5 && Math.abs(p.z - pet.z) < 5;
      const feared = PETS[pet.kind].shy && !HUNTERS.includes(pet.kind) ? hunters : [];
      pet.live(dt, SWIMMERS.includes(pet.kind) ? (x, z) => open(x, z, true) : pet.kind === 'frog' ? (x, z) => open(x, z) || open(x, z, true) : open, [...people, ...feared].filter(near), trees, troughs, (x, z) => open(x, z, true));
      const i = counts.get(pet.kind) ?? 0;
      if (i >= PET_LIMIT || !sees(pet.x, pet.z)) continue;
      counts.set(pet.kind, i + 1);
      this.draw(view, i, dt);
      const herd = this.herds.get(pet.kind)!;
      herd.body.setColorAt(i, coat);
      herd.head.setColorAt(i, coat);
      herd.shape.legs.forEach((_, k) => herd.leg.setColorAt(i * herd.shape.legs.length + k, coat));
    }
    this.drawDens(sees);
    const small = this.drawYoung(dt, sees);
    for (const [counted, herds] of [[counts, this.herds], [small, this.nurseries]] as const) for (const [kind, { shape, body, head, leg }] of herds) {
      const count = counted.get(kind) ?? 0;
      body.count = head.count = count;
      leg.count = count * shape.legs.length;
      for (const mesh of [body, head, leg]) {
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor!.needsUpdate = true;
      }
    }
  }

  /** Chicks, ducklings, lambs, kids and calves; says how many of each. */
  private drawYoung(dt: number, sees: (x: number, z: number) => boolean): Map<PetKind, number> {
    const counts = new Map<PetKind, number>();
    for (const [key, brood] of this.broods) {
      const { pet, coat } = this.views.get(key)!;
      brood.update(pet, dt);
      const herd = this.nurseries.get(pet.kind)!;
      brood.all.forEach((one, k) => {
        const i = counts.get(pet.kind) ?? 0;
        if (i >= herd.body.instanceMatrix.count || !sees(one.x, one.z)) return;
        counts.set(pet.kind, i + 1);
        this.drawOne(herd, i, one, k, pet.kind);
        const tint = herd.shape.coats.length === 1 ? YOUNG : coat;
        herd.body.setColorAt(i, tint);
        herd.head.setColorAt(i, tint);
        herd.shape.legs.forEach((_, l) => herd.leg.setColorAt(i * herd.shape.legs.length + l, tint));
      });
    }
    return counts;
  }

  private drawOne({ shape, body, head, leg }: Herd, i: number, { x, z, heading, speed, pace }: Young, k: number, kind: PetKind): void {
    const swims = SWIMMERS.includes(kind);
    const beat = this.time + k * 1.9 + shape.hip * 40;
    const [fast, bird] = [speed > 1, kind === 'hen' || swims];
    // chicks peck; lambs and kids jump for joy now and then
    const bow = speed || swims ? 0 : kind === 'wolf' ? wolfHead(this.time, shape.bow, k) : bird ? (Math.sin(beat * 8) > 0.1 ? shape.bow : 0) : Math.sin(beat * 0.6) > 0.2 ? shape.bow * 0.9 : 0;
    const joy = !bird && !['cow', 'wolf', 'elephant'].includes(kind) && !speed ? Math.max(0, Math.sin(beat * 0.45) - 0.93) * 14 * Math.abs(Math.sin(beat * 7)) : 0;
    const y = swims ? WATER_LEVEL + 0.005 * Math.sin(beat * 3) : groundHeight(x, z) + (fast ? 0.05 * Math.abs(Math.sin(pace / 2)) : 0) + 0.13 * joy;
    place.makeRotationFromEuler(pose.set(0.25 * joy, heading, 0)).setPosition(x, y, z);
    body.setMatrixAt(i, place);
    head.setMatrixAt(i, part.makeRotationX(joy ? 0 : bow).setPosition(...shape.neck).premultiply(place));
    const swing = speed > 0.05 ? (fast ? 0.8 : 0.45) : 0.5 * joy;
    shape.legs.forEach(([lx, lz, phase], l) => leg.setMatrixAt(i * shape.legs.length + l, part.makeRotationX(Math.sin(pace + phase) * swing).setPosition(lx, shape.hip, lz).premultiply(place)));
  }

  /** The holes stay where they are, also when nobody looks out. */
  private drawDens(sees: (x: number, z: number) => boolean): void {
    const counts = new Map<PetKind, number>();
    for (const { pet: { kind, home: hole, leaf } } of this.views.values()) {
      const home = kind === 'frog' ? leaf : hole;
      const { den } = this.herds.get(kind)!;
      const i = counts.get(kind) ?? 0;
      const wet = kind === 'frog' && bedHeight(home.x, home.z) < WATER_LEVEL;
      if (!den || (kind === 'frog' && !wet) || i >= PET_LIMIT || !sees(home.x, home.z)) continue;
      den.setMatrixAt(i, place.makeRotationY(home.x * 7).setPosition(home.x, wet ? WATER_LEVEL : groundHeight(home.x, home.z), home.z));
      den.setColorAt(i, isDry || wet ? YOUNG : EARTH);
      counts.set(kind, i + 1);
    }
    for (const [kind, { den }] of this.herds) if (den) {
      den.count = counts.get(kind) ?? 0;
      den.instanceMatrix.needsUpdate = den.instanceColor!.needsUpdate = true;
    }
  }

  /** On guard it stands straight and turns its head; otherwise it scratches for beetles. Into the hole it goes head first, and comes out looking around. */
  private drawMeerkat(view: View, i: number, dt: number): void {
    const { pet } = view;
    const { shape, body, head, leg } = this.herds.get('meerkat')!;
    const beat = this.time + pet.home.x * 9 + pet.home.z * 5;
    view.pace = pet.goal ? view.pace + dt * shape.pace * (pet.running ? 2 : 1) : 0;
    const digs = !pet.goal && !pet.depth && pet.stood > 1 && Math.sin(beat * 0.37) > 0.45;
    // here `bow` says how upright it is
    view.bow += (Number(!pet.goal && !digs) - view.bow) * Math.min(1, dt * 7);
    const dives = pet.depth > 0 && pet.sinks;
    const look = pet.goal || digs ? 0 : lookAround(beat);
    const at: P = [pet.x, groundHeight(pet.x, pet.z) - 0.25 * pet.depth, pet.z];
    const pose = sentry(shape, dives ? -0.8 : pet.depth ? 1 : view.bow, look, digs ? shape.bow : 0);
    place.makeRotationY(pet.heading).setPosition(...at);
    body.setMatrixAt(i, pose.body.premultiply(place));
    head.setMatrixAt(i, pose.head.premultiply(place));
    pose.legs.forEach((one, k) => {
      const swing = pet.goal ? Math.sin(view.pace + shape.legs[k]![2]) * (pet.running ? 0.85 : 0.5) : digs && k < 2 ? 0.5 * Math.sin(beat * 19 + k * Math.PI) : 0;
      leg.setMatrixAt(i * shape.legs.length + k, one.multiply(part.makeRotationX(swing)).premultiply(place));
    });
  }

  /** On the trunk: nose up while it climbs or sits, nose down on the way back. */
  private drawClimber(view: View, i: number): void {
    const { pet } = view;
    const { shape, body, head, leg } = this.herds.get(pet.kind)!;
    const down = pet.descends;
    const moves = pet.height > 0 && (down || pet.rising);
    const step = moves ? Math.sin(this.time * 28) : 0;
    place.makeRotationFromEuler(pose.set(down ? Math.PI / 2 : -Math.PI / 2, pet.heading + (down ? Math.PI : 0), 0)).setPosition(pet.x, groundHeight(pet.x, pet.z) + 0.05 + pet.height + 0.006 * step, pet.z);
    body.setMatrixAt(i, place);
    head.setMatrixAt(i, part.makeRotationX(moves ? 0.1 : -0.35 + 0.25 * Math.sin(this.time * 1.3 + pet.x)).setPosition(...shape.neck).premultiply(place));
    shape.legs.forEach(([x, z, phase], k) => leg.setMatrixAt(i * shape.legs.length + k, part.makeRotationX(-0.4 + 0.6 * step * (phase ? -1 : 1)).setPosition(x, shape.hip, z).premultiply(place)));
  }

  private draw(view: View, i: number, dt: number): void {
    const { pet } = view;
    const { shape, body, head, leg } = this.herds.get(pet.kind)!;
    const { legs, hip, neck } = shape;
    if (pet.kind === 'meerkat') return this.drawMeerkat(view, i, dt);
    if (pet.height > 0 || (pet.climbing && !pet.goal && !pet.nearsTrunk)) return this.drawClimber(view, i);
    const goal = pet.goal ?? pet.nearsTrunk;
    view.pace = goal ? view.pace + dt * shape.pace * (pet.running ? 2 : 1) : 0;
    const beat = this.time + pet.x * 3;
    const isHen = pet.kind === 'hen';
    // cows, sheep, goats and hares graze, hens peck, dogs and cats sit down
    const floats = SWIMMERS.includes(pet.kind);
    // a duck looks for food below the water, head down and tail up; a stork strikes now and then
    const eats = !goal && (pet.drinking ? pet.stood > 0.4 : floats ? Math.sin(beat * 0.9) > 0.55 : pet.kind === 'stork' ? pet.stood > 1 && Math.sin(beat * 1.1) > 0.4 : isHen ? Math.sin(beat * 7) > 0.2 : ['cow', 'sheep', 'hare', 'goat', 'zebra', 'elephant', 'donkey'].includes(pet.kind) && pet.stood > 1 && Math.sin(beat * 0.5) > -0.5);
    const wet = pet.kind === 'frog' && bedHeight(pet.x, pet.z) < WATER_LEVEL;
    const [jump, lean] = pet.kind === 'fox' && !goal ? pounce(pet.stood, 2 + (coatSeed(view) % 3)) : [0, 0];
    const wanted = pet.kind === 'wolf' && !goal ? wolfHead(this.time, shape.bow) : pet.kind === 'squirrel' && !goal ? (Math.sin(beat * 2.3) > 0 ? shape.bow : 0) : eats ? shape.bow : 0;
    view.bow += (wanted - view.bow) * Math.min(1, dt * (isHen ? 14 : floats ? 5 : 3));
    const sits = !goal && ['dog', 'cat'].includes(pet.kind) && pet.stood > 1.5 ? Math.min(1, (pet.stood - 1.5) * 3) : 0;
    const watches = !goal && (pet.kind === 'fennec' || pet.kind === 'lynx');
    const rests = watches && !pet.depth && pet.stood > 1.5 ? Math.min(1, (pet.stood - 1.5) * 2) : 0;
    // a squirrel sits up to gnaw
    const upright = pet.kind === 'squirrel' && !goal && pet.stood > 0.6 && Math.sin(beat * 0.7) > -0.2 ? 0.75 : 0;
    const tilt = floats ? view.bow : lean - 0.55 * sits - upright;
    // a hare leaps instead of walking: up, stretched, and down on its front feet; so does a squirrel, lower
    const leaps = pet.kind === 'frog' ? (goal && !wet ? 1.1 : 0) : pet.kind === 'squirrel' && goal ? 0.6 : pet.kind === 'hare' && goal ? (pet.running ? 1 : 0.5) : 0;
    // turned around the front feet, so that only the back goes down
    const front = legs[0]![1];
    const y = jump + (floats ? WATER_LEVEL + 0.006 * Math.sin(this.time * 2 + pet.x * 5) : wet ? WATER_LEVEL + (pet.onLeaf ? 0.003 : -0.021) + (pet.onLeaf ? 0 : 0.003) * Math.sin(beat * 2) : groundHeight(pet.x, pet.z)) - 0.25 * pet.depth + (leaps ? 0.07 * leaps * Math.abs(Math.sin(view.pace / 2)) : pet.running ? 0.02 * Math.abs(Math.sin(view.pace / 2)) : 0);
    place.makeRotationFromEuler(pose.set(tilt - 0.32 * leaps * Math.sin(view.pace), pet.heading, 0)).setPosition(pet.x, y, pet.z);
    if (upright) place.multiply(part.makeTranslation(0, 0.012, 0.02));
    if (sits) place.multiply(part.makeTranslation(0, -front * 0.55 * sits - hip * 0.12 * sits, 0));
    if (watches) {
      const sitting = seat(shape, rests);
      body.setMatrixAt(i, part.copy(sitting.body).premultiply(place));
      // the head stays level and turns
      head.setMatrixAt(i, sitting.body.multiply(part.makeTranslation(...neck)).multiply(part.makeRotationX(seated(shape) * rests * 0.94)).multiply(part.makeRotationY(lookAround(beat) * 0.8)).premultiply(place));
      sitting.legs.forEach((one, k) => leg.setMatrixAt(i * legs.length + k, one.premultiply(place)));
      return;
    }
    body.setMatrixAt(i, place);
    head.setMatrixAt(i, part.makeRotationX(floats ? 0 : view.bow - tilt * 0.9).setPosition(...neck).premultiply(place));
    const swing = goal ? (leaps ? 0.9 * leaps : pet.running ? 0.75 : 0.42) : 0;
    legs.forEach(([x, z, phase], k) => {
      const folded = z < 0 ? sits * -1.1 : sits * 0.55;
      leg.setMatrixAt(i * legs.length + k, part.makeRotationX(Math.sin(view.pace + phase) * swing + folded).setPosition(x, hip, z).premultiply(place));
    });
  }
}

/** To one side for a while, then to the other, with quick turns in between. */
export const lookAround = (beat: number): number => 0.95 * Math.tanh(3 * Math.sin(beat * 0.9)) * (0.6 + 0.4 * Math.sin(beat * 0.31));

/** From all fours (0) to straight up on the hind legs (1): where body, head and legs are. */
export function sentry({ neck, legs, hip }: Pick<Shape, 'neck' | 'legs' | 'hip'>, rise: number, look = 0, bow = 0): { body: THREE.Matrix4; head: THREE.Matrix4; legs: THREE.Matrix4[] } {
  const turn = (x: number) => new THREE.Matrix4().makeRotationX(x);
  const body = turn(-STRAIGHT * rise).setPosition(...RUMP).multiply(new THREE.Matrix4().makeTranslation(-RUMP[0], -RUMP[1], -RUMP[2]));
  return {
    body, head: body.clone().multiply(turn(STRAIGHT * Math.max(0, rise) + bow).setPosition(...neck)).multiply(new THREE.Matrix4().makeRotationY(look)),
    // the front ones hang down, the hind ones stay on the ground
    legs: legs.map(([x, z], k) => (k < 2 ? body.clone().multiply(turn(1.05 * Math.max(0, rise)).setPosition(x, hip + 0.008, z)) : new THREE.Matrix4().makeTranslation(x, hip, z))),
  };
}

/** Cats of prey and desert foxes: from standing (0) to sitting (1), the front legs straight and the hind ones flat on the ground. */
export function seat({ legs, hip }: Pick<Shape, 'legs' | 'hip'>, sits: number): { body: THREE.Matrix4; legs: THREE.Matrix4[] } {
  const front = legs[0]![1];
  const turn = (x: number) => new THREE.Matrix4().makeRotationX(x);
  const body = turn(-seated({ legs, hip }) * sits).setPosition(0, hip, front).multiply(new THREE.Matrix4().makeTranslation(0, -hip, -front));
  return {
    body,
    legs: legs.map(([x, z]) => {
      if (z > 0) return new THREE.Matrix4().makeTranslation(x, hip, z);
      const at = new THREE.Vector3(x, hip, z).applyMatrix4(body);
      // the heel is hidden below the thigh, so only the foot is seen
      return turn(-1.52 * sits).scale(new THREE.Vector3(1 - 0.3 * sits, 1 - 0.42 * sits, 1 - 0.3 * sits)).setPosition(x * (1 + 0.4 * sits), at.y + (hip * 0.085 - at.y) * sits, at.z + hip * 0.1 * sits);
    }),
  };
}

/** For the dogs of the scouts, see hounds.ts. */
export const dogShape = (): Shape => SHAPES.dog();

/** One that stands still, for a picture. */
export function petFigure(kind: PetKind): THREE.Object3D {
  const { body, head, leg, legs, hip, neck, coats } = SHAPES[kind]();
  if (kind === 'meerkat') {
    const pose = sentry({ neck, legs, hip }, 1, 0.35);
    return new THREE.Mesh(mergeGeometries([body.applyMatrix4(pose.body), head.applyMatrix4(pose.head), ...pose.legs.map((one) => leg.clone().applyMatrix4(one))]), new THREE.MeshLambertMaterial({ vertexColors: true, color: coats[0]! }));
  }
  const standing = legs.map(([x, z]) => leg.clone().translate(x, hip, z));
  return new THREE.Mesh(mergeGeometries([body, head.translate(...neck), ...standing]), new THREE.MeshLambertMaterial({ vertexColors: true, color: coats[0]! }));
}
