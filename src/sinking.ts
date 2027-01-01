import { hullOf } from './sim/rules';

/** Water that shoots up from a ship that goes down. `size` 1 is as high as after a torpedo. */
export interface Fountain { at: number; x: number; z: number; size: number }

/**
 * First two smaller ones where the water breaks in, and when the deck goes under a high one, as all the air is pressed out of the hull.
 * `at` in seconds after the end of the ship, places in map units.
 */
export function fountainsOf(kind: string, x: number, z: number, heading: number): Fountain[] {
  const [long] = hullOf(kind);
  const [fx, fz] = [Math.sin(heading) * long, Math.cos(heading) * long];
  const size = long / 2;
  if (long < 1) return [{ at: 2.6, x, z, size: 0.45 }]; // a fishing boat holds little air
  return [
    { at: 0.5, x: x + fx * 0.55, z: z + fz * 0.55, size: size * 0.6 },
    { at: 1.7, x: x - fx * 0.5, z: z - fz * 0.5, size: size * 0.75 },
    { at: 4.6, x: x + fx * 0.15, z: z + fz * 0.15, size: size * 1.5 },
    { at: 4.9, x: x - fx * 0.3, z: z - fz * 0.3, size },
  ];
}
