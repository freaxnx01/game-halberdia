import * as THREE from 'three';
import { loadTexture, textured } from './assets';
import type { Effects } from './effects';
import { groundHeight } from './ground';
import { GAUGE, TRAIN } from './own/stations';
import { longOf, type Line } from './sim/rails';
import { RAIL, RAILGUN, SCALE, type Civ } from './sim/rules';
import type { Sim, SimBuilding } from './sim/sim';
import { laidOf, placeOn, STEP, trackOf, type Track } from './track';
import { placeModel } from './world';

/** Gravel, sleepers and rails in one piece, laid over the hills. `gaps`: where they are blown up, in map units along the track. */
function lay(track: Track, gaps: number[] = []): THREE.Mesh {
  const [position, colour, index]: [number[], number[], number[]] = [[], [], []];
  const tint = new THREE.Color();
  const path = laidOf(track);
  const begin = track.points.indexOf(path[0]!) * STEP;
  /** How near a gap is, from 0 (far) to 1 (right in it). */
  const torn = (i: number) => Math.max(0, ...gaps.map((at) => 1 - Math.abs(begin + i * STEP - at) / (RAIL.gap / SCALE + 0.3)));
  const inGap = (i: number) => gaps.some((at) => Math.abs(begin + i * STEP - at) < RAIL.gap / SCALE);
  const along = path.map((p, i) => (path[i + 1] ?? p).clone().sub(path[i - 1] ?? p).normalize());
  const corner = (i: number, side: number, up: number, hex: number, shade = 1) => {
    const [p, d] = [path[i]!, along[i]!];
    const [x, z] = [p.x - d.y * side, p.y + d.x * side];
    position.push(x, groundHeight(x, z) + up, z);
    tint.setHex(hex).multiplyScalar(shade);
    colour.push(tint.r, tint.g, tint.b);
  };
  const strip = (profile: [side: number, up: number][], hex: number, rough = 0, whole = true) => {
    const base = position.length / 3;
    path.forEach((_, i) => { for (const [side, up] of profile) corner(i, side, up, hex, (1 + rough * (((i * 7 + Math.round(side * 50)) % 5) / 5 - 0.4)) * (whole ? 1 - 0.72 * Math.min(1, torn(i) * 1.6) : 1)); });
    const n = profile.length;
    for (let i = 0; i + 1 < path.length; i++) if (whole || (!inGap(i) && !inGap(i + 1))) for (let k = 0; k + 1 < n; k++) {
      const [a, b, c, d] = [base + i * n + k, base + i * n + k + 1, base + (i + 1) * n + k, base + (i + 1) * n + k + 1];
      index.push(a, c, b, b, c, d);
    }
  };
  strip([[0.36, -0.03], [0.28, 0.022], [0, 0.026], [-0.28, 0.022], [-0.36, -0.03]], 0xa89c88, 0.3);
  // sleepers
  for (let i = 0; i < path.length; i++) {
    if (inGap(i) && i % 2) continue;
    const [p, d] = inGap(i) ? [path[i]!.clone().add(new THREE.Vector2(((i * 37) % 11) / 18 - 0.3, ((i * 53) % 13) / 18 - 0.34)), along[i]!.clone().rotateAround(new THREE.Vector2(), 0.5 + ((i * 29) % 7) / 4)] : [path[i]!, along[i]!];
    const base = position.length / 3;
    const shade = 0.8 + ((i * 13) % 7) / 18;
    for (const up of [0.026, 0.044]) for (const [a, side] of [[-0.036, -0.25], [0.036, -0.25], [0.036, 0.25], [-0.036, 0.25]] as const) {
      const [x, z] = [p.x + d.x * a - d.y * side, p.y + d.y * a + d.x * side];
      position.push(x, groundHeight(x, z) + up, z);
      tint.setHex(0x4a3420).multiplyScalar(shade * (up > 0.03 ? 1 : 0.6));
      colour.push(tint.r, tint.g, tint.b);
    }
    for (const face of [[4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]]) index.push(base + face[0]!, base + face[1]!, base + face[2]!, base + face[0]!, base + face[2]!, base + face[3]!);
  }
  for (const side of [-GAUGE, GAUGE]) strip([[side + 0.014, 0.04], [side + 0.012, 0.068], [side - 0.012, 0.068], [side - 0.014, 0.04]], 0x24211f, 0, false);
  // at both ends of a gap the rails are bent upwards and outwards
  path.forEach((p, i) => {
    for (const way of [-1, 1]) if (inGap(i) && path[i + way] && !inGap(i + way)) for (const side of [-1, 1]) {
      const d = along[i]!;
      const bend = Array.from({ length: 6 }, (_, k): [number, number, number, number] => {
        const s = 0.2 - k * 0.13;
        const out = side * (GAUGE + (k / 5) ** 2 * (side > 0 ? 0.24 : 0.1));
        const [x, z] = [p.x + d.x * s * way - d.y * out, p.y + d.y * s * way + d.x * out];
        return [x, groundHeight(x, z) + 0.054 + (k / 5) ** 2 * (side * way > 0 ? 0.42 : 0.2), z, k];
      });
      const base = position.length / 3;
      for (const [x, y, z] of bend) for (const [a, up] of [[0.014, 0], [0, 0.016], [-0.014, 0], [0, -0.016]] as const) {
        position.push(x - d.y * a, y + up, z + d.x * a);
        tint.setHex(0x2c2825);
        colour.push(tint.r, tint.g, tint.b);
      }
      for (let k = 0; k < 5; k++) for (let j = 0; j < 4; j++) {
        const [a, b] = [base + k * 4 + j, base + k * 4 + ((j + 1) % 4)];
        index.push(a, a + 4, b, b, a + 4, b + 4);
      }
    }
  });
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  shape.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  shape.setAttribute('uv', new THREE.Float32BufferAttribute(position.flatMap((_, i) => (i % 3 ? [] : [position[i]! / 0.75, position[i + 2]! / 0.75])), 2));
  shape.setIndex(index);
  shape.computeVertexNormals();
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  if (textured()) void loadTexture('stone.jpg').then((map) => { material.map = map; material.needsUpdate = true; });
  const mesh = new THREE.Mesh(shape, material);
  mesh.receiveShadow = true;
  return mesh;
}

/** The gun wagon takes the place of the last one. */
const CARS: [name: string, behind: number][] = [...TRAIN, ['gunwagon', RAILGUN.behind / SCALE], ['railgun', RAILGUN.behind / SCALE]];
/** So high is the floor on which the gun turns. */
const FLOOR = 0.258;

interface View { track: Track; rails: THREE.Mesh; cars: THREE.Group[]; seen: boolean; gaps: string }
/** Places along the way in the game are a bit longer than along the drawn track, whose corners are round. */
const gapsOf = ({ way, broken = [] }: Line, track: Track): number[] => broken.map(({ at }) => (at / longOf(way)) * track.long);

/** The rails between two stations, and the train on them. */
export class Railway {
  private readonly views = new Map<string, View>();
  /** Where the gun of each line points to, by station; without a target along the train. */
  readonly aims = new Map<number, { x: number; z: number }>();

  constructor(private readonly scene: THREE.Scene) {}

  /** `whistle`: a train leaves here, or has to brake. */
  update(sim: Sim, alpha: number, seconds: number, effects: Effects, sees: (x: number, z: number) => boolean, whistle: (x: number, z: number) => void): void {
    const lines = new Map([...sim.buildings.values()].filter((b): b is SimBuilding & { line: Line } => !!b.line).map((b) => [`${b.id}|${b.line.to}`, b]));
    for (const [key, view] of this.views) if (!lines.has(key)) {
      this.scene.remove(view.rails, ...view.cars);
      view.rails.geometry.dispose();
      this.views.delete(key);
    }
    for (const [key, b] of lines) {
      let view = this.views.get(key);
      if (!view) this.views.set(key, (view = this.begin(b.line, b.owner)));
      // blown up, or laid anew
      const gaps = (b.line.broken ?? []).map((g) => g.at).join();
      if (gaps !== view.gaps) {
        this.scene.remove(view.rails);
        view.rails.geometry.dispose();
        view.rails = lay(view.track, gapsOf(b.line, view.track));
        view.gaps = gaps;
        this.scene.add(view.rails);
      }
      this.drive(view, b, alpha, seconds, effects, sees, whistle);
    }
  }

  private begin(line: Line, civ: Civ): View {
    const track = trackOf(line.way);
    const rails = lay(track);
    this.scene.add(rails);
    const cars = CARS.map(([name]) => {
      const car = new THREE.Group();
      car.visible = false;
      void placeModel(`own:${name}`, 1, civ).then((model) => car.add(model.clone(true)));
      this.scene.add(car);
      return car;
    });
    return { track, rails, cars, seen: false, gaps: '' };
  }

  private drive(view: View, b: SimBuilding & { line: Line }, alpha: number, seconds: number, effects: Effects, sees: (x: number, z: number) => boolean, whistle: (x: number, z: number) => void): void {
    const { line } = b;
    const { track, cars, rails } = view;
    const total = longOf(line.way) / SCALE;
    const moves = line.wait === 0 && !line.held;
    const front = Math.max(RAIL.train / SCALE, Math.min(total, (line.at - (moves ? line.dir * RAIL.pace * (1 - alpha) : 0)) / SCALE)) * (track.long / total);
    // rails stay on the map once they were seen, the train does not
    if (!view.seen) view.seen = track.points.some((p, i) => i % 5 === 0 && sees(p.x, p.y));
    rails.visible = view.seen;
    CARS.forEach(([name, behind], i) => {
      const car = cars[i]!;
      const s = front - behind;
      const [back, ahead, here] = [placeOn(track, s - 0.35), placeOn(track, s + 0.35), placeOn(track, s)];
      const armed = line.gun !== undefined;
      car.visible = (name === 'truck' ? !armed : name === 'gunwagon' || name === 'railgun' ? armed : true) && sees(here.x, here.y);
      if (!car.visible) return;
      const [low, high] = [groundHeight(back.x, back.y), groundHeight(ahead.x, ahead.y)];
      car.position.set((back.x + ahead.x) / 2, (low + high) / 2, (back.y + ahead.y) / 2);
      car.rotation.set(0, Math.atan2(-(ahead.y - back.y), ahead.x - back.x), Math.atan2(high - low, back.distanceTo(ahead)), 'YXZ');
      if (moves) car.position.y += 0.004 * Math.sin(seconds * 21 + i * 2);
      const aim = this.aims.get(b.id);
      if (name === 'railgun') {
        car.position.y += FLOOR;
        // the fighting end looks backwards, away from the smoke
        const goal = aim ? Math.atan2(-(aim.z - car.position.z), aim.x - car.position.x) : car.rotation.y + Math.PI;
        const now = (car.userData.heading as number | undefined) ?? goal;
        const turn = Math.atan2(Math.sin(goal - now), Math.cos(goal - now));
        car.userData.heading = now + turn * 0.12;
        car.rotation.set(0, now + turn * 0.12, 0);
      }
      if (name !== 'engine') return;
      const [dx, dz] = [ahead.x - back.x, ahead.y - back.y].map((n) => n / Math.max(0.01, back.distanceTo(ahead))) as [number, number];
      const speed = moves ? (line.dir * RAIL.pace * 10) / SCALE : 0;
      effects.locomotive(car.position.x + dx * 0.58, car.position.y + 0.92, car.position.z + dz * 0.58, -dx * speed, -dz * speed, seconds, b.id);
      if ((line.wait === 12 || line.held === 1) && alpha < 0.5) whistle(car.position.x, car.position.z);
    });
  }
}
