import { overlap } from './ridges';
import * as THREE from 'three';
import { AnimalViews } from './animals';
import type { BuildingViews } from './buildings';
import { MapEditor, type Steps } from './editor';
import { groundChanged, groundHeight, type Square } from './ground';
import { CIVS, CROSSINGS, MAP_SIZE, redraw, scenerySpots, terrainFor, villagePlacements, VILLAGES, type MapContent } from './layout';
import type { Lakes } from './lakes';
import type { OwnMaps } from './ownMaps';
import { pondIn, readPlan, wildOf, writePlan, type Item, type Plan, type Zone } from './plan';
import type { RtsCamera } from './rtsCamera';
import { ShoalViews } from './shoals';
import { isLonglegged, Oasis } from './oasis';
import { wildHomes } from './petLife';
import { PetViews } from './pets';
import { BUILDINGS, SCALE, type Civ } from './sim/rules';
import { Sim } from './sim/sim';
import { addBridge, placeModel, renewGround, tiles, wearGround, type Scenery } from './world';
import { t } from './i18n';

type At = { x: number; z: number };
export interface Studio {
  scene: THREE.Scene;
  view: RtsCamera;
  canvas: HTMLElement;
  world: Scenery;
  buildings: BuildingViews;
  lakes: Lakes;
  content: MapContent;
  maps: OwnMaps;
  colours: string[];
  at(x: number, y: number): At | null;
  /** To a map that needs another page: what was drawn stands in the plan. */
  open(plan: Plan): void;
  build(code: string): void;
  /** The end of the link to a map that has a script of its own, otherwise empty. */
  script(name: string | undefined): Promise<string>;
  play(code: string): void;
  back(): void;
}

/** Whatever changes the ground, and how far around it the ground looks different. */
const REACH: Partial<Record<Item['kind'], number>> = { water: 4.5, mire: 1.5, brook: 1.2, rock: 1.5, hill: 1.5, bridge: 5, ford: 5 };
/** All circles where the ground of one plan is not that of the other. */
export function differences(before: Plan, now: Plan): { x: number; z: number; r: number }[] {
  const [old, young] = [new Set(before.items), new Set(now.items)];
  const changed = [...before.items.filter((i) => !young.has(i)), ...now.items.filter((i) => !old.has(i))];
  // ridges lead from one mountain to the next
  const beside = changed.some((i) => i.kind === 'rock') ? [...before.items, ...now.items].filter((i) => i.kind === 'rock' && changed.some((c) => c.kind === 'rock' && c !== i && overlap(c, i))) : [];
  return [...changed, ...beside]
    .flatMap(({ kind, x, z, r }) => (REACH[kind] ? [{ x, z, r: REACH[kind] + (kind === 'bridge' || kind === 'ford' ? 0 : r) }] : []));
}
const touches = (t: Square, c: { x: number; z: number; r: number }) =>
  Math.hypot(Math.max(t.x - c.x, 0, c.x - t.x - t.size), Math.max(t.z - c.z, 0, c.z - t.z - t.size)) < c.r;
/** Can the page show this without being loaded again? */
export const fits = (a: Plan, b: Plan): boolean => a.size === b.size && a.land === b.land && a.villages.length === b.villages.length;

const STEPS_KEY = 'rts.steps';
const KEPT = 40;
interface Kept { before: string[]; after: string[]; name: string; view: ReturnType<RtsCamera['save']> | null; code: string }
const plansOf = (codes: string[]) => codes.flatMap((code) => readPlan(code) ?? []);
/** For the next page: the name of the map and what can be taken back. */
export function hand(code: string, name: string, steps: Steps = { before: [], after: [] }, view: Kept['view'] = null): void {
  const [before, after] = [steps.before, steps.after].map((plans) => plans.slice(-KEPT).map(writePlan)) as [string[], string[]];
  try { sessionStorage.setItem(STEPS_KEY, JSON.stringify({ before, after, name, view, code } satisfies Kept)); } catch { /* then nothing can be taken back */ }
}
function handed(code: string): Kept | null {
  try {
    const kept = JSON.parse(sessionStorage.getItem(STEPS_KEY) ?? 'null') as Kept | null;
    return kept?.code === code ? kept : null;
  } catch { return null; }
}

const RINGS = 24;
const POINTS = 64;
/** Rings that lie on the ground, seen through everything. */
class Rings {
  private readonly rings: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[];
  constructor(scene: THREE.Scene) {
    this.rings = Array.from({ length: RINGS }, () => {
      const shape = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((POINTS + 1) * 6), 3));
      shape.setIndex(Array.from({ length: POINTS }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat());
      const ring = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
      ring.renderOrder = 5;
      ring.frustumCulled = ring.visible = false;
      scene.add(ring);
      return ring;
    });
  }

  show(list: { x: number; z: number; r: number; colour: number; opacity: number }[], wide: number): void {
    this.rings.forEach((ring, n) => {
      const one = list[n];
      ring.visible = !!one;
      if (!one) return;
      ring.material.color.setHex(one.colour);
      ring.material.opacity = one.opacity;
      const places = ring.geometry.getAttribute('position');
      for (let i = 0; i <= POINTS; i++) {
        const [c, s] = [Math.cos((i / POINTS) * Math.PI * 2), Math.sin((i / POINTS) * Math.PI * 2)];
        const y = groundHeight(one.x + c * one.r, one.z + s * one.r) + 0.04;
        for (const [k, r] of [one.r, one.r - wide].entries()) places.setXYZ(i * 2 + k, one.x + c * r, y, one.z + s * r);
      }
      places.needsUpdate = true;
    });
  }
}

/** The names of the areas, upright over their middle. */
class Names {
  private readonly signs = new Map<string, THREE.Sprite>();
  constructor(private readonly scene: THREE.Scene) {}

  show(zones: Zone[], high: number): void {
    for (const [name, sign] of this.signs) {
      if (zones.some((z) => z.name === name)) continue;
      this.scene.remove(sign);
      sign.material.map?.dispose();
      sign.material.dispose();
      this.signs.delete(name);
    }
    for (const { name, x, z } of zones) {
      let sign = this.signs.get(name);
      if (!sign) {
        const canvas = Object.assign(document.createElement('canvas'), { width: 512, height: 64 });
        const c = canvas.getContext('2d')!;
        Object.assign(c, { font: '600 40px sans-serif', textAlign: 'center', textBaseline: 'middle', lineJoin: 'round', lineWidth: 9, strokeStyle: '#1b1712', fillStyle: '#ffe3a3' });
        c.strokeText(name, 256, 32, 500);
        c.fillText(name, 256, 32, 500);
        const map = new THREE.CanvasTexture(canvas);
        map.colorSpace = THREE.SRGBColorSpace;
        sign = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, depthWrite: false, toneMapped: false }));
        sign.renderOrder = 6;
        this.scene.add(sign);
        this.signs.set(name, sign);
      }
      sign.position.set(x, groundHeight(x, z) + 0.1, z);
      sign.scale.set(high * 8, high, 1);
    }
  }
}

/** Time for the ground in each picture, in milliseconds. */
const PATIENCE = 9;

/** The map is drawn on the map itself: the ground follows the brush at once, everything that stands on it a moment later. */
export class Drawing {
  readonly editor: MapEditor;
  /** The ground as it is now, and what the rest was made for. */
  private shown: Plan;
  private settled: Plan | null = null;
  private wanted: Plan;
  private readonly all = tiles();
  private stale: Set<Square>;
  private rings: Parameters<Rings['show']>[0] = [];
  private readonly marks: Rings;
  private readonly names: Names;
  private readonly animals: AnimalViews;
  private readonly shoals: ShoalViews;
  private readonly pets: PetViews;
  private tall: { of: string; herd: Oasis } | null = null;
  private sim: Sim | null = null;
  private stones: THREE.Object3D | null = null;
  private pointer: At = { x: 0, z: 0 };
  private rest = { until: 0 };
  private bridgesOf = JSON.stringify(CROSSINGS);
  private readonly name = Object.assign(document.createElement('input'), { maxLength: 30, ariaLabel: t('Name der Karte') });

  constructor(private readonly on: Studio, plan: Plan, desk: HTMLElement) {
    const code = writePlan(plan);
    const kept = handed(code);
    this.shown = this.wanted = plan;
    this.stale = new Set(this.all); // the water is still missing
    this.marks = new Rings(on.scene);
    this.names = new Names(on.scene);
    this.animals = new AnimalViews(on.scene);
    this.shoals = new ShoalViews(on.scene);
    this.pets = new PetViews(on.scene);
    void placeModel('own:stonehenge', 1, CIVS[0]).then((stones) => { stones.visible = false; on.scene.add(this.stones = stones); this.settled = null; });
    this.name.value = kept?.name ?? on.maps.freeName();
    // the whole map fits into the picture
    on.view.farthest = MAP_SIZE * 0.95;
    if (kept?.view) on.view.restore(kept.view);
    else on.view.jump(0, 0, Math.min(60, MAP_SIZE * 0.6));
    const { view } = on;
    this.editor = new MapEditor(plan, {
      canvas: on.canvas, at: on.at, colours: on.colours,
      show: (now) => { this.wanted = now; },
      ring: (spots, r, bad, homes) => {
        if (spots[0]) this.pointer = spots[0];
        this.rings = [
          ...spots.map((s, i) => ({ ...s, r, colour: bad ? 0xff6a55 : 0xffffff, opacity: i ? 0.4 : 0.9 })),
          // where neither water nor mountains can be
          ...(homes ? this.wanted.villages.map((v) => ({ ...v, r: 10, colour: 0xffe9a8, opacity: 0.45 })) : []),
        ];
      },
      jump: ({ x, z }) => view.centre(x, z), push: (dx, dy) => view.push(dx, dy), zoom: (factor) => view.zoom(factor), turn: (angle) => view.turn(angle),
      changed: () => this.keep(),
    }, { before: plansOf(kept?.before ?? []), after: plansOf(kept?.after ?? []) });
    this.furnish(desk);
  }

  /** The draft stays, also when the page is loaded again. */
  private keep(): void {
    const { plan, code } = this.editor;
    this.on.maps.draft = code;
    if (!fits(this.shown, plan)) {
      hand(code, this.name.value, this.editor.steps);
      return this.on.open(plan);
    }
    hand(code, this.name.value, this.editor.steps, this.on.view.save());
    const address = new URLSearchParams(location.search);
    address.set('plan', code);
    history.replaceState(null, '', `?${address}`);
  }

  private furnish(desk: HTMLElement): void {
    const { maps } = this.on;
    const button = (text: string, press: (made: HTMLButtonElement) => void) => {
      const made = Object.assign(document.createElement('button'), { type: 'button', textContent: text });
      made.addEventListener('click', () => { made.blur(); press(made); });
      return made;
    };
    const say = (made: HTMLButtonElement, text: string) => {
      const usual = (made.dataset.usual ??= made.textContent ?? '');
      made.textContent = text;
      setTimeout(() => { made.textContent = usual; }, 1800);
    };
    this.name.addEventListener('keydown', (e) => e.stopPropagation());
    const bar = document.createElement('div');
    bar.className = 'finish';
    bar.append(this.name,
      button(t('Speichern'), (made) => {
        const wanted = (this.name.value = this.name.value.trim() || maps.freeName());
        say(made, maps.put(wanted, this.editor.code) ? t('Gespeichert') : t('Kein Platz mehr'));
      }),
      button(t('Link kopieren'), async (made) => {
        const { rules, script } = maps.list().find((m) => m.name === this.name.value.trim()) ?? {};
        const address = `${location.origin}${location.pathname}?map=drawn&plan=${this.editor.code}${rules ? `&rules=${rules}` : ''}${await this.on.script(script)}`;
        void navigator.clipboard.writeText(address).then(() => say(made, t('Link kopiert')), () => window.prompt(t('Link zu Deiner Karte:'), address));
      }),
      button(t('Kreativ bauen'), () => this.on.build(this.editor.code)), button(t('Spielen'), () => this.on.play(this.editor.code)), button(t('Zum Menü'), () => this.on.back()));
    const top = document.createElement('div');
    top.className = 'top';
    top.append(bar, this.editor.note);
    const corner = document.createElement('div');
    corner.className = 'whole';
    corner.append(this.editor.overview);
    desk.append(this.editor.element, top, corner);
    desk.hidden = false;
    desk.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
    this.on.maps.draft = this.editor.code;
  }

  /** Before each picture. */
  update(dt: number, now: number): void {
    if (this.wanted !== this.shown && fits(this.wanted, this.shown)) this.reshape();
    this.work();
    // what stands on the ground takes longer, so it pauses three times as long as it works
    if (this.settled !== this.shown && (now > this.rest.until || !this.sim)) {
      const start = performance.now();
      this.settle();
      this.rest.until = now + 3 * (performance.now() - start);
    }
    if (this.sim) {
      this.sim.time = Math.floor(now / 100); // they graze, but stay where they were put
      this.animals.update(this.sim, 0, dt, () => true);
      this.shoals.update(this.sim, dt, () => true);
      const { sim } = this;
      this.pets.update(dt, (x, z) => sim.isMeadow(x, z), [], () => true);
      this.tall?.herd.update(dt, () => true);
    }
    this.on.buildings.turnMills(dt);
    const { zones } = this.wanted;
    this.marks.show([...this.rings, ...zones.map((z) => ({ ...z, colour: 0xffd98a, opacity: 0.85 }))], this.on.view.viewHeight * 0.0035);
    this.names.show(zones, this.on.view.viewHeight * 0.05);
  }

  private reshape(): void {
    const changed = differences(this.shown, this.wanted);
    redraw(this.wanted);
    groundChanged();
    this.shown = this.wanted;
    for (const t of this.all) if (!this.stale.has(t) && changed.some((c) => touches(t, c))) this.stale.add(t);
  }

  /** Nearest to the brush first, and only as long as the picture does not suffer. */
  private work(): void {
    if (!this.stale.size) return;
    const start = performance.now();
    const far = (t: Square) => Math.hypot(t.x + t.size / 2 - this.pointer.x, t.z + t.size / 2 - this.pointer.z);
    for (const t of [...this.stale].sort((a, b) => far(a) - far(b))) {
      renewGround(t);
      this.on.lakes.renew(t);
      this.stale.delete(t);
      if (performance.now() - start > PATIENCE) return;
    }
  }

  /** Trees, ores, animals, bridges and villages. */
  private settle(): void {
    const { on, shown, settled } = this;
    const spots = scenerySpots(on.content);
    void on.world.replant(spots);
    const terrain = terrainFor(on.content, CIVS, spots);
    const sim = new Sim(terrain);
    const bridges = JSON.stringify(CROSSINGS);
    if (bridges !== this.bridgesOf) { this.bridgesOf = bridges; void addBridge(on.scene); }
    const homes = (plan: Plan | null) => plan && JSON.stringify([plan.villages, plan.items.filter((i) => i.kind === 'hill')]);
    for (const civ of CIVS) this.settleVillage(sim, civ);
    if (homes(shown) !== homes(settled)) {
      wearGround();
      on.buildings.clear();
      on.buildings.sync(sim, () => true, () => true);
    }
    if (this.stones) {
      const at = terrain.stones;
      this.stones.visible = !!at;
      if (at) this.stones.position.set(at.x / SCALE, groundHeight(at.x / SCALE, at.z / SCALE), at.z / SCALE);
    }
    this.sim = sim;
    this.settled = shown;
    this.release();
  }

  /** The animals to look at; those that were there already go on with what they are doing. */
  private release(): void {
    const { shown, sim } = this;
    const wild = wildOf(shown);
    const open = (x: number, z: number) => this.sim!.isMeadow(x, z);
    this.pets.keep(new Map(wild.flatMap((w) => wildHomes([w], open, (x, z) => this.sim!.isLake(x, z)).map((home) => [`${w.kind}${w.x},${w.z}`, home] as const))));
    const tall = wild.filter((w) => isLonglegged(w.kind));
    const of = JSON.stringify([tall, tall.length ? pondIn(shown) : []]);
    if (!sim || of === (this.tall?.of ?? '[[],[]]')) return;
    this.tall?.herd.remove();
    this.tall = tall.length ? { of, herd: new Oasis(this.on.scene, shown.land === 'savanna' ? 'savanna' : 'oasis', pondIn(shown), open, tall) } : null;
  }

  private settleVillage(sim: Sim, civ: Civ): void {
    if (!VILLAGES[civ]) return;
    for (const { type, x, z, turns } of villagePlacements(civ)) {
      if (type && this.on.buildings.available(civ).includes(type) && sim.knows(civ, BUILDINGS[civ][type])) sim.addBuilding(civ, type, Math.round(x * SCALE), Math.round(z * SCALE), turns);
    }
  }
}
