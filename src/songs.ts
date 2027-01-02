import { BANDS, type Band } from './fieldMusic';
import type { Track } from './music';
import { t } from './i18n';

/** Everything that can be heard as music, for the reference book. */
export interface Song { id: Track | Band; name: string; /** Where and when it plays in the game. */ where: string }
const PIECES: Record<Track, [name: string, where: string]> = {
  titel: [t('Banner im Morgenrot'), t('Die Titelmelodie, tagsüber auch im Dorf')],
  aufbau: [t('Holz und Stein'), t('Im Dorf am Tag, im ersten Zeitalter')],
  tanz: [t('Tanz auf dem Markt'), t('Im Dorf am Tag, in den ersten beiden Zeitaltern')],
  morgen: [t('Morgen am See'), t('Im Dorf im ersten Zeitalter, abends und nachts überall')],
  harfe: [t('Harfe am Abend'), t('Abends und nachts')],
  gambe: [t('Laute und Gambe'), t('Im Dorf ab dem zweiten Zeitalter')],
  trommeln: [t('Pfeifen und Trommeln'), t('Im Dorf, im dritten Zeitalter')],
  promenade: [t('Sommer an der Promenade'), t('Im Dorf, im vierten Zeitalter')],
  laendler: [t('Handörgeli-Ländler'), t('Bei den Eidgenossen am Tag, im vierten Zeitalter')],
  langschiff: [t('Langschiff am Ufer'), t('Bei den Wikingern, am Tag')],
  nordwind: [t('Nordwind'), t('Bei Wikingern und Angelsachsen')],
  huegel: [t('Grüne Hügel'), t('Bei Iren, Schotten und Pikten')],
  pfeifen: [t('Irische Pfeifen'), t('Bei Iren, Schotten und Pikten, am Tag')],
  schlacht: [t('Sturm auf das Tor'), t('Wenn gekämpft wird')],
  highland: [t('Highland-Schlacht'), t('Wenn Iren, Schotten oder Pikten kämpfen')],
};
const FIELD: Record<Band, [name: string, where: string]> = {
  pipes: [t('Dudelsack'), t('Feldmusiker der Schotten und Iren')],
  fife: [t('Querpfeife und Trommel'), t('Feldmusiker der Eidgenossen')],
  drum: [t('Marschtrommel'), t('Feldmusiker der übrigen Völker')],
  davul: [t('Davul, die grosse Trommel'), t('Feldmusiker der Osmanen')],
  trumpet: [t('Trompete'), t('Feldmusiker von England, Frankreich und Polen')],
  horn: [t('Horn'), t('Feldmusiker der Wikinger und Angelsachsen')],
  carnyx: [t('Carnyx'), t('Feldmusiker der Pikten')],
};
const listOf = <T extends Track | Band>(of: Record<T, [string, string]>): Song[] => (Object.keys(of) as T[]).map((id) => ({ id, name: of[id][0], where: of[id][1] }));
export const SONGS: [heading: string, songs: Song[]][] = [[t('Stücke'), listOf(PIECES)], [t('Feldmusik'), listOf(FIELD)]];
export const isBand = (id: string): id is Band => (BANDS as readonly string[]).includes(id);

/** A sound file of what was computed, 16 bits, one channel. */
export function wavOf(wave: Float32Array, rate: number): Blob {
  const view = new DataView(new ArrayBuffer(44 + wave.length * 2));
  const word = (at: number, text: string) => [...text].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  word(0, 'RIFF'); view.setUint32(4, 36 + wave.length * 2, true); word(8, 'WAVEfmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  word(36, 'data'); view.setUint32(40, wave.length * 2, true);
  wave.forEach((v, i) => view.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, v)) * 32767), true));
  return new Blob([view.buffer as ArrayBuffer], { type: 'audio/wav' });
}

/** Seconds as on a player: 2:05. */
export const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
