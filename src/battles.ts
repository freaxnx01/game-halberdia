import type { Daytime, Season, Weather } from './season';
import type { Play } from './siege';
import type { Sides } from './sides';
import type { WaterMap } from './water';
import { t } from './i18n';

export interface Battle { name: string; year: number; /** What it was about, in one line. */ about: string; sides: Sides; map: Exclude<WaterMap, 'off'>; season: Season; time?: Daytime; weather?: Weather; /** Not village against village. */ play?: Play }

/** Suggestions for a new game, taken from history. The maps are ours, not the real places. */
export const BATTLES: Battle[] = [
  { name: t('Überfall vom Meer'), year: 793, about: t('Langschiffe vor der englischen Küste, wie in Lindisfarne'), sides: { own: 'vikings', rival: 'saxons' }, map: 'strait', season: 'summer' },
  { name: t('Der letzte Kampf der Pikten'), year: 839, about: t('König Eóganán lauert dem Heer der Wikinger auf'), sides: { own: 'picts', rival: 'vikings' }, map: 'lakes', season: 'summer' },
  { name: t('Das grosse Heer'), year: 866, about: t('Die Wikinger nehmen York, und im Norden warten die Pikten'), sides: { own: 'saxons', rival: 'vikings', more: ['picts'] }, map: 'lakes', season: 'summer' },
  { name: t('Reading'), year: 871, about: t('Sturm: Wessex rennt gegen das befestigte Lager der Wikinger an'), sides: { own: 'saxons', rival: 'vikings' }, map: 'lakes', season: 'summer', play: 'storm' },
  { name: t('Alfred schlägt zurück'), year: 878, about: t('Edington: Wessex wehrt das grosse Heer der Wikinger ab'), sides: { own: 'saxons', rival: 'vikings' }, map: 'lakes', season: 'summer' },
  { name: t('Clontarf'), year: 1014, about: t('Hochkönig Brian Boru gegen die Wikinger von Dublin'), sides: { own: 'irish', rival: 'vikings' }, map: 'strait', season: 'summer' },
  { name: t('Stirling Bridge'), year: 1297, about: t('William Wallace wartet am Fluss auf das Heer der Engländer'), sides: { own: 'scots', rival: 'england' }, map: 'river', season: 'summer' },
  { name: t('Stirling Castle'), year: 1304, about: t('Sturm: Eduards Riesenschleuder „Warwolf“ gegen die letzte schottische Festung'), sides: { own: 'england', rival: 'scots' }, map: 'lakes', season: 'summer', play: 'storm' },
  { name: t('Bannockburn'), year: 1314, about: t('Robert the Bruce und seine Schiltrons gegen Englands Ritter'), sides: { own: 'scots', rival: 'england' }, map: 'lakes', season: 'summer' },
  { name: t('Neville’s Cross'), year: 1346, about: t('Schottland und Frankreich nehmen England in die Zange'), sides: { own: 'england', rival: 'scots', more: ['france'] }, map: 'lakes', season: 'summer' },
  { name: t('Sempach'), year: 1386, about: t('Leopolds Ritter steigen ab, Winkelried öffnet die Gasse'), sides: { own: 'swiss', rival: 'habsburg' }, map: 'lakes', season: 'summer' },
  { name: t('Näfels'), year: 1388, about: t('Habsburgs Heer zieht durch die Berge nach Glarus'), sides: { own: 'habsburg', rival: 'swiss' }, map: 'pass', season: 'summer' },
  { name: t('Nikopolis'), year: 1396, about: t('Frankreichs Ritter reiten in die Falle des Sultans'), sides: { own: 'ottomans', rival: 'france' }, map: 'river', season: 'summer' },
  { name: t('Azincourt'), year: 1415, about: t('Regen und Schlamm: Heinrichs Langbogenschützen gegen Frankreichs Ritter'), sides: { own: 'england', rival: 'france' }, map: 'lakes', season: 'summer', weather: 'showers' },
  { name: t('Veitsberg'), year: 1420, about: t('Žižka hält mit Dreschflegeln und Wagen den Berg über Prag'), sides: { own: 'hussites', rival: 'habsburg' }, map: 'pass', season: 'summer' },
  { name: t('Kuttenberg'), year: 1421, about: t('Eingekreist im Schnee: Die Wagen brechen in der Nacht durch'), sides: { own: 'hussites', rival: 'habsburg' }, map: 'lakes', season: 'winter', time: 'night' },
  { name: t('Orléans'), year: 1429, about: t('Belagerung: Halte die Stadt, bis Jeanne d’Arc die Engländer vertreibt'), sides: { own: 'france', rival: 'england' }, map: 'river', season: 'summer', play: 'siege' },
  { name: t('Warna'), year: 1444, about: t('Polens junger König stürmt mit seinen Rittern auf den Sultan los'), sides: { own: 'poland', rival: 'ottomans' }, map: 'strait', season: 'summer' },
  { name: t('Alter Zürichkrieg'), year: 1444, about: t('Die Eidgenossen zwischen Habsburg und den Armagnaken Frankreichs'), sides: { own: 'swiss', rival: 'habsburg', more: ['france'] }, map: 'lakes', season: 'summer' },
  { name: t('Marignano'), year: 1515, about: t('Die Eidgenossen gegen die Kanonen von Franz I.'), sides: { own: 'swiss', rival: 'france' }, map: 'pass', season: 'summer' },
  { name: t('Wien'), year: 1529, about: t('Belagerung: Süleyman steht mit den Janitscharen vor den Mauern'), sides: { own: 'habsburg', rival: 'ottomans' }, map: 'lakes', season: 'summer', play: 'siege' },
  { name: t('Kirchholm'), year: 1605, about: t('Ein paar tausend polnische Reiter gegen ein dreimal so grosses schwedisches Heer'), sides: { own: 'poland', rival: 'sweden' }, map: 'lakes', season: 'summer' },
  { name: t('Chotyn'), year: 1621, about: t('Flügelhusaren gegen ein riesiges Heer am Dnister'), sides: { own: 'poland', rival: 'ottomans' }, map: 'river', season: 'summer' },
  { name: t('Die Vasa sticht in See'), year: 1628, about: t('Schwedens Prachtschiff gegen Polens Flotte. In Wirklichkeit sank es schon im Hafen'), sides: { own: 'sweden', rival: 'poland' }, map: 'strait', season: 'summer' },
  { name: t('Breitenfeld'), year: 1631, about: t('Leichte Geschütze und Salven: Gustav Adolf schlägt das Heer des Kaisers'), sides: { own: 'sweden', rival: 'habsburg' }, map: 'lakes', season: 'summer' },
  { name: t('Lützen'), year: 1632, about: t('Ein trüber Novembertag, an dem Schweden siegt und seinen König verliert'), sides: { own: 'sweden', rival: 'habsburg' }, map: 'lakes', season: 'summer', time: 'evening', weather: 'showers' },
  { name: t('Warschau'), year: 1656, about: t('Drei Tage lang kämpft Schweden an der Weichsel gegen die Flügelhusaren'), sides: { own: 'sweden', rival: 'poland' }, map: 'river', season: 'summer' },
  { name: t('Bei den Pyramiden'), year: 1798, about: t('Napoleons Karrees in der Wüste gegen die Reiter der Mamluken'), sides: { own: 'france', rival: 'ottomans' }, map: 'oasis', season: 'summer' },
  { name: t('Austerlitz'), year: 1805, about: t('Nebel über gefrorenen Teichen: Napoleon gegen den Kaiser von Österreich'), sides: { own: 'france', rival: 'habsburg' }, map: 'lakes', season: 'winter' },
  { name: t('Aspern'), year: 1809, about: t('Erzherzog Karl schlägt Napoleon an der Donau'), sides: { own: 'habsburg', rival: 'france' }, map: 'river', season: 'summer' },
  { name: t('Waterloo'), year: 1815, about: t('Wellingtons Rotröcke halten nach einer Regennacht gegen Napoleon'), sides: { own: 'england', rival: 'france' }, map: 'lakes', season: 'summer', weather: 'showers' },
  { name: t('Solferino'), year: 1859, about: t('Eisenbahn, Ballon und Gewitter: Danach entsteht das Rote Kreuz'), sides: { own: 'france', rival: 'habsburg' }, map: 'lakes', season: 'summer', weather: 'showers' },
  { name: t('Faschoda'), year: 1898, about: t('Beinahe ein Krieg am Nil: England und Frankreich vor demselben Fort'), sides: { own: 'england', rival: 'france' }, map: 'savanna', season: 'summer' },
];

/** Chapters in the menu, each up to and with this year. */
const CHAPTERS: [string, number][] = [[t('Wikingerzeit'), 1066], [t('Ritter und Speere'), 1400], [t('Bogen, Wagen, Kanonen'), 1550], [t('Musketen und Flügelhusaren'), 1700], [t('Napoleon'), 1815], [t('Dampf und Draht'), Infinity]];
/** The battles by chapter, in the order of their years. */
export function chapters(): { name: string; from: number; to: number; battles: Battle[] }[] {
  let after = -Infinity;
  return CHAPTERS.flatMap(([name, until]) => {
    const battles = BATTLES.filter(({ year }) => year > after && year <= until).sort((a, b) => a.year - b.year);
    after = until;
    return battles.length ? [{ name, from: battles[0]!.year, to: battles.at(-1)!.year, battles }] : [];
  });
}
