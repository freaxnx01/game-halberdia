import type * as THREE from 'three';
import type { Clip } from '../animation';
import { OWN_FIGURES, wrapUp } from './figures';
import { isWinter } from '../season';
import { crewPose, cyclePose, drawnPose, DECK, enginePose, GEAR_JOINT, humanPose, riderPose, timingOf, type Motion } from './motions';
import { canForm } from '../sim/forms';
import { FIGHTERS, type Civ } from '../sim/rules';
import { PIECES, Sculptor, type Mould } from './sculptor';
import { CREW, CYCLIST, HORSE_CREW, HUMAN, machineBones, poseMatrices, RIDER, type BoneSpec, isHorse } from './skeleton';

export interface BakedPart {
  team: boolean;
  /** Shows the banner of the side. */
  flag: boolean;
  positions: Float32Array<ArrayBuffer>;
  normals: Int8Array<ArrayBuffer>;
  uv: Float32Array;
  colour: Float32Array;
  /** See PIECES; missing where everything is always shown. */
  piece?: Float32Array;
  lods: Uint32Array[];
}

const MOTIONS: Motion[] = ['idle', 'walk', 'attack', 'death'];

/** Can he stand in a shield wall or a hedge of pikes? */
function braces(name: string): boolean {
  const at = name.lastIndexOf('_');
  const [kind, civ] = [name.slice(0, at), name.slice(at + 1) as Civ];
  return civ in FIGHTERS && (canForm(civ, kind, 'wall') || canForm(civ, kind, 'hedge'));
}

/** Pose the figure for every frame of every motion and store the result; `still`: only as it stands. */
export function bakeFigure(name: string, still = false): { parts: BakedPart[]; clips: Record<string, Clip> } {
  // a gun with a burst barrel is the same gun otherwise
  const burst = name.startsWith('burst_');
  const spec = OWN_FIGURES[burst ? name.slice(6) : name];
  if (!spec) throw new Error(`Eigene Figur ${name} fehlt`);
  const sculptor = new Sculptor();
  sculptor.burst = burst;
  spec.sculpt(sculptor);
  if (isWinter && !spec.machine && spec.fighting !== 'cannon') wrapUp(sculptor, name);
  const bones: BoneSpec[] = [...(spec.machine ? machineBones(spec.machine) : spec.cycle ? CYCLIST : spec.drawn ? HORSE_CREW() : spec.mounted ? RIDER : spec.fighting === 'cannon' ? CREW : HUMAN), ['gear', 'chest', GEAR_JOINT]];

  const clips: Record<string, Clip> = {};
  const poses: Map<string, THREE.Matrix4>[] = [];
  // only citizens cut up animals and pick berries, and only some stand in a wall of shields or pikes
  for (const motion of still ? ['idle' as const] : [...MOTIONS, ...(spec.mounted && !spec.machine ? ['gallop' as const] : []), ...(spec.fighting === 'tool' && !spec.mounted && !spec.machine ? ['kneel' as const, 'gather' as const, name.endsWith('ottomans') ? 'lounge' as const : 'sit' as const] : []), ...(braces(name) ? ['brace' as const] : [])]) {
    const { frames: all, ms, loop } = timingOf(spec.fighting, motion);
    const frames = still ? 1 : all;
    clips[motion] = { start: poses.length, end: poses.length + frames - 1, frameMs: ms };
    for (let i = 0; i < frames; i++) {
      const t = i / (loop ? frames : frames - 1);
      poses.push(poseMatrices(bones, spec.machine ? enginePose(spec.machine, motion, t) : spec.cycle ? cyclePose(motion, t) : spec.drawn ? drawnPose(motion, t) : spec.mounted ? riderPose(motion, t, spec.fighting) : spec.fighting === 'cannon' ? crewPose(motion, t, spec.crew) : humanPose(spec.fighting, motion, t)));
    }
  }

  const moulds: [Mould, boolean][] = [[sculptor.body, false], [sculptor.team, true], ...(sculptor.flag.position.length ? [[sculptor.flag, false] as [Mould, boolean]] : [])];
  // a horse can go on alone when its rider has fallen
  const horsed = bones.some(([name]) => name === 'horse');
  if (horsed) for (const [mould] of moulds) mould.piece.splice(0, Infinity, ...mould.weights.map((weights) => PIECES.indexOf(isHorse(weights[0]![0]) ? 'horse' : 'rider')));
  const parts = moulds.map(([mould, team]): BakedPart => {
    const size = mould.position.length / 3;
    return {
      team, flag: mould === sculptor.flag, positions: new Float32Array(size * poses.length * 4), normals: new Int8Array(size * poses.length * 4),
      uv: new Float32Array(mould.uv), colour: new Float32Array(mould.colour), ...(mould.piece.some(Boolean) ? { piece: new Float32Array(mould.piece) } : {}),
      lods: [mould.fine, mould.fine, mould.coarse, mould.coarse].map((l) => new Uint32Array(l)),
    };
  });
  // who stands on the ground by himself: a man with his horse, the second man, or the gun, which is there already
  const groups = moulds.map(([mould]) => mould.weights.map((weights) => {
    const bone = weights[0]![0];
    return ['gun', 'wheels', 'front', 'back', 'arm', 'bike', 'spinF', 'spinB', 'crank'].includes(bone) ? 2 : (spec.machine || spec.drawn) && isHorse(bone) ? 3 : bone.endsWith('2') ? 1 : 0;
  }));
  // Everything from here on runs for every vertex in every frame, some ten million times at the start of a game: plain numbers only.
  const names = [...poses[0]!.keys()];
  const forms = moulds.map(([mould], m) => prepare(mould, names, groups[m]!));
  const matrices = new Float64Array(names.length * 12);
  const ground = [0, 0, 0, 0];
  poses.forEach((pose, frame) => {
    names.forEach((bone, b) => {
      const e = pose.get(bone)!.elements;
      for (let k = 0; k < 4; k++) for (let row = 0; row < 3; row++) matrices[b * 12 + k * 3 + row] = e[k * 4 + row]!;
    });
    ground[0] = ground[1] = ground[3] = Infinity;
    ground[2] = 0;
    for (const form of forms) {
      skin(form, matrices);
      const { points, group, stands } = form;
      for (let i = 0; i < group.length; i++) if (stands[i] && points[i * 3 + 1]! < ground[group[i]!]!) ground[group[i]!] = points[i * 3 + 1]!;
    }
    if ((spec.cycle || spec.drawn) && frame >= clips.walk!.start && frame <= clips.walk!.end) ground[0] = ground[1] = 0; // they sit
    // on a ship they stand on deck, and sink with it
    const falls = clips.death && frame >= clips.death.start ? (frame - clips.death.start) / (clips.death.end - clips.death.start) : 0;
    (spec.machine ? DECK[spec.machine] ?? [] : []).forEach((height, man) => { ground[man]! -= height * (1 - falls); });
    forms.forEach((form, m) => {
      smoothNormals(form);
      const { points, normals, group } = form;
      const { positions, normals: packed } = parts[m]!;
      for (let i = 0, from = 0, at = frame * group.length * 4; i < group.length; i++, from += 3, at += 4) {
        positions[at] = points[from]!;
        // stand on the ground; a dropped weapon must not sink into it
        positions[at + 1] = Math.max(0.006, points[from + 1]! - ground[group[i]!]!);
        positions[at + 2] = points[from + 2]!;
        positions[at + 3] = 1;
        packed[at] = Math.round(normals[from]! * 127);
        packed[at + 1] = Math.round(normals[from + 1]! * 127);
        packed[at + 2] = Math.round(normals[from + 2]! * 127);
      }
    });
  });
  return { parts, clips };
}

/** A mould as rows of numbers, with room for one pose. */
function prepare(mould: Mould, names: string[], groups: number[]) {
  const size = mould.weights.length;
  const first = new Uint32Array(size + 1);
  mould.weights.forEach((weights, i) => { first[i + 1] = first[i]! + weights.length; });
  const [bones, weights] = [new Uint16Array(first[size]!), new Float64Array(first[size]!)];
  mould.weights.forEach((all, i) => all.forEach(([bone, weight], k) => {
    const b = names.indexOf(bone);
    if (b < 0) throw new Error(`Knochen ${bone} fehlt`);
    bones[first[i]! + k] = b;
    weights[first[i]! + k] = weight;
  }));
  return {
    rest: new Float64Array(mould.position), first, bones, weights, fine: new Uint32Array(mould.fine), seams: new Uint32Array(mould.seams.flat()), group: new Uint8Array(groups),
    /** The lowest of these is on the ground. */
    stands: new Uint8Array(mould.prop.map((prop, i) => Number(!prop && groups[i] !== 2))),
    points: new Float32Array(size * 3), normals: new Float32Array(size * 3),
  };
}
type Form = ReturnType<typeof prepare>;

function skin({ rest, first, bones, weights, points }: Form, matrices: Float64Array): void {
  for (let i = 0, at = 0; at < points.length; i++, at += 3) {
    const x = rest[at]!, y = rest[at + 1]!, z = rest[at + 2]!;
    let sx = 0, sy = 0, sz = 0;
    for (let k = first[i]!; k < first[i + 1]!; k++) {
      const m = bones[k]! * 12, weight = weights[k]!;
      sx += (matrices[m]! * x + matrices[m + 3]! * y + matrices[m + 6]! * z + matrices[m + 9]!) * weight;
      sy += (matrices[m + 1]! * x + matrices[m + 4]! * y + matrices[m + 7]! * z + matrices[m + 10]!) * weight;
      sz += (matrices[m + 2]! * x + matrices[m + 5]! * y + matrices[m + 8]! * z + matrices[m + 11]!) * weight;
    }
    points[at] = sx;
    points[at + 1] = sy;
    points[at + 2] = sz;
  }
}

/** Area-weighted vertex normals, shared by vertices that sit in the same place (tube seams). */
function smoothNormals({ points, normals, fine, seams }: Form): void {
  normals.fill(0);
  for (let i = 0; i < fine.length; i += 3) {
    const a = fine[i]! * 3, b = fine[i + 1]! * 3, c = fine[i + 2]! * 3;
    const ax = points[a]!, ay = points[a + 1]!, az = points[a + 2]!;
    const ux = points[b]! - ax, uy = points[b + 1]! - ay, uz = points[b + 2]! - az;
    const vx = points[c]! - ax, vy = points[c + 1]! - ay, vz = points[c + 2]! - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    normals[a]! += nx; normals[a + 1]! += ny; normals[a + 2]! += nz;
    normals[b]! += nx; normals[b + 1]! += ny; normals[b + 2]! += nz;
    normals[c]! += nx; normals[c + 1]! += ny; normals[c + 2]! += nz;
  }
  for (let i = 0; i < seams.length; i += 2) {
    const a = seams[i]! * 3, b = seams[i + 1]! * 3;
    for (let k = 0; k < 3; k++) normals[a + k] = normals[b + k] = normals[a + k]! + normals[b + k]!;
  }
  for (let i = 0; i < normals.length; i += 3) {
    let x = normals[i]!, y = normals[i + 1]!, z = normals[i + 2]!;
    if (x * x + y * y + z * z < 1e-16) { x = 0; y = 1; z = 0; }
    const by = 1 / Math.sqrt(x * x + y * y + z * z);
    normals[i] = x * by;
    normals[i + 1] = y * by;
    normals[i + 2] = z * by;
  }
}
