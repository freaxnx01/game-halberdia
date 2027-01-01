import type { Point } from './movement';

export const YAW_STEP = Math.PI / 4;

/** Ground direction for a screen direction (right, up), seen at camera rotation `yaw`. */
export function groundPan(yaw: number, right: number, up: number): Point {
  return {
    x: right * Math.cos(yaw) - up * Math.sin(yaw),
    z: -right * Math.sin(yaw) - up * Math.cos(yaw),
  };
}

/** Ground the view moves over when a finger pushes the picture by (dx, dy) pixels; `perPixel` in map units, `pitch` as sine. */
export function pushedPan(yaw: number, dx: number, dy: number, perPixel: number, pitch: number): Point {
  return groundPan(yaw, -dx * perPixel, (dy * perPixel) / pitch);
}

export function snapYaw(yaw: number): number {
  return Math.round(yaw / YAW_STEP) * YAW_STEP;
}

const EDGE = 36; // pixels at the screen border that scroll the map

/** Where the map should go when the pointer rests at (x, y). */
export function edgeScroll(x: number, y: number, width: number, height: number): { right: number; up: number } {
  return { right: x < EDGE ? -1 : x > width - EDGE ? 1 : 0, up: y < EDGE ? 1 : y > height - EDGE ? -1 : 0 };
}

/** Which way the map goes when the pointer has left the window here; it may have jumped over the border. */
export function leftThrough(x: number, y: number, width: number, height: number): { right: number; up: number } {
  const ways = [[x, -1, 0], [width - x, 1, 0], [y, 0, 1], [height - y, 0, -1]] as const;
  const [, right, up] = ways.reduce((best, way) => (way[0] < best[0] ? way : best));
  return { right, up };
}
