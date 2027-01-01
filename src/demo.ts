import { t } from './i18n';
import type { PetKind } from './petLife';
import type { Shape } from './sim/forms';
import type { BuildingType, Civ } from './sim/rules';

/** What the camera does for a while: from one place to another, `height` is how much one sees. Several of them follow each other with a cut. */
export interface Shot {
  seconds: number;
  /** Middle and height at the beginning; with `pet` the place is where this animal lives. */
  from: [x: number, z: number, height: number]; to?: [x: number, z: number, height: number];
  pet?: PetKind;
}
/** Soldiers, ships or machines that come along for the scene, in rows. */
export interface Cast {
  civ: Civ; kind: string; count: number;
  at: [x: number, z: number];
  /** How many side by side, and how far apart. */
  wide?: number; gap?: number;
  /** Where they go, how long they wait, and whether they fight on the way. */
  go?: [x: number, z: number]; after?: number; fights?: boolean;
  form?: Shape;
}
export interface Scene {
  title: string; about: string;
  /** The painting seen before it, see app/loading.js. */
  picture: string;
  /** The game it is shown in, as in the address. */
  game: string;
  shots: Shot[];
  cast?: Cast[];
  puts?: { civ: Civ; type: BuildingType; at: [x: number, z: number]; turns?: number }[];
  /** Seconds that have gone by when it begins: by then it rains or storms. */
  skip?: number;
  /** Nobody attacks anybody. */
  peace?: true;
}
/** By then every shower is at its height. */
export const DOWNPOUR = 112;

const row = (civ: Civ, kind: string, count: number, at: [number, number], more: Partial<Cast> = {}): Cast => ({ civ, kind, count, at, ...more });
/** One hero with his guard, for the parade. */
const PARADE: [Civ, string][] = [['england', 'archer'], ['france', 'cavalry'], ['swiss', 'pikeman'], ['habsburg', 'footknight'], ['scots', 'pikeman'], ['sweden', 'infantry'], ['poland', 'horsearcher'], ['hussites', 'wagon'], ['ottomans', 'cavalry']];

export const SCENES: Scene[] = [
  { title: t('Ein Dorf erwacht'), about: t('Bürger holen Holz, Beeren, Gold und Stein ins Dorf.'), picture: 'teniers', game: 'own=swiss&rival=habsburg&map=lakes&season=summer&time=day',
    shots: [{ seconds: 9, from: [-14, 5, 8], to: [-9, 3, 12] }, { seconds: 6, from: [-14, 3, 4.5], to: [-12, 5, 4.5] }] },
  { title: t('Dreizehn Völker'), about: t('Jedes hat eigene Häuser, Helden und Truppen, hier neun aus dem späten Mittelalter.'), picture: 'cole-departure', game: 'own=england&rival=france&map=lakes&season=summer&time=day', peace: true,
    cast: PARADE.flatMap(([civ, kind], i) => { const at: [number, number] = [-7.9 + i * 1.5, 13 - i * 1.5]; return [row(civ, 'hero', 1, [at[0] + 1.4, at[1] + 1.4]), row(civ, kind, 4, at, { wide: 2, gap: 0.6 })]; }),
    shots: [{ seconds: 14, from: [-6.1, 14, 5], to: [4.9, 3, 5] }, { seconds: 4, from: [-0.5, 8.4, 9], to: [-0.5, 8.4, 12] }] },
  { title: t('Tiere auf der Wiese'), about: t('Füchse, Kühe, Störche und Hasen leben ihr eigenes Leben.'), picture: 'courbet', game: 'own=scots&rival=england&map=moor&season=summer&time=day',
    shots: [{ seconds: 5, pet: 'fox', from: [0, 0, 4], to: [0.5, 0, 3.4] }, { seconds: 5, pet: 'cow', from: [0, 0, 4.4], to: [0, 0.6, 4] }, { seconds: 5, pet: 'stork', from: [0, 0, 4.6], to: [0.4, 0, 3.6] }, { seconds: 5, pet: 'hare', from: [0, 0, 4], to: [0, 0.4, 3.4] }] },
  { title: t('Schildwall'), about: t('Wikinger und Angelsachsen am Abend, Schild an Schild.'), picture: 'dahl', game: 'own=vikings&rival=saxons&map=lakes&season=summer&time=evening',
    cast: [row('vikings', 'infantry', 14, [-5, 0], { wide: 7, form: 'wall', go: [0, 0], fights: true }), row('vikings', 'shieldmaid', 6, [-6.5, -1], { wide: 6, go: [-0.5, 0], fights: true, after: 1 }), row('vikings', 'berserker', 5, [-6, 3.4], { wide: 5, go: [1, 1.5], fights: true, after: 3 }), row('vikings', 'hero', 1, [-6.8, 0.4], { go: [-1, 0], fights: true }), row('saxons', 'infantry', 14, [5, 0], { wide: 7, form: 'wall', go: [0.8, 0], fights: true }), row('saxons', 'archer', 8, [7.5, 0], { wide: 8, go: [4, 0], fights: true }), row('saxons', 'hero', 1, [6.8, 0.4], { go: [1.6, 0], fights: true })],
    shots: [{ seconds: 6, from: [-4.5, 0, 6], to: [-1.5, 0, 6.5] }, { seconds: 12, from: [0.5, 0, 9], to: [0.5, 0, 5] }] },
  { title: t('Belagerung'), about: t('Bliden, Katapulte und Rammböcke gegen Mauern und Türme.'), picture: 'steuben', game: 'own=england&rival=france&map=lakes&season=summer&time=day',
    cast: [row('england', 'trebuchet', 3, [0.5, -4], { wide: 3, gap: 2 }), row('england', 'catapult', 2, [2.6, -4], { wide: 2, gap: 2.4 }), row('england', 'ram', 2, [2.6, -3.4], { wide: 2, gap: 1.6 }), row('england', 'archer', 12, [1, -2], { wide: 6, go: [3.4, -3], fights: true, after: 3 }), row('england', 'infantry', 12, [-0.6, -5], { wide: 6, go: [3.6, -4.6], fights: true, after: 5 }), row('france', 'crossbow', 8, [8, -4], { wide: 8 })],
    shots: [{ seconds: 8, from: [1, -3.6, 8], to: [4, -3.8, 8] }, { seconds: 12, from: [5.5, -3.8, 6.5], to: [5.5, -3.8, 10] }] },
  { title: t('Winter'), about: t('Schneesturm: Alle sehen weniger weit und kommen langsamer voran.'), picture: 'avercamp', game: 'own=sweden&rival=poland&map=lakes&season=winter&time=day&weather=showers', skip: DOWNPOUR,
    cast: [row('sweden', 'cavalry', 8, [-7, 1], { wide: 4, gap: 0.9, go: [3, 0], fights: true }), row('sweden', 'pikeman', 12, [-4, 1], { wide: 6, go: [3, 1], fights: true }), row('poland', 'cavalry', 8, [8, -1], { wide: 4, gap: 0.9, go: [-1, 0], fights: true, after: 3 })],
    shots: [{ seconds: 7, from: [-12, 3.5, 11], to: [-8, 2, 9] }, { seconds: 11, from: [-3, 1, 7], to: [2, 0, 7] }] },
  { title: t('Savanne'), about: t('Giraffen, Zebras und Elefanten am Wasserloch.'), picture: 'gerome-lion', game: 'own=ottomans&rival=habsburg&map=savanna&time=day',
    shots: [{ seconds: 6, from: [-1, 0, 9], to: [2, 1, 7] }, { seconds: 6, pet: 'elephant', from: [0, 0, 5.6], to: [0.4, 0.4, 4.6] }, { seconds: 6, pet: 'zebra', from: [0, 0, 5], to: [0.4, 0.4, 4.2] }] },
  { title: t('Sandsturm in der Oase'), about: t('Nur die Osmanen sind ihn gewohnt.'), picture: 'gerome-oasis', game: 'own=ottomans&rival=habsburg&map=oasis&time=day&weather=showers&from=2', skip: DOWNPOUR,
    cast: [row('ottomans', 'horsearcher', 8, [-9, 4], { wide: 4, gap: 0.9, go: [-3, 6], fights: true }), row('ottomans', 'guard', 12, [-8, 6], { wide: 6, go: [-2, 6.4], fights: true })],
    shots: [{ seconds: 7, from: [-1, 1, 10], to: [1, 0, 8] }, { seconds: 9, from: [-7, 5, 6], to: [-3, 6, 6] }] },
  { title: t('Auf See'), about: t('Die Vasa, Karacken und Kriegsschiffe kämpfen um die Meerenge.'), picture: 'ruysdael', game: 'own=sweden&rival=poland&map=strait&season=summer&time=day&from=2',
    cast: [row('sweden', 'vasa', 1, [0.5, 9], { go: [0.4, 3], fights: true }), row('sweden', 'warship', 3, [1.4, 14.5], { wide: 3, gap: 3, go: [0.8, 6.5], fights: true }), row('poland', 'carrack', 2, [-0.5, -8], { wide: 2, gap: 3, go: [-0.4, -1], fights: true }), row('poland', 'warship', 3, [0.8, -14.5], { wide: 3, gap: 3, go: [0.6, -5.5], fights: true })],
    shots: [{ seconds: 7, from: [0.4, 9, 7], to: [0.3, 6, 7.5] }, { seconds: 11, from: [0.2, 3, 10], to: [0.2, 0.5, 8] }] },
  { title: t('Pulverdampf'), about: t('Zeitalter des Schiesspulvers: Arkebusen, Musketen und Kanonen.'), picture: 'turner', game: 'own=swiss&rival=france&map=lakes&season=summer&time=day&from=2',
    cast: [row('swiss', 'pikeman', 12, [-5, 1.4], { wide: 6, form: 'hedge', go: [-0.6, 0.6], fights: true }), row('swiss', 'gunner', 12, [-4.4, -1.6], { wide: 6, go: [-1.6, -1], fights: true }), row('swiss', 'cannon', 3, [-5.6, 0], { wide: 3, gap: 1.4 }), row('france', 'cavalier', 8, [8, 1], { wide: 4, gap: 0.9, go: [0, 0.6], fights: true, after: 3 }), row('france', 'gunner', 12, [5.4, -1], { wide: 6, go: [2.6, -0.6], fights: true }), row('france', 'cannon', 2, [6.6, 1.6], { wide: 2, gap: 1.6 })],
    shots: [{ seconds: 6, from: [-4.6, 0, 6], to: [-3, 0, 6.6] }, { seconds: 12, from: [0.6, 0, 9], to: [0.6, 0, 6] }] },
  { title: t('Regen über Waterloo'), about: t('Zeitalter der Revolutionen: Linien, Husaren und reitende Artillerie im Schlamm.'), picture: 'steuben', game: 'own=england&rival=france&map=lakes&season=summer&time=day&weather=showers&from=3', skip: DOWNPOUR,
    cast: [row('england', 'line', 18, [-3.4, 0], { wide: 9 }), row('england', 'fieldgun', 2, [-4.4, 3.4], { wide: 2, gap: 1.4 }), row('england', 'marshal', 1, [-5, 0]), row('france', 'line', 18, [6, 0], { wide: 9, go: [1.4, 0], fights: true }), row('france', 'hussar', 8, [7, 4], { wide: 4, gap: 0.9, go: [-2, 2.6], fights: true, after: 4 }), row('france', 'horsegun', 2, [7, -3], { wide: 2, gap: 1.4, go: [3, -3], fights: true }), row('france', 'marshal', 1, [7.6, 0], { go: [3, 0] })],
    shots: [{ seconds: 6, from: [-3.6, 0, 6], to: [-2, 0, 6.6] }, { seconds: 12, from: [0.8, 0.4, 10], to: [0.4, 0.4, 7] }] },
  { title: t('Dampf und Eisen'), about: t('Industriezeitalter: Eisenbahn, Panzerwagen, Flugzeug und Luftschiff.'), picture: 'cole-return', game: 'own=habsburg&rival=france&map=lakes&season=summer&time=day&from=4', peace: true,
    puts: [{ civ: 'habsburg', type: 'station', at: [-7, 12] }, { civ: 'habsburg', type: 'station', at: [9, 9] }],
    cast: [row('habsburg', 'armoured_car', 3, [-6, 6], { wide: 1, gap: 1.4, go: [4, 6] }), row('habsburg', 'cyclist', 8, [-7, 7.4], { wide: 2, gap: 0.8, go: [4, 7.4] }), row('habsburg', 'monoplane', 3, [-9, 9], { wide: 3, gap: 3.2, go: [10, 9], after: 5 }), row('habsburg', 'airship', 1, [-4, 5], { go: [8, 6] }), row('habsburg', 'howitzer', 2, [-2, 3.6], { wide: 2, gap: 1.4 }), row('habsburg', 'fusilier', 12, [-4, 4], { wide: 6 })],
    shots: [{ seconds: 9, from: [-5, 7, 7.5], to: [-1, 7, 8] }, { seconds: 9, from: [-3, 10, 9], to: [6, 9, 9] }] },
  { title: t('Stahl auf dem Wasser'), about: t('Kreuzer, Torpedoboote und Minenleger in der Abendsonne.'), picture: 'ruysdael', game: 'own=england&rival=france&map=strait&season=summer&time=evening&from=4',
    cast: [row('england', 'cruiser', 2, [0.5, 10], { wide: 2, gap: 4, go: [0.4, 4], fights: true }), row('england', 'torpedo_boat', 3, [1.6, 8], { wide: 3, gap: 3, go: [1, 1], fights: true }), row('france', 'cruiser', 1, [-0.4, -9], { go: [-0.4, -2], fights: true }), row('france', 'torpedo_boat', 3, [-1.4, -7], { wide: 3, gap: 3, go: [-0.6, 0], fights: true }), row('france', 'minelayer', 1, [0.8, -13.5])],
    shots: [{ seconds: 7, from: [0.6, 9, 8], to: [0.5, 6, 8] }, { seconds: 11, from: [0.2, 3, 10], to: [0.2, 0, 9] }] },
  { title: t('Nachtwache'), about: t('Fackeln, erleuchtete Fenster und Scheinwerfer in der Dunkelheit.'), picture: 'heade', game: 'own=france&rival=england&map=lakes&season=summer&time=night&from=4',
    cast: [row('france', 'searchlight', 2, [-4.6, 3], { wide: 2, gap: 3 }), row('france', 'fusilier', 10, [-3.6, 3], { wide: 10 }), row('france', 'maxim', 2, [-3.4, 1], { wide: 2, gap: 4 }), row('england', 'fusilier', 14, [7.5, 1], { wide: 7, go: [-1, 2.4], fights: true, after: 2 })],
    shots: [{ seconds: 7, from: [-12, 4, 9], to: [-9, 4, 8] }, { seconds: 11, from: [-3, 2.6, 8], to: [1, 2.2, 9] }] },
];

/** The address of a scene, counted from 0; after the last one the first comes again. */
export const sceneAddress = (at: number): string => {
  const i = (at + SCENES.length) % SCENES.length;
  return `?demo=${i + 1}&start=village&opponent=off&fog=off&${SCENES[i]!.game}`;
};
/** Which one the address asks for, or null outside the demonstration. */
export function sceneOf(search: string): number | null {
  const wanted = Number(new URLSearchParams(search).get('demo'));
  return Number.isInteger(wanted) && wanted > 0 && wanted <= SCENES.length ? wanted - 1 : null;
}
export const lengthOf = (scene: Scene): number => scene.shots.reduce((sum, { seconds }) => sum + seconds, 0);

/** Where the camera is after so many seconds, softly from beginning to end. `home`: where an animal lives. */
export function viewAt(scene: Scene, seconds: number, home: (kind: PetKind) => { x: number; z: number } | null = () => null): { x: number; z: number; height: number } {
  let i = 0;
  while (i < scene.shots.length - 1 && seconds >= scene.shots[i]!.seconds) seconds -= scene.shots[i++]!.seconds;
  const { from, to = from, seconds: whole, pet } = scene.shots[i]!;
  const p = Math.max(0, Math.min(1, seconds / whole));
  const part = p * p * (3 - 2 * p);
  const [x, z, height] = from.map((n, k) => n + (to[k]! - n) * part) as [number, number, number];
  const at = (pet && home(pet)) ?? { x: 0, z: 0 };
  return { x: x + at.x, z: z + at.z, height };
}

/** Where everybody of a group stands: in rows across the way they look. */
export function placesOf({ count, at: [x, z], wide = count, gap = 0.55 }: Cast): { x: number; z: number }[] {
  return Array.from({ length: count }, (_, i) => ({ x: x + Math.sign(x || 1) * Math.floor(i / wide) * gap, z: z + ((i % wide) - (Math.min(wide, count) - 1) / 2) * gap }));
}
