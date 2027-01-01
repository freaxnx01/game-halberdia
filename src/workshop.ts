import { adornAt, creativeName, isPet, PET_LIMIT, plantAt } from './creative';
import { History } from './history';
import { DECORATION, RADII, sourceOf } from './layout';
import { buildCastle, castleFits } from './practice';
import { BUILDINGS, isHero, isMovable, LAST_AGE, SCALE, SINGLE, TRAINING, type Age, type BuildingType, type Civ } from './sim/rules';
import type { Sim } from './sim/sim';

/**
 * Something the creative mode does to the map, in the units of the simulation. `fresh`: begins a new step for undoing,
 * otherwise it belongs to what came before, like the trees of a wood painted with the mouse.
 */
export type Deed = { fresh?: boolean } & (
  | { do: 'build'; building: BuildingType; cells: [number, number][]; turns: number }
  | { do: 'castle'; x: number; z: number }
  | { do: 'people'; kind: string; spots: [number, number][] }
  | { do: 'plant'; name: string; x: number; z: number }
  | { do: 'adorn'; name: string; x: number; z: number; turns: number }
  | { do: 'pave'; cells: [number, number][] }
  | { do: 'remove'; ids: number[] }
  /** To another place, or only turned. */
  | { do: 'move'; id: number; x: number; z: number; turns: number }
  /** To the next age, and after the last one to the first again. */
  | { do: 'age' }
  | { do: 'undo' } | { do: 'redo' });

/** The first of the two, who also is the only one when somebody plays alone, or the second. */
export type Maker = 0 | 1;

/** Does everything in the creative mode. Two browsers that get the same deeds end up with the same village; each of the two takes back their own. */
export class Workshop {
  private readonly histories: [History, History];

  constructor(private readonly sim: Sim, private readonly civ: Civ, private readonly gone: (id: number) => void) {
    const out = (id: number) => this.takeOut(id);
    this.histories = [new History(sim, out), new History(sim, out)];
  }

  history(of: Maker): History {
    return this.histories[of];
  }

  /** Is there room for it? Changes nothing. */
  can(deed: Deed): boolean {
    const { sim, civ } = this;
    switch (deed.do) {
      case 'build': return Object.hasOwn(BUILDINGS[civ], deed.building) && deed.cells.some(([x, z]) => sim.canPlace(civ, deed.building, x, z, deed.turns));
      case 'castle': return castleFits(sim, civ, deed.x, deed.z);
      case 'people': return this.known(deed.kind) && deed.spots.some(([x, z]) => sim.carries(deed.kind, x, z));
      case 'plant':
        if (isPet(deed.name)) return sim.canKeep(deed.name, deed.x, deed.z) && [...sim.pets.values()].filter((p) => p.kind === deed.name).length < PET_LIMIT;
        return creativeName(deed.name) !== null && !Object.hasOwn(DECORATION, deed.name) && sim.canPlant(sourceOf(deed.name), deed.x, deed.z, Math.round(RADII[sourceOf(deed.name)] * SCALE));
      case 'adorn': {
        if (!Object.hasOwn(DECORATION, deed.name)) return false;
        const [w, d] = DECORATION[deed.name]!;
        return sim.canAdorn(deed.x, deed.z, Math.round(w * SCALE), Math.round(d * SCALE), deed.turns);
      }
      case 'pave': return deed.cells.some(([x, z]) => sim.canPave(x, z));
      case 'age': return LAST_AGE[civ] > 1;
      case 'remove': return deed.ids.length > 0;
      case 'move': {
        const old = sim.buildings.get(deed.id);
        return old !== undefined && isMovable(old.type) && sim.canPlace(old.owner, old.type, deed.x, deed.z, deed.turns, deed.id);
      }
      case 'undo': case 'redo': return true;
    }
  }

  /** False if nothing came of it. */
  do(deed: Deed, by: Maker): boolean {
    const history = this.histories[by];
    if (deed.do === 'undo') return history.undo();
    if (deed.do === 'redo') return history.redo();
    if (deed.do === 'age') {
      const { age } = this.sim;
      age[this.civ] = (age[this.civ] % LAST_AGE[this.civ]) + 1 as Age;
      return true;
    }
    if (deed.fresh) history.begin();
    // since it was ordered somebody else may have built there
    if (!this.can(deed)) return false;
    history.record(() => this.carryOut(deed));
    return true;
  }

  private carryOut(deed: Deed): void {
    const { sim, civ } = this;
    if (deed.do === 'build') { for (const [x, z] of deed.cells) if (sim.canPlace(civ, deed.building, x, z, deed.turns)) sim.put(civ, deed.building, x, z, deed.turns); }
    else if (deed.do === 'castle') buildCastle(sim, civ, deed.x, deed.z);
    else if (deed.do === 'people') { for (const [x, z] of deed.spots) if (this.known(deed.kind)) sim.addUnit(civ, deed.kind, x, z); }
    else if (deed.do === 'plant') plantAt(sim, deed.name, { x: deed.x / SCALE, z: deed.z / SCALE });
    else if (deed.do === 'adorn') adornAt(sim, deed.name, { x: deed.x / SCALE, z: deed.z / SCALE }, deed.turns);
    else if (deed.do === 'pave') { for (const [x, z] of deed.cells) sim.pave(x, z); }
    else if (deed.do === 'move') {
      const { owner, type } = sim.buildings.get(deed.id)!;
      this.takeOut(deed.id);
      sim.put(owner, type, deed.x, deed.z, deed.turns);
    } else if (deed.do === 'remove') for (const id of deed.ids) this.takeOut(id);
  }

  /** Of a hero and of the Vasa there is only one. */
  private known(kind: string): boolean {
    return Object.hasOwn(TRAINING[this.civ], kind) && !(isHero(kind) && this.sim.heroMissing(this.civ) === 'hero') && !(SINGLE.includes(kind) && this.sim.has(this.civ, kind));
  }

  private takeOut(id: number): void {
    if (this.sim.takeOut(id)) this.gone(id);
  }
}
