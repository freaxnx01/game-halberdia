import type { Point } from './movement';
import type { Unit } from './unitBatch';

/** Map units in a second. */
const PACE = 1.9;
/** It looks around for a moment before it runs. */
const WAITS = 0.35;

interface Stray { horse: Unit; way: Point[]; age: number }

/**
 * Horses whose riders have fallen, when the animals are protected: they gallop home to the stable. They are only seen, the
 * simulation knows nothing of them.
 */
export class Strays {
  private readonly strays: Stray[] = [];
  private nextId = -1_000_000;

  /** `way` ends where the horse is safe. */
  flee(rider: Unit, way: Point[], herd: Unit[]): void {
    const { x, y, z, civ, kind, heading, size } = rider;
    const horse: Unit = { id: this.nextId--, x, y, z, civ, kind, heading, action: 'walk', time: 0, selected: false, struck: 0, beat: 0, gallops: true, only: 'horse', ...(size ? { size } : {}) };
    herd.push(horse);
    this.strays.push({ horse, way: way.filter((p) => Math.hypot(p.x - x, p.z - z) > 0.3), age: 0 });
  }

  update(dt: number, height: (x: number, z: number) => number, herdOf: (horse: Unit) => Unit[]): void {
    for (let i = this.strays.length - 1; i >= 0; i--) {
      const stray = this.strays[i]!;
      const { horse, way } = stray;
      stray.age += dt;
      let left = PACE * dt * Math.min(1, Math.max(0, stray.age - WAITS) * 2);
      while (left > 0 && way.length) {
        const [dx, dz] = [way[0]!.x - horse.x, way[0]!.z - horse.z];
        const away = Math.hypot(dx, dz);
        const step = Math.min(left, away);
        if (away > 0.001) {
          horse.x += (dx / away) * step;
          horse.z += (dz / away) * step;
          const turn = Math.atan2(dx, dz) - horse.heading;
          horse.heading += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 7);
        }
        left -= step;
        if (step >= away) way.shift();
      }
      horse.y = height(horse.x, horse.z);
      if (way.length) continue;
      const herd = herdOf(horse);
      herd.splice(herd.indexOf(horse), 1);
      this.strays.splice(i, 1);
    }
  }
}
