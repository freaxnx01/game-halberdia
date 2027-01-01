import { ENGINES, Opponent, SAPPED } from './opponent';
import { ALL_CIVS, isBoat, isHero, isPeaceful, SCALE, TICKS_PER_SECOND, TRAINING, type Age, type Civ, type Resource } from './rules';
import type { Sim, SimUnit } from './sim';

/** So many times the village has to hold out. */
export const WAVES = 10;
/** Seconds until the first wave, and from the end of one to the next; soldiers in the first one, and how many more in each. */
const PLANS = {
  easy: { first: 210, pause: 110, size: 3, growth: 0.6 },
  normal: { first: 160, pause: 95, size: 4, growth: 1.2 },
  hard: { first: 140, pause: 85, size: 6, growth: 1.7 },
};
/** Nobody can put off the next wave for ever by sparing the last ones of this one, in seconds. */
const LONGEST = 270;
/** From this wave on they have the weapons of the last age. */
const POWDER = 7;
/** The hero leads every fifth. */
const LED = 5;
/** So many guard the camp from the start, and one more comes with every wave. */
const GUARDS = { easy: 6, normal: 8, hard: 11 };
const MORE_GUARDS = { easy: 1, normal: 1, hard: 2 };
/** Miners come with these waves, as long as they have no powder. They begin `near` to `far` map units away from the wall. */
const MINERS = { waves: [3, 6], near: 5, far: 9 };
/** What the village gets for every wave it has held out. */
const REWARD: Record<Resource, number> = { food: 200, wood: 180, gold: 180, stone: 100 };

export type SiegeNews = { type: 'wave' | 'held'; wave: number };

/** Who comes in this wave. */
export function lineUpOf(sim: Sim, owner: Civ, level: keyof typeof PLANS, wave: number, can: (kind: string) => boolean = () => true): string[] {
  const { size, growth } = PLANS[level];
  const price = (kind: string) => Object.values(TRAINING[owner][kind]!.cost).reduce((a, b) => a + b, 0);
  const known = Object.keys(TRAINING[owner]).filter((k) => !isPeaceful(k) && !isBoat(k) && can(k) && sim.knows(owner, TRAINING[owner][k]!));
  const engines = ENGINES.filter((k) => known.includes(k));
  // the cheap ones first, the good ones later
  const troops = known.filter((k) => !engines.includes(k) && k !== 'siege_tower' && !isHero(k)).sort((a, b) => price(a) - price(b) || (a < b ? -1 : 1)).slice(0, 2 + Math.floor(wave / 2));
  const out = Array.from({ length: Math.round(size + growth * (wave - 1)) }, (_, i) => troops[i % troops.length]!);
  if (wave >= 3) for (let i = 0; i <= Math.floor((wave - 3) / 3) && engines.length; i++) out.push(engines[(wave + i) % engines.length]!);
  if (wave >= 5 && wave % 2 && known.includes('siege_tower')) out.push('siege_tower');
  if (wave % LED === 0 && known.some(isHero) && !sim.heroMissing(owner)) out.push(known.find(isHero)!);
  return out;
}

/**
 * The army in front of the village. It earns nothing and trains nobody: its
 * soldiers come marching in, and then fight like those of the computer player.
 */
export class Besieger extends Opponent {
  wave = 0;
  /** Tick of the next wave. */
  next: number;
  private held = 0;
  private guarded = false;
  /** The miners of this wave have not begun yet. */
  private miners = false;
  private news: SiegeNews[] = [];

  constructor(owner: Civ, level: keyof typeof PLANS, can?: (kindOrBuilding: string) => boolean, since = 0) {
    super(owner, level, can, since);
    this.next = since + PLANS[level].first * TICKS_PER_SECOND;
    this.schedule = false;
  }

  override think(sim: Sim): void {
    if (!this.guarded) {
      this.guarded = true;
      this.muster(sim, this.guards(sim, GUARDS[this.level]), 2);
    }
    const left = this.attacking(sim);
    if (this.wave > this.held && !left) {
      this.held = this.wave;
      this.news.push({ type: 'held', wave: this.wave });
      if (this.wave < WAVES) for (const civ of ALL_CIVS) if (civ !== this.owner && !sim.isBeaten(civ)) for (const [r, n] of Object.entries(REWARD)) sim.stock[civ][r as Resource] += n;
    }
    // the last few do not keep the others waiting
    if (this.wave && left * 4 <= this.size(sim)) this.next = Math.min(this.next, sim.time + PLANS[this.level].pause * TICKS_PER_SECOND);
    if (sim.time >= this.next && this.wave < WAVES) this.summon(sim);
    if (this.miners && sim.time % TICKS_PER_SECOND === 0) this.breakGround(sim);
    super.think(sim);
  }

  /** The player does not want to wait. */
  hurry(sim: Sim): void {
    if (this.wave < WAVES) this.next = Math.min(this.next, sim.time);
  }

  /** All waves have been beaten. */
  get isOver(): boolean {
    return this.held >= WAVES;
  }

  attacking(sim: Sim): number {
    return this.countAttackers(sim);
  }

  takeNews(): SiegeNews[] {
    return this.news.splice(0);
  }

  private size(sim: Sim): number {
    return lineUpOf(sim, this.owner, this.level, this.wave, this.can).length;
  }

  private summon(sim: Sim): void {
    if (sim.isBeaten(this.owner)) return;
    this.wave++;
    if (this.wave >= POWDER) sim.age[this.owner] = Math.min(sim.lastAge(this.owner), 2) as Age;
    this.charge(this.muster(sim, lineUpOf(sim, this.owner, this.level, this.wave, this.can), 3).map((u) => u.id));
    this.muster(sim, this.guards(sim, MORE_GUARDS[this.level]), 2);
    this.miners = this.level !== 'easy' && MINERS.waves.includes(this.wave) && this.can('sap');
    this.next = sim.time + LONGEST * TICKS_PER_SECOND;
    this.news.push({ type: 'wave', wave: this.wave });
  }

  /** Once the soldiers are before the wall, the miners dig their way in behind them. */
  private breakGround(sim: Sim): void {
    const walls = [...sim.buildings.values()].filter((b) => b.done && SAPPED.includes(b.type) && sim.hostile(b.owner, this.owner));
    const apart = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z) / SCALE;
    const troops = [...sim.units.values()].filter((u) => u.owner === this.owner && !isPeaceful(u.kind) && !isBoat(u.kind));
    const camp = [...sim.buildings.values()].find((b) => b.owner === this.owner);
    if (camp) for (const man of troops) {
      const wall = walls.filter((w) => apart(w, man) <= MINERS.near).sort((a, b) => apart(a, man) - apart(b, man) || a.id - b.id)[0];
      if (!wall) continue;
      const [cx, cz] = [Math.floor(wall.x / SCALE), Math.floor(wall.z / SCALE)];
      const spots: { x: number; z: number }[] = [];
      for (let i = -MINERS.far; i <= MINERS.far; i++) for (let k = -MINERS.far; k <= MINERS.far; k++) {
        const spot = { x: (cx + i + 0.5) * SCALE, z: (cz + k + 0.5) * SCALE };
        // outside, where the way to the camp is open
        if (apart(spot, wall) >= MINERS.near && sim.canPlace(this.owner, 'sap', spot.x, spot.z, 0) && sim.sameShore(man, spot) && sim.leadsFrom(this.owner, man.kind, spot.x, spot.z, camp) && typeof sim.tunnelTo(spot, wall) !== 'string') spots.push(spot);
      }
      const spot = spots.sort((a, b) => apart(a, wall) - apart(b, wall) || apart(a, man) - apart(b, man))[0];
      if (!spot) continue;
      const sap = sim.addBuilding(this.owner, 'sap', spot.x, spot.z, 0);
      sim.issue({ type: 'dig', owner: this.owner, building: sap.id, target: wall.id });
      this.miners = false;
      return;
    }
  }

  /** As many as wanted, the same kinds that come first in a wave. */
  private guards(sim: Sim, count: number): string[] {
    const kinds = lineUpOf(sim, this.owner, this.level, 1, this.can);
    return Array.from({ length: count }, (_, i) => kinds[i % kinds.length]!);
  }

  /** So many steps in front of the camp. */
  private muster(sim: Sim, kinds: string[], ahead: number): SimUnit[] {
    const camp = [...sim.buildings.values()].find((b) => b.owner === this.owner && b.type === 'barracks') ?? [...sim.buildings.values()].find((b) => b.owner === this.owner);
    if (!camp) return [];
    // in front of the camp, towards the middle of the map
    const side = camp.x > 0 ? -1 : 1;
    let place = 0;
    return kinds.map((kind) => {
      for (;; place++) {
        const [row, i] = [Math.floor(place / 7), place % 7];
        const [x, z] = [camp.x + side * (ahead + (row % 6)) * SCALE, camp.z + (i - 3) * SCALE];
        if (row < 6 && (!sim.carries(kind, x, z) || !sim.isMeadow(x / SCALE, z / SCALE))) continue;
        place++;
        return sim.addUnit(this.owner, kind, x, z);
      }
    });
  }

  override save() {
    return { ...super.save(), siege: { wave: this.wave, next: this.next, held: this.held, guarded: this.guarded, miners: this.miners } };
  }

  static bring(owner: Civ, saved: Parameters<typeof Opponent.restore>[1] & { siege?: { wave: number; next: number; held: number; guarded: boolean; miners?: boolean } }, can?: (kindOrBuilding: string) => boolean): Besieger {
    const { siege, ...rest } = saved;
    const besieger = new Besieger(owner, rest.level, can);
    besieger.adopt(rest);
    if (siege) Object.assign(besieger, siege);
    return besieger;
  }
}
