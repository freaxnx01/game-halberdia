import { Opponent } from './opponent';
import { lineUpOf } from './besieger';
import { isBoat, isPeaceful, SCALE, TICKS_PER_SECOND, type Civ } from './rules';
import type { Sim, SimBuilding, SimUnit } from './sim';

/** Minutes until an army comes to the rescue of the town. */
export const RELIEF = { easy: 30, normal: 25, hard: 20 };
/** So strong as this wave of a siege is the relief, and each that follows it after so many seconds is one stronger. */
const RELIEVERS = { easy: 6, normal: 9, hard: 13 };
const NEXT_RELIEF = 150;
/** So many soldiers it can feed behind its walls. */
const GARRISON = { easy: 14, normal: 28, hard: 40 };

/** So many times stronger they have to be to go out. */
const SALLY = 2;

/** Where soldiers have come in, in steps. */
export interface ReliefNews { x: number; z: number; count: number; first: boolean }

/** A town behind walls: lives on as every village does, but never marches out against the enemy's camp. */
export class Defender extends Opponent {
  /** How often help has come. */
  private relieved = 0;
  private news: ReliefNews[] = [];

  constructor(owner: Civ, level: keyof typeof RELIEF, can: (kindOrBuilding: string) => boolean = () => true, since = 0) {
    // the town falls with its centre, so there is no second one
    super(owner, level, (what) => what !== 'town_center' && what !== 'dock' && can(what), since);
    this.schedule = false;
    this.watches = 4;
    this.most = GARRISON[level];
  }

  /** As long as the wall holds, nobody runs out to those in front of it, unless it is easy. */
  protected override intruders(enemies: SimUnit[], buildings: SimBuilding[], sim: Sim): SimUnit[] {
    const home = buildings.find((b) => b.type === 'town_center');
    const around = super.intruders(enemies, buildings, sim);
    // a few who are left over, or engines without an escort, are worth a sally
    const ready = [...sim.units.values()].filter((u) => u.owner === this.owner && !isPeaceful(u.kind) && !isBoat(u.kind) && !u.post).length;
    if (ready >= SALLY * around.length + 2) return around;
    return around.filter((u) => !home || sim.reaches(u, home));
  }

  override think(sim: Sim): void {
    if (this.left(sim.time) === 0 && !sim.isBeaten(this.owner)) this.relieve(sim);
    super.think(sim);
  }

  /** Seconds until the relief comes, or the next part of it. */
  left(time: number): number {
    return Math.max(0, RELIEF[this.level] * 60 + this.relieved * NEXT_RELIEF - Math.floor(time / TICKS_PER_SECOND));
  }

  get isRelieved(): boolean {
    return this.relieved > 0;
  }

  takeNews(): ReliefNews[] {
    return this.news.splice(0);
  }

  /** An army marches in from the edge of the map, between the town and the camp, and goes for the camp. */
  private relieve(sim: Sim): void {
    const kinds = lineUpOf(sim, this.owner, this.level, RELIEVERS[this.level] + this.relieved, this.can).filter((kind) => kind !== 'siege_tower');
    const first = !this.relieved++;
    const goal = [...sim.buildings.values()].find((b) => sim.hostile(b.owner, this.owner));
    if (!goal) return;
    // north and south in turn
    const sides = this.relieved % 2 ? [-1, 1] : [1, -1];
    const army: SimUnit[] = [];
    // a river may run through the middle
    for (const [side, across] of [0, 8, -8, 14, -14].flatMap((c) => sides.map((s) => [s, c] as const))) {
      for (let place = 0; place < 9 * 60 && army.length < kinds.length; place++) {
        const [x, z] = [(across + (place % 9) - 4) * SCALE, side * (sim.edge - (2 + Math.floor(place / 9)) * SCALE)];
        if (side * z < 4 * SCALE) break;
        const kind = kinds[army.length]!;
        if (sim.carries(kind, x, z) && sim.isMeadow(x / SCALE, z / SCALE) && sim.leadsFrom(this.owner, kind, x, z, goal)) army.push(sim.addUnit(this.owner, kind, x, z));
      }
      if (army.length) break;
    }
    if (!army.length) return;
    this.charge(army.map((u) => u.id));
    const middle = army[army.length >> 1]!;
    this.news.push({ x: middle.x, z: middle.z, count: army.length, first });
  }

  override save() {
    return { ...super.save(), relieved: this.relieved };
  }

  static bring(owner: Civ, saved: Parameters<typeof Opponent.restore>[1] & { relieved?: number }, can?: (kindOrBuilding: string) => boolean): Defender {
    const { level, relieved = 0, ...rest } = saved;
    const defender = new Defender(owner, level, can);
    defender.adopt(rest);
    defender.relieved = relieved;
    return defender;
  }
}
