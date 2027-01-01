import type { Counts } from './goals';
import { t } from './i18n';

/** Small wishes of the townspeople in the creative mode. There is no hurry, nothing is lost, and every one of them may be left aside. */
export interface Wish {
  id: string;
  /** What counts, as in Counts, and what one takes from the panel for it. */
  what: string;
  item: string;
  many: number;
  says: string;
  thanks: string;
  /** Only children wish for this. */
  child?: true;
  /** One in a town is enough. */
  once?: true;
}

const wish = (what: string, many: number, says: string, thanks: string, more: Partial<Wish> = {}): Wish => ({ id: `${what}${more.child ? ':child' : ''}`, what, item: what, many, says, thanks, ...more });
export const WISHES: Wish[] = [
  wish('well', 1, t('Das Wasser ist so weit weg. Ein Brunnen, das wäre schön!'), t('Frisches Wasser, gleich nebenan!'), { once: true }),
  wish('house', 1, t('Meine Schwester möchte zu uns ziehen. Baust Du ihr ein Haus?'), t('Jetzt wohnt die ganze Familie hier.')),
  wish('wood', 3, t('Ich hätte gern etwas Schatten. Pflanzt Du ein paar Bäume?'), t('Hier lässt es sich ausruhen.'), { item: 'tree' }),
  wish('flowers', 3, t('Blumen vor dem Haus, das wäre hübsch.'), t('Wie das duftet!')),
  wish('market', 1, t('Wo kann ich meine Eier verkaufen? Uns fehlt ein Markt.'), t('Kommt alle, frische Eier!'), { once: true }),
  wish('brewery', 1, t('Abends etwas trinken und zusammensitzen, das fehlt uns.'), t('Der erste Becher ist für Dich!'), { once: true }),
  wish('smithy', 1, t('Mein Pflug ist krumm, mein Pferd hinkt. Wir brauchen einen Schmied!'), t('Hörst Du es hämmern? Alles wieder heil!'), { once: true }),
  wish('temple', 1, t('Wir hätten gern einen Ort zum Beten.'), t('Hier ist es ganz still. Danke.'), { once: true }),
  wish('school', 1, t('Meine Tochter will alles wissen. Kann sie hier etwas lernen?'), t('Sie kann schon ihren Namen schreiben!'), { once: true }),
  wish('mill', 1, t('Ich mahle das Korn noch von Hand. Eine Mühle wäre ein Segen.'), t('Heute Abend gibt es frisches Brot.'), { once: true }),
  wish('farm', 1, t('Der Boden ist gut hier. Ein Feld würde uns alle satt machen.'), t('Das wird eine gute Ernte.')),
  wish('lantern', 2, t('Nachts sehe ich den Weg nicht. Hast Du Laternen für uns?'), t('Jetzt stolpert niemand mehr.')),
  wish('paving', 6, t('Wenn es regnet, stecken wir im Schlamm. Pflasterst Du den Weg?'), t('Endlich trockene Füsse!')),
  wish('statue', 1, t('Unser Platz sieht leer aus. Vielleicht eine Statue?'), t('Die Nachbarn werden staunen.'), { once: true }),
  wish('fence', 4, t('Die Ziegen fressen meinen Kohl. Ich brauche einen Zaun.'), t('Der Kohl ist gerettet.')),
  wish('haystack', 2, t('Der Winter kommt bestimmt. Wir brauchen Heu.'), t('Die Tiere sind versorgt.')),
  wish('trough', 1, t('Die Kühe laufen weit bis zum Wasser. Stellst Du ihnen einen Trog hin?'), t('Schau, sie trinken schon!')),
  wish('hen', 2, t('Frische Eier am Morgen, davon träume ich.'), t('Sie legen schon!')),
  wish('sheep', 3, t('Mir ist kalt. Mit ein paar Schafen hätten wir Wolle.'), t('Ich stricke Dir Socken.')),
  wish('cow', 1, t('Eine Kuh, und wir hätten jeden Tag Milch.'), t('Sie heisst jetzt Alma.')),
  wish('donkey', 1, t('Diese Säcke sind schwer. Ein Esel könnte mir helfen.'), t('Er ist stur, aber lieb.')),
  wish('forage', 2, t('Beeren zum Naschen, das wäre fein.'), t('Meine Finger sind schon ganz blau.'), { item: 'berries' }),
  wish('dock', 1, t('So viel Wasser, und niemand fischt. Baust Du ein Dock?'), t('Morgen gibt es Fisch.'), { once: true }),
  wish('lighthouse', 1, t('Mein Bruder fährt zur See. Ein Leuchtturm brächte ihn heim.'), t('Man sieht das Licht von weit her!'), { once: true }),
  wish('tower', 1, t('Mit einem Turm könnte ich ruhiger schlafen.'), t('Von da oben sieht man alles.'), { once: true }),
  wish('dog', 1, t('Ich wünsche mir so sehr einen Hund!'), t('Er mag mich! Schau, er mag mich!'), { child: true }),
  wish('cat', 1, t('Bekomme ich ein Kätzchen? Bitte!'), t('Sie schnurrt!'), { child: true }),
  wish('squirrel', 1, t('Gibt es hier auch Eichhörnchen?'), t('Da, auf dem Baum!'), { child: true }),
  wish('duck', 2, t('Ich möchte Enten füttern.'), t('Quak, quak!'), { child: true }),
  wish('frog', 1, t('Quakt da nicht ein Frosch?'), t('Platsch! Weg ist er.'), { child: true }),
  wish('hare', 2, t('Hasen! Ich möchte Hasen sehen!'), t('Die sind aber schnell.'), { child: true }),
  wish('snowman', 1, t('Bauen wir einen Schneemann?'), t('Er braucht noch einen Namen.'), { child: true }),
  wish('fox', 1, t('Oma erzählt immer von einem Fuchs. Gibt es den wirklich?'), t('Oma hatte recht!'), { child: true }),
];

/** What the place is called after so many granted wishes. */
export const RANKS: [name: string, from: number][] = [[t('Weiler'), 0], [t('Dorf'), 3], [t('Marktflecken'), 8], [t('Städtchen'), 15], [t('Stadt'), 25], [t('Grosse Stadt'), 40]];
export const rankOf = (granted: number): number => RANKS.filter(([, from]) => granted >= from).length - 1;

/** Seconds until the first wish, and between two of them. */
const [FIRST, PAUSE] = [12, 14];
/** So many of the last ones do not come again. */
const RECENT = 8;

export interface SavedWishes { granted: number; recent: string[] }

export class Wishes {
  granted: number;
  open: Wish | null = null;
  /** Who has it, an id of the town. */
  by: number | null = null;
  have = 0;
  private start = 0;
  private recent: string[];
  private wait = FIRST;

  constructor(private readonly random: () => number, private readonly offered: (item: string) => boolean, saved?: SavedWishes) {
    this.granted = saved?.granted ?? 0;
    this.recent = [...(saved?.recent ?? [])];
  }

  save(): SavedWishes { return { granted: this.granted, recent: this.recent }; }

  /** `people`: who is out of doors and could say something. Returns what has just come true. */
  update(dt: number, now: Counts, people: { id: number; child: boolean }[]): { granted: Wish; rises: boolean } | null {
    if (this.open) {
      const there = now[this.open.what] ?? 0;
      // what is taken away meanwhile has to be made good, but not more than that
      this.start = Math.min(this.start, there);
      this.have = Math.min(this.open.many, there - this.start);
      if (this.have < this.open.many) return null;
      const [granted, before] = [this.open, rankOf(this.granted)];
      this.granted++;
      this.close();
      return { granted, rises: rankOf(this.granted) > before };
    }
    if ((this.wait -= dt) > 0 || !people.length) return null;
    const one = people[Math.floor(this.random() * people.length)]!;
    const fits = WISHES.filter((w) => !!w.child === one.child && !this.recent.includes(w.id) && !(w.once && now[w.what]) && this.offered(w.item));
    // the town needs first what it has least of
    const least = fits.sort((a, b) => (now[a.what] ?? 0) / a.many - (now[b.what] ?? 0) / b.many).slice(0, 6);
    const next = least[Math.floor(this.random() * least.length)];
    if (!next) { this.recent = this.recent.slice(-2); this.wait = 3; return null; }
    [this.open, this.by, this.have, this.start] = [next, one.id, 0, now[next.what] ?? 0];
    return null;
  }

  /** Another one, please. */
  skip(): void {
    if (!this.open) return;
    this.close();
    this.wait = 2;
  }

  private close(): void {
    this.recent = [...this.recent, this.open!.id].slice(-RECENT);
    [this.open, this.wait, this.have] = [null, PAUSE, 0];
  }
}
