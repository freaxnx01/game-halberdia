/** As they lie on the keyboard. */
const KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];

/** Units saved under the number keys 0 to 9. */
export class Groups {
  private readonly saved = new Map<number, number[]>();
  private last = { key: -1, time: -Infinity };

  save(key: number, units: number[]): void {
    this.saved.set(key, [...units]);
  }

  add(key: number, units: number[]): void {
    this.saved.set(key, [...new Set([...(this.saved.get(key) ?? []), ...units])]);
  }

  get(key: number, lives: (id: number) => boolean): number[] {
    return (this.saved.get(key) ?? []).filter(lives);
  }

  remove(key: number): void {
    this.saved.delete(key);
  }

  /** Those with somebody alive, in the order of the keys. */
  living(lives: (id: number) => boolean): { key: number; units: number[] }[] {
    return KEYS.map((key) => ({ key, units: this.get(key, lives) })).filter(({ units }) => units.length > 0);
  }

  /** The first number that is not in use, if these are not a group already. */
  freeFor(units: number[], lives: (id: number) => boolean): number | null {
    const living = this.living(lives);
    if (units.length < 2 || living.some((g) => g.units.length === units.length && g.units.every((id) => units.includes(id)))) return null;
    return KEYS.find((key) => living.every((g) => g.key !== key)) ?? null;
  }

  entries(): [number, number[]][] {
    return [...this.saved];
  }

  /** True when the same number was pressed twice quickly (milliseconds). */
  pressed(key: number, time: number): boolean {
    const twice = key === this.last.key && time - this.last.time < 400;
    this.last = { key, time: twice ? -Infinity : time };
    return twice;
  }
}

/** The idle unit after `last`, by number, starting again at the end. */
export function nextIdle(idle: number[], last: number | null): number | undefined {
  return idle.find((id) => last !== null && id > last) ?? idle[0];
}

/** Game speeds for plus and minus. */
export const SPEEDS = [0.25, 0.5, 1, 2, 4, 8];

export function changeSpeed(speed: number, by: 1 | -1): number {
  return SPEEDS[Math.max(0, Math.min(SPEEDS.length - 1, SPEEDS.indexOf(speed) + by))]!;
}
