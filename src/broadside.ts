/** The guns of one side of a ship, along the hull in map units: they fire one after the other, as they come to bear. */
export const PORTS = [-0.62, -0.25, 0.12, 0.49];
/** Between two of them, in ticks of the simulation. */
const RIPPLE = 0.9;

/** How far the ball of a gun has come, from 0 to 1, or null while it has not fired. The last one lands when the shot ends. */
export function ballOf(gun: number, time: number, { start, end }: { start: number; end: number }): number | null {
  const wait = Math.min(RIPPLE, (end - start) / 2 / (PORTS.length - 1));
  const part = (time - start - gun * wait) / Math.max(1, end - start - (PORTS.length - 1) * wait);
  return part < 0 ? null : Math.min(1, part);
}
/** Where the ball of a gun strikes, beside the middle of the target along the hull that fired: they lie closer than the guns. */
export const spreadOf = (gun: number): number => PORTS[gun]! * 0.7;
