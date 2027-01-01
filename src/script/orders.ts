import { crewFor } from '../favourites';
import { snapToGrid } from '../layout';
import { canForm, places, type Shape } from '../sim/forms';
import { teaches, BUILDINGS, FIGHTERS, orderRule, QUEUE_LIMIT, RESEARCH, SCALE, speciesOf, type BuildingType, type Civ, type Resource, type Source } from '../sim/rules';
import type { Sim } from '../sim/sim';
import { wallCells } from '../walls';

type Spot = { x: number; z: number };
/** What can be gathered, and food from wherever it comes. */
export const HARVEST: Record<string, Source[]> = { wood: ['wood'], gold: ['gold'], stone: ['stone'], food: ['forage', 'farm', 'hunt'], forage: ['forage'], hunt: ['hunt'], farm: ['farm'], fish: ['fish'] };
/** So far from the wanted place a building may stand, in map units. */
const AROUND = 7;

/**
 * Orders in the words of a script: it does not know which building or which tree, only what for.
 * Each of them says whether it could be done now; a routine tries again later if not.
 */
export class Orders {
  /** Whoever has been taken since the routine began: the next time it is somebody else's turn. */
  private readonly taken = new Set<number>();
  constructor(private readonly sim: Sim, private readonly home: (side: Civ) => Spot) {}

  fresh(): void { this.taken.clear(); }

  take(side: Civ, wanted: Record<string, number>): number[] {
    const at = this.home(side);
    const rank = (u: { id: number; state: string }) => (this.taken.has(u.id) ? 2 : 0) + (u.state === 'idle' ? 0 : 1);
    const away = (u: Spot) => Math.hypot(u.x - at.x * SCALE, u.z - at.z * SCALE);
    const ids = Object.entries(wanted).flatMap(([kind, count]) => [...this.sim.units.values()].filter((u) => u.owner === side && u.kind === kind)
      .sort((a, b) => rank(a) - rank(b) || away(a) - away(b) || a.id - b.id).slice(0, Math.max(0, count)).map((u) => u.id));
    for (const id of ids) this.taken.add(id);
    return ids;
  }

  private crew(side: Civ, crew: number[], at: Spot): number[] {
    const mine = crew.filter((id) => { const u = this.sim.units.get(id); return u?.owner === side && u.kind === 'citizen'; });
    return mine.length ? mine : crewFor([...this.sim.units.values()].filter((u) => u.owner === side && u.kind === 'citizen' && this.sim.sameShore(u, at)), at, 2);
  }

  build(side: Civ, type: BuildingType, { x, z }: Spot, crew: number[], turns: number): boolean {
    const { sim } = this;
    if (!sim.knows(side, BUILDINGS[side][type]) || !sim.affordable(side, type)) return false;
    let best: [number, number, number] | null = null;
    let least = Infinity;
    for (let i = -AROUND; i <= AROUND; i++) for (let j = -AROUND; j <= AROUND; j++) {
      const far = Math.hypot(i, j);
      if (far >= least || far > AROUND) continue;
      const [px, pz] = [snapToGrid(x + i), snapToGrid(z + j)];
      const turn = [0, 1, 2, 3].map((t) => (turns + t) % 4).find((t, k) => (k === 0 || type === 'dock') && sim.canPlace(side, type, px, pz, t));
      if (turn !== undefined) [best, least] = [[px, pz, turn], far];
    }
    if (!best) return false;
    const at = { x: best[0], z: best[1] };
    const units = this.crew(side, crew, at);
    if (!units.length) return false;
    sim.issue({ type: 'place', owner: side, building: type, ...at, turns: best[2], units, queue: true });
    return true;
  }

  wall(side: Civ, from: Spot, to: Spot, crew: number[], piece: 'wall' | 'trench'): boolean {
    const { sim } = this;
    const cells = wallCells({ x: snapToGrid(from.x), z: snapToGrid(from.z) }, { x: snapToGrid(to.x), z: snapToGrid(to.z) }).slice(0, 200).filter(([x, z]) => sim.canPlace(side, piece, x, z, 0));
    const [[resource, price]] = Object.entries(BUILDINGS[side][piece].cost) as [[Resource, number]];
    if (!cells.length || !sim.knows(side, BUILDINGS[side][piece]) || (!sim.gifts && sim.stock[side][resource] < price * cells.length)) return false;
    const units = this.crew(side, crew, { x: cells[0]![0], z: cells[0]![1] });
    if (!units.length) return false;
    sim.issue({ type: 'wall', piece, owner: side, units, cells, queue: true });
    return true;
  }

  /** Soldiers, and what there is to be learned. All of them or none. */
  train(side: Civ, kind: string, count: number): boolean {
    const { sim } = this;
    const rule = orderRule(side, kind);
    if (!rule || !sim.knows(side, rule)) return false;
    const n = RESEARCH[kind] ? 1 : Math.min(count, QUEUE_LIMIT);
    const school = [...sim.buildings.values()].filter((b) => b.owner === side && b.done && (b.type === rule.building || teaches(b.type, kind)) && b.queue.length + n <= QUEUE_LIMIT).sort((a, b) => a.queue.length - b.queue.length || a.id - b.id)[0];
    const { now, limit } = sim.population(side);
    if (!school || (!RESEARCH[kind] && now + n > limit) || (!sim.gifts && Object.entries(rule.cost).some(([r, cost]) => sim.stock[side][r as Resource] < cost * n))) return false;
    sim.issue({ type: 'train', owner: side, building: school.id, kind, count: n });
    return true;
  }

  gather(side: Civ, units: number[], what: string, near: Spot | null): boolean {
    const { sim } = this;
    const mine = units.flatMap((id) => sim.units.get(id) ?? []);
    if (!mine.length) return false;
    const at = near ? { x: near.x * SCALE, z: near.z * SCALE } : mine[0]!;
    const open = [...sim.deposits.values()].filter((d) => HARVEST[what]!.includes(d.source) && d.left > 0 && !(d.animal && speciesOf(d.key).bite) && (d.farm === null || sim.buildings.get(d.farm)?.owner === side));
    const best = open.sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z) || a.id - b.id)[0];
    if (best) sim.issue({ type: 'gather', owner: side, units, deposit: best.id });
    return !!best;
  }

  repair(side: Civ, units: number[], at: Spot): boolean {
    const site = this.nearest(side, at, (b) => !b.done || b.damage > 0);
    if (site) this.sim.issue({ type: 'construct', owner: side, units, building: site.id, queue: false });
    return true; // nothing to repair is no reason to wait
  }

  /** Burning balls down the hill towards a place; true when at least one of them goes. */
  roll(ids: number[], { x, z }: Spot): boolean {
    const [goalX, goalZ] = [Math.round(x * SCALE), Math.round(z * SCALE)];
    const balls = [...new Set(ids)].flatMap((id) => this.sim.buildings.get(id) ?? []).filter((b) => b.type === 'fireball' && b.done && this.sim.rollsTo(b, goalX, goalZ));
    for (const b of balls) this.sim.issue({ type: 'roll', owner: b.owner, building: b.id, x: goalX, z: goalZ });
    return balls.length > 0;
  }

  /** A round in every brewery that has something ready. */
  serve(side: Civ): boolean {
    const all = [...this.sim.buildings.values()].filter((b) => b.owner === side && b.type === 'brewery' && b.done && !this.sim.brewsFor(b));
    for (const b of all) this.sim.issue({ type: 'serve', owner: side, building: b.id });
    return all.length > 0;
  }

  rally(side: Civ, type: BuildingType, { x, z }: Spot): boolean {
    const all = [...this.sim.buildings.values()].filter((b) => b.owner === side && b.type === type);
    for (const b of all) this.sim.issue({ type: 'rally', owner: side, building: b.id, x: Math.round(x * SCALE), z: Math.round(z * SCALE), deposit: null });
    return all.length > 0;
  }

  form(side: Civ, units: number[], shape: Shape | null, ahead: Spot | null): void {
    const { sim } = this;
    const men = units.flatMap((id) => sim.units.get(id) ?? []).filter((u) => !shape || canForm(side, u.kind, shape));
    if (!men.length) return;
    const ids = men.map((u) => u.id);
    if (!shape) return sim.issue({ type: 'form', owner: side, units: ids, shape: null, toward: [] });
    const [x, z] = [men.reduce((s, u) => s + u.x, 0) / men.length / SCALE, men.reduce((s, u) => s + u.z, 0) / men.length / SCALE];
    const look = ahead ?? { x: 0, z: 0 };
    const spots = places(shape, men.map((u) => ({ x: u.x / SCALE, z: u.z / SCALE, mounted: FIGHTERS[side][u.kind]?.mounted === true })), { x, z }, Math.hypot(look.x - x, look.z - z) > 0.01 ? { x: look.x - x, z: look.z - z } : { x: 0, z: 1 });
    sim.issue({ type: 'form', owner: side, units: ids, shape, toward: spots.map((p) => p.toward) });
    sim.issue({ type: 'move', owner: side, units: ids, targets: spots.map((p) => [Math.round(p.x * SCALE), Math.round(p.z * SCALE)]), fight: true, together: true });
  }

  private nearest(side: Civ, at: Spot, fits: (b: { done: boolean; damage: number }) => boolean) {
    const away = (b: Spot) => Math.hypot(b.x - at.x * SCALE, b.z - at.z * SCALE);
    return [...this.sim.buildings.values()].filter((b) => b.owner === side && fits(b)).sort((a, b) => away(a) - away(b) || a.id - b.id)[0];
  }
}
