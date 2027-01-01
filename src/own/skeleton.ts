import * as THREE from 'three';

export type P3 = [number, number, number];

/** name, parent, joint position in the rest pose (metres, y up, looking along +z, right hand at -x). */
export type BoneSpec = [name: string, parent: string | null, joint: P3];

export const HUMAN: BoneSpec[] = [
  ['hips', null, [0, 0.95, 0]],
  ['chest', 'hips', [0, 1.12, 0]],
  ['head', 'chest', [0, 1.5, 0]],
  ...([['L', 1], ['R', -1]] as const).flatMap(([side, x]): BoneSpec[] => [
    [`arm${side}`, 'chest', [x * 0.2, 1.42, 0]],
    [`fore${side}`, `arm${side}`, [x * 0.23, 1.14, 0]],
    [`hand${side}`, `fore${side}`, [x * 0.23, 0.88, 0.01]],
    [`thigh${side}`, 'hips', [x * 0.1, 0.92, 0]],
    [`shin${side}`, `thigh${side}`, [x * 0.1, 0.5, 0.01]],
    [`foot${side}`, `shin${side}`, [x * 0.1, 0.09, -0.01]],
  ]),
];

const LEGS: BoneSpec[] = (['L', 'R'] as const).flatMap((side): BoneSpec[] => {
  const x = side === 'L' ? 0.17 : -0.17;
  return [
    [`front${side}`, 'horse', [x, 1.1, 0.48]],
    [`frontLow${side}`, `front${side}`, [x, 0.6, 0.5]],
    [`hind${side}`, 'horse', [x, 1.12, -0.58]],
    [`hindLow${side}`, `hind${side}`, [x, 0.62, -0.7]],
  ];
});

export const RIDER: BoneSpec[] = [
  ['horse', null, [0, 1.25, 0]],
  ['neck', 'horse', [0, 1.4, 0.55]],
  ['muzzle', 'neck', [0, 1.95, 0.98]],
  ['tail', 'horse', [0, 1.4, -0.85]],
  ...LEGS,
  ...HUMAN.map(([name, parent, joint]): BoneSpec => [name, parent ?? 'horse', joint]),
];

/** Two men, the second one with a 2 behind every bone, and a gun that rolls on its own. */
export const CREW: BoneSpec[] = [
  ...HUMAN,
  ...HUMAN.map(([name, parent, joint]): BoneSpec => [`${name}2`, parent && `${parent}2`, joint]),
  ['gun', null, [0, 0.52, 0.35]],
  ['wheels', 'gun', [0, 0.52, 0.35]],
];

/** The same with a horse that draws the gun. */
export const HORSE_CREW = (): BoneSpec[] => [...CREW, ...RIDER.filter(([name]) => isHorse(name))];

/** A man and his bicycle, which stands beside him when he shoots. */
export const CYCLIST: BoneSpec[] = [...HUMAN, ['bike', null, [0, 0, 0]], ['spinF', 'bike', [0, 0.34, 0.6]], ['spinB', 'bike', [0, 0.34, -0.46]], ['crank', 'bike', [0, 0.3, 0.02]]];

/** Parts of the horse in front of a wagon, which are named like those of a rider. */
export const isHorse = (bone: string): boolean => /^(horse|neck|muzzle|tail|(front|hind)(Low)?[LR])$/.test(bone);

/** What moves on a siege engine besides its wheels: a throwing arm, the beam of a ram, the rope with the balloon, or the propeller. */
export const MACHINES = { ram: [0, 1.5, 0], thrower: [0, 1.3, 0], trebuchet: [0, 2.5, 0], ballista: [0, 1.1, 0], tower: [0, 2.4, 0], boat: [0, 0.75, -0.2], cog: [0, 1.4, 0], warship: [0, 1.6, 0], galley: [0, 1.4, 0], wagon: [0, 1.4, 0], car: [0, 1.5, -0.2], balloon: [0, 0.95, -0.35], plane: [0, 1.3, 1.95], airship: [0, 3.4, 0] } satisfies Record<string, P3>;
export type Machine = keyof typeof MACHINES;
export const machineBones = (machine: Machine): BoneSpec[] => [
  ...CREW.filter(([name]) => name !== 'gun' && name !== 'wheels'),
  ['gun', null, [0, 0.4, 0]], ['wheels', 'gun', [0, 0.4, 0]], ['front', 'gun', machine === 'airship' ? [0, 0.75, 1.62] : machine === 'car' ? [0, 0.42, 1.25] : [0, 0.4, 0.8]], ['back', 'gun', machine === 'airship' ? [0, 0.75, -4.38] : machine === 'car' ? [0, 0.42, -1.2] : [0, 0.4, -0.8]], ['arm', 'gun', MACHINES[machine]],
  ...(machine === 'wagon' || machine === 'balloon' ? RIDER.filter(([name]) => isHorse(name)) : []),
];

/**
 * One moment of an animation. Angles in degrees: the first number swings hanging
 * limbs forward (so it bends the trunk backwards), then the turn around the
 * vertical, then the tilt that lifts a left arm sideways.
 */
export interface Pose { turn: Record<string, P3>; move?: Record<string, P3> }

/** Matrices that carry rest pose vertices to the pose, one per bone. */
export function poseMatrices(bones: BoneSpec[], pose: Pose): Map<string, THREE.Matrix4> {
  const world = new Map<string, THREE.Matrix4>();
  const rest = new Map(bones.map(([name, , joint]) => [name, joint]));
  const result = new Map<string, THREE.Matrix4>();
  for (const [name, parent, joint] of bones) {
    const from = parent ? rest.get(parent)! : [0, 0, 0];
    const extra = pose.move?.[name] ?? [0, 0, 0];
    const [forward, turn, tilt] = (pose.turn[name] ?? [0, 0, 0]).map(THREE.MathUtils.degToRad) as P3;
    const local = new THREE.Matrix4()
      .makeRotationFromEuler(new THREE.Euler(-forward, turn, tilt, 'YXZ'))
      .setPosition(joint[0] - from[0]! + extra[0], joint[1] - from[1]! + extra[1], joint[2] - from[2]! + extra[2]);
    const matrix = parent ? world.get(parent)!.clone().multiply(local) : local;
    world.set(name, matrix);
    result.set(name, matrix.clone().multiply(new THREE.Matrix4().makeTranslation(-joint[0], -joint[1], -joint[2])));
  }
  return result;
}
