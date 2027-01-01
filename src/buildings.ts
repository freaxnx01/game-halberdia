import { bannerTexture } from './bannerCloth';
import { hearthOf } from './hearth';
import { BREWERIES, BREWERY_SMOKE } from './own/breweries';
import * as THREE from 'three';
import { type Solid } from './debris';
import { teamMaterial, type Manifest } from './assets';
import { buildStage, STAGES } from './buildStage';
import { CIVS } from './layout';
import { Builder } from './own/builder';
import { STACK } from './own/factories';
import { FUSE_TIP, TORCH } from './own/models';
import { hubOf } from './own/mills';
import { LIGHTS } from './own/lighthouses';
import { flag } from './own/parts';
import type { Effects } from './effects';
import { baseHeight, groundHeight, layDown, topHeight } from './ground';
import { RAMPART_TOP } from './own/barriers';
import { BARRIERS, LINE_LIMIT, groundOf, isGate, LAST_AGE, BUILDINGS, forAll, healthOfType, isExplosive, periodOf, SCALE, WALKABLE, type Age, type BuildingType, type Civ } from './sim/rules';
import { healthOf, type Sim, type SimBuilding } from './sim/sim';
import { MOOD } from './season';
import { lookOf } from './looks';
import { waves } from './wind';
import { likeWalls, neighbours } from './walls';
import { placeModel, sourceMaterials, TEAMS } from './world';

interface View {
  building: SimBuilding;
  /** Age its model is from, and which of the houses it is. */
  age: Age;
  variant: number;
  group: THREE.Group;
  model: THREE.Group;
  bounds: THREE.Box3;
  /** Height of the ground it stands on. */
  base: number;
  stage: number;
  /** False: only remembered, as it was when somebody last looked. */
  seen: boolean;
  /** How far a fire has spread, 0 to 6. */
  heat: number;
  /** Places on the roof where it burns, found when needed. */
  hearths: THREE.Vector3[] | null;
  /** What a wall is joined to, as text to compare. */
  joined: string;
  /** The portcullis of a gate. */
  door: THREE.Object3D | null;
  /** Sails or wheel of a mill. */
  turning: THREE.Object3D | null;
  /** The fire of a lighthouse. */
  light: THREE.Object3D | null;
  /** Only while the building grows. */
  site: { clip: THREE.Plane; frame: THREE.Group; finished: Map<THREE.Mesh, THREE.Material> } | null;
}

const WOOD = new THREE.MeshLambertMaterial({ color: 0xa27a48, vertexColors: true });
const EARTH = new THREE.MeshLambertMaterial({ color: 0x8b7a5e, vertexColors: true });
const RALLY = new THREE.MeshLambertMaterial({ color: 0xf2e6b0, vertexColors: true });
waves(RALLY);
/** Height of the way through a gate. */
const ARCH = 0.72;
/** Heights of the walkway on a wall, and of the platform on its corners and ends. */
export const WALL_TOP = 0.88;
const POST_TOP = 1.22;
const GATE_TOP = 1.03;
/** Longest wall in one go. */
export { LINE_LIMIT };
const GOOD = 0x6fe35a;
const PLAN = 0x6fb4ff;
const BAD = 0xf0402c;

const meshes = (root: THREE.Object3D): THREE.Mesh[] => {
  const found: THREE.Mesh[] = [];
  root.traverse((o) => { if ((o as THREE.Mesh).isMesh) found.push(o as THREE.Mesh); });
  return found;
};

/** A small framed picture that floats above a flag and is never hidden. */
function badge(src: string): THREE.Sprite {
  const canvas = Object.assign(document.createElement('canvas'), { width: 120, height: 88 });
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const pen = canvas.getContext('2d')!;
  const picture = new Image();
  picture.onload = () => {
    pen.fillStyle = '#e4c36f';
    pen.fillRect(0, 0, 120, 88);
    pen.fillStyle = '#675a47';
    pen.fillRect(5, 5, 110, 78);
    // the figure stands in the middle with much space around it
    const scale = Math.max(110 / picture.width, 78 / (picture.height * 0.7));
    const [w, h] = [110 / scale, 78 / scale];
    pen.drawImage(picture, (picture.width - w) / 2, (picture.height - h) * 0.3, w, h, 5, 5, 110, 78);
    map.needsUpdate = true;
  };
  picture.src = src;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false }));
  sprite.scale.set(0.82, 0.6, 1);
  sprite.position.y = 1.35;
  sprite.renderOrder = 5;
  return sprite;
}

/** Draws the buildings of the simulation, their building sites and the preview at the pointer. */
export class BuildingViews {
  private readonly views = new Map<number, View>();
  private readonly ghost = new THREE.Group();
  private readonly ghostModel = new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.55, depthWrite: false });
  private readonly planned = new THREE.Group();
  private plansKnown = '';
  private readonly planModel = new THREE.MeshLambertMaterial({ color: PLAN, emissive: PLAN, emissiveIntensity: 0.25, transparent: true, opacity: 0.42, depthWrite: false });
  private readonly ghostGround = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.4, depthWrite: false }),
  );
  private readonly outline = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => new THREE.Vector3(x, 0, z))),
    new THREE.LineBasicMaterial({ color: MOOD.ring }),
  );
  private readonly frames: THREE.Object3D[] = [];
  private readonly rally = new THREE.Group();
  /** Flags of single kinds, with a picture of whom they are for. */
  private readonly own = new Map<string, THREE.Group>();
  /** Destroyed buildings on their way into the ground. */
  private readonly falling: { view: View; seconds: number }[] = [];
  /** New buildings of a new age come out of a cloud of dust. */
  private readonly renewed: { view: View; seconds: number }[] = [];
  private readonly age: Record<Civ, Age> = forAll(() => 1);
  private ghostKey = '';
  /** Preview of a wall being drawn, one block per piece. */
  private readonly line = new THREE.InstancedMesh(new THREE.BoxGeometry(0.98, 0.7, 0.98).translate(0, 0.35, 0), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.45, depthWrite: false }), LINE_LIMIT);
  /** Changes when a wall, gate or tower comes or goes. */
  private wallsKnown = '';
  private moatsKnown = '';
  private trenchesKnown = '';

  private constructor(private readonly scene: THREE.Scene, private readonly templates: Map<string, THREE.Group[]>) {
    this.ghostGround.position.y = 0.03;
    this.outline.position.y = 0.04;
    const mark = new Builder(1);
    flag(mark, 0, 0, 0, 0.7);
    this.rally.add(mark.build((surface) => (surface === 'banner' ? RALLY : WOOD)));
    this.line.count = 0;
    this.line.frustumCulled = false;
    scene.add(this.line);
    this.ghost.visible = this.outline.visible = this.rally.visible = false;
    scene.add(this.ghost, this.outline, this.rally, this.planned);
  }

  static async create(scene: THREE.Scene, manifest: Manifest): Promise<BuildingViews> {
    const views = new BuildingViews(scene, new Map());
    await Promise.all(CIVS.map((civ) => views.bring(manifest, civ)));
    return views;
  }

  /** The models of another people. */
  async bring(manifest: Manifest, civ: Civ): Promise<void> {
    const { templates } = this;
    await Promise.all(Object.keys(BUILDINGS[civ]).map(async (type) => {
      const entry = manifest.buildings[civ]?.[type];
      if (!entry) return;
      if (type === 'wall') {
        // lying along z like the gate, whatever the axes of the look are
        for (const [part, key] of [['straight', `${civ}|wall`], ['connector', `${civ}|wall|post`]] as const) {
          const holder = new THREE.Group();
          const model = await placeModel(entry.files.find((file) => file.includes(part))!, entry.scale, civ);
          model.rotation.y = ((entry.turns ?? 0) * Math.PI) / 2;
          holder.add(model);
          templates.set(key, [holder]);
        }
        templates.set(`${civ}|pit|empty`, [await placeModel('own:pit_open', 1, civ)]);
        for (const part of ['empty', 'rim']) templates.set(`${civ}|trench|${part}`, [await placeModel(`own:trench_${part}`, 1, civ)]);
        templates.set(`${civ}|gate|door`, [await placeModel('own:portcullis', 1, civ)]);
        templates.set(`${civ}|moat|rim`, [await placeModel('own:moat_rim', 1, civ)]);
        templates.set(`${civ}|drawbridge|door`, [await placeModel('own:drawbridge_deck', 1, civ)]);
        templates.set(`${civ}|postern|door`, [await placeModel('own:postern_grille', 1, civ)]);
        return;
      }
      if (BARRIERS.includes(type as BuildingType)) {
        templates.set(`${civ}|${type}`, [await placeModel(`own:${type}`, 1, civ)]);
        templates.set(`${civ}|${type}|post`, [await placeModel(`own:${type}_post`, 1, civ)]);
        return;
      }
      if (type === 'lighthouse') {
        for (const [key, files] of [[`${civ}|${type}`, entry.files], [`${civ}|${type}|modern`, entry.modern]] as const) if (files) {
          const holder = new THREE.Group();
          const light = new THREE.Object3D();
          const { at, open } = LIGHTS[files[0]!.replace('own:', '')]!;
          light.name = 'light';
          light.position.set(...at);
          light.userData.open = open;
          templates.set(key, [holder.add(await placeModel(files[0]!, entry.scale, civ), light)]);
        }
        return;
      }
      if (type === 'mill') {
        const [wind, water] = entry.files as [string, string];
        // nobody has sails in the time of the vikings
        const looks = [['', periodOf(civ) === 'viking' ? water : wind], ['|water', water], ...(entry.modern ?? []).map((file) => ['|modern', file] as const)] as const;
        for (const [key, file] of looks) templates.set(`${civ}|mill${key}`, [await millModel(file, civ)]);
        return;
      }
      for (const [key, files] of [[`${civ}|${type}`, entry.files], [`${civ}|${type}|later`, entry.later], [`${civ}|${type}|modern`, entry.modern], [`${civ}|${type}|steam`, entry.steam]] as const) {
        if (files) templates.set(key, await Promise.all(files.map((file) => placeModel(file, entry.scale, civ))));
      }
    }));
  }

  /** Away with all of them, without a fall: while the map is being drawn. */
  clear(): void {
    for (const { group } of this.views.values()) this.scene.remove(group);
    this.views.clear();
    this.wallsKnown = this.trenchesKnown = '';
  }

  /** Building types this look has a model for. */
  available(civ: Civ): BuildingType[] {
    return (Object.keys(BUILDINGS[civ]) as BuildingType[]).filter((type) => this.templates.has(`${civ}|${type}`) && (BUILDINGS[civ][type].age ?? 1) <= LAST_AGE[civ]);
  }

  /** What the rubble of a blast bounces off, and what stands still while a building there falls. */
  solids(): Solid[] {
    return [...this.views.values()].filter((v) => v.building.done && !WALKABLE.includes(v.building.type))
      .map(({ building: b, base, bounds }) => ({ x: b.x / SCALE, z: b.z / SCALE, halfX: b.halfX / SCALE, halfZ: b.halfZ / SCALE, top: base + Math.min(1.1, bounds.max.y) }));
  }

  /** Torn apart by a blast at this place: gone at once, not slowly. */
  shatter(x: number, z: number): void {
    for (const fall of this.falling) if (fall.view.building.x === x && fall.view.building.z === z) fall.seconds = 1.35;
  }

  /** Size of what fell here a moment ago. */
  fallen(x: number, z: number): { base: number; high: number; halfX: number; halfZ: number } | null {
    const view = this.falling.find((f) => f.view.building.x === x && f.view.building.z === z)?.view;
    return view ? { base: view.base, high: Math.max(0.3, view.bounds.max.y * 0.8), halfX: view.building.halfX / SCALE, halfZ: view.building.halfZ / SCALE } : null;
  }

  /** What has been found so far. */
  drawn(): SimBuilding[] {
    return [...this.views.values()].map((v) => v.building);
  }

  /** Buildings that are only remembered, for a saved game. */
  remembered(): SimBuilding[] {
    return [...this.views.values()].filter((v) => !v.seen).map((v) => v.building);
  }

  /** After loading: what was known then, some of it may be gone in truth. */
  remember(buildings: SimBuilding[], sim: Sim): void {
    Object.assign(this.age, sim.age);
    for (const b of buildings) this.add(sim.buildings.get(b.id) ?? b).seen = false;
  }

  /** `knows`: has the player ever been there? */
  sync(sim: Sim, sees: (building: SimBuilding) => boolean, knows: (building: SimBuilding) => boolean): void {
    Object.assign(this.age, sim.age);
    for (const [id, view] of this.views) {
      const before = view.seen;
      view.seen = sees(view.building);
      if (!view.seen && !knows(view.building)) {
        this.views.delete(id);
        this.scene.remove(view.group);
        continue;
      }
      // who does not look does not know that it is gone
      if (sim.buildings.has(id) || !view.seen) continue;
      this.endSite(view);
      this.views.delete(id);
      if (before && healthOf(view.building) <= 0) this.falling.push({ view, seconds: 0 });
      else this.scene.remove(view.group);
    }
    for (const building of sim.buildings.values()) if (!this.views.has(building.id) && sees(building)) this.add(building);
    this.joinWalls();
    this.joinTrenches();
    for (const building of sim.buildings.values()) {
      if (!sees(building)) continue;
      const view = this.views.get(building.id)!;
      if (view.age !== sim.age[building.owner]) this.renew(view);
      const stage = building.done ? STAGES : buildStage(building.work, building.needed);
      if (building.type === 'pit') {
        const look = building.done ? 'covered' : 'open';
        if (view.joined === look) continue;
        view.joined = look;
        this.replaceModel(view, this.templates.get(building.done ? `${building.owner}|pit` : `${building.owner}|pit|empty`)![0]!.clone(true));
        continue;
      }
      if (stage === view.stage || building.type === 'trench' || building.type === 'moat') continue;
      view.stage = stage;
      if (stage === STAGES) this.endSite(view);
      else this.showSite(view);
    }
  }

  /** Walls take the shape that fits to what stands beside them, as far as the player knows. */
  private joinWalls(): void {
    const pieces = this.drawn().filter((b) => b.type === 'wall' || isGate(b.type) || b.type === 'tower' || BARRIERS.includes(b.type));
    const known = pieces.map((b) => b.id).join();
    if (known === this.wallsKnown) return;
    this.wallsKnown = known;
    for (const civ of CIVS) {
      const own = pieces.filter((b) => b.owner === civ);
      const sides = neighbours(own);
      const alike = Object.fromEntries(BARRIERS.map((type) => [type, neighbours(likeWalls(own, type))]));
      for (const b of own) {
        const view = this.views.get(b.id)!;
        if ((b.type !== 'wall' && !alike[b.type]) || b.type === 'moat') continue;
        const joined = (alike[b.type] ?? sides)(b);
        if (view.joined === joined.join()) continue;
        view.joined = joined.join();
        this.replaceModel(view, this.wallModel(civ, joined, b.type));
      }
    }
  }

  /** Heaps of earth only where the ditch ends; empty while it is dug or burnt out. */
  private joinTrenches(): void {
    this.joinMoats();
    const all = this.drawn().filter((b) => b.type === 'trench');
    const known = all.map((b) => `${b.id}${b.done ? '' : '-'}`).join();
    if (known === this.trenchesKnown) return;
    this.trenchesKnown = known;
    const taken = new Set(all.map((b) => `${b.x}|${b.z}`));
    for (const b of all) {
      const view = this.views.get(b.id)!;
      const open = [[0, -1], [-1, 0], [0, 1], [1, 0]].map(([dx, dz]) => !taken.has(`${b.x + dx! * SCALE}|${b.z + dz! * SCALE}`));
      const joined = `${open.join()}${b.done}`;
      if (view.joined === joined) continue;
      view.joined = joined;
      const model = new THREE.Group();
      model.add(this.templates.get(b.done ? `${b.owner}|trench` : `${b.owner}|trench|empty`)![0]!.clone(true));
      open.forEach((isOpen, i) => {
        if (!isOpen) return;
        const rim = this.templates.get(`${b.owner}|trench|rim`)![0]!.clone(true);
        rim.rotation.y = (i * Math.PI) / 2;
        model.add(rim);
      });
      this.replaceModel(view, model);
    }
  }

  /** Banks only where the moat ends; until it is finished it is a wet ditch of earth. */
  private joinMoats(): void {
    const all = this.drawn().filter((b) => b.type === 'moat' || b.type === 'drawbridge');
    const known = all.map((b) => `${b.id}${b.done ? '' : '-'}`).join();
    if (known === this.moatsKnown) return;
    this.moatsKnown = known;
    const taken = new Set(all.flatMap((b) => (b.type === 'moat' ? [`${b.x}|${b.z}`] : [1, -1].map((side) => (b.turns % 2 ? `${b.x + (side * SCALE) / 2}|${b.z}` : `${b.x}|${b.z + (side * SCALE) / 2}`)))));
    for (const b of all) {
      const view = this.views.get(b.id)!;
      if (b.type !== 'moat') continue;
      const open = [[0, -1], [-1, 0], [0, 1], [1, 0]].map(([dx, dz]) => !taken.has(`${b.x + dx! * SCALE}|${b.z + dz! * SCALE}`));
      const joined = `${open.join()}${b.done}`;
      if (view.joined === joined) continue;
      view.joined = joined;
      const model = new THREE.Group();
      model.add(this.templates.get(b.done ? `${b.owner}|moat` : `${b.owner}|trench|empty`)![0]!.clone(true));
      open.forEach((isOpen, i) => {
        if (!isOpen) return;
        const rim = this.templates.get(`${b.owner}|moat|rim`)![0]!.clone(true);
        rim.rotation.y = (i * Math.PI) / 2;
        model.add(rim);
      });
      this.replaceModel(view, model);
    }
  }

  /** A straight piece, or a post with arms towards its neighbours. */
  private wallModel(civ: Civ, [north, east, south, west]: [boolean, boolean, boolean, boolean], type: BuildingType = 'wall'): THREE.Group {
    const model = new THREE.Group();
    const [straight] = this.templates.get(`${civ}|${type}`)!;
    if (type === 'moat') return model.add(straight!.clone(true));
    const alongZ = north && south && !east && !west;
    const alongX = east && west && !north && !south;
    if (alongZ || alongX) {
      const piece = straight!.clone(true);
      piece.rotation.y = alongX ? Math.PI / 2 : 0;
      model.add(piece);
      return model;
    }
    model.add(this.templates.get(`${civ}|${type}|post`)![0]!.clone(true));
    [south, east, north, west].forEach((joined, i) => {
      if (!joined) return;
      const arm = new THREE.Group();
      const half = straight!.clone(true);
      half.scale.z = 0.5;
      half.position.z = 0.25;
      arm.rotation.y = (i * Math.PI) / 2;
      arm.add(half);
      model.add(arm);
    });
    return model;
  }

  /** Where one stands on top of this piece of a wall; corners and ends are higher. */
  walkway(id: number): number | null {
    const view = this.views.get(id);
    if (!view) return null;
    if (view.building.type === 'gate') return view.base + GATE_TOP;
    if (view.building.type === 'rampart') return view.base + RAMPART_TOP;
    const [south, east, north, west] = view.joined.split(',').map((side) => side === 'true');
    const straight = (south && north && !east && !west) || (east && west && !south && !north);
    return view.base + (straight ? WALL_TOP : POST_TOP);
  }

  /** Gates open for the units of their side. `near`: is one of them close to it? `threat`: does an enemy come? */
  moveGates(near: (gate: SimBuilding) => boolean, threat: (gate: SimBuilding) => boolean, dt: number): void {
    for (const { building, door, seen } of this.views.values()) {
      if (!door || !seen) continue;
      door.visible = building.done;
      if (building.type === 'drawbridge') {
        // down in peace; up against the frame when an enemy comes, unless somebody of the own side still has to cross
        const up = building.raised || (!building.unlocked && threat(building) && !near(building)) ? 1.45 : 0;
        door.rotation.z += Math.max(-dt * 1.6, Math.min(dt * 1.1, up - door.rotation.z));
        continue;
      }
      const wanted = building.unlocked || near(building) ? 0.12 : 1;
      door.scale.y += Math.max(-dt * 2.5, Math.min(dt * 2.5, wanted - door.scale.y));
      door.position.y = ARCH * (1 - door.scale.y); // drawn up into the arch
    }
  }

  /** Sails and wheels turn, at their own pace, unless nobody is left to look after them. */
  turnMills(dt: number): void {
    for (const { building: b, turning, seen } of this.views.values()) {
      if (!turning || !seen || !b.done || b.blaze || healthOf(b) < healthOfType(b.owner, b.type) / 4) continue;
      turning.rotation.z += dt * (turning.userData.speed as number) * (0.9 + (b.id % 5) * 0.05);
    }
  }

  /** The fires of all lighthouses in sight; `open`: flames, not a lamp behind glass. */
  *lights(): Iterable<{ id: number; x: number; y: number; z: number; open: boolean }> {
    for (const { building: b, light, seen, model } of this.views.values()) {
      if (!light || !seen || !b.done || b.blaze || !model.visible) continue;
      const { x, y, z } = light.getWorldPosition(new THREE.Vector3());
      yield { id: b.id, x, y, z, open: light.userData.open as boolean };
    }
  }

  /** Where smoke rises at this moment: always from a brewery, from the other houses when somebody has lit a fire. `share`: see hearth.ts. */
  *chimneys(seconds = 0, share = 0): Iterable<{ id: number; x: number; y: number; z: number; strength: number }> {
    for (const { building: b, seen, group, model, bounds } of this.views.values()) {
      if (!seen || !b.done || b.blaze || !model.visible) continue;
      if (b.type !== 'brewery') {
        // without a chimney it seeps out through the roof
        const mouths: [number, number, number][] = model.userData.smoke ?? (b.type === 'house' ? [[0, bounds.max.y - 0.1, 0]] : []);
        for (const [i, mouth] of mouths.entries()) {
          const strength = hearthOf(b.id * 3 + i, seconds, b.type === 'smithy' ? 0.8 : share);
          if (strength) yield { id: b.id * 3 + i, ...group.localToWorld(new THREE.Vector3(...mouth)), strength };
        }
        continue;
      }
      const { x, y, z } = group.localToWorld(new THREE.Vector3(...BREWERY_SMOKE[BREWERIES[b.owner]![0]]!));
      yield { id: b.id, x, y, z, strength: 1 };
    }
  }

  /** Where the water is from here, as turns of a mill with its wheel on that side; null: far away. */
  waterside: (x: number, z: number) => number | null = () => null;

  /** Fire in damaged buildings, health bars, and the fall of the destroyed ones. */
  showDamage(effects: Effects, selected: number | null, seconds: number, dt: number, mine: (civ: Civ) => boolean): void {
    for (const view of this.views.values()) {
      if (!view.seen) continue;
      const { building: b, bounds, base } = view;
      const part = healthOf(b) / (healthOfType(b.owner, b.type) * (0.1 + (0.9 * b.work) / b.needed));
      const [x, z] = [b.x / SCALE, b.z / SCALE];
      // a site is only as high as it has been built
      const high = b.done ? bounds.max.y : (bounds.max.y * buildStage(b.work, b.needed)) / STAGES;
      if (b.id === selected || (b.damage > 0 && b.type !== 'caltrops' && b.type !== 'wire')) effects.bar(x, base + Math.max(0.6, high) + 0.25, z, b.halfX < SCALE ? 0.8 : 1.3, part);
      if (b.aboard?.length && mine(b.owner)) effects.crew(x, base + high + 0.42, z, b.aboard.length);
      if (b.type === 'fireball' && b.done) {
        const turn = (b.turns * Math.PI) / 2;
        const [tx, ty, tz] = TORCH;
        effects.fire(x + tx * Math.cos(turn) + tz * Math.sin(turn), base + ty - 0.01, z - tx * Math.sin(turn) + tz * Math.cos(turn), 0.42, seconds, b.id, 0);
        effects.smoulder(x, base + 0.72, z, seconds, b.id);
      }
      if (b.type === 'factory' && b.done && !b.blaze) {
        const turn = (b.turns * Math.PI) / 2;
        const [sx, sy, sz] = STACK;
        effects.steam(x + sx * Math.cos(turn) + sz * Math.sin(turn), base + sy, z - sx * Math.sin(turn) + sz * Math.cos(turn), seconds, b.id);
      }
      if (b.fuse && isExplosive(b.type)) {
        const turn = (b.turns * Math.PI) / 2;
        const [tx, ty, tz] = FUSE_TIP[b.type];
        const at = [x + tx * Math.cos(turn) + tz * Math.sin(turn), base + ty, z - tx * Math.sin(turn) + tz * Math.cos(turn)] as const;
        effects.fire(...at, 0.3, seconds * 2, b.id, 2);
      }
      if (b.burning) {
        for (let i = 0; i < 4; i++) {
          const [fx, fz] = [x + (i % 2 ? 0.24 : -0.24) + Math.sin(b.id * 5 + i * 2.1) * 0.1, z + (i < 2 ? -0.24 : 0.24) + Math.sin(b.id * 3 + i) * 0.1];
          effects.fire(fx, groundHeight(fx, fz), fz, 0.95 + 0.25 * Math.sin(b.id + i * 1.7), seconds, b.id * 0.7 + i, i === 1 ? 3 : 0);
        }
      }
      const fires = b.type === 'wall' || b.type === 'gate' || b.type === 'trench' || BARRIERS.includes(b.type) || isExplosive(b.type) ? 0 : part < 0.25 ? 3 : part < 0.5 ? 2 : part < 0.7 ? 1 : 0;
      if (fires || b.blaze) view.hearths ??= roofPoints(view);
      if (b.blaze) {
        // it starts small, spreads over the roof and dies down when it is put out
        for (const [i, place] of [...view.hearths!.slice(1), ...view.hearths!.slice(0, 1)].entries()) { // the highest is often the chimney
          const size = Math.min(1.35, view.heat * 0.5 - i * (b.type === 'farm' ? 0.12 : 0.35)) * (0.85 + 0.15 * Math.sin(b.id + i * 2.3));
          if (size > 0.15) effects.fire(place.x, place.y - 0.05, place.z, size, seconds, b.id * 0.7 + i * 1.3, i < 4 ? 5 : 0);
        }
        view.heat = Math.min(6, view.heat + dt * (view.heat < 1 ? 1 : 0.45));
        continue;
      }
      view.heat = 0;
      // only damaged: smoke rises, and flames come out when it is nearly lost
      for (let i = 0; i < Math.min(5, fires); i++) {
        const place = view.hearths![i];
        if (!place) continue;
        const y = Math.min(place.y - 0.04, base + Math.max(0.06, high));
        if (fires === 3 && i === 0) effects.fire(place.x, y, place.z, 0.7, seconds, b.id);
        else effects.smoulder(place.x, y, place.z, seconds, b.id + i);
      }
    }
    for (let i = this.renewed.length - 1; i >= 0; i--) {
      const { view: { building: b, bounds, base }, seconds: age } = this.renewed[i]!;
      const part = age / 1.6;
      for (let k = 0; k < 12; k++) {
        const angle = k * 2.4;
        const out = 0.7 + 0.5 * part;
        effects.puff((b.x + Math.cos(angle) * out * b.halfX) / SCALE, base + bounds.max.y * (0.1 + 0.55 * ((k % 4) / 3)) * (0.6 + part), (b.z + Math.sin(angle) * out * b.halfZ) / SCALE, 3.4 * (1 - part) ** 0.6, 0xc9b99a);
      }
      if ((this.renewed[i]!.seconds += dt) >= 1.6) this.renewed.splice(i, 1);
    }
    for (const fall of [...this.falling]) {
      const { view: { group, bounds, base, building: b } } = fall;
      fall.seconds += dt;
      const part = fall.seconds / 1.8;
      group.position.y = base - bounds.max.y * part * part;
      group.rotation.z = 0.12 * part;
      for (let i = 0; i < 14; i++) {
        const angle = i * 2.4;
        const out = (0.6 + 0.5 * part) * (b.halfX / SCALE);
        effects.puff(group.position.x + Math.cos(angle) * out, base + 0.15 + (i % 3) * 0.2 * part, group.position.z + Math.sin(angle) * out, 2.6 * Math.sin(Math.PI * Math.min(1, part * 0.95 + 0.05)), 0xa8957a);
      }
      if (part < 1) continue;
      this.scene.remove(group);
      this.falling.splice(this.falling.indexOf(fall), 1);
    }
  }

  /** What is only planned, see-through and blue. */
  showPlans(plans: SimBuilding[]): void {
    const known = plans.map((p) => p.id).join();
    if (known === this.plansKnown) return;
    this.plansKnown = known;
    this.planned.clear();
    for (const p of plans) {
      const { id, owner, type, x, z, turns } = p;
      const model = type === 'wall' || BARRIERS.includes(type) ? this.wallModel(owner, neighbours(likeWalls([...plans, ...this.drawn()].filter((b) => b.owner === owner), type))(p), type) : this.template(owner, type, 0, false).clone(true);
      for (const mesh of meshes(model)) {
        mesh.material = this.planModel;
        mesh.castShadow = mesh.receiveShadow = false;
      }
      const group = new THREE.Group().add(model);
      group.position.set(x / SCALE, type === 'dock' || type === 'bridge' ? 0 : baseHeight(x / SCALE, z / SCALE, p.halfX / SCALE, p.halfZ / SCALE), z / SCALE);
      group.rotation.y = (turns * Math.PI) / 2;
      group.userData.building = id;
      this.planned.add(group);
    }
  }

  /** Preview at the pointer: green, red, or blue where it will have to wait. */
  showGhost(civ: Civ, type: BuildingType, x: number, z: number, turns: number, allowed: boolean, waits = false): void {
    const variant = this.nextVariant(civ, type);
    const shore = type === 'mill' ? this.waterside(x, z) : null;
    const key = `${civ}|${type}|${variant}|${this.age[civ]}|${shore !== null}`;
    if (key !== this.ghostKey) {
      this.ghostKey = key;
      const model = this.template(civ, type, variant, shore !== null).clone(true);
      for (const mesh of meshes(model)) {
        mesh.material = this.ghostModel;
        mesh.castShadow = mesh.receiveShadow = false;
      }
      this.ghost.clear();
      this.ghost.add(model, this.ghostGround);
      const [w, d] = BUILDINGS[civ][type].size;
      this.ghostGround.scale.set(w, 1, d);
    }
    const colour = !allowed ? BAD : waits ? PLAN : GOOD;
    this.ghostModel.color.set(colour);
    this.ghostGround.material.color.set(colour);
    const [halfX, halfZ] = groundOf(BUILDINGS[civ][type].size, turns).map((n) => n / SCALE) as [number, number];
    const base = type === 'dock' || type === 'bridge' ? 0 : baseHeight(x / SCALE, z / SCALE, halfX, halfZ);
    this.ghost.position.set(x / SCALE, base, z / SCALE);
    this.ghostGround.position.y = 0.03 + topHeight(x / SCALE, z / SCALE, halfX, halfZ) - base;
    this.ghost.rotation.y = ((shore ?? turns) * Math.PI) / 2;
    this.ghost.visible = true;
  }

  /** Preview of a wall; pieces that cannot stand there are red. */
  showLine(cells: { x: number; z: number; allowed: boolean; waits: boolean }[]): void {
    this.line.count = Math.min(LINE_LIMIT, cells.length);
    cells.slice(0, LINE_LIMIT).forEach(({ x, z, allowed, waits }, i) => {
      this.line.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x / SCALE, baseHeight(x / SCALE, z / SCALE, 0.5, 0.5), z / SCALE));
      this.line.setColorAt(i, new THREE.Color(!allowed ? BAD : waits ? PLAN : GOOD));
    });
    this.line.instanceMatrix.needsUpdate = true;
    if (this.line.instanceColor) this.line.instanceColor.needsUpdate = true;
  }

  private readonly stamp = new THREE.Group();
  private stampKey = '';
  private readonly stampModels = Object.fromEntries((['fits', 'waits', 'blocked'] as const).map((how) => [how, new THREE.MeshLambertMaterial({ color: { fits: GOOD, waits: PLAN, blocked: BAD }[how], transparent: true, opacity: 0.55, depthWrite: false })])) as Record<'fits' | 'waits' | 'blocked', THREE.MeshLambertMaterial>;
  /** Preview of many buildings at once; walls already join as they will. */
  showStamp(civ: Civ, pieces: { building: BuildingType; x: number; z: number; turns: number; how: 'fits' | 'waits' | 'blocked' }[]): void {
    this.stamp.visible = pieces.length > 0;
    const [first] = pieces;
    if (!first) return;
    // the same wherever it is held
    const key = `${civ}|${this.age[civ]}|${pieces.map((p) => `${p.building},${p.x - first.x},${p.z - first.z},${p.turns}`).join('|')}`;
    if (key !== this.stampKey) {
      this.stampKey = key;
      this.stamp.clear();
      const all = pieces.map(({ building: type, x, z, turns }) => ({ type, x, z, turns }));
      for (const p of all) {
        const model = p.type === 'wall' || BARRIERS.includes(p.type) ? this.wallModel(civ, neighbours(likeWalls(all, p.type))(p), p.type) : this.template(civ, p.type, 0, false).clone(true);
        for (const mesh of meshes(model)) mesh.castShadow = mesh.receiveShadow = false;
        this.stamp.add(new THREE.Group().add(model));
      }
    }
    if (!this.stamp.parent) this.scene.add(this.stamp);
    pieces.forEach(({ building: type, x, z, turns, how }, i) => {
      const group = this.stamp.children[i]!;
      const [halfX, halfZ] = groundOf(BUILDINGS[civ][type].size, turns).map((n) => n / SCALE) as [number, number];
      group.position.set(x / SCALE, type === 'dock' ? 0 : baseHeight(x / SCALE, z / SCALE, halfX, halfZ), z / SCALE);
      group.rotation.y = (turns * Math.PI) / 2;
      if (group.userData.how === how) return;
      group.userData.how = how;
      for (const mesh of meshes(group)) mesh.material = this.stampModels[how];
    });
  }
  hideGhost(): void {
    this.ghost.visible = false;
  }

  /** The other pieces of a chosen line get the same frame. */
  private markLine(pieces: readonly SimBuilding[]): void {
    while (this.frames.length < pieces.length) {
      const frame = this.outline.clone();
      this.frames.push(frame);
      this.scene.add(frame);
    }
    this.frames.forEach((frame, i) => {
      const piece = pieces[i];
      frame.visible = piece !== undefined;
      if (!piece) return;
      const place = [piece.x / SCALE, piece.z / SCALE, piece.halfX / SCALE, piece.halfZ / SCALE] as const;
      frame.position.set(place[0], topHeight(...place) + 0.04, place[1]);
      frame.scale.set(place[2], 1, place[3]);
    });
  }

  /** `picture`: of whom a flag of its own is for. */
  select(building: SimBuilding | undefined, picture: (kind: string) => string = () => '', line: readonly SimBuilding[] = []): void {
    this.markLine(line.filter((b) => b !== building));
    const flags = Object.entries(building?.rallies ?? {}).map(([kind, goal]) => [picture(kind), goal] as const);
    for (const [src, mark] of this.own) mark.visible = flags.some(([wanted]) => wanted === src);
    for (const [src, { x, z }] of flags) {
      let mark = this.own.get(src);
      if (!mark) {
        mark = this.rally.clone().add(badge(src));
        mark.visible = true;
        this.own.set(src, mark);
        this.scene.add(mark);
      }
      mark.position.set(x / SCALE, groundHeight(x / SCALE, z / SCALE), z / SCALE);
    }
    this.outline.visible = building !== undefined;
    this.rally.visible = Boolean(building?.rally);
    if (building?.rally) this.rally.position.set(building.rally.x / SCALE, groundHeight(building.rally.x / SCALE, building.rally.z / SCALE), building.rally.z / SCALE);
    if (!building) return;
    const place = [building.x / SCALE, building.z / SCALE, building.halfX / SCALE, building.halfZ / SCALE] as const;
    this.outline.position.set(place[0], topHeight(...place) + 0.04, place[1]);
    this.outline.scale.set(building.halfX / SCALE, 1, building.halfZ / SCALE);
  }

  /** Building under the pointer: the model itself, or the ground of its site. */
  pick(raycaster: THREE.Raycaster, ground: { x: number; z: number } | null): number | null {
    const hit = raycaster.intersectObjects([...[...this.views.values()].map((v) => v.group), ...this.planned.children], true)[0];
    for (let o: THREE.Object3D | null = hit?.object ?? null; o; o = o.parent) {
      if (typeof o.userData.building === 'number') return o.userData.building;
    }
    if (!ground) return null;
    const inside = [...this.views.values()].find(({ building: b }) =>
      Math.abs(ground.x * SCALE - b.x) < b.halfX && Math.abs(ground.z * SCALE - b.z) < b.halfZ);
    return inside?.building.id ?? null;
  }

  /** One finished model per type, for the pictures in the command field. */
  examples(): Map<string, THREE.Object3D> {
    return new Map([...this.templates].filter(([key]) => !/\|(post|door|empty|rim|water)$/.test(key)).map(([key, models]) => [key, models[0]!]));
  }

  /** Two pieces of a ditch with earth around them: one alone looks like a plate. */
  ditch(civ: Civ): THREE.Group {
    const whole = new THREE.Group();
    for (const side of [-1, 1]) {
      const piece = new THREE.Group().add(this.templates.get(`${civ}|trench`)![0]!.clone(true));
      for (const turn of [0, side < 0 ? 1 : 3, 2]) {
        const rim = this.templates.get(`${civ}|trench|rim`)![0]!.clone(true);
        rim.rotation.y = (turn * Math.PI) / 2;
        piece.add(rim);
      }
      piece.position.x = side / 2;
      whole.add(piece);
    }
    return whole;
  }

  private template(civ: Civ, type: BuildingType, variant: number, wet = false): THREE.Group {
    const models = lookOf(this.templates, `${civ}|${type}${wet ? '|water' : ''}`, this.age[civ])!;
    return models[variant % models.length]!;
  }

  /** Houses take turns, so the preview already shows the one that will be built. */
  private nextVariant(civ: Civ, type: BuildingType): number {
    return [...this.views.values()].filter((v) => v.building.owner === civ && v.building.type === type).length;
  }

  private add(building: SimBuilding): View {
    const { owner, type, turns } = building;
    const variant = this.nextVariant(owner, type);
    const shore = type === 'mill' ? this.waterside(building.x, building.z) : null;
    const model = this.template(owner, type, variant, shore !== null).clone(true);
    const group = new THREE.Group();
    const bounds = new THREE.Box3().setFromObject(model);
    group.add(model);
    const base = type === 'dock' || type === 'bridge' ? 0 : baseHeight(building.x / SCALE, building.z / SCALE, building.halfX / SCALE, building.halfZ / SCALE);
    group.position.set(building.x / SCALE, base, building.z / SCALE);
    group.rotation.y = ((shore ?? turns) * Math.PI) / 2;
    if (type === 'trench' || type === 'pit' || type === 'stakes' || type === 'wire' || type === 'caltrops' || type === 'moat') layDown(group, building.x / SCALE, building.z / SCALE);
    group.userData.building = building.id;
    this.scene.add(group);
    const view: View = { building, age: this.age[owner], variant, group, model, bounds, base, stage: building.done ? STAGES : -1, hearths: null, heat: 0, joined: '', door: null, turning: model.getObjectByName('turning') ?? null, light: model.getObjectByName('light') ?? null, site: null, seen: true };
    if (isGate(type)) {
      view.door = this.templates.get(`${owner}|${type === 'postern' || type === 'drawbridge' ? type : 'gate'}|door`)![0]!.clone(true);
      view.door.visible = false;
      if (type === 'drawbridge') { view.door.position.set(-0.46, 0.12, 0); view.door.rotation.z = building.raised ? 1.45 : 0; }
      group.add(view.door);
    }
    this.views.set(building.id, view);
    return view;
  }

  /** The same building in the manner of the new age. */
  private renew(view: View): void {
    const { building: { owner, type, x, z } } = view;
    const before = view.age;
    view.age = this.age[owner];
    if (type === 'mill' && this.waterside(x, z) !== null) return;
    if (lookOf(this.templates, `${owner}|${type}`, view.age) === lookOf(this.templates, `${owner}|${type}`, before)) return;
    this.replaceModel(view, this.template(owner, type, view.variant).clone(true));
    this.renewed.push({ view, seconds: 0 });
  }

  private replaceModel(view: View, model: THREE.Group): void {
    this.endSite(view);
    view.group.remove(view.model);
    view.model = model;
    view.turning = model.getObjectByName('turning') ?? null;
    view.light = model.getObjectByName('light') ?? null;
    view.bounds = new THREE.Box3().setFromObject(model);
    view.hearths = null;
    view.stage = view.building.done ? STAGES : -1;
    view.group.add(model);
  }

  /** The model cut off at the height reached so far, inside a scaffold. */
  private showSite(view: View): void {
    if (!view.site) {
      const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
      const finished = new Map<THREE.Mesh, THREE.Material>();
      for (const mesh of meshes(view.model)) {
        const own = mesh.material as THREE.Material;
        finished.set(mesh, own);
        const material = teamMaterial(sourceMaterials.get(own)!, TEAMS[view.building.owner]!, true, bannerTexture(view.building.owner));
        // both sides, because one looks into the open shell from above
        Object.assign(material, { clippingPlanes: [clip], clipShadows: true, side: THREE.DoubleSide });
        material.color.multiplyScalar(0.8); // bare walls, and the open inside must not glare
        mesh.material = material;
      }
      view.site = { clip, frame: new THREE.Group(), finished };
      view.group.add(view.site.frame);
    }
    const { site, bounds, stage } = view;
    const height = bounds.max.y * (stage / STAGES);
    site.clip.constant = view.base + height;
    view.model.visible = stage > 0;
    this.clearFrame(site.frame);
    site.frame.add(...drawSite(bounds, height, stage).slice(['dock', 'bridge'].includes(view.building.type) ? 1 : 0)); // no earth on the water
  }

  private endSite(view: View): void {
    if (!view.site) return;
    for (const [mesh, material] of view.site.finished) {
      (mesh.material as THREE.Material).dispose();
      mesh.material = material;
    }
    this.clearFrame(view.site.frame);
    view.group.remove(view.site.frame);
    view.model.visible = true;
    view.site = null;
  }

  private clearFrame(frame: THREE.Group): void {
    for (const mesh of meshes(frame)) mesh.geometry.dispose();
    frame.clear();
  }
}

/** A mill with what turns on it. */
async function millModel(file: string, civ: Civ): Promise<THREE.Group> {
  const { part, at, turn, speed } = hubOf(file);
  const [house, turning] = await Promise.all([placeModel(file, 1, civ), placeModel(`own:${part}`, 1, civ)]);
  const axle = new THREE.Group();
  axle.position.set(...at);
  axle.rotation.y = turn;
  turning.name = 'turning';
  turning.userData.speed = speed;
  axle.add(turning);
  const mill = new THREE.Group();
  mill.add(house, axle);
  return mill;
}

/** Three points on top of a building, apart from each other, the highest first but no flag poles. */
function roofPoints({ group, bounds, base, building: b }: View): THREE.Vector3[] {
  if (b.type === 'farm') return Array.from({ length: 16 }, (_, i) => {
    // from one corner over the whole field
    const [row, k] = [Math.floor(i / 4), i % 4];
    const [x, z] = [(b.x + ((row - 1.5) / 2 + 0.06 * Math.sin(i * 5)) * b.halfX) / SCALE, (b.z + ((k - 1.5) / 2 + 0.06 * Math.sin(i * 3)) * b.halfZ) / SCALE];
    return new THREE.Vector3(x, groundHeight(x, z) + 0.1, z);
  });
  const down = new THREE.Raycaster();
  const hits: THREE.Vector3[] = [];
  for (let i = -3; i <= 3; i++) {
    for (let k = -3; k <= 3; k++) {
      const above = new THREE.Vector3((b.x + (i / 4) * b.halfX) / SCALE, base + bounds.max.y + 1, (b.z + (k / 4) * b.halfZ) / SCALE);
      down.set(above, new THREE.Vector3(0, -1, 0));
      const hit = down.intersectObject(group, true)[0];
      if (hit) hits.push(hit.point);
    }
  }
  hits.sort((p, q) => q.y - p.y);
  const chosen: THREE.Vector3[] = [];
  for (const p of hits) if (chosen.length < 9 && chosen.every((q) => q.distanceTo(p) > 0.5)) chosen.push(p);
  return chosen;
}

function drawSite(bounds: THREE.Box3, height: number, stage: number): THREE.Object3D[] {
  const { min, max } = bounds;
  const [cx, cz] = [(min.x + max.x) / 2, (min.z + max.z) / 2];
  const [w, d] = [max.x - min.x, max.z - min.z];
  const ground = new Builder(3);
  ground.box('stone', cx, 0, cz, w + 0.12, 0.05, d + 0.12, 1.3);
  const wood = new Builder(5);
  const top = Math.max(0.3, Math.min(max.y, height + 0.28));
  const [x0, x1, z0, z1] = [min.x - 0.12, max.x + 0.12, min.z - 0.12, max.z + 0.12];
  const columns = Math.max(1, Math.round(w / 0.7));
  const rows = Math.max(1, Math.round(d / 0.7));
  for (let i = 0; i <= columns; i++) for (const z of [z0, z1]) wood.box('timber', x0 + ((x1 - x0) * i) / columns, 0, z, 0.035, top, 0.035);
  for (let i = 1; i < rows; i++) for (const x of [x0, x1]) wood.box('timber', x, 0, z0 + ((z1 - z0) * i) / rows, 0.035, top, 0.035);
  if (stage === 0) {
    // stakes with rails mark out the plan, beams lie ready
    for (const z of [z0, z1]) wood.box('timber', cx, 0.2, z, x1 - x0, 0.025, 0.02);
    for (const x of [x0, x1]) wood.box('timber', x, 0.2, cz, 0.02, 0.025, z1 - z0);
    for (let i = 0; i < 4; i++) wood.box('timber', cx, 0.05, cz + (i - 1.5) * 0.09, w * 0.5, 0.06, 0.06, 0.85 + i * 0.08);
  }
  for (let y = 0.36; y < top; y += 0.36) {
    for (const z of [z0, z1]) wood.box('planks', cx, y, z, x1 - x0 + 0.08, 0.025, 0.1);
    for (const x of [x0, x1]) wood.box('planks', x, y, cz, 0.1, 0.025, z1 - z0 + 0.08);
  }
  const parts = [ground.build(() => EARTH), wood.build(() => WOOD)];
  for (const part of parts) for (const mesh of meshes(part)) mesh.castShadow = mesh.receiveShadow = true;
  return parts;
}
