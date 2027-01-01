import { SCALE } from './rules';

/** The stone circle of Stonehenge, smaller than the real one so that it fits beside a village, and partly fallen as it was in the Middle Ages. No graphics in here. */
export interface Stone {
  /** From the middle, in simulation steps. */
  x: number; z: number;
  /** Width, depth and height in map units. */
  w: number; d: number; h: number;
  kind: 'sarsen' | 'trilithon' | 'blue' | 'lying' | 'heel';
  /** Around the upright axis, and out of it. */
  turn: number; lean: number;
}
/** Written down and not computed, so that every browser has the same. It opens towards the usual view, where the heel stone stands. */
export const STONES: readonly Stone[] = [
  { x: 17046, z: 23461, w: 0.42, d: 0.24, h: 1.28, kind: 'sarsen', turn: 0.628, lean: 0 },
  { x: 8961, z: 27581, w: 0.42, d: 0.24, h: 1.28, kind: 'sarsen', turn: 0.314, lean: 0 },
  { x: 0, z: 29000, w: 0.42, d: 0.24, h: 1.28, kind: 'sarsen', turn: 0.0, lean: 0 },
  { x: -8961, z: 27581, w: 0.42, d: 0.24, h: 1.28, kind: 'sarsen', turn: -0.314, lean: 0 },
  { x: -17046, z: 23461, w: 0.42, d: 0.24, h: 1.28, kind: 'sarsen', turn: -0.628, lean: 0 },
  { x: -23461, z: 17046, w: 0.42, d: 0.24, h: 1.28, kind: 'sarsen', turn: -0.942, lean: 0 },
  { x: -27581, z: 8961, w: 0.42, d: 0.24, h: 1.05, kind: 'sarsen', turn: -1.257, lean: -0.016 },
  { x: -23461, z: -17046, w: 0.42, d: 0.24, h: 1.28, kind: 'sarsen', turn: -2.199, lean: 0 },
  { x: -17046, z: -23461, w: 0.42, d: 0.24, h: 1.28, kind: 'sarsen', turn: -2.513, lean: 0 },
  { x: -8961, z: -27581, w: 0.42, d: 0.24, h: 1.28, kind: 'sarsen', turn: -2.827, lean: 0 },
  { x: 8961, z: -27581, w: 0.42, d: 0.24, h: 1.05, kind: 'sarsen', turn: -3.456, lean: 0.003 },
  { x: 23461, z: -17046, w: 0.42, d: 0.24, h: 1.28, kind: 'sarsen', turn: -4.084, lean: 0 },
  { x: 27581, z: -8961, w: 0.42, d: 0.24, h: 1.28, kind: 'sarsen', turn: -4.398, lean: 0 },
  { x: 29000, z: 0, w: 0.42, d: 0.24, h: 1.28, kind: 'sarsen', turn: -4.712, lean: 0 },
  { x: 27581, z: 8961, w: 0.42, d: 0.24, h: 1.28, kind: 'sarsen', turn: -5.027, lean: 0 },
  { x: 23461, z: 17046, w: 0.42, d: 0.24, h: 1.28, kind: 'sarsen', turn: -5.341, lean: 0 },
  { x: -13152, z: -8768, w: 0.46, d: 0.3, h: 2.25, kind: 'trilithon', turn: -2.356, lean: 0 },
  { x: -8768, z: -13152, w: 0.46, d: 0.3, h: 2.25, kind: 'trilithon', turn: -2.356, lean: 0 },
  { x: -14726, z: 5744, w: 0.46, d: 0.3, h: 1.95, kind: 'trilithon', turn: -1.396, lean: 0 },
  { x: -15803, z: -361, w: 0.46, d: 0.3, h: 1.95, kind: 'trilithon', turn: -1.396, lean: 0 },
  { x: -361, z: -15803, w: 0.46, d: 0.3, h: 1.95, kind: 'trilithon', turn: -3.316, lean: 0 },
  { x: 5744, z: -14726, w: 0.46, d: 0.3, h: 1.95, kind: 'trilithon', turn: -3.316, lean: 0 },
  { x: -3741, z: 15358, w: 0.46, d: 0.3, h: 1.75, kind: 'trilithon', turn: -0.436, lean: 0 },
  { x: -9360, z: 12738, w: 0.46, d: 0.3, h: 1.75, kind: 'trilithon', turn: -0.436, lean: 0 },
  { x: 12738, z: -9360, w: 0.46, d: 0.3, h: 1.75, kind: 'trilithon', turn: -4.276, lean: 0 },
  { x: 15358, z: -3741, w: 0.46, d: 0.3, h: 1.75, kind: 'trilithon', turn: -4.276, lean: 0 },
  { x: 11250, z: 19486, w: 0.2, d: 0.14, h: 0.54, kind: 'blue', turn: 1.13, lean: 0.025 },
  { x: 0, z: 22500, w: 0.2, d: 0.14, h: 0.47, kind: 'blue', turn: 1.181, lean: 0.067 },
  { x: -11250, z: 19486, w: 0.2, d: 0.14, h: 0.51, kind: 'blue', turn: 1.882, lean: 0.099 },
  { x: -19486, z: 11250, w: 0.2, d: 0.14, h: 0.57, kind: 'blue', turn: 2.887, lean: -0.005 },
  { x: -19486, z: -11250, w: 0.2, d: 0.14, h: 0.61, kind: 'blue', turn: 3.386, lean: 0.027 },
  { x: -11250, z: -19486, w: 0.2, d: 0.14, h: 0.67, kind: 'blue', turn: 4.207, lean: 0.048 },
  { x: 0, z: -22500, w: 0.2, d: 0.14, h: 0.62, kind: 'blue', turn: 4.364, lean: 0.052 },
  { x: 11250, z: -19486, w: 0.2, d: 0.14, h: 0.6, kind: 'blue', turn: 5.077, lean: -0.094 },
  { x: 22500, z: 0, w: 0.2, d: 0.14, h: 0.67, kind: 'blue', turn: 6.261, lean: 0.044 },
  { x: 19486, z: 11250, w: 0.2, d: 0.14, h: 0.67, kind: 'blue', turn: 6.978, lean: 0.084 },
  { x: -29631, z: -4693, w: 1.1, d: 0.3, h: 0.24, kind: 'lying', turn: 0.5, lean: 0 },
  { x: 16752, z: -23057, w: 1.2, d: 0.36, h: 0.26, kind: 'lying', turn: -0.35, lean: 0 },
  { x: -5303, z: -5303, w: 0.95, d: 0.3, h: 0.16, kind: 'lying', turn: 0.785, lean: 0 },
  { x: 30406, z: 30406, w: 0.42, d: 0.38, h: 0.95, kind: 'heel', turn: 0.785, lean: 0.16 },
];
/** Which stones carry one across, by their number. */
export const LINTELS: readonly (readonly [number, number])[] = [[12, 13], [13, 14], [14, 15], [15, 0], [0, 1], [1, 2], [2, 3], [4, 5], [7, 8], [11, 12], [16, 17], [18, 19], [20, 21], [22, 23], [24, 25]];

export interface Place { x: number; z: number }
/** Nobody builds this close to the middle. */
export const HENGE = Math.round(3.3 * SCALE);
/** In a square around it, for ornaments: full size in map units. */
export const HENGE_SIZE = 6.6;
/** What stops people, engines and animals: one can walk between the stones and below those that lie across. */
export const blocksOf = (at: Place): { x: number; z: number; r: number }[] => STONES.flatMap(({ x, z, w, kind }) => {
  const r = Math.round((kind === 'blue' ? 0.12 : 0.17) * SCALE);
  if (kind !== 'lying') return [{ x: at.x + x, z: at.z + z, r }];
  // a row of small circles would need its direction: the middle is enough, the ends are flat
  return [{ x: at.x + x, z: at.z + z, r: Math.round(Math.min(0.3, w / 4) * SCALE) }];
});
export const isInHenge = (at: Place, p: Place): boolean => (p.x - at.x) ** 2 + (p.z - at.z) ** 2 <= HENGE * HENGE;
/** People get well in it, whoever they belong to: so it was told of the water that ran over these stones. Life per second, half as much as beside a church; our own. */
export const HENGE_LIFE = 5;
