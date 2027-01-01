import { emptyPlan, fieldsOfPlan, isSettled, isSingle, isZoneName, MOST_HERDS, MOST_ITEMS, MOST_TREES, MOST_ZONES, placesOf, put, readPlan, treesOf, whyNot, writePlan, type Item, type Kind, type Land, type Plan } from './plan';
import type { MapSize } from './water';
import { english, language, t } from './i18n';

/** Maps in words, one line for each thing: easy to write for people and for an AI. */
const SIZES: Record<MapSize, string> = { small: 'klein', medium: 'mittel', large: 'gross' };
const LANDS: Record<Land, string> = { green: 'grün', sand: 'Wüste', savanna: 'Savanne' };
const NAMES: Record<Kind, [name: string, ...others: string[]]> = {
  hill: ['Hügel'], water: ['See', 'Wasser', 'Fluss', 'Teich'], mire: ['Sumpf', 'Moor', 'Sümpfe'], brook: ['Bach'], rock: ['Berg', 'Berge', 'Fels'], wood: ['Wald', 'Wälder'], gold: ['Gold'], stone: ['Stein', 'Steine'], fish: ['Fische', 'Fisch'],
  bridge: ['Brücke'], ford: ['Furt'], deer: ['Hirsche', 'Gazellen', 'Hirsch'], roe: ['Rehe', 'Reh'], sheep: ['Schafe', 'Schaf'], boar: ['Wildsau', 'Wildschwein', 'Wildschweine'],
  giraffe: ['Giraffen', 'Giraffe'], elephant: ['Elefanten', 'Elefant'], zebra: ['Zebras', 'Zebra'], camel: ['Kamele', 'Kamel'], meerkat: ['Erdmännchen'], wolf: ['Wölfe', 'Wolf'], fox: ['Fuchs', 'Füchse'], goat: ['Ziegen', 'Ziege'], lynx: ['Luchs', 'Luchse'], frog: ['Frösche', 'Frosch'], fennec: ['Wüstenfüchse', 'Wüstenfuchs'],
};
/** The largest circle, see plan.ts. */
const WIDEST = 8.75;
const MOST_SAID = 30;
const LONGEST = 60_000;

/** Without capitals, dots and sharp s, so that it does not matter how somebody writes. */
const plain = (word: string) => word.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').trim();
const KINDS = new Map((Object.entries(NAMES) as [Kind, string[]][]).flatMap(([kind, names]) => names.map((n) => [plain(n), kind] as const)));
/** The English words of the same text; both languages can always be read. Those that come first are written. */
const ENGLISH: Record<string, string> = {
  size: 'Grösse', small: 'klein', medium: 'mittel', large: 'gross', landscape: 'Landschaft', green: 'grün', desert: 'Wüste', savanna: 'Savanne', villages: 'Dörfer', 'same for all': 'Für alle gleich', yes: 'ja', no: 'nein', area: 'Gebiet',
  hill: 'Hügel', lake: 'See', water: 'Wasser', river: 'Fluss', pond: 'Teich', swamp: 'Sumpf', moor: 'Moor', brook: 'Bach', mountain: 'Berg', mountains: 'Berge', rock: 'Fels', forest: 'Wald', wood: 'Wald', stone: 'Stein', fish: 'Fische',
  bridge: 'Brücke', ford: 'Furt', deer: 'Hirsche', gazelles: 'Gazellen', 'roe deer': 'Rehe', sheep: 'Schafe', 'wild boar': 'Wildsau', giraffes: 'Giraffen', elephants: 'Elefanten', zebras: 'Zebras', camels: 'Kamele', meerkats: 'Erdmännchen', wolves: 'Wölfe', fox: 'Fuchs', goats: 'Ziegen', lynx: 'Luchs', frogs: 'Frösche', 'fennec foxes': 'Wüstenfüchse',
};
/** What a word means, in the plain German spelling. */
const meant = (word: string) => plain(Object.hasOwn(ENGLISH, plain(word)) ? ENGLISH[plain(word)]! : word);
/** A word as it is written into a map. */
const written = (german: string): string => {
  const name = language === 'en' ? Object.keys(ENGLISH).find((e) => ENGLISH[e] === german) ?? german : german;
  return name[0] === german[0] ? name : /^[A-ZÄÖÜ]/.test(german) ? name[0]!.toUpperCase() + name.slice(1) : name;
};
const keyOf = <K extends string>(all: Record<K, string>, wanted: string) => (Object.keys(all) as K[]).find((k) => plain(all[k]) === meant(wanted));
const numbers = (text: string) => (text.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

/** The map as far as it can be read, and what could not. Null when not even the villages have their place. */
export function planFromText(text: string): { plan: Plan | null; said: string[] } {
  const said: string[] = [];
  const say = (line: number, what: string) => { if (said.length < MOST_SAID) said.push(t`Zeile ${line}${what}`); else if (said.length === MOST_SAID) said.push(t('… und noch mehr')); };
  let [size, land, even] = ['small', 'green', false] as [MapSize, Land, boolean];
  let villages: { line: number; at: number[] } | null = null;
  const things: { line: number; kind: Kind; x: number; z: number; r: number }[] = [];
  const zones: { line: number; name: string; x: number; z: number; r: number }[] = [];
  text.slice(0, LONGEST).split(/\r?\n/).forEach((raw, i) => {
    const line = i + 1;
    const words = raw.replace(/^\s*(?:[-*•]\s+)?/, '').replace(/#.*/, '').trim();
    if (!words || words.startsWith('```')) return;
    const unknown = () => say(line, t` verstehe ich nicht: „${words.slice(0, 40)}“`);
    const [, word = '', rest = ''] = /^([\p{L} ]+?)\s*:?\s*((?:["„“”'([\d-]|(?<=:\s*)\S).*)?$/u.exec(words) ?? [];
    const key = meant(word);
    const at = numbers(rest);
    if (key === 'groesse') { const wanted = keyOf(SIZES, rest); if (wanted) size = wanted; else unknown(); return; }
    if (key === 'landschaft') { const wanted = keyOf(LANDS, rest); if (wanted) land = wanted; else unknown(); return; }
    if (key === 'fuer alle gleich') { if (/^(ja|nein)$/.test(meant(rest))) even = meant(rest) === 'ja'; else unknown(); return; }
    if (key === 'doerfer') { villages = { line, at }; return; }
    if (key === 'gebiet') {
      const [, name = '', where = ''] = /^["„“”']([^"„“”']*)["“”'](.*)$/.exec(rest) ?? [];
      const [x, z, r] = numbers(where);
      if (x === undefined || z === undefined || r === undefined) say(line, t(': Ein Gebiet braucht einen Namen in Anführungszeichen, x, z und Radius'));
      else zones.push({ line, name: name.trim(), x, z, r });
      return;
    }
    const kind = KINDS.get(key);
    if (!kind) return unknown();
    const [x, z, r = 1] = at;
    if (x === undefined || z === undefined || (at.length < 3 && !isSingle(kind))) return say(line, isSingle(kind) ? t(': Hier fehlen Zahlen: x und z') : t(': Hier fehlen Zahlen: x, z und Radius'));
    if (!isSingle(kind) && r > WIDEST) say(line, t`: Ein Kreis hat höchstens Radius ${WIDEST}. Grösseres besteht aus mehreren Kreisen`);
    things.push({ line, kind, x, z, r: isSingle(kind) ? 1 : Math.max(0.25, Math.min(WIDEST, r)) });
  });

  const places = villages as { line: number; at: number[] } | null;
  let plan: Plan = { ...emptyPlan(size, 2), land };
  if (places) {
    const { at } = places;
    const own = at.length === 1 && [2, 3, 4].includes(at[0]!) ? emptyPlan(size, at[0]!).villages : Array.from({ length: Math.floor(at.length / 2) }, (_, i) => ({ x: at[i * 2]!, z: at[i * 2 + 1]! }));
    if (at.length > 8 || !isSettled(own, fieldsOfPlan(plan))) { say(places.line, t(': Es braucht 2 bis 4 Dörfer, mindestens 24 voneinander und 12 vom Rand entfernt')); return { plan: null, said }; }
    plan = { ...plan, villages: own };
  }
  // the order of the lines does not matter: first everything, then what lies on it, and bridges when all the water is there
  const troubles = new Map<number, string>();
  const isWay = (kind: Kind) => kind === 'bridge' || kind === 'ford';
  const all: { line: number; first: boolean; item: Item }[] = [];
  for (const { line, ...thing } of things) {
    if (all.length > MOST_ITEMS) { troubles.set(line, t('Mehr passt nicht auf die Karte')); break; }
    placesOf(plan, thing, even).forEach((place, i) => all.push({ line, first: i === 0, item: { ...thing, ...place } }));
  }
  const solid = { ...plan, items: all.filter((a) => !isWay(a.item.kind)).slice(0, MOST_ITEMS).map((a) => a.item) };
  const kept = new Set(solid.items);
  plan = { ...plan, items: all.filter(({ item, first, line }) => {
    if (!kept.has(item)) return false;
    const why = whyNot(solid, item);
    if (why && first) troubles.set(line, why);
    return !why;
  }).map((a) => a.item) };
  for (const { item, first, line } of all) if (isWay(item.kind)) {
    const next = put(plan, item, false);
    if (typeof next !== 'string') plan = next;
    else if (first) troubles.set(line, next);
  }
  for (const { line, name, x, z, r } of zones) {
    if (plan.zones.length >= MOST_ZONES) troubles.set(line, t`Mehr als ${MOST_ZONES} Gebiete gehen nicht`);
    else if (!isZoneName(name) || plan.zones.some((o) => o.name === name)) troubles.set(line, t('Dieser Name ist leer, zu lang oder schon vergeben'));
    else if (Math.max(Math.abs(x), Math.abs(z)) > fieldsOfPlan(plan) / 2) troubles.set(line, t('Zu nahe am Rand'));
    else plan = { ...plan, zones: [...plan.zones, { name, x, z, r: Math.max(0.25, Math.min(WIDEST, r)) }] };
  }
  for (const [line, why] of troubles) say(line, `: ${why}`);
  said.sort((a, b) => (numbers(a)[0] ?? Infinity) - (numbers(b)[0] ?? Infinity));
  if (treesOf(plan).length > MOST_TREES) said.push(t('Mehr Wald schafft das Spiel nicht: Ein Teil fehlt'));
  // exactly what the game will read
  return { plan: readPlan(writePlan(plan)), said };
}

export function planToText({ size, land, villages, items, zones }: Plan): string {
  return [
    `${written('Grösse')}: ${written(SIZES[size])}`, `${written('Landschaft')}: ${written(LANDS[land])}`, `${written('Dörfer')}: ${villages.map((v) => `[${v.x}, ${v.z}]`).join(' ')}`, `${written('Für alle gleich')}: ${written('nein')}`,
    ...items.map((i) => `${written(NAMES[i.kind][0])} ${i.x} ${i.z}${isSingle(i.kind) ? '' : ` ${i.r}`}`), ...zones.map((z) => `${written('Gebiet')} "${z.name}" ${z.x} ${z.z} ${z.r}`),
  ].join('\n');
}

const EXAMPLE = `Grösse: klein
Landschaft: grün
Dörfer: [-18, 6] [18, -6]
Für alle gleich: ja
See 0 0 4
See 2.5 2 3
Fische 1 1
Hügel -8 -14 5
Wald -27 14 4
Wald -14 24 4.5
Gold -26 -6
Stein -8 14
Hirsche -20 -20`;

/** What goes into the letter to an AI, in either language. */
export interface MapFacts { wish: string; widest: number; herds: number; most: number; example: string; text: string; mistakes: string }
const german = ({ wish, widest, herds, most, example, text, mistakes }: MapFacts): string => `Zeichne eine Karte für mein Echtzeit-Strategiespiel (Mittelalter, Dorf gegen Dorf). Die Karte ist ein Text, eine Zeile für jedes Ding.

MEIN WUNSCH: ${wish || '(hier beschreiben, wie die Karte sein soll)'}

KOPF
- Grösse: klein (x und z von -32 bis 32), mittel (-48 bis 48) oder gross (-64 bis 64)
- Landschaft: grün, Wüste oder Savanne
- Dörfer: 2 bis 4 Orte als [x, z], mindestens 24 voneinander und 12 vom Rand entfernt
- Für alle gleich: ja oder nein. Bei „ja“ schreibst Du jedes Ding nur für das erste Dorf, das Spiel setzt es für die anderen gespiegelt dazu. Das ist gerecht und kürzer.

DINGE
- Mit Radius (Kreis, höchstens ${widest}): Hügel x z r, See x z r, Sumpf x z r (nur im Grünen, bremst alle), Bach x z r (Radius 0.5 bis 1, Kette von Kreisen im Abstand von höchstens 0.5, nur im Grünen, man kann hindurch), Berg x z r, Wald x z r
- Ohne Radius: Gold x z, Stein x z, Fische x z (nur im Wasser), Hirsche x z, Rehe x z, Schafe x z, Wildsau x z (Rehe und Wildsau nur im Grünen)
- Nur zum Anschauen, höchstens ${herds} von jeder Art, ebenfalls Name x z: Ziegen überall; Wölfe, Fuchs, Luchs, Frösche (am Wasser) im Grünen; Giraffen, Elefanten, Zebras in der Savanne; Kamele, Wüstenfüchse in der Wüste; Erdmännchen in Wüste und Savanne
- Brücke x z, Furt x z: mitten auf einem schmalen Fluss, der dort genau entlang der x- oder der z-Achse fliesst, Radius der Kreise 1.5 bis 2
- Gebiet "Name" x z r: unsichtbar, nur für Skripte

REGELN
- Die Karte steht im Bild auf der Spitze. Die Ecken in [x, z], wenn R der Rand ist: Norden (oben) [-R, -R], Osten (rechts) [R, -R], Süden (unten) [R, R], Westen (links) [-R, R]. Die Mitte ist [0, 0].
- Abstände zählen von Mittelpunkt zu Mittelpunkt.
- Um jedes Dorf bleibt ein Kreis mit Radius 10 frei, dazu kommt bei See, Sumpf, Bach, Berg und Hügel deren eigener Radius.
- Jedes Dorf braucht viel Wald in weniger als 22 Entfernung (mindestens zwei Kreise mit Radius 4) sowie Gold und Stein in 12 bis 25.
- Natürlich sieht es aus, wenn Seen und Gebirge aus mehreren verschieden grossen Kreisen bestehen, die sich deutlich überlappen. Für den Fluss gibt es kein eigenes Wort: Er ist eine Kette von See-Kreisen im Abstand von höchstens 1.5, von einem Rand oder See bis zum anderen. Ein Gebirge ist eine geschwungene Kette von 5 bis 12 Berg-Kreisen mit Radius 2.5 bis 4.5, jeder höchstens 3 vom nächsten entfernt: Das Spiel macht daraus einen Grat mit verschieden hohen Gipfeln. Ein Durchgang teilt es in zwei Ketten: Zwischen dem letzten Kreis der einen und dem ersten der anderen bleiben 4 bis 6 frei, von Rand zu Rand. Keine geraden Reihen, keine einzelnen runden Berge.
- Zu jedem Dorf führt ein Weg über Land, eine Brücke oder eine Furt, ausser ich wünsche Inseln.
- Höchstens ${most} Dinge. Zeilen mit # sind Bemerkungen.
- Antworte nur mit dem Text der Karte.

BEISPIEL
${example}

MEINE KARTE BISHER
${text}
${mistakes && `\nFEHLER, bitte beheben\n${mistakes}\n`}`;

/** The example in the language that is written. */
const example = () => EXAMPLE.replace(/^[\p{L} ]+?(?= ?[:\d-])|(?<=: )\p{L}+$/gmu, (word) => written(word));

/** Everything an AI has to know to draw a map. Nothing about the player. */
export function mapBriefing(plan: Plan, wish: string, text: string, mistakes: string[]): string {
  return (english?.mapBriefing ?? german)({ wish: wish.trim(), widest: WIDEST, herds: MOST_HERDS, most: MOST_ITEMS, example: example(), text: text.trim() || planToText(plan), mistakes: mistakes.map((m) => `- ${m}`).join('\n') });
}
