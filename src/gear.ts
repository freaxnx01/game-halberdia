import { PIECES, type Piece } from './own/sculptor';
import type { Resource, Source } from './sim/rules';

const TOOLS: Record<Source, Piece> = { wood: 'axe', gold: 'pick', stone: 'pick', farm: 'sickle', forage: '', hunt: 'spear', fish: 'spear' };
const LOADS: Record<Resource, Piece> = { wood: 'logs', gold: 'ore', stone: 'stones', food: 'sack' };
/** Less than this is not worth a basket. */
const HANDFUL = 3;

/** Which work is done on the knees: an animal is cut up with the knife, berries and mushrooms are picked by hand. */
export const kneelsFor = (source: Source | null): 'kneel' | 'gather' | false => (source === 'hunt' ? 'kneel' : source === 'forage' && 'gather');

/** What a citizen has in his hand and on his back, as numbers in PIECES. `source`: what he gathers; `fire`: his building burns. */
export function gearOf({ state, jobs, load }: { state: string; jobs: number[]; load: { resource: Resource; amount: number } | null }, source: Source | null, fire = false): [tool: number, load: number] {
  const tool: Piece = source === 'hunt' && state === 'work' ? 'knife' : source ? TOOLS[source] : fire ? 'bucket' : jobs.length ? 'hammer' : 'axe';
  const carried: Piece = load && state !== 'work' && load.amount >= HANDFUL ? LOADS[load.resource] : '';
  return [PIECES.indexOf(tool), PIECES.indexOf(carried)];
}
