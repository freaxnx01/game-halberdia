import type { Civ, Resource } from './rules';

export interface Tally { trained: number; lost: number; beaten: number; razed: number; gathered: Partial<Record<Resource, number>>;
  /** How often something was done: `beat:cavalry`, `lost:wagon`, `razed:wall`, `down:house` (lost to an enemy), `sacrifice`, `pact`, `ring` … */
  deeds?: Record<string, number>;
}
/** How a side stood at one moment: worth of its fighters, number of citizens and of buildings. */
export type Standing = [fighters: number, citizens: number, buildings: number];
export interface Sample { time: number; sides: Partial<Record<Civ, Standing>> }

/** Ticks between two samples; when there are too many every second one goes and the time doubles. */
export const SAMPLE_TICKS = 100;
const MOST = 240;

/** What is told when the game is over. It never changes the game. */
export class Chronicle {
  tallies: Partial<Record<Civ, Tally>> = {};
  samples: Sample[] = [];
  every = SAMPLE_TICKS;

  of(civ: Civ): Tally {
    return (this.tallies[civ] ??= { trained: 0, lost: 0, beaten: 0, razed: 0, gathered: {} });
  }

  gather(civ: Civ, resource: Resource, amount: number): void {
    const { gathered } = this.of(civ);
    gathered[resource] = (gathered[resource] ?? 0) + amount;
  }

  did(civ: Civ, what: string): void {
    const deeds = (this.of(civ).deeds ??= {});
    deeds[what] = (deeds[what] ?? 0) + 1;
  }

  fall(civ: Civ, by: Civ | undefined, kind: string): void {
    this.of(civ).lost++;
    this.did(civ, `lost:${kind}`);
    if (!by || by === civ) return;
    this.of(by).beaten++;
    this.did(by, `beat:${kind}`);
  }

  raze(civ: Civ, by: Civ | undefined, type: string): void {
    this.did(civ, `down:${type}`);
    if (!by || by === civ) return;
    this.of(by).razed++;
    this.did(by, `razed:${type}`);
  }

  sample(time: number, sides: Sample['sides']): void {
    this.samples.push({ time, sides });
    if (this.samples.length <= MOST) return;
    this.samples = this.samples.filter((_, i) => i % 2 === 0);
    this.every *= 2;
  }

  save() { return { tallies: this.tallies, samples: this.samples, every: this.every }; }
}
