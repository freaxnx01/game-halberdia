import * as THREE from 'three';
import { isHorse, type Machine, type P3, type Pose } from './skeleton';

export type Fighting = 'sword' | 'bow' | 'crossbow' | 'tool' | 'lance' | 'gun' | 'sabre' | 'cannon' | 'pike' | 'halberd' | 'greatsword' | 'grenade' | 'sling' | 'pipes' | 'drum' | 'trumpet' | 'carnyx';
export type Motion = 'idle' | 'walk' | 'attack' | 'death' | 'kneel' | 'gather' | 'brace' | 'sit' | 'lounge' | 'gallop';

/** Frames and speed; one-shot motions keep their last frame. */
export const TIMING: Record<Motion, { frames: number; ms: number; loop: boolean }> = {
  idle: { frames: 16, ms: 140, loop: true },
  walk: { frames: 16, ms: 58, loop: true },
  gallop: { frames: 14, ms: 42, loop: true },
  attack: { frames: 18, ms: 65, loop: false },
  death: { frames: 16, ms: 65, loop: false },
  kneel: { frames: 16, ms: 95, loop: true },
  gather: { frames: 24, ms: 110, loop: true },
  sit: { frames: 32, ms: 150, loop: true },
  lounge: { frames: 32, ms: 150, loop: true },
  brace: { frames: 8, ms: 260, loop: true },
};

/** The wheels need a longer way for one turn than legs for two steps. */
const ROLLING = { frames: 32, ms: 66, loop: true };
export const timingOf = (kind: Fighting, motion: Motion) => ((kind === 'cannon') && motion === 'walk' ? ROLLING : TIMING[motion]);

const { sin, cos, PI, max } = Math;
const lerp3 = (a: P3, b: P3, t: number): P3 => a.map((v, i) => v + (b[i]! - v) * t) as P3;

/** Blend poses along a timeline of [time, pose]. */
function keys(t: number, line: [number, Pose][]): Pose {
  let i = 0;
  while (i + 2 < line.length && t > line[i + 1]![0]) i++;
  const [t0, a] = line[i]!;
  const [t1, b] = line[i + 1]!;
  const k = THREE.MathUtils.smoothstep(t, t0, t1);
  const blend = (x: Record<string, P3> = {}, y: Record<string, P3> = {}) =>
    Object.fromEntries([...new Set([...Object.keys(x), ...Object.keys(y)])].map((n) => [n, lerp3(x[n] ?? [0, 0, 0], y[n] ?? [0, 0, 0], k)]));
  return { turn: blend(a.turn, b.turn), move: blend(a.move, b.move) };
}

/** How each fighter holds the arms while standing and walking. */
const HOLD: Record<Fighting, Record<string, P3>> = {
  sword: { armR: [12, 0, -14], foreR: [62, 0, 0], handR: [6, 0, 0], armL: [28, 0, 16], foreL: [72, -40, 0] },
  bow: { armR: [2, 0, -8], foreR: [16, 0, 0], armL: [16, 0, 12], foreL: [34, 0, 0], handL: [-8, 0, 78] },
  crossbow: { armR: [24, 0, -10], foreR: [78, 35, 0], armL: [38, 0, 8], foreL: [66, -40, 0], gear: [-38, 25, 0] },
  tool: { armR: [10, 0, -14], foreR: [70, 0, 0], handR: [14, 0, 0], armL: [0, 0, 8], foreL: [14, 0, 0] },
  grenade: { armR: [22, 0, -12], foreR: [84, 0, 0], handR: [0, 0, 0], armL: [8, 0, 10], foreL: [30, 0, 0] },
  // musicians: see `playing`
  pipes: {}, drum: {}, trumpet: {}, carnyx: {},
  // the strap hangs straight down
  sling: { armR: [10, 0, -14], foreR: [38, 0, 0], handR: [-44, 0, 6], armL: [4, 0, 9], foreL: [18, 0, 0] },
  lance: { armR: [14, 0, -14], foreR: [74, 0, 0], armL: [30, 0, 8], foreL: [52, -30, 0] },
  gun: { armR: [24, 0, -10], foreR: [78, 35, 0], armL: [38, 0, 8], foreL: [66, -40, 0], gear: [-52, 22, 0] },
  sabre: { armR: [26, 0, -20], foreR: [82, 0, 0], handR: [34, 0, 0], armL: [30, 0, 8], foreL: [52, -30, 0] },
  pike: { armR: [16, 0, -10], foreR: [58, 0, 0], armL: [4, 0, 9], foreL: [16, 0, 0], gear: [87, 0, 0] },
  halberd: { armR: [16, 0, -10], foreR: [58, 0, 0], armL: [4, 0, 9], foreL: [16, 0, 0], gear: [85, 0, 0] },
  // only for what is not in twoHanded below
  greatsword: { armR: [16, 0, -10], foreR: [58, 0, 0], armL: [4, 0, 9], foreL: [16, 0, 0], gear: [85, 0, 0] },
  cannon: { armR: [8, 0, -10], foreR: [20, 0, 0], armL: [8, 0, 10], foreL: [20, 0, 0] },
};

const SADDLE: Pose = {
  turn: { thighL: [58, 0, 27], shinL: [-62, 0, -8], thighR: [58, 0, -27], shinR: [-62, 0, 8], footL: [8, 0, -12], footR: [8, 0, 12] },
  move: { hips: [0, 0.63, -0.02] },
};

/** Where the great sword lies in the rest pose, and where along it the right and the left hand hold it. */
export const HILT: { at: P3; right: number; left: number } = { at: [-0.25, 1.1, 0], right: 0.11, left: -0.13 };
export const GEAR_JOINT: P3 = [-0.06, 1.24, 0.06];
const turned = ([forward, turn, tilt]: P3) => new THREE.Quaternion().setFromEuler(new THREE.Euler(...([-forward, turn, tilt].map(THREE.MathUtils.degToRad) as P3), 'YXZ'));
const anglesOf = (q: THREE.Quaternion): P3 => { const e = new THREE.Euler().setFromQuaternion(q, 'YXZ'); return [-e.x, e.y, e.z].map(THREE.MathUtils.radToDeg) as P3; };

/** Bends one arm so that its palm is at `to`, all seen from the chest; the elbow goes down and outwards. */
function reachFor(side: 1 | -1, to: THREE.Vector3): [arm: P3, fore: P3] {
  const shoulder = new THREE.Vector3(side * 0.2, 1.42, 0);
  const [upper, lower] = [new THREE.Vector3(side * 0.03, -0.28, 0), new THREE.Vector3(0, -0.3, 0.01)];
  const [a, b] = [upper.length(), lower.length()];
  const way = to.clone().sub(shoulder);
  const far = Math.min(way.length(), (a + b) * 0.995);
  way.normalize();
  const along = (a * a - b * b + far * far) / (2 * far);
  const out = new THREE.Vector3(side * 0.8, -1, -0.25);
  out.addScaledVector(way, -out.dot(way)).normalize();
  const elbow = way.clone().multiplyScalar(along).addScaledVector(out, Math.sqrt(max(0, a * a - along * along)));
  const arm = new THREE.Quaternion().setFromUnitVectors(upper.clone().normalize(), elbow.clone().normalize());
  const fore = new THREE.Quaternion().setFromUnitVectors(lower.clone().normalize(), way.clone().multiplyScalar(far).sub(elbow).normalize());
  return [anglesOf(arm), anglesOf(arm.clone().invert().multiply(fore))];
}

/** Puts the hilt at `at` (from the chest, as in the rest pose) and both hands on it. */
function wield(body: Pose, at: P3, turn: P3): Pose {
  const q = turned(turn);
  const hand = (along: number) => new THREE.Vector3(0, 0, along).applyQuaternion(q).add(new THREE.Vector3(...at));
  const joint = new THREE.Vector3(...GEAR_JOINT);
  const move = new THREE.Vector3(...at).sub(joint).sub(new THREE.Vector3(...HILT.at).sub(joint).applyQuaternion(q));
  const [[armR, foreR], [armL, foreL]] = [reachFor(-1, hand(HILT.right)), reachFor(1, hand(HILT.left))];
  return { turn: { ...body.turn, armR, foreR, armL, foreL, handR: [0, 0, 0], handL: [0, 0, 0], gear: turn }, move: { ...body.move, gear: move.toArray() } };
}

/** A great sword needs both hands: before the body, over the shoulder when he walks, and swung from above. */
function twoHanded(motion: Motion, t: number): Pose {
  const body = humanPose('halberd', motion, t);
  const breath = sin(t * 2 * PI);
  if (motion === 'idle') return wield(body, [-0.07, 1.08 + 0.006 * breath, 0.27], [104 + breath, 48, 0]);
  if (motion === 'walk') return wield(body, [-0.1, 1.1 + 0.012 * sin(t * 4 * PI), 0.25], [126 + 2 * breath, 44, 0]);
  if (motion === 'attack') {
    const hold = (at: P3, gear: P3): Pose => ({ turn: { gear }, move: { at } });
    const { turn, move } = keys(t, [[0, hold([-0.07, 1.08, 0.27], [104, 48, 0])], [0.36, hold([-0.03, 1.72, 0.12], [152, 14, 0])], [0.56, hold([0, 1.16, 0.37], [2, -6, 0])], [0.72, hold([0.01, 1.08, 0.33], [-16, -12, 0])], [1, hold([-0.07, 1.08, 0.27], [104, 48, 0])]]);
    return wield({ turn: body.turn, move: {} }, move!.at!, turn.gear!);
  }
  // he lets go when he falls
  if (motion === 'death' && t < 0.25) return keys(t, [[0, twoHanded('idle', 0)], [0.25, humanPose('halberd', 'death', 0.25)]]);
  return body;
}

/** Where musicians have their hands, seen from the chest: on the pipe, above the skin of the drum, or at the mouth. */
export const HANDS = { pipes: { right: [-0.03, 1.02, 0.31], left: [0.03, 1.14, 0.27] }, drum: { right: [-0.1, 1.16, 0.3], left: [0.2, 1.16, 0.28] }, trumpet: { right: [-0.035, 1.56, 0.26], left: [0.03, 1.53, 0.42] }, carnyx: { right: [-0.035, 1.53, 0.26], left: [0.03, 1.54, 0.42] } } satisfies Record<string, Record<'right' | 'left', P3>>;
/** Where the instrument slips when he falls: along the body or beside it, never straight up. */
const DROPPED: Record<keyof typeof HANDS, { turn: P3; move: P3 }> = { pipes: { turn: [0, 0, 0], move: [0.12, 0, -0.12] }, drum: { turn: [0, 0, 0], move: [0.55, -0.1, -0.3] }, trumpet: { turn: [-84, 14, 0], move: [0.3, -0.2, -0.05] }, carnyx: { turn: [0, 0, 0], move: [0.38, -0.3, -0.5] } };
/** They stand and walk like the others, but their arms play, and the head stays at the mouthpiece. */
function playing(kind: keyof typeof HANDS, motion: Motion, t: number): Pose {
  const body = humanPose('tool', motion, t);
  if (motion === 'death') {
    const [k, { turn, move }] = [THREE.MathUtils.smoothstep(t, 0.15, 0.7), DROPPED[kind]];
    return { turn: { ...body.turn, gear: lerp3([0, 0, 0], turn, k) }, move: { ...body.move, gear: lerp3([0, 0, 0], move, k) } };
  }
  if (motion !== 'idle' && motion !== 'walk') return body;
  // so many strokes in one round, one hand after the other
  const beat = (late: number) => (kind === 'drum' ? 0.075 * max(0, sin((t * (motion === 'walk' ? 2 : 4) + late) * 2 * PI)) : 0);
  const at = ([x, y, z]: P3, up: number) => new THREE.Vector3(x, y + up, z);
  const [[armR, foreR], [armL, foreL]] = [reachFor(-1, at(HANDS[kind].right, beat(0))), reachFor(1, at(HANDS[kind].left, beat(0.5)))];
  const chest = body.turn.chest!;
  return { ...body, turn: { ...body.turn, armR, foreR, armL, foreL, handR: [0, 0, 0], handL: [0, 0, 0], chest: [chest[0], chest[1] * 0.4, 0], head: [kind === 'drum' ? -8 : 0, 0, 0] } };
}

/** `seated`: on a horse, where a gun hanging down would stick in its neck. */
export function humanPose(kind: Fighting, motion: Motion, t: number, seated = false): Pose {
  if (kind === 'greatsword') return twoHanded(motion, t);
  if (kind === 'pipes' || kind === 'drum' || kind === 'trumpet' || kind === 'carnyx') return playing(kind, motion, t);
  const phase = t * 2 * PI;
  const hold = seated && kind === 'gun' ? { ...HOLD.gun, gear: [52, 24, 0] as P3 } : HOLD[kind];
  const breath = sin(phase);
  const idle: Pose = {
    turn: {
      ...hold, chest: [-2 - breath * 1.2, 0, 0], head: [0, sin(phase) * 9, 0],
      thighL: [6, 0, 5], shinL: [-7, 0, -3], thighR: [-4, 0, -5], shinR: [-5, 0, 3], footL: [1, 12, 0], footR: [8, -14, 0],
      armR: [hold.armR![0] + breath * 1.5, 0, hold.armR![2]],
    },
  };
  if (motion === 'idle') return idle;
  if (motion === 'walk') {
    const step = sin(phase);
    const leg = (p: number): [P3, P3, P3] => {
      const swing = 27 * sin(p) + 3;
      const knee = 9 + 50 * max(0, cos(p + 0.25));
      return [[swing, 0, 0], [-knee, 0, 0], [knee - swing * 0.75 - 4 + 12 * -sin(p) * max(0, -cos(p)), 0, 0]];
    };
    const [thighL, shinL, footL] = leg(phase);
    const [thighR, shinR, footR] = leg(phase + PI);
    const swingR = kind === 'bow' ? 24 : 7;
    const swingL = kind === 'tool' ? 24 : 4;
    const add = (name: string, forward: number): P3 => [(hold[name]?.[0] ?? 0) + forward, hold[name]?.[1] ?? 0, hold[name]?.[2] ?? 0];
    return {
      turn: {
        ...hold, thighL, shinL, footL, thighR, shinR, footR,
        hips: [-3, step * 7, 0], chest: [-4, -step * 13, 0], head: [5, step * 6, 0],
        armR: add('armR', step * swingR), armL: add('armL', -step * swingL),
      },
    };
  }
  if (motion === 'attack') return attack(kind, idle, t);
  if (motion === 'kneel') {
    // on one knee over an animal: the left hand holds, the right one draws the knife
    const cut = sin(phase);
    return {
      turn: {
        hips: [-10, 0, 0], chest: [-34 + 3 * cut, 6 * cut, 0], head: [-4, 0, 0],
        thighL: [92, 0, 12], shinL: [-84, 0, 0], footL: [2, 0, 0], thighR: [0, 0, -8], shinR: [-82, 0, 0], footR: [-28, 0, 0],
        armL: [74, 0, -4], foreL: [22, 0, 0], armR: [58 + 13 * cut, 0, -4], foreR: [34 - 16 * cut, 0, 0], handR: [-20, 0, 0],
      },
    };
  }
  if (motion === 'gather') {
    // on both knees before a bush or a mushroom: one hand picks while the other one lays down what it has
    const right = (1 + sin(phase)) / 2;
    const arm = (out: number): [P3, P3] => [[34 + 44 * out, 0, 0], [58 - 40 * out, 0, 0]];
    const [[armR, foreR], [armL, foreL]] = [arm(right), arm(1 - right)];
    return {
      turn: {
        hips: [-8, 0, 0], chest: [-26 - 5 * cos(2 * phase), 9 * sin(phase), 0], head: [-8, 5 * sin(phase), 0],
        thighL: [10, 0, 9], shinL: [-94, 0, 0], footL: [-30, 0, 0], thighR: [10, 0, -9], shinR: [-94, 0, 0], footR: [-30, 0, 0],
        armR, foreR, armL, foreL, handR: [-14, 0, 0], handL: [-14, 0, 0],
      },
    };
  }
  if (motion === 'sit' || motion === 'lounge') {
    // on a bench, or with crossed legs on a cushion; now and then he drinks
    const sip = THREE.MathUtils.smoothstep(t, 0.45, 0.58) * (1 - THREE.MathUtils.smoothstep(t, 0.74, 0.88));
    const legs: Record<string, P3> = motion === 'sit' ? { thighL: [84, 0, 6], shinL: [-86, 0, 0], footL: [2, 0, 0], thighR: [84, 0, -6], shinR: [-80, 0, 0], footR: [-4, 0, 0] }
      : { thighL: [84, 0, 48], shinL: [-122, 0, -40], footL: [-20, 0, 0], thighR: [84, 0, -48], shinR: [-122, 0, 40], footR: [-20, 0, 0] };
    return {
      turn: {
        ...legs, hips: [0, 0, 0], chest: [-6 - breath + 9 * sip, sin(phase) * 5, 0], head: [-2 + 12 * sip, sin(phase * 2) * 16 * (1 - sip), 0],
        armL: [38, 0, 8], foreL: [54, -24, 0], armR: [34 + 26 * sip, 0, -8], foreR: [62 + 62 * sip, 22 * sip, 0], handR: [-6 + 12 * sip, 0, 0],
      },
    };
  }
  if (motion === 'brace') {
    const legs = { thighL: [40, 0, 7], shinL: [-46, 0, 0], footL: [6, 6, 0], thighR: [-14, 0, -9], shinR: [-26, 0, 0], footR: [30, -20, 0] } satisfies Record<string, P3>;
    if (kind === 'pike' || kind === 'halberd') return { turn: { ...legs, hips: [0, -24, 0], chest: [-8 - breath, 14, 0], head: [4, 10, 0], armR: [-24, 0, -14], foreR: [92, 0, 0], armL: [52, 0, -30], foreL: [38, -42, 0], gear: [6 + breath, 10, 0] } };
    if (kind === 'gun') return { turn: { ...legs, hips: [0, -26, 0], chest: [-8 - breath, 10, 0], head: [2, 14, 0], armR: [20, 0, -26], foreR: [92, 26, 0], armL: [58, 0, -8], foreL: [34, -20, 0], gear: [14 + breath, 14, 0] }, move: { gear: [0, 0.02, 0.12] } };
    // crouched behind the shield, only the eyes above it
    return { turn: { ...hold, ...legs, chest: [5 - breath, -34, 0], head: [-6, 32 + breath * 2, 0], armR: [58, 0, -24], foreR: [96, 0, 0], handR: [-30, 0, 0] } };
  }
  // a long gun falls along the body instead of standing up from it
  const drop: Record<string, P3> = kind === 'gun' ? { gear: [-84, 14, 0] } : kind === 'pike' || kind === 'halberd' ? { gear: [84, 10, 0] } : {};
  return keys(t, [
    [0, idle],
    [0.25, { turn: { ...hold, chest: [18, 12, 0], head: [16, 0, 0], armL: [30, 0, 60], armR: [40, 0, -55], thighL: [24, 0, 6], shinL: [-46, 0, 0], thighR: [10, 0, -6], shinR: [-50, 0, 0] } }],
    [0.62, { turn: { ...drop, hips: [62, 14, 0], chest: [10, 10, 0], head: [-14, 0, 0], armL: [60, 0, 80], foreL: [30, 0, 0], armR: [70, 0, -75], foreR: [40, 0, 0], thighL: [44, 0, 10], shinL: [-70, 0, 0], thighR: [20, 0, -10], shinR: [-50, 0, 0] } }],
    [0.82, { turn: { ...drop, hips: [92, 20, 0], chest: [-3, 6, 0], head: [6, 24, 0], armL: [10, 0, 96], foreL: [14, 0, 20], armR: [6, 0, -78], foreR: [10, 0, -34], handR: [-84, 0, 0], thighL: [26, 0, 14], shinL: [-46, 0, 0], thighR: [4, 0, -12], shinR: [-8, 0, 0], footL: [-30, 0, 0], footR: [-34, 0, 0] } }],
    [1, { turn: { ...drop, hips: [90, 20, 0], chest: [-2, 6, 0], head: [2, 32, 0], armL: [2, 0, 92], foreL: [8, 0, 24], armR: [0, 0, -74], foreR: [4, 0, -38], handR: [-90, 0, 0], thighL: [14, 0, 16], shinL: [-26, 0, 0], thighR: [0, 0, -12], shinR: [-4, 0, 0], footL: [-34, 0, 0], footR: [-38, 0, 0] } }],
  ]);
}

function attack(kind: Fighting, idle: Pose, t: number): Pose {
  const lunge = { thighL: [30, 0, 6], shinL: [-28, 0, 0], thighR: [-22, 0, -8], shinR: [-10, 0, 0], footR: [18, -20, 0] } satisfies Record<string, P3>;
  if (kind === 'sword' || kind === 'tool') {
    const left = kind === 'sword' ? { armL: idle.turn.armL!, foreL: idle.turn.foreL! } : { armL: [30, 0, 10] as P3, foreL: [50, 0, 0] as P3 };
    return keys(t, [
      [0, idle],
      [0.38, { turn: { ...left, chest: [12, -34, 0], head: [-6, 26, 0], armR: [158, 0, -22], foreR: [62, 0, 0], handR: [16, 0, 0], thighL: [14, 0, 6], shinL: [-22, 0, 0], thighR: [-8, 0, -8], shinR: [-14, 0, 0] } }],
      [0.58, { turn: { ...left, ...lunge, chest: [-24, 26, 0], head: [12, -14, 0], armR: [58, 0, 8], foreR: [10, 0, 0], handR: [-52, 0, 0] } }],
      [0.72, { turn: { ...left, ...lunge, chest: [-26, 32, 0], head: [14, -16, 0], armR: [36, 0, 18], foreR: [12, 0, 0], handR: [-60, 0, 0] } }],
      [1, idle],
    ]);
  }
  if (kind === 'bow') {
    // side-on to the target, left arm out, right hand pulls back to the cheek
    const stance = { hips: [0, -72, 0], head: [0, 66, 0], thighL: [0, 0, 13], thighR: [0, 0, -13], armL: [0, 0, 92], foreL: [0, 0, 0], handL: [0, 0, 0] } satisfies Record<string, P3>;
    const nock: Pose = { turn: { ...stance, armR: [72, 58, 0], foreR: [14, 0, 0] } };
    const drawn: Pose = { turn: { ...stance, chest: [0, -6, 0], armR: [0, 0, -96], foreR: [0, 0, 172] } };
    const loose: Pose = { turn: { ...stance, chest: [0, -8, 0], armR: [0, 0, -92], foreR: [0, 0, 118] } };
    return keys(t, [[0, idle], [0.24, nock], [0.52, drawn], [0.7, drawn], [0.76, loose], [1, idle]]);
  }
  if (kind === 'gun') {
    // raise, fire, a hard kick, then the butt goes down for loading
    const aim: Pose = { turn: { hips: [0, -26, 0], chest: [-3, 10, 0], head: [-6, 14, -8], armR: [50, 0, -36], foreR: [98, 30, 0], armL: [74, 0, -4], foreL: [26, -16, 0], thighL: [14, 0, 7], shinL: [-12, 0, 0], thighR: [-10, 0, -7], shinR: [-8, 0, 0], gear: [2, 14, 0] }, move: { gear: [0, 0.18, 0.02] } };
    const kick: Pose = { turn: { ...aim.turn, chest: [9, 10, 0], gear: [15, 14, 0] }, move: { gear: [0, 0.2, -0.09] } };
    const load: Pose = { turn: { ...HOLD.gun, chest: [-8, 0, 0], head: [-16, 0, 0], armR: [44, 0, -4], foreR: [70, 20, 0], gear: [58, 6, 0] }, move: { gear: [0, -0.22, 0.12] } };
    return keys(t, [[0, idle], [0.2, aim], [0.34, aim], [0.4, kick], [0.52, aim], [0.74, load], [0.88, load], [1, idle]]);
  }
  if (kind === 'pike') {
    // the pike comes down, both hands on it, and is pushed forward
    const level: Pose = { turn: { ...lunge, hips: [0, -24, 0], chest: [-8, 14, 0], head: [2, 10, 0], armR: [-24, 0, -14], foreR: [92, 0, 0], armL: [52, 0, -30], foreL: [38, -42, 0], gear: [6, 10, 0] } };
    const thrust: Pose = { turn: { ...level.turn, chest: [-20, 18, 0], armR: [26, 0, -10], foreR: [66, 0, 0], armL: [70, 0, -30], foreL: [16, -30, 0], gear: [18, 6, 0] }, move: { gear: [0, 0.02, 0.36] } };
    return keys(t, [[0, idle], [0.3, level], [0.42, thrust], [0.56, level], [0.64, level], [1, idle]]);
  }
  if (kind === 'halberd') {
    // back over the shoulder and down
    const raised: Pose = { turn: { chest: [12, -26, 0], head: [-6, 20, 0], armR: [120, 0, -20], foreR: [70, 0, 0], armL: [110, 0, -20], foreL: [60, -30, 0], thighL: [14, 0, 6], shinL: [-22, 0, 0], thighR: [-8, 0, -8], shinR: [-14, 0, 0], gear: [128, 0, 0] }, move: { gear: [0.06, 0.3, -0.04] } };
    const down: Pose = { turn: { ...lunge, chest: [-24, 22, 0], head: [12, -12, 0], armR: [30, 0, -4], foreR: [44, 0, 0], armL: [66, 0, -34], foreL: [20, -30, 0], gear: [8, -8, 0] }, move: { gear: [0.06, -0.04, 0.2] } };
    return keys(t, [[0, idle], [0.36, raised], [0.56, down], [0.72, down], [1, idle]]);
  }
  if (kind === 'sabre') {
    return keys(t, [
      [0, idle],
      [0.32, { turn: { ...idle.turn, chest: [8, -30, 0], armR: [165, 0, -26], foreR: [50, 0, 0], handR: [20, 0, 0] } }],
      [0.52, { turn: { ...idle.turn, chest: [-20, 24, -8], armR: [64, 0, -6], foreR: [14, 0, 0], handR: [-46, 0, 0] } }],
      [0.68, { turn: { ...idle.turn, chest: [-24, 30, -10], armR: [30, 0, 10], foreR: [12, 0, 0], handR: [-58, 0, 0] } }],
      [1, idle],
    ]);
  }
  if (kind === 'grenade') {
    // far back, over the head, and out of the hand; the other arm points where it shall go
    const back: Pose = { turn: { hips: [0, -30, 0], chest: [14, -16, 0], head: [-4, 40, 0], armR: [-46, 0, -34], foreR: [40, 0, 0], armL: [84, 0, 6], foreL: [10, 0, 0], thighL: [26, 0, 5], shinL: [-24, 0, 0], thighR: [-14, 0, -7], shinR: [-14, 0, 0] } };
    const over: Pose = { turn: { hips: [0, 4, 0], chest: [-8, 12, 0], head: [2, -8, 0], armR: [158, 0, -14], foreR: [34, 0, 0], armL: [30, 0, 12], foreL: [26, 0, 0], thighL: [26, 0, 5], shinL: [-26, 0, 0], thighR: [-20, 0, -6], shinR: [-18, 0, 0] } };
    const gone: Pose = { turn: { ...over.turn, hips: [0, 16, 0], chest: [-26, 22, 0], head: [16, -18, 0], armR: [54, 0, 4], foreR: [16, 0, 0], armL: [-6, 0, 16] } };
    return keys(t, [[0, idle], [0.34, back], [0.48, over], [0.6, gone], [0.74, gone], [1, idle]]);
  }
  if (kind === 'sling') {
    // twice round above the head, then one end goes loose; the other hand points where the stone shall go
    const legs = { thighL: [22, 0, 6], shinL: [-20, 0, 0], thighR: [-14, 0, -7], shinR: [-12, 0, 0] } satisfies Record<string, P3>;
    const up: Pose = { turn: { ...legs, hips: [0, -30, 0], chest: [6, -12, 0], head: [-4, 38, 0], armR: [128, 0, -26], foreR: [42, 0, 0], handR: [82, 0, 0], armL: [80, 0, 8], foreL: [8, 0, 0] } };
    const loose: Pose = { turn: { ...legs, thighL: [28, 0, 5], shinL: [-28, 0, 0], thighR: [-22, 0, -6], hips: [0, 6, 0], chest: [-16, 18, 0], head: [8, -14, 0], armR: [84, 0, -4], foreR: [12, 0, 0], handR: [10, 0, 0], armL: [10, 0, 16], foreL: [22, 0, 0] } };
    const pose = keys(t, [[0, idle], [0.14, up], [0.52, up], [0.62, loose], [0.76, loose], [1, idle]]);
    const round = THREE.MathUtils.clamp((t - 0.08) / 0.46, 0, 1) * 720;
    return { ...pose, turn: { ...pose.turn, handR: [pose.turn!.handR![0], round, pose.turn!.handR![2]] } };
  }
  if (kind === 'crossbow') {
    const aim: Pose = { turn: { hips: [0, -24, 0], chest: [-4, 10, 0], head: [-6, 12, -8], armR: [48, 0, -34], foreR: [98, 30, 0], armL: [70, 0, -4], foreL: [34, -20, 0], thighL: [14, 0, 7], shinL: [-12, 0, 0], thighR: [-10, 0, -7], shinR: [-8, 0, 0], gear: [2, 12, 0] }, move: { gear: [0, 0.17, 0.02] } };
    const kick: Pose = { turn: { ...aim.turn, chest: [4, 10, 0], gear: [8, 12, 0] }, move: { gear: [0, 0.18, -0.05] } };
    return keys(t, [[0, idle], [0.34, aim], [0.58, aim], [0.66, kick], [0.78, aim], [1, idle]]);
  }
  return keys(t, [
    [0, idle],
    [0.35, { turn: { ...idle.turn, chest: [8, -26, 0], armR: [-30, 0, -20], foreR: [88, 0, 0], handR: [-58, 0, 0] } }],
    [0.55, { turn: { ...idle.turn, chest: [-22, 20, 0], armR: [52, 0, -10], foreR: [26, 0, 0], handR: [-70, 0, 0] } }],
    [0.68, { turn: { ...idle.turn, chest: [-22, 20, 0], armR: [50, 0, -10], foreR: [28, 0, 0], handR: [-70, 0, 0] } }],
    [1, idle],
  ]);
}

/** Where the two men of a gun stand, seen from the point the unit is at. */
const POSTS: [name: string, at: P3, turn: number][] = [['', [-0.5, 0, -0.75], 14], ['2', [0.52, 0, -0.55], -12]];

/** The gun and its crew: pushing it, firing it, and falling beside it. */
const AT_MAXIM: typeof POSTS = [['', [0, 0, -0.72], 0], ['2', [0.62, 0, -0.12], -78]];
/** One knee on the ground, both hands at the gun. */
const KNEELING: Record<string, P3> = { chest: [-10, 0, 0], thighL: [86, 0, 8], shinL: [-88, 0, 0], footL: [2, 0, 0], thighR: [-6, 0, -5], shinR: [-92, 0, 0], footR: [-50, 0, 0], armR: [62, 0, 10], foreR: [30, 0, 0], armL: [62, 0, -10], foreL: [30, 0, 0] };
/** Angles of a limb with two parts so that its end reaches a point (upwards, forwards from the upper joint); `knee`: bends backwards. */
function bendTowards(up: number, ahead: number, upper: number, lower: number, knee: boolean): [number, number] {
  const far = Math.min(Math.hypot(up, ahead), (upper + lower) * 0.999);
  const deg = 180 / PI;
  const bend = PI - Math.acos((upper * upper + lower * lower - far * far) / (2 * upper * lower));
  const lift = Math.acos((upper * upper + far * far - lower * lower) / (2 * upper * far));
  const to = Math.atan2(ahead, -up);
  return knee ? [(to + lift) * deg, -bend * deg] : [(to - lift) * deg, bend * deg];
}

/** Pedals along with the rifle on his back; for everything else he gets off. */
export function cyclePose(motion: Motion, t: number): Pose {
  if (motion !== 'walk') {
    const own = humanPose('gun', motion, t);
    const falls = motion === 'death' ? max(0, Math.min(1, (t - 0.2) / 0.5)) : 0;
    return {
      turn: { ...own.turn, bike: [0, 0, -7 - 78 * falls * falls] },
      move: { ...own.move, hips: [(own.move?.hips?.[0] ?? 0) - 0.16, own.move?.hips?.[1] ?? 0, own.move?.hips?.[2] ?? 0], bike: [0.34, 0, 0] },
    };
  }
  const phase = t * 2 * PI;
  const lean = 24;
  const seat: P3 = [0, 0.05, -0.16];
  const turn: Record<string, P3> = { hips: [0, 0, 0], chest: [-lean, sin(phase) * 1.5, 0], head: [lean - 4, 0, 0], spinF: [-360 * t, 0, 0], spinB: [-360 * t, 0, 0], crank: [-360 * t, 0, 0], gear: [88, 0, 24] };
  for (const [side, offset] of [['L', 0], ['R', PI]] as const) {
    // the pedal goes forwards at the top
    const [up, ahead] = [0.3 + 0.16 * cos(phase + offset), 0.02 + 0.16 * sin(phase + offset)];
    const [thigh, shin] = bendTowards(up + 0.09 - (0.92 + seat[1]), ahead - 0.04 - seat[2], 0.42, 0.41, true);
    turn[`thigh${side}`] = [thigh, 0, 0];
    turn[`shin${side}`] = [shin, 0, 0];
    turn[`foot${side}`] = [-thigh - shin - 6, 0, 0];
    const back = (lean * PI) / 180;
    const [y, z] = [1.12 + seat[1] + 0.3 * cos(back), seat[2] + 0.3 * sin(back)];
    const [arm, fore] = bendTowards(1.07 - y, 0.36 - z, 0.28, 0.26, false);
    turn[`arm${side}`] = [arm + lean, 0, 0];
    turn[`fore${side}`] = [fore, 0, 0];
  }
  return { turn, move: { hips: seat, gear: [0.1, -0.2, -0.36] } };
}

/** Horse artillery: one man rides the horse, the other one sits astride the gun behind it. To fire they unlimber, and the horse waits. */
export function drawnPose(motion: Motion, t: number): Pose {
  const ofHorse = (pose: Pose) => Object.fromEntries(Object.entries(pose.turn).filter(([name]) => isHorse(name)));
  if (motion !== 'walk') {
    const crew = crewPose(motion, t);
    const horse = motion === 'death' ? riderPose('death', t) : riderPose('idle', motion === 'idle' ? t : 0);
    return { turn: { ...crew.turn, ...ofHorse(horse) }, move: { ...crew.move, horse: [0.55, 0, -2.3] } };
  }
  const beat = (t * 3) % 1;
  const horse = riderPose('gallop', beat);
  const rock = sin(beat * 2 * PI - 0.8);
  const second = humanPose('cannon', 'idle', 0);
  const turn: Record<string, P3> = {
    ...horse.turn, armR: [38, 0, -8], foreR: [48, 0, 0], armL: [38, 0, 8], foreL: [48, 0, 0],
    // the muzzle points backwards
    gun: [0, 180, 0], wheels: [360 * t, 0, 0],
  };
  for (const [name, value] of Object.entries({ ...second.turn, ...SADDLE.turn, chest: [-14, 0, 0] as P3, armR: [44, 0, 6] as P3, foreR: [22, 0, 0] as P3, armL: [44, 0, -6] as P3, foreL: [22, 0, 0] as P3 })) turn[`${name}2`] = value;
  turn.hips2 = [4 - rock * 2, 0, 0];
  return { turn, move: { horse: [0, 0, 1.35], hips: [0, 0.66 + 0.025 * rock, 1.33], hips2: [0, 0.02 + 0.012 * rock, -0.72], gun: [0, 0, -1.3] } };
}

export function crewPose(motion: Motion, t: number, crew?: 'maxim' | 'breech'): Pose {
  if (crew === 'maxim' && (motion === 'idle' || motion === 'attack')) {
    const pose: Required<Pose> = { turn: {}, move: {} };
    // short and even, so that it can start anew with every shot
    const shake = motion === 'attack' ? sin(t * 2 * PI * 9) : 0;
    AT_MAXIM.forEach(([ending, at, turn], man) => {
      const breath = sin((t + man * 0.4) * 2 * PI) * (motion === 'idle' ? 1 : 0.3);
      for (const [name, value] of Object.entries(KNEELING)) pose.turn[name + ending] = value;
      pose.turn[`chest${ending}`] = [-10 - breath, 0, 0];
      pose.turn[`head${ending}`] = [4, motion === 'idle' ? breath * 7 : 0, 0];
      if (motion === 'attack') pose.turn[`armR${ending}`] = [62 + shake * (man ? 5 : 1.5), 0, 10];
      pose.turn[`hips${ending}`] = [0, turn, 0];
      pose.move[`hips${ending}`] = [at[0], at[1] - 0.42, at[2]];
    });
    pose.turn.gun = [shake * 0.7, 0, 0];
    pose.move.gun = [0, 0, shake * 0.012];
    return pose;
  }
  const pose: Required<Pose> = { turn: {}, move: {} };
  POSTS.forEach(([ending, at, turn], man) => {
    let own = humanPose('cannon', motion, motion === 'walk' ? (t * 2 + man * 0.5) % 1 : motion === 'idle' ? (t + man * 0.4) % 1 : t);
    if (motion === 'walk') {
      own = { turn: { ...own.turn, chest: [-16, 0, 0], armR: [62, 0, -4], foreR: [22, 0, 0], armL: [62, 0, 4], foreL: [22, 0, 0] } };
    } else if (motion === 'attack' && man === 0 && crew) {
      // pulls the cord
      const start = humanPose('cannon', 'idle', 0);
      const pull: Pose = { turn: { ...own.turn, chest: [6, -14, 0], armR: [34, 0, 16], foreR: [70, 0, 0], armL: [20, 0, 10], foreL: [20, 0, 0] } };
      own = keys(t, [[0, start], [0.3, pull], [0.45, pull], [0.7, start], [1, start]]);
    } else if (motion === 'attack' && man === 0) {
      // the linstock touches the vent
      const reach: Pose = { turn: { ...own.turn, chest: [-14, -8, 0], armR: [70, 0, 24], foreR: [18, 0, 0], thighL: [22, 0, 5], shinL: [-24, 0, 0] } };
      const start = humanPose('cannon', 'idle', 0);
      own = keys(t, [[0, start], [0.24, reach], [0.4, reach], [0.6, start], [1, start]]);
    } else if (motion === 'attack') {
      // the other one covers his ears
      const start = humanPose('cannon', 'idle', 0.4);
      const cover: Pose = { turn: { ...start.turn, chest: [-10, 0, 0], armR: [60, 0, -60], foreR: [140, 0, 0], armL: [60, 0, 60], foreL: [140, 0, 0] } };
      own = keys(t, [[0, start], [0.2, cover], [0.55, cover], [0.85, start], [1, start]]);
    }
    const heading: P3 = motion === 'walk' ? [0, 0, 0] : [0, turn, 0];
    for (const [name, value] of Object.entries(own.turn)) pose.turn[name + ending] = value;
    const hips = own.turn.hips ?? [0, 0, 0];
    pose.turn[`hips${ending}`] = [hips[0], hips[1] + heading[1], hips[2]];
    const moved = own.move?.hips ?? [0, 0, 0];
    pose.move[`hips${ending}`] = [moved[0] + at[0], moved[1] + at[1], moved[2] + at[2]];
  });
  if (motion === 'walk') pose.turn.wheels = [-360 * t, 0, 0];
  if (motion === 'attack') {
    const back = keys(t, [[0, { turn: {} }], [0.34, { turn: {} }], [0.42, { turn: { gun: [5, 0, 0] }, move: { gun: [0, 0, -0.3] } }], [0.55, { turn: {}, move: { gun: [0, 0, -0.3] } }], [1, { turn: {} }]]);
    Object.assign(pose.turn, back.turn);
    Object.assign(pose.move, back.move);
  }
  return pose;
}

/** Where the men of an engine stand; those of ram and tower push from behind. */
const PLACES: Record<Machine, [P3, P3]> = {
  ram: [[-0.4, 0, -1.75], [0.4, 0, -1.75]], tower: [[-0.45, 0, -1.55], [0.45, 0, -1.55]],
  thrower: [[-0.95, 0, -0.5], [0.95, 0, -0.75]], trebuchet: [[-1.05, 0, -0.7], [1.05, 0, -1]], ballista: [[-0.75, 0, -0.95], [0.75, 0, -0.75]],
  boat: [[0, 0, -1.05], [0.12, 0, 1.0]], cog: [[0, 0, -2.65], [0.55, 0, 1.7]], warship: [[0, 0, -3.1], [-0.35, 0, 2.35]], galley: [[0.25, 0, -3.1], [-0.3, 0, 2.9]], wagon: [[0.12, 0, -0.55], [-0.12, 0, -1.55]], car: [[0, 0, 0], [0, 0, -0.32]],
  balloon: [[0, 0, -0.35], [0.95, 0, -0.7]], plane: [[0, 0, -0.42], [0, 0, 0]], airship: [[0, 0, 2.75], [0, 0, -3.25]],
};
/** How high the basket of a balloon hangs, in metres. */
export const BASKET = 5.1;
/** Height of the floor below the feet of both men, for ships with a deck. */
export const DECK: Partial<Record<Machine, [number, number]>> = { cog: [1.75, 1.1], warship: [2.55, 2.4], galley: [1.2, 1.2], wagon: [0.66, 0.66], car: [0, 0.8], balloon: [BASKET, 0], plane: [0.78, 0], airship: [0.28, 0.28] };
/** How far in front of the wagon its horse goes. */
export const TEAM = 1.75;
/** Angle of the throwing arm when it is loaded, and after the throw. */
const LOADED: Partial<Record<Machine, number>> = { thrower: 78, trebuchet: 128 };
const THROWN: Partial<Record<Machine, number>> = { thrower: -4, trebuchet: -12 };

/** A boat: in the small one a man rows and the other one hauls the net, on ships they stand on deck; it rocks, and in the end it turns over. */
function boatPose(machine: Machine, motion: Motion, t: number): Pose {
  const pose: Required<Pose> = { turn: {}, move: {} };
  const phase = t * 2 * PI;
  const sinks = motion === 'death' ? t : 0;
  const big = machine !== 'boat';
  const calm = big ? 0.5 : 1;
  const rock: P3 = [calm * (motion === 'walk' ? 1.5 * sin(phase * 2) : 0), 0, calm * 2.2 * sin(phase) * (1 - sinks)];
  PLACES[machine].forEach((at, man) => {
    const ending = man ? '2' : '';
    const swing = motion === 'walk' && !man && !big ? sin(phase * 2) : 0;
    let own: Pose = { turn: { chest: [-6 + 2 * sin(phase + man), 0, 0], armR: [46, 0, -8], foreR: [28, 0, 0], armL: [46, 0, 8], foreL: [28, 0, 0], thighL: [6, 0, 4], thighR: [-4, 0, -4] } };
    if (!man) own = { turn: { ...own.turn, chest: [-8 - 16 * swing, 0, 0], armR: [56 + 14 * swing, 0, -4], armL: [56 + 14 * swing, 0, 4] } };
    if (man && motion === 'attack') {
      // hauls in the net, hand over hand
      const reach: Pose = { turn: { ...own.turn, chest: [-42, 0, 0], armR: [66, 0, -6], foreR: [8, 0, 0], armL: [66, 0, 6], foreL: [8, 0, 0] } };
      const pull: Pose = { turn: { ...own.turn, chest: [8, 0, 0], armR: [38, 0, -12], foreR: [92, 0, 0], armL: [38, 0, 12], foreL: [92, 0, 0] } };
      own = keys(t, [[0, own], [0.22, reach], [0.5, pull], [0.7, reach], [0.9, pull], [1, own]]);
    }
    for (const [name, value] of Object.entries(own.turn)) pose.turn[name + ending] = value;
    pose.turn[`hips${ending}`] = [0, man && !big ? 90 : 0, sinks * (man ? 70 : -80)];
    pose.move[`hips${ending}`] = [at[0] + sinks * (man ? 0.9 : -0.9), 0, at[2]];
  });
  pose.turn.gun = [rock[0], 0, rock[2] + 80 * sinks * sinks];
  // the oars dip, come back and rise
  pose.turn.arm = motion === 'walk' ? [16 * cos(phase * 2), 0, 0] : [0, 0, -80 * sinks * sinks];
  pose.move.arm = motion === 'walk' ? [0, 0.1 * sin(phase * 2), 0] : [0, 0, 0];
  if (machine === 'galley') {
    // all oars of a galley together: forwards in the air, back through the water
    pose.turn.arm = [0, 0, 0];
    pose.move.arm = motion === 'walk' ? [0, 0.16 * sin(phase * 2) + 0.05, 0.3 * cos(phase * 2)] : [0, 0.12, 0];
  }
  return pose;
}

/** War wagon: two men behind the boards, one of them shoots; the horse trots, and when it is all over everything falls. */
function wagonPose(motion: Motion, t: number): Pose {
  const pose: Required<Pose> = { turn: {}, move: {} };
  const horse = riderPose(motion, motion === 'walk' ? (t * 2) % 1 : t);
  for (const [name, value] of Object.entries(horse.turn)) if (isHorse(name)) pose.turn[name] = value;
  pose.move.horse = [0, 0, TEAM];
  PLACES.wagon.forEach((at, man) => {
    const ending = man ? '2' : '';
    const own = man ? humanPose('sword', motion === 'walk' ? 'idle' : motion, motion === 'walk' ? 0 : t) : humanPose('gun', motion === 'walk' ? 'idle' : motion, motion === 'walk' ? 0 : t);
    for (const [name, value] of Object.entries(own.turn)) pose.turn[name + ending] = value;
    for (const [name, value] of Object.entries(own.move ?? {})) pose.move[name + ending] = value;
    const moved = pose.move[`hips${ending}`] ?? [0, 0, 0];
    pose.move[`hips${ending}`] = [moved[0] + at[0], moved[1], moved[2] + at[2]];
  });
  if (motion === 'walk') pose.turn.front = pose.turn.back = [-360 * t, 0, 0];
  if (motion === 'death') Object.assign(pose, { turn: { ...pose.turn, gun: [0, 0, 80 * t * t] }, move: { ...pose.move, gun: [-0.5 * t, 0.3 * t, 0] } });
  return pose;
}

/** An armoured car: the officer looks out of the turret, which searches to and fro and shakes while it fires; in the end he is gone and the springs give way. */
function carPose(motion: Motion, t: number): Pose {
  const phase = t * 2 * PI;
  const dead = motion === 'death' ? Math.min(1, t * 1.6) : 0;
  const shake = motion === 'attack' ? 0.018 * sin(phase * 6) * sin(t * PI) : 0;
  const search = motion === 'idle' ? 14 * sin(phase) : 0;
  const man: Record<string, P3> = { chest: [-6 - 40 * dead, 0, 0], head: [4, 20 * sin(phase) * (1 - dead) * (motion === 'idle' ? 1 : 0), 0], armL: [38, 0, 14], foreL: [62, 0, 0], armR: [38, 0, -14], foreR: [62, 0, 0] };
  const turn: Record<string, P3> = Object.fromEntries(Object.entries(man).map(([name, value]) => [`${name}2`, value]));
  turn.hips2 = [0, search, 0];
  turn.arm = [4 * dead, search + 24 * dead, 0];
  turn.gun = [0, 0, 5 * dead];
  // two whole turns, so that the spokes run on when it begins again
  if (motion === 'walk') turn.front = turn.back = [-720 * t, 0, 0];
  const [, , z] = PLACES.car[1];
  return { turn, move: { hips2: [0, -0.75 * dead, z], arm: [0, 0, shake] } };
}

/** Observers and pilots. Propellers turn all the time; the balloon sways on its rope while a horse pulls the cart with the winch. */
function flyingPose(machine: 'balloon' | 'plane' | 'airship', motion: Motion, t: number): Pose {
  const pose: Required<Pose> = { turn: {}, move: {} };
  const phase = t * 2 * PI;
  const falls = motion === 'death' ? t * t : 0;
  // whole turns, about one seventh of one in each frame, so that the blades are never seen standing still
  const spin = -360 * Math.round((timingOf('cannon', motion).frames * 52) / 360) * t;
  if (machine === 'balloon') {
    const horse = riderPose(motion, motion === 'walk' ? (t * 2) % 1 : t);
    for (const [name, value] of Object.entries(horse.turn)) if (isHorse(name)) pose.turn[name] = value;
    pose.move.horse = [0, 0, TEAM];
    if (motion === 'walk') pose.turn.front = pose.turn.back = [-360 * t, 0, 0];
  }
  const sway = machine === 'balloon' ? 1.4 * sin(phase) * (1 - falls) : 0;
  PLACES[machine].forEach((at, man) => {
    const ending = man ? '2' : '';
    const walks = machine === 'balloon' && man === 1;
    let own = humanPose('tool', walks || motion === 'death' ? motion : 'idle', walks && motion === 'walk' ? (t * 2) % 1 : t);
    // the pilot sits and holds the stick, an observer lifts his glasses
    if (machine === 'plane') own = { turn: { chest: [-8, 0, 0], head: [6, 14 * sin(phase), 0], thighL: [78, 0, 4], thighR: [78, 0, -4], shinL: [-52, 0, 0], shinR: [-52, 0, 0], armL: [44, 0, 4], foreL: [44, 0, 0], armR: [44, 0, -4], foreR: [44, 0, 0] } };
    else if (!walks && !man && motion !== 'death') own = { turn: { ...own.turn, chest: [-10, 26 * sin(phase), 0], armR: [70, 0, 22], foreR: [98, 0, 0], armL: [70, 0, -22], foreL: [98, 0, 0] } };
    for (const [name, value] of Object.entries(own.turn)) pose.turn[name + ending] = value;
    for (const [name, value] of Object.entries(own.move ?? {})) pose.move[name + ending] = value;
    const moved = pose.move[`hips${ending}`] ?? [0, 0, 0];
    const swung = !walks && machine === 'balloon' ? -sin((sway * PI) / 180) * (BASKET - 0.5) + 4 * falls : 0;
    pose.move[`hips${ending}`] = [moved[0] + at[0] + swung, moved[1], moved[2] + at[2]];
  });
  if (machine === 'balloon') pose.turn.arm = [0, 0, sway - 78 * falls];
  if (machine === 'plane') {
    pose.turn.arm = [0, 0, motion === 'death' ? spin * (1 - t / 2) : spin];
    pose.turn.gun = [-16 * falls, 0, 24 * falls];
  }
  if (machine === 'airship') {
    pose.turn.front = pose.turn.back = [0, 0, spin];
    pose.turn.gun = [-7 * falls, 0, 16 * falls];
    pose.move.gun = [0, -1.5 * falls, 0];
  }
  return pose;
}

/** Siege engines: rolling, throwing or ramming, and falling over. */
export function enginePose(machine: Machine, motion: Motion, t: number): Pose {
  if (machine === 'boat' || machine === 'cog' || machine === 'warship' || machine === 'galley') return boatPose(machine, motion, t);
  if (machine === 'wagon') return wagonPose(motion, t);
  if (machine === 'car') return carPose(motion, t);
  if (machine === 'balloon' || machine === 'plane' || machine === 'airship') return flyingPose(machine, motion, t);
  const pose: Required<Pose> = { turn: {}, move: {} };
  PLACES[machine].forEach((at, man) => {
    const ending = man ? '2' : '';
    const pushes = machine === 'ram' || machine === 'tower';
    let own = humanPose('cannon', motion === 'attack' ? 'idle' : motion, motion === 'walk' ? (t * 2 + man * 0.5) % 1 : motion === 'idle' ? (t + man * 0.4) % 1 : motion === 'attack' ? 0 : t);
    if (motion === 'walk' || (pushes && motion !== 'death')) {
      own = { turn: { ...own.turn, chest: [-16, 0, 0], armR: [62, 0, -4], foreR: [22, 0, 0], armL: [62, 0, 4], foreL: [22, 0, 0] } };
    } else if (motion === 'attack' && man === 0) {
      // pulls the trigger, then helps to wind it up again
      const pull: Pose = { turn: { ...own.turn, chest: [-24, 0, 0], armR: [70, 0, 10], foreR: [40, 0, 0], armL: [60, 0, 0], foreL: [40, 0, 0] } };
      own = keys(t, [[0, own], [0.25, pull], [0.4, own], [0.7, pull], [1, own]]);
    }
    for (const [name, value] of Object.entries(own.turn)) pose.turn[name + ending] = value;
    const hips = own.turn.hips ?? [0, 0, 0];
    pose.turn[`hips${ending}`] = [hips[0], hips[1] + (pushes || motion === 'walk' ? 0 : man ? -20 : 20), hips[2]];
    const moved = own.move?.hips ?? [0, 0, 0];
    pose.move[`hips${ending}`] = [moved[0] + at[0], moved[1] + at[1], moved[2] + at[2]];
  });
  const loaded = LOADED[machine] ?? 0;
  pose.turn.arm = [loaded, 0, 0];
  if (motion === 'walk') pose.turn.front = pose.turn.back = pose.turn.wheels = [-360 * t, 0, 0];
  if (motion === 'attack') {
    const arm = (turn: number, along = 0): Pose => ({ turn: { arm: [turn, 0, 0] }, move: { arm: [0, 0, along] } });
    const line: [number, Pose][] = machine === 'ram' ? [[0, arm(0)], [0.22, arm(0, -0.5)], [0.35, arm(0, 0.55)], [0.42, arm(0, 0.35)], [1, arm(0)]]
      : machine === 'ballista' ? [[0, arm(0)], [0.32, arm(0)], [0.36, arm(5, -0.12)], [0.5, arm(0)], [1, arm(0)]]
        : [[0, arm(loaded)], [0.2, arm(loaded + 4)], [0.36, arm(THROWN[machine] ?? 0)], [0.44, arm((THROWN[machine] ?? 0) + 8)], [0.55, arm(THROWN[machine] ?? 0)], [1, arm(loaded)]];
    if (machine !== 'tower') {
      const moved = keys(t, line);
      Object.assign(pose.turn, moved.turn);
      Object.assign(pose.move, moved.move);
    }
  }
  if (motion === 'death') {
    // topples over and breaks
    const fall = keys(t, [[0, { turn: { gun: [0, 0, 0] } }], [0.2, { turn: { gun: [0, 0, 6] } }], [0.75, { turn: { gun: [0, 0, 88] }, move: { gun: [-0.5, 0.3, 0] } }], [0.85, { turn: { gun: [0, 0, 82] }, move: { gun: [-0.5, 0.3, 0] } }], [1, { turn: { gun: [0, 0, 87] }, move: { gun: [-0.5, 0.25, 0] } }]]);
    Object.assign(pose.turn, fall.turn);
    Object.assign(pose.move, fall.move);
  }
  return pose;
}

export function riderPose(motion: Motion, t: number, kind: Fighting = 'lance'): Pose {
  const phase = t * 2 * PI;
  const rides = motion === 'walk' || motion === 'gallop';
  const human = humanPose(kind, rides ? 'idle' : motion, rides ? 0 : t, true);
  // the hips stay in the saddle, so the archer turns above them
  if ((kind === 'bow' || kind === 'gun') && human.turn.hips) human.turn.chest = [human.turn.chest?.[0] ?? 0, (human.turn.chest?.[1] ?? 0) + human.turn.hips[1], human.turn.chest?.[2] ?? 0];
  if (motion === 'death') {
    const down: Pose = {
      turn: {
        horse: [0, 0, 84], neck: [-18, 0, 0], muzzle: [-10, 0, 0], tail: [-20, 0, 0],
        frontL: [30, 0, 0], frontLowL: [-50, 0, 0], frontR: [44, 0, 0], frontLowR: [-64, 0, 0],
        hindL: [-16, 0, 0], hindLowL: [-14, 0, 0], hindR: [6, 0, 0], hindLowR: [-24, 0, 0],
        // falls sideways together with the horse and slides out of the saddle
        ...HOLD[kind], armR: [60, 0, -6], foreR: [30, 0, 0], armL: [70, 0, -10], foreL: [30, 0, 0], hips: [-14, 25, 6], chest: [-10, 0, 0], head: [-12, 0, 10],
        thighL: [40, 0, 6], shinL: [-52, 0, 0], thighR: [16, 0, -4], shinR: [-30, 0, 0],
      },
      move: { hips: [-0.08, 0.95, -0.1] },
    };
    const rear: Pose = {
      turn: { ...humanPose(kind, 'death', 0.3).turn, ...SADDLE.turn, horse: [-20, 0, 16], neck: [14, 0, 0], frontL: [56, 0, 0], frontLowL: [-84, 0, 0], frontR: [40, 0, 0], frontLowR: [-70, 0, 0], hindL: [24, 0, 0], hindR: [20, 0, 0], hindLowL: [-10, 0, 0], hindLowR: [-10, 0, 0] },
      move: SADDLE.move!,
    };
    return keys(t, [[0, riderPose('idle', 0, kind)], [0.32, rear], [0.85, down], [1, down]]);
  }
  const legs: Record<string, P3> = {};
  if (motion === 'walk') {
    // trot: diagonal pairs move together
    ([['frontL', 0], ['hindR', 0], ['frontR', PI], ['hindL', PI]] as const).forEach(([name, offset]) => {
      const p = phase + offset;
      const side = name.slice(-1);
      const front = name.startsWith('front');
      legs[name] = [(front ? 27 : 23) * sin(p) + (front ? 4 : 2), 0, 0];
      legs[`${front ? 'frontLow' : 'hindLow'}${side}`] = [-(6 + (front ? 62 : 44) * max(0, cos(p + 0.3))), 0, 0];
    });
  }
  if (motion === 'gallop') {
    // the hind legs push off nearly together, then the front legs reach out one after the other; in between all four are drawn in
    ([['hindL', 0], ['hindR', 0.55], ['frontL', 2.5], ['frontR', 3.2]] as const).forEach(([name, offset]) => {
      const p = phase - offset;
      const front = name.startsWith('front');
      legs[name] = [(front ? 46 : 42) * sin(p) + (front ? 8 : 4), 0, 0];
      legs[`${front ? 'frontLow' : 'hindLow'}${name.slice(-1)}`] = [-(5 + (front ? 84 : 58) * max(0, cos(p + 0.35))), 0, 0];
    });
    const rock = sin(phase - 0.8);
    return {
      turn: {
        ...human.turn, ...SADDLE.turn, ...legs, hips: [15 - rock * 5, 0, 0], head: [-10, 0, 0],
        horse: [rock * 5, 0, 0], neck: [15 - rock * 9, 0, 0], muzzle: [-6 + rock * 4, 0, 0], tail: [-52 + rock * 8, 0, sin(phase) * 5],
      },
      move: { hips: [0, 0.66 + 0.025 * rock, 0] },
    };
  }
  const beat = motion === 'walk' ? sin(phase * 2) : 0;
  const nod = motion === 'walk' ? beat * 3 : sin(phase) * 3;
  return {
    turn: {
      ...human.turn, ...SADDLE.turn, ...legs, hips: [-beat * 2, 0, 0],
      horse: [beat * 1.2, 0, 0], neck: [nod, 0, 0], muzzle: [-nod * 0.7, 0, 0],
      tail: [motion === 'walk' ? -24 : -4, 0, sin(phase) * 9],
    },
    move: { hips: [0, 0.63 + beat * 0.02, -0.02] },
  };
}
