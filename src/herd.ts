import type { PetKind } from './petLife';

/** Stags, hinds and their fawns. Only for the eye: the simulation knows nothing but deer, and nobody can hunt a fawn. */
export interface Deer { id: number; x: number; z: number; heading: number; alive: boolean }
/** A young animal that runs after somebody. */
export interface Young { x: number; z: number; heading: number; /** Map units per second. */ speed: number; pace: number }
export interface Fawn extends Young { mother: number; /** Seconds since it ran off alone. */ lost: number }

export type Role = 'stag' | 'mother' | 'hind';
/** Deer of one herd have numbers in a row. */
export const roleOf = (id: number): Role => (['stag', 'mother', 'hind'] as const)[id % 3]!;

const [REACH, FASTEST, FLIGHT] = [9, 3.2, 4];

export class Fawns {
  readonly all: Fawn[] = [];
  /** Hinds whose fawn has been on the map. */
  private readonly born = new Set<number>();

  update(herd: readonly Deer[], dt: number): void {
    const living = new Map(herd.filter((d) => d.alive).map((d) => [d.id, d]));
    for (const d of living.values()) {
      if (roleOf(d.id) !== 'mother' || this.born.has(d.id)) continue;
      this.born.add(d.id);
      this.all.push({ mother: d.id, ...beside(d), heading: d.heading, speed: 0, pace: 0, lost: 0 });
    }
    for (const fawn of [...this.all]) {
      let mother = living.get(fawn.mother);
      if (!mother && !fawn.lost) {
        const far = (d: Deer) => Math.hypot(d.x - fawn.x, d.z - fawn.z);
        mother = [...living.values()].filter((d) => far(d) < REACH).sort((a, b) => far(a) - far(b) || a.id - b.id)[0];
        if (mother) fawn.mother = mother.id;
      }
      if (mother) follow(fawn, beside(mother), mother.heading + 0.5, dt);
      else {
        fawn.lost += dt;
        fawn.speed = FASTEST;
        if (fawn.lost > FLIGHT) this.all.splice(this.all.indexOf(fawn), 1);
      }
      step(fawn, dt);
    }
  }
}

/** Its place: at her side, a little behind. */
const beside = ({ x, z, heading }: { x: number; z: number; heading: number }, out = 0.24) => ({ x: x - Math.sin(heading) * 0.12 + Math.cos(heading) * out, z: z - Math.cos(heading) * 0.12 - Math.sin(heading) * out });

function step(young: Young, dt: number): void {
  young.x += Math.sin(young.heading) * young.speed * dt;
  young.z += Math.cos(young.heading) * young.speed * dt;
  young.pace = young.speed > 0.05 ? young.pace + dt * (6 + young.speed * 6) : 0;
}

/** `rest`: where it looks when it has arrived; `slack`: how far it lets the goal go before it comes along. */
function follow(young: Young, goal: { x: number; z: number }, rest: number, dt: number, slack = 0.22, fastest = FASTEST): void {
  const [dx, dz] = [goal.x - young.x, goal.z - young.z];
  const far = Math.hypot(dx, dz);
  const wanted = far < (young.speed ? slack / 4 : slack) ? 0 : Math.min(fastest, 0.12 + slack + far * 2.2);
  young.speed = wanted ? Math.min(wanted, far / Math.max(dt, 1e-6)) : 0;
  const to = young.speed ? Math.atan2(dx, dz) : rest;
  const turn = Math.atan2(Math.sin(to - young.heading), Math.cos(to - young.heading));
  young.heading += young.speed ? turn : turn * Math.min(1, dt * 1.5);
}

/** Young ones in the village: how many, how large next to their mother, and whether they swim or trip behind her in a row. */
export const BROODS: Partial<Record<PetKind, { many: number; size: number; row?: number; summer?: true }>> = {
  hen: { many: 5, size: 0.42, summer: true }, duck: { many: 5, size: 0.45, row: 0.13, summer: true }, sheep: { many: 1, size: 0.6 }, goat: { many: 1, size: 0.58 }, cow: { many: 1, size: 0.55 },
  elephant: { many: 1, size: 0.5 }, donkey: { many: 1, size: 0.6 },
  // no young ones: the rest of the pack, one in the tracks of the other
  wolf: { many: 3, size: 0.94, row: 0.62 },
};

/** Every second animal of a kind has young ones. */
export function mothersOf<K>(animals: Map<K, { kind: PetKind }>, winter: boolean): K[] {
  const seen = new Map<PetKind, number>();
  return [...animals].filter(([, { kind }]) => {
    const n = seen.get(kind) ?? 0;
    seen.set(kind, n + 1);
    return n % 2 === 0 && BROODS[kind] !== undefined && !(winter && BROODS[kind].summer);
  }).map(([key]) => key);
}

/** After so many seconds without moving the duck rests, and the row behind her breaks up. */
const RESTS = 1.2;
export class Brood {
  readonly all: Young[] = [];
  private time = 0;
  /** Where the mother was, and for how many seconds she has been resting. */
  private last: { x: number; z: number } | null = null;
  private calm = 0;

  constructor(private readonly kind: PetKind, mother: { x: number; z: number; heading: number }) {
    for (let i = 0; i < BROODS[kind]!.many; i++) this.all.push({ ...this.goal(mother, i), heading: mother.heading + i, speed: 0, pace: 0 });
  }

  update(mother: { x: number; z: number; heading: number }, dt: number): void {
    this.time += dt;
    const moves = this.last !== null && Math.hypot(mother.x - this.last.x, mother.z - this.last.z) > 0.03 * dt;
    this.calm = moves ? 0 : this.calm + dt;
    this.last = { x: mother.x, z: mother.z };
    const { row } = BROODS[this.kind]!;
    this.all.forEach((young, i) => {
      const slack = this.kind === 'duck' && this.calm > RESTS ? 0.09 : row ? 0.03 : this.kind === 'hen' ? 0.06 : 0.22;
      follow(young, this.goal(mother, i), row ? mother.heading : mother.heading + 0.5 + i * 1.7, dt, slack, this.kind === 'hen' || row ? 1.6 : FASTEST);
      step(young, dt);
    });
  }

  private goal(mother: { x: number; z: number; heading: number }, i: number): { x: number; z: number } {
    const { many, row } = BROODS[this.kind]!;
    if (this.kind === 'duck' && this.calm > RESTS) {
      // no row any more: each paddles about on its own near her, and none sits on top of her
      const slow = Math.floor(this.time / 3.7 + i * 0.41);
      const turn = i * 1.26 + 0.9 * Math.sin(slow * 2.4 + i);
      const out = 0.2 + 0.05 * ((i * 3 + slow * 2) % 4);
      return { x: mother.x + Math.sin(turn) * out, z: mother.z + Math.cos(turn) * out };
    }
    if (row) {
      // behind the one ahead
      const ahead = i ? this.all[i - 1]! : mother;
      const [dx, dz] = this.all[i] ? [this.all[i].x - ahead.x, this.all[i].z - ahead.z] : [-Math.sin(mother.heading), -Math.cos(mother.heading)];
      const far = Math.hypot(dx, dz) || 1;
      let gap = i ? row : row * 1.4;
      let aside = 0;
      if (this.kind === 'duck') {
        // one dawdles, one hurries, and each looks a little to its own side
        gap *= 1.08 + 0.3 * Math.sin(this.time * (0.5 + i * 0.07) + i * 2.4);
        aside = 0.04 * Math.sin(this.time * (0.8 + i * 0.13) + i * 2.6);
      }
      return { x: ahead.x + (dx / far) * gap + Math.cos(mother.heading) * aside, z: ahead.z + (dz / far) * gap - Math.sin(mother.heading) * aside };
    }
    if (many === 1) return beside(mother, this.kind === 'elephant' ? 0.75 : this.kind === 'cow' ? 0.36 : 0.24);
    // each finds another place to peck every few seconds
    const turn = Math.floor(this.time / 2.3 + i * 0.37) * 2.4 + i * 1.26;
    const out = 0.13 + 0.09 * ((i * 7 + Math.floor(this.time / 2.3 + i * 0.37) * 3) % 5) / 4;
    return { x: mother.x + Math.sin(turn) * out, z: mother.z + Math.cos(turn) * out };
  }
}
