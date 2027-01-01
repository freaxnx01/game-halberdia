import type { Point } from './movement';
import { BUILDINGS, FORTIFICATIONS, SCALE, TICKS_PER_SECOND, isWorker, type Civ } from './sim/rules';
import type { Sim, SimBuilding, SimUnit } from './sim/sim';

/** What somebody is up to who got no orders. `home`: where the player left him, he does not go far from there. */
interface Day { home: Point; until: number; doing: 'rest' | 'stroll' | 'build' | 'farm'; field?: number }

/** Seconds, at least and at most. */
const REST = [2, 11] as const;
const FARMING = [35, 90] as const;
/** How far he walks from home, and how far he goes to help building or for a field, in map units. */
const ROAM = 6;
const HELP = 14;
/** How often he prefers a field to a walk. */
const DILIGENT = 0.45;

/**
 * Creative mode: citizens without orders finish what is being built, till the fields, visit each other and walk about.
 * They only give orders like the player does, and leave the trees and the animals alone, as somebody has painted them.
 */
export class Villagers {
  private readonly days = new Map<number, Day>();

  constructor(private readonly owner: Civ, private readonly random: () => number) {}

  /** Call before every tick. `busy`: whom the player has in hand. */
  live(sim: Sim, busy: ReadonlySet<number>): void {
    if (sim.time % 5) return;
    for (const id of this.days.keys()) if (!sim.units.has(id)) this.days.delete(id);
    const people = [...sim.units.values()].filter((u) => u.owner === this.owner && u.kind === 'citizen' && isWorker(u.kind));
    for (const unit of people) {
      const day = this.days.get(unit.id);
      if (!day || busy.has(unit.id) || this.wasSent(unit, day)) this.days.set(unit.id, this.pause(sim, unit));
      else if (day.doing === 'build' && unit.gather !== null) {
        // builders go on by themselves with what is around; that is fine for a field, but not for the painted wood
        const isField = sim.deposits.get(unit.gather)?.farm != null;
        Object.assign(day, { doing: 'farm', until: sim.time + (isField ? this.seconds(FARMING) : 0) });
      }
      else if (day.doing === 'farm' && sim.time >= day.until) {
        sim.issue({ type: 'stop', owner: this.owner, units: [unit.id] });
        this.days.set(unit.id, { ...this.pause(sim, unit), home: day.home });
      } else if (!isFree(unit)) continue;
      else if (day.doing !== 'rest') this.days.set(unit.id, { ...this.pause(sim, unit), home: day.home });
      else if (sim.time >= day.until) this.start(sim, unit, day, people);
    }
  }

  /** Did the player give him something else to do? */
  private wasSent(unit: SimUnit, { doing }: Day): boolean {
    if (isFree(unit)) return false;
    if (doing === 'rest') return true;
    if (doing === 'stroll') return unit.jobs.length > 0 || unit.gather !== null;
    return doing === 'farm' && unit.jobs.length > 0;
  }

  private pause(sim: Sim, { x, z }: SimUnit): Day {
    return { home: { x, z }, until: sim.time + this.seconds(REST), doing: 'rest' };
  }

  private seconds([least, most]: readonly [number, number]): number {
    return Math.round((least + this.random() * (most - least)) * TICKS_PER_SECOND);
  }

  private start(sim: Sim, unit: SimUnit, day: Day, people: SimUnit[]): void {
    const near = (p: Point, reach: number) => Math.hypot(p.x - day.home.x, p.z - day.home.z) < reach * SCALE;
    const buildings = [...sim.buildings.values()].filter((b) => b.owner === this.owner);
    const site = buildings.find((b) => !b.done && near(b, HELP));
    if (site) {
      sim.issue({ type: 'construct', owner: this.owner, units: [unit.id], building: site.id, queue: false });
      Object.assign(day, { doing: 'build' });
      return;
    }
    const field = this.random() < DILIGENT && [...sim.deposits.values()].find((d) => d.farm !== null && near(d, HELP)
      && sim.buildings.get(d.farm)?.owner === this.owner && !people.some((u) => u.gather === d.id || (this.days.get(u.id)?.doing === 'farm' && this.days.get(u.id)?.field === d.id)));
    if (field) {
      sim.issue({ type: 'gather', owner: this.owner, units: [unit.id], deposit: field.id });
      Object.assign(day, { doing: 'farm', until: sim.time + this.seconds(FARMING), field: field.id });
      return;
    }
    const goal = this.somewhere(sim, unit, day, buildings, people);
    if (goal) sim.issue({ type: 'move', owner: this.owner, units: [unit.id], targets: [[goal.x, goal.z]] });
    Object.assign(day, goal ? { doing: 'stroll' } : { until: sim.time + this.seconds(REST) });
  }

  /** To a house, a well or somebody else, or just a few steps. */
  private somewhere(sim: Sim, unit: SimUnit, { home }: Day, buildings: SimBuilding[], people: SimUnit[]): Point | null {
    type Place = { x: number; z: number; r: number };
    const near = (places: Place[]) => places.filter((p) => Math.hypot(p.x - home.x, p.z - home.z) < ROAM * SCALE);
    const friends = people.filter((u) => u !== unit && isFree(u));
    // two or three chat, more would be a crowd
    const alone = friends.filter((u) => friends.filter((o) => Math.hypot(o.x - u.x, o.z - u.z) < SCALE).length < 3);
    const kinds = [
      near(buildings.filter((b) => !FORTIFICATIONS.includes(b.type)).map((b) => ({ x: b.x, z: b.z, r: Math.max(...BUILDINGS[this.owner][b.type].size) * 0.5 + 0.4 }))),
      near([...sim.ornaments.values()].map((o) => ({ x: o.x, z: o.z, r: Math.max(o.w, o.d) / 2 / SCALE + 0.35 }))),
      near(alone.map((u) => ({ x: u.x, z: u.z, r: 0.55 }))),
      [{ ...home, r: 1 + this.random() * 3.5 }],
    ].filter((places) => places.length);
    for (let i = 0; i < 8; i++) {
      const places = kinds[Math.floor(this.random() * kinds.length)]!;
      const place = places[Math.floor(this.random() * places.length)]!;
      const angle = this.random() * 2 * Math.PI;
      const goal = { x: Math.round(place.x + Math.cos(angle) * place.r * SCALE), z: Math.round(place.z + Math.sin(angle) * place.r * SCALE) };
      if (Math.hypot(goal.x - home.x, goal.z - home.z) < ROAM * SCALE && sim.isMeadow(goal.x / SCALE, goal.z / SCALE)) return goal;
    }
    return null;
  }
}

const isFree = (u: SimUnit) => u.state === 'idle' && !u.jobs.length && u.gather === null && !u.route.length;
