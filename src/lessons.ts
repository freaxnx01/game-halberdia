import type { Page } from './creative';
import type { Play } from './siege';
import { FINGERS } from './touch';
import { t } from './i18n';

/** What the player has done so far, counted anew for every picture or so. */
export interface Doings {
  /** Middle of the view, in map units. */
  x: number; z: number;
  /** Citizens selected right now. */
  chosen: number;
  /** Citizens at work on it. */
  wood: number; food: number;
  /** With those that are being built or trained. */
  houses: number; barracks: number; citizens: number; soldiers: number;
  scouts: number;
  /** The tree of progress is open, or something is being researched. */
  progress: boolean;
  /** Men on walls and in towers, citizens who have taken shelter, gates that pitch was poured from. */
  posted: number; sheltered: number; poured: number;
  /** Own siege engines, and pieces of the enemy's wall that still stand. */
  engines: number; walls: number;
  /** Creative mode: what stands there, and how often something was undone, taken away or wished for and given. */
  trees: number; animals: number; paving: number; undone: number; taken: number; granted: number;
}

interface Lesson { name: string; how: string; /** The same for fingers, where it differs. */ touch?: string; /** Creative mode: page of the panel and thing on it that the light falls on, or the id of a button. */ page?: Page; item?: string; button?: string; /** `start` is how things were when this lesson began. */ done(now: Doings, start: Doings): boolean }

/** One after the other; whoever knows it already is through in no time. */
export const LESSONS: Lesson[] = [
  { name: t('Schau Dich um'), how: t('Bewege die Karte mit <b>WASD</b>, den Pfeiltasten oder dem Bildrand. Das <b>Mausrad</b> zoomt.'), touch: t('Schiebe die Karte mit <b>einem</b> Finger. Mit <b>zwei</b> Fingern zoomst Du.'), done: (now, start) => Math.hypot(now.x - start.x, now.z - start.z) > 3 },
  { name: t('Wähle Bürger aus'), how: t('Ziehe mit der linken Maustaste einen Rahmen um Deine <b>Bürger</b>.'), touch: t('Halte den Finger <b>kurz still</b> und ziehe dann einen Rahmen um Deine <b>Bürger</b>.'), done: (now) => now.chosen >= 2 },
  { name: t('Lass sie Holz schlagen'), how: t('Klicke mit der <b>rechten</b> Maustaste auf einen <b>Baum</b>.'), touch: t('Tippe jetzt auf einen <b>Baum</b>.'), done: (now) => now.wood >= 2 },
  { name: t('Sorge für Nahrung'), how: t('Schicke andere Bürger mit Rechtsklick zu den <b>Beeren</b> oder den <b>Schafen</b>. <b>Tab</b> findet, wer nichts tut.'), touch: t('Wähle andere Bürger und tippe auf die <b>Beeren</b> oder die <b>Schafe</b>. Der Knopf <b>untätig</b> findet, wer nichts tut.'), done: (now) => now.food >= 2 },
  { name: t('Baue ein Haus'), how: t('Wähle einen Bürger, klicke unten auf das <b>Haus</b> und dann auf eine freie Stelle. Häuser machen Platz für mehr Leute.'), done: (now, start) => now.houses > start.houses },
  { name: t('Mehr Bürger'), how: t('Klicke auf das <b>Stadtzentrum</b> (Taste <b>H</b>) und bilde einen Bürger aus.'), touch: t('Tippe auf <b>Auswahl lösen</b>, dann auf das <b>Stadtzentrum</b>, und bilde einen Bürger aus.'), done: (now, start) => now.citizens > start.citizens },
  { name: t('Baue eine Kaserne'), how: t('Wähle einen Bürger, klicke unten auf die <b>Kaserne</b> und dann auf eine freie Stelle. Dort lernen Soldaten kämpfen.'), done: (now) => now.barracks > 0 },
  { name: t('Stelle Soldaten auf'), how: t('Klicke auf die <b>Kaserne</b> und bilde <b>drei</b> Soldaten aus. Fehlt etwas, schicke mehr Bürger an die Arbeit.'), done: (now, start) => now.soldiers >= start.soldiers + 3 },
  { name: t('Finde den Gegner'), how: t('Wähle einen Soldaten und drücke <b>I</b>: Er erkundet die Karte von selbst.'), touch: t('Wähle einen Soldaten und tippe unten auf <b>Erkunden</b>: Er sieht sich die Karte von selbst an.'), done: (now) => now.scouts > 0 },
  { name: t('Werde besser'), how: t('Öffne oben links <b>Fortschritt</b> (Taste <b>F</b>). Dort siehst Du alles, was Du erforschen kannst.'), touch: t('Öffne oben links <b>Fortschritt</b>. Dort siehst Du alles, was Du erforschen kannst.'), done: (now) => now.progress },
  { name: t('Jetzt bist Du dran'), how: t('Wähle Deine Soldaten und schicke sie mit <b>A</b> und einem Klick zum Gegner. Du gewinnst, wenn alle seine Gebäude zerstört sind. <b>F1</b> zeigt alle Tasten.'), touch: t('Wähle Deine Soldaten und tippe auf ein Gebäude des Gegners. Du gewinnst, wenn alle zerstört sind.'), done: () => false },
];

/** For whoever holds a town for the first time. */
const SIEGE: Lesson[] = [
  { name: t('Besetze die Mauern'), how: t('Wähle Deine <b>Schützen</b> und klicke mit der <b>rechten</b> Maustaste auf eine <b>Mauer</b>, ein <b>Tor</b> oder einen <b>Turm</b>. Oben schiessen sie weiter.'), touch: t('Wähle Deine <b>Schützen</b> und tippe auf eine <b>Mauer</b>, ein <b>Tor</b> oder einen <b>Turm</b>. Oben schiessen sie weiter.'), done: (now) => now.posted >= 2 },
  { name: t('Halte die Leute am Arbeiten'), how: t('Schicke Deine <b>Bürger</b> zu Nahrung, Holz und Gold. Nach jeder Welle bekommst Du Vorräte dazu.'), done: (now) => now.wood + now.food >= 3 },
  { name: t('Verstärke die Besatzung'), how: t('Klicke auf die <b>Kaserne</b> und bilde <b>drei</b> Soldaten aus.'), done: (now, start) => now.soldiers >= start.soldiers + 3 },
  { name: t('Läute die Glocke'), how: t('Bricht der Feind durch, drücke <b>G</b>: Die Bürger bringen sich in Sicherheit. Noch einmal <b>G</b>, und sie arbeiten weiter. Probiere es aus.'), touch: t('Bricht der Feind durch, tippe auf das <b>Stadtzentrum</b> und dann auf <b>Bürger in Sicherheit</b>. Noch einmal, und sie arbeiten weiter.'), done: (now) => now.sheltered > 0 },
  { name: t('Heisses Pech'), how: t('Stehen Schützen auf einem <b>Tor</b> und der Feind davor, klicke auf das Tor und dann auf <b>Heisses Pech ausgiessen</b>.'), done: (now) => now.poured > 0 },
  { name: t('Halte durch'), how: t('Es kommen <b>zehn Wellen</b>, die späteren mit Rammböcken und Kanonen. Repariere die Mauer mit Bürgern: Rechtsklick auf das beschädigte Stück. Du kannst auch einen Ausfall machen und das Lager zerstören.'), touch: t('Es kommen <b>zehn Wellen</b>, die späteren mit Rammböcken und Kanonen. Repariere die Mauer: Wähle Bürger und tippe auf das beschädigte Stück. Du kannst auch einen Ausfall machen und das Lager zerstören.'), done: () => false },
];
/** For whoever storms one. */
const STORM: Lesson[] = [
  { name: t('Baue Belagerungswaffen'), how: t('Klicke auf die <b>Werkstatt</b> in Deinem Lager und bilde einen <b>Rammbock</b> oder ein <b>Katapult</b> aus.'), done: (now, start) => now.engines > start.engines },
  { name: t('Sorge für Nachschub'), how: t('Schicke Deine <b>Bürger</b> zu Nahrung und Holz. Ohne sie geht Dir bald alles aus.'), done: (now) => now.wood + now.food >= 3 },
  { name: t('Sammle ein Heer'), how: t('Bilde in <b>Kaserne</b> und <b>Stall</b> <b>fünf</b> Soldaten aus. Die Waffen brauchen Schutz.'), done: (now, start) => now.soldiers >= start.soldiers + 5 },
  { name: t('Brich die Mauer'), how: t('Wähle die Belagerungswaffen und klicke mit der <b>rechten</b> Maustaste auf ein Stück <b>Mauer</b> oder ein <b>Tor</b>. Katapulte bleiben ausser Reichweite der Türme.'), touch: t('Wähle die Belagerungswaffen und tippe auf ein Stück <b>Mauer</b> oder ein <b>Tor</b>. Katapulte bleiben ausser Reichweite der Türme.'), done: (now, start) => now.walls < start.walls },
  { name: t('Nimm die Stadt'), how: t('Führe Dein Heer durch die Lücke und zerstöre das <b>Stadtzentrum</b>. Beeile Dich: Oben siehst Du, wann das <b>Entsatzheer</b> kommt.'), done: () => false },
];
/** For children too: short, one thing at a time, and nothing can go wrong. */
const CREATIVE: Lesson[] = [
  { name: t('Schau Dich um'), how: t('Das ist Dein Dorf. Bewege die Karte mit <b>WASD</b> oder den Pfeiltasten. Mit dem <b>Mausrad</b> gehst Du näher heran.'), touch: t('Das ist Dein Dorf. Schiebe die Karte mit <b>einem</b> Finger. Mit <b>zwei</b> Fingern gehst Du näher heran.'), done: (now, start) => Math.hypot(now.x - start.x, now.z - start.z) > 3 },
  { name: t('Baue ein Haus'), page: 'houses', item: 'house', how: t('Klicke unten auf <b>Haus</b> und dann auf eine freie Wiese. Alles ist gratis. <b>Rot</b> heisst: Hier ist kein Platz. Mit <b>R</b> drehst Du es.'), touch: t('Tippe unten auf <b>Haus</b> und dann auf eine freie Wiese. Alles ist gratis. <b>Rot</b> heisst: Hier ist kein Platz.'), done: (now, start) => now.houses > start.houses },
  { name: t('Male einen Wald'), page: 'nature', how: t('Klicke auf <b>Natur</b> und wähle einen Baum. Halte die Maustaste gedrückt und fahre über die Wiese: <b>acht</b> Bäume!'), touch: t('Tippe auf <b>Natur</b> und wähle einen Baum. Tippe dann auf die Wiese, bis <b>vier</b> Bäume stehen.'), done: (now, start) => now.trees >= start.trees + (FINGERS ? 4 : 8) },
  { name: t('Hol Dir Tiere'), page: 'animals', how: t('Klicke auf <b>Tiere</b> und setze <b>drei</b> auf die Wiese. Welche gefallen Dir am besten?'), touch: t('Tippe auf <b>Tiere</b> und setze <b>drei</b> auf die Wiese. Welche gefallen Dir am besten?'), done: (now, start) => now.animals >= start.animals + 3 },
  { name: t('Verklickt? Macht nichts!'), button: 'undo', how: t('Der Pfeil <b>↶</b> oben links nimmt das Letzte zurück. Probiere es aus.'), done: (now, start) => now.undone > start.undone },
  { name: t('Etwas soll weg'), button: 'take', how: t('Klicke auf <b>Wegnehmen</b> und dann auf das, was weg soll. Ein <b>Rechtsklick</b> beendet es.'), touch: t('Tippe auf <b>Wegnehmen</b> und dann auf das, was weg soll.'), done: (now, start) => now.taken > start.taken },
  { name: t('Lege einen Weg'), page: 'ornaments', item: 'paving', how: t('Klicke auf <b>Schmuck</b>, dann auf <b>Pflaster</b>. Fahre mit gedrückter Maustaste von Haus zu Haus.'), touch: t('Tippe auf <b>Schmuck</b>, dann auf <b>Pflaster</b> und auf den Boden zwischen den Häusern.'), done: (now, start) => now.paving >= start.paving + 6 },
  { name: t('Erfülle einen Wunsch'), how: t('Siehst Du die <b>Blase</b> über einem Kopf? Oder schau rechts oben: Klicke auf das <b>Bild</b> und stelle hin, was gewünscht ist.'), touch: t('Siehst Du die <b>Blase</b> über einem Kopf? Oder schau rechts oben: Tippe auf das <b>Bild</b> und stelle hin, was gewünscht ist.'), done: (now, start) => now.granted > start.granted },
  { name: t('Jetzt baust Du!'), how: t('Mach daraus, was Du willst: einen Zoo, einen Hafen oder eine Burg. Dein Ort wird <b>von selbst gespeichert</b>. Rechts findest Du Aufgaben mit <b>Sternen</b>.'), done: () => false },
];
export type Course = Play | 'creative';
export const COURSES: Record<Course, { title: string; lessons: Lesson[] }> = {
  battle: { title: t('Erste Schritte'), lessons: LESSONS }, siege: { title: t('Stadt halten'), lessons: SIEGE }, storm: { title: t('Stadt stürmen'), lessons: STORM },
  creative: { title: t('Dein erster Ort'), lessons: CREATIVE },
};

/** Which lesson it is. Every one counts from the moment it begins. */
export class Lessons {
  private start: Doings | null = null;

  constructor(public at = 0, readonly course: Course = 'battle') {}

  private get list(): Lesson[] { return COURSES[this.course].lessons; }
  get current(): Lesson | undefined { return this.list[this.at]; }
  get isLast(): boolean { return this.at === this.list.length - 1; }
  get isOver(): boolean { return this.at >= this.list.length; }

  /** True when one has just been done. */
  update(now: Doings): boolean {
    if (this.isOver) return false;
    this.start ??= { ...now };
    if (!this.current!.done(now, this.start)) return false;
    this.next();
    return true;
  }

  next(): void {
    this.at++;
    this.start = null;
  }
}

const keyOf = (course: Course) => (course === 'battle' ? 'rts.lessons' : `rts.lessons.${course}`);
/** Where the player got to: from the start on the first visit, null when he is through or does not want to. */
export function readLessons(stored: string | null, course: Course = 'battle'): number | null {
  if (stored === null) return 0;
  const at = Number(stored);
  return Number.isInteger(at) && at >= 0 && at < COURSES[course].lessons.length ? at : null;
}
export function rememberedLessons(course: Course = 'battle'): number | null {
  try { return readLessons(localStorage.getItem(keyOf(course)), course); } catch { return null; }
}
export function rememberLessons(at: number | null, course: Course = 'battle'): void {
  try { localStorage.setItem(keyOf(course), at === null || at >= COURSES[course].lessons.length ? 'done' : String(at)); } catch { /* only for this visit */ }
}

/** The card below the menu button. */
export class LessonCard {
  private readonly box = document.getElementById('lessons')!;
  private shown = -1;

  constructor(skip: () => void, stop: () => void) {
    this.box.addEventListener('click', (e) => {
      const button = (e.target as HTMLElement).closest('button');
      if (!button) return;
      button.blur();
      if (button.dataset.act === 'stop') stop();
      else skip();
    });
  }

  show(lessons: Lessons | null): void {
    const at = lessons && !lessons.isOver ? lessons.at : -1;
    if (at === this.shown) return;
    this.shown = at;
    this.box.hidden = at < 0;
    if (at < 0) return;
    const { name, how, touch } = lessons!.current!;
    const { title, lessons: all } = COURSES[lessons!.course];
    this.box.innerHTML = `<header><h2>${title}</h2><small>${t`${at + 1} von ${all.length}`}</small></header><h3>${name}</h3><p>${FINGERS && touch ? touch : how}</p><footer>${lessons!.isLast ? t('<button type="button" data-act="stop">Alles klar</button>') : t('<button type="button" data-act="skip">Überspringen</button><button type="button" data-act="stop">Ausblenden</button>')}</footer>`;
    this.box.classList.remove('new');
    void this.box.offsetWidth; // starts the animation again
    this.box.classList.add('new');
  }
}
