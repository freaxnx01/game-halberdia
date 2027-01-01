/** Village against village; one fortified village against an army that comes in waves out of its camp; or the other way round, with the player in the camp. */
export type Play = 'battle' | 'siege' | 'storm';
export const readPlay = (search: string): Play => (['siege', 'storm'] as const).find((p) => p === new URLSearchParams(search).get('mode')) ?? 'battle';
export const play = readPlay(globalThis.location?.search ?? '');
export const sieging = play === 'siege';
export const storming = play === 'storm';

type Piece = [building: string, x: number, z: number, quarterTurns: number];
/** Where the wall runs, relative to the village; +x points at the enemy. The front with its gate stands in every village. */
const [FRONT, BACK, NORTH, SOUTH] = [6.5, -7.5, -6.5, 7.5];

/** The rest of the wall around the village: towers at the corners and a gate on every side. */
export function ring(): Piece[] {
  const pieces: Piece[] = [...[-5.5, 5.5, 6.5].map((z): Piece => ['wall', FRONT, z, 0])];
  for (const z of [NORTH, SOUTH]) {
    pieces.push(['tower', FRONT, z, 0], ['tower', BACK, z, 0], ['gate', 0, z, 1]);
    for (let x = BACK + 1; x < FRONT; x++) if (Math.abs(x) > 1) pieces.push(['wall', x, z, 0]);
  }
  pieces.push(['gate', BACK, 0, 0]);
  for (let z = NORTH + 1; z < SOUTH; z++) if (Math.abs(z) > 1) pieces.push(['wall', BACK, z, 0]);
  return pieces;
}

/** What a camp does not have. */
const NOT_IN_CAMP = ['wonder', 'town_center', 'settlement', 'temple', 'wall', 'gate', 'well', 'christmas_tree'];
export const isInCamp = (building: string): boolean => !NOT_IN_CAMP.includes(building);
/** Where the village has its centre. */
export const CAMP_ONLY: Piece[] = [['siege_workshop', 0, 0, 0]];

/** Kept clear of trees: inside, and a strip in front of the wall. */
export const isClearing = (dx: number, dz: number): boolean => Math.abs(dx) < 9.5 && Math.abs(dz) < 9.5;
