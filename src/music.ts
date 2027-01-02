import type { Age, Civ } from './sim/rules';

/** The pieces, as their files are called: sound/music-<name>.mp3. */
export type Track = 'titel' | 'aufbau' | 'tanz' | 'harfe' | 'morgen' | 'nordwind' | 'huegel' | 'pfeifen' | 'gambe' | 'trommeln' | 'promenade' | 'schlacht' | 'highland' | 'langschiff' | 'laendler';
export interface Scene { civ: Civ; age: Age; time: 'day' | 'evening' | 'night' }

const NORTH: readonly Civ[] = ['vikings', 'saxons'];
const GAELS: readonly Civ[] = ['irish', 'scots', 'picts'];

/** What is played in the village one after the other: it belongs to the people, the age and the time of the day. */
export function villageMusic({ civ, age, time }: Scene): Track[] {
  const calm = time !== 'day';
  if (civ === 'vikings' && !calm) return ['langschiff', 'nordwind', 'aufbau', 'titel'];
  if (NORTH.includes(civ)) return calm ? ['harfe', 'nordwind', 'morgen'] : ['nordwind', 'aufbau', 'titel'];
  if (GAELS.includes(civ)) return calm ? ['huegel', 'harfe', 'morgen'] : ['huegel', 'pfeifen', 'aufbau'];
  // the button accordion belongs to the 19th century, so to the last age only
  if (civ === 'swiss' && age > 3 && !calm) return ['laendler', 'promenade', 'titel', 'gambe'];
  if (age > 3) return calm ? ['promenade', 'harfe', 'morgen'] : ['promenade', 'titel', 'gambe'];
  if (age === 3) return calm ? ['trommeln', 'harfe', 'morgen'] : ['trommeln', 'titel', 'gambe'];
  if (age === 2) return calm ? ['harfe', 'gambe', 'morgen'] : ['gambe', 'tanz', 'titel'];
  return calm ? ['morgen', 'harfe', 'aufbau'] : ['aufbau', 'morgen', 'tanz', 'titel'];
}

export const battleMusic = ({ civ }: Pick<Scene, 'civ'>): Track => (GAELS.includes(civ) ? 'highland' : 'schlacht');
export const isBattle = (track: Track): boolean => track === 'schlacht' || track === 'highland';

/** The one that has not been heard for the longest time, in the order of the list. */
export function nextTrack(played: readonly Track[], list: readonly Track[]): Track {
  const last = (track: Track) => played.lastIndexOf(track);
  return list.reduce((a, b) => (last(b) < last(a) ? b : a));
}
