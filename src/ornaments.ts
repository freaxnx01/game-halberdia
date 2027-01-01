import * as THREE from 'three';
import type { Manifest } from './assets';
import { groundHeight } from './ground';
import { SCALE, type Civ } from './sim/rules';
import type { Sim } from './sim/sim';
import { placeModel } from './world';

/** Wells, fences, snowmen: what the player puts up in the creative mode. */
export class OrnamentViews {
  private readonly views = new Map<number, THREE.Group>();
  private readonly models = new Map<string, Promise<THREE.Group>>();
  private ghost: { name: string; group: THREE.Group } | null = null;

  constructor(private readonly scene: THREE.Scene, private readonly manifest: Manifest, private readonly civ: Civ) {}

  /** A look without its own model borrows ours. */
  model(name: string): Promise<THREE.Group> {
    let pending = this.models.get(name);
    if (!pending) {
      const entry = this.manifest.buildings[this.civ]?.[name];
      this.models.set(name, (pending = placeModel(entry?.files[0] ?? `own:${name}`, entry?.scale ?? 1, this.civ)));
    }
    return pending;
  }

  sync(sim: Sim): void {
    for (const [id, group] of this.views) {
      if (sim.ornaments.has(id)) continue;
      this.scene.remove(group);
      this.views.delete(id);
    }
    for (const { id, name, x, z, turns } of sim.ornaments.values()) {
      if (this.views.has(id)) continue;
      const group = new THREE.Group();
      this.put(group, x / SCALE, z / SCALE, turns);
      this.views.set(id, group);
      this.scene.add(group);
      void this.model(name).then((model) => group.add(model.clone(true)));
    }
  }

  /** The next one, below the pointer; null when there is none, or no room. */
  preview(next: { name: string; x: number; z: number; turns: number } | null): void {
    if (this.ghost && this.ghost.name !== next?.name) {
      this.scene.remove(this.ghost.group);
      this.ghost = null;
    }
    if (!next) return;
    if (!this.ghost) {
      const group = new THREE.Group();
      this.ghost = { name: next.name, group };
      this.scene.add(group);
      void this.model(next.name).then((model) => group.add(model.clone(true)));
    }
    this.put(this.ghost.group, next.x, next.z, next.turns);
  }

  pick(raycaster: THREE.Raycaster): number | null {
    let best: number | null = null;
    let nearest = Infinity;
    for (const [id, group] of this.views) {
      const hit = raycaster.intersectObject(group, true)[0];
      if (!hit || hit.distance >= nearest) continue;
      [best, nearest] = [id, hit.distance];
    }
    return best;
  }

  private put(group: THREE.Group, x: number, z: number, turns: number): void {
    group.position.set(x, groundHeight(x, z), z);
    group.rotation.y = (turns * Math.PI) / 2;
  }
}
