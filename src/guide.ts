import { SHAPES } from './sim/forms';
import { AGE_NAMES, BUILDING_HINTS, CIV_NAMES, FORMATIONS, HERO_NAMES, heroInfo, heroName, OWN_HINTS, specialInfo, UNIT_HINTS, buildingName, unitNames } from './hud';
import { BATTLES } from './battles';
import { rulerOf } from './players';
import { ALL_TECHS, TECHS } from './techs';
import { BUILDING_TALES, CHOSEN_TALES, GENERAL_TALES, HERO_TALES, MARSHAL_TALES, PEOPLES, UNIT_TALES, WONDER_TALES } from './tales';
import { chosenOf, isChosen, isTower,
  ALL_CIVS, SOFT, AMBUSH, HIDING, KEEP, PIT, BEATS, BONUS, BUILDINGS, FIGHTERS, FORT, HIGH, LAST_AGE, MOUNTED, ON_BUILDING, PERIODS, POPULATION_HOUSE, POPULATION_MAX, POPULATION_START, RELOAD_SECONDS, RESEARCH, teaches, SHELTER, SQUARE, TOWERS, TRAINING, USELESS,
  WONDERS, WONDER_SECONDS, healthOfType, isBoat, periodOf, type Age, type BuildingType, type Civ, type FighterRule, type Stock, type Weapon,
  isHero, MARKET, MILL, BREWERY, MONK, MUSIC, SPY,
  WOLVES,
} from './sim/rules';
import { ANIMALS, animalsOf, REGIONS, type Region } from './bestiary';
import { linesOf, titleOf, type Saying } from './lines';
import { KEEPS } from './own/keeps';
import { TOWN_GATES } from './own/cities';
import { language, t } from './i18n';
import { SONGS } from './songs';

/** Pages of the reference book. An id is `civ:england`, `unit:england:archer`, `building:england:tower`, `tech:blades` or `rule:hills`. */
export const GROUPS = [t('Völker'), t('Sprüche'), t('Musik'), t('Truppen'), t('Schiffe'), t('Gebäude'), t('Fortschritt'), t('Tiere'), t('Regeln'), t('Begriffe'), t('FAQ')];
export type Group = string;
export interface Article {
  id: string; group: Group; title: string;
  /** Below the title: whose it is, or from when on. */
  about: string;
  /** Whom the page belongs to; without it, to everybody. */
  civ?: Civ;
  /** A model of this side to show, or a drawing. */
  picture?: { civ: Civ; key: string; age: Age } | { animal: string } | { icon: string };
  /** Pages shown as small pictures below a heading. */
  gallery?: [heading: string, ids: string[]][];
  /** Only found through another page or by searching. */
  hidden?: true;
  cost?: Partial<Stock>; seconds?: number;
  facts: [name: string, value: string][];
  text: string[];
  /** What a people says, to read and to hear. */
  sayings?: Saying[];
  /** Music to listen to, under its headings. */
  songs?: typeof SONGS;
  /** The name of the game, spoken. */
  spoken?: true;
  strong: string[]; weak: string[];
  /** The real past. */
  tale?: string;
  links: string[];
}

const GROUND = ['house', 'settlement', 'farm', 'mill', 'town_center', 'barracks', 'stable', 'siege_workshop', 'smithy', 'temple', 'market', 'brewery', 'dock', 'lighthouse', 'school', 'factory', 'station', 'airfield', 'wall', 'postern', 'gate', 'tower', 'towngate', 'keep', 'fort', 'palisade', 'wicket', 'rampart', 'stakes', 'caltrops', 'wire', 'moat', 'drawbridge', 'sap', 'pit', 'trench', 'fireball', 'powder', 'petard', 'bridge', 'wonder'] as const satisfies BuildingType[];
export const buildingsOf = (civ: Civ): BuildingType[] => GROUND.filter((type) => !USELESS[civ].includes(type) && (type !== 'keep' || civ in KEEPS) && ((type !== 'towngate' && type !== 'postern') || civ in TOWN_GATES) && (BUILDINGS[civ][type].age ?? 1) <= LAST_AGE[civ]);
export const unitsOf = (civ: Civ): string[] => ['hero', ...['marshal', 'general'].filter((kind) => kind in TRAINING[civ]), ...chosenOf(civ), ...Object.keys(TRAINING[civ]).filter((kind) => !isHero(kind) && (TRAINING[civ][kind]!.age ?? 1) <= LAST_AGE[civ])];
const techsOf = (civ: Civ): string[] => ALL_TECHS.filter((kind) => Math.max(RESEARCH[kind]!.age ?? 1, RESEARCH[kind]!.from ?? 1) <= LAST_AGE[civ]);
const unit = (civ: Civ, kind: string) => `unit:${civ}:${kind}`;
const building = (civ: Civ, type: string) => `building:${civ}:${type}`;

const number = (n: number) => String(Math.round(n * 10) / 10).replace('.', language === 'en' ? '.' : ',');
const WEAPONS: Record<Weapon, string> = { sword: t('Klinge oder Axt'), arrow: t('Pfeil, Bolzen oder Speer'), lance: t('Lanze'), pike: t('Spiess'), tool: t('Werkzeug'), gun: t('Büchse'), cannon: t('Kanone'), ram: t('Stossen'), stone: t('Steine'), bolt: t('Grosse Bolzen'), grenade: t('Handgranaten'), sling: t('Schleuder'), bomb: t('Bomben'), torpedo: t('Torpedos') };
/** Who carries such a weapon. */
const CARRIERS: Partial<Record<Weapon, string>> = { sword: t('Fusstruppen mit Schwert oder Axt'), arrow: t('Schützen mit Bogen oder Armbrust'), lance: t('Reiter mit Lanze') };
/** What the rules of the fight say about this one. */
export function matchups(rule: FighterRule): { strong: string[]; weak: string[] } {
  if (!rule.attack) return { strong: [], weak: [t('alles, was angreift')] };
  const strong: string[] = [], weak: string[] = [];
  const beaten = CARRIERS[BEATS[rule.weapon]!];
  if (rule.only === 'aircraft') strong.push(t('Flugzeuge und Ballone'));
  else if (rule.only === 'ships') strong.push(t('Schiffe, auch die grössten'));
  else if (rule.only) strong.push(rule.only === 'walls' ? t('Mauern') : t('Mauern, Tore und Gebäude'));
  else {
    if (rule.weapon === 'pike' || rule.bayonet) strong.push(t('alle Reiter'));
    else if (beaten) strong.push(beaten);
    if ((ON_BUILDING[rule.weapon] ?? 100) > 100) strong.push(t('Gebäude und Mauern'));
    if (rule.area) strong.push(t('dichte Gruppen'));
  }
  for (const [weapon, target] of Object.entries(BEATS)) if (target === rule.weapon && CARRIERS[weapon as Weapon]) weak.push(CARRIERS[weapon as Weapon]!);
  if (rule.mounted || rule.weapon === 'lance') weak.push(t('Spiesse und Bajonette'));
  if (rule.blind) weak.push(t('alle, die dicht herankommen'));
  if (rule.only) weak.push(rule.only === 'ships' ? t('schnelle Geschütze') : t('Soldaten im Nahkampf'));
  return { strong, weak };
}

/** Those whose buttons need no words. */
const PLAIN: Record<string, string> = {
  infantry: t('Der einfache Kämpfer zu Fuss: günstig, zäh und überall zu gebrauchen.'),
  archer: t('Trifft aus der Ferne. Stelle Schützen hinter andere Truppen, auf Hügel oder auf Mauern.'),
  cavalry: t('Schnell und schwer gerüstet: Reitet Schützen nieder, bevor sie oft schiessen können.'),
  gunner: t('Die Kugel durchschlägt jede Rüstung, das Laden dauert aber. Bei Regen noch länger.'),
  cavalier: t('Der stärkste Reiter dieser Zeit: teuer, aber kaum aufzuhalten, wo keine Spiesse stehen.'),
  mortar: t('Schiesst weiter als jede Kanone, aber langsam. Stelle Soldaten davor: Wer an ihn herankommt, hat gewonnen.'),
  cannon: t('Reisst Mauern und Gebäude nieder und trifft ganze Gruppen. Aus der Nähe wehrlos, darum immer begleiten. Ganz selten platzt beim Schuss das Rohr, dann flicken es Bürger.'),
};

function unitPage(civ: Civ, kind: string): Article {
  const training = TRAINING[civ][kind]!, rule = FIGHTERS[civ][kind];
  const hero = isHero(kind), age = training.age ?? 1;
  const facts: Article['facts'] = [];
  if (rule) {
    facts.push([t('Leben'), String(rule.health)]);
    if (rule.attack && !rule.only) facts.push([t('Schaden'), t`${rule.attack}, alle ${number(rule.reload ?? RELOAD_SECONDS)} s`]);
    else if (rule.attack) facts.push([t('Schaden'), t`${rule.attack}, nur an ${rule.only === 'walls' ? t('Mauern') : rule.only === 'aircraft' ? t('Flugzeugen und Ballonen') : rule.only === 'ships' ? t('Schiffen') : t('Gebäuden')}`]);
    if (rule.attack) facts.push([t('Waffe'), WEAPONS[rule.weapon] + (rule.bayonet ? t(', nahe das Bajonett') : '')]);
    if (rule.attack && rule.range > 1) facts.push([t('Reichweite'), number(rule.range)]);
    const { sword, arrow, lance, gun } = rule.armour;
    if (sword || arrow || lance || gun) facts.push([t('Rüstung'), t`Hieb ${sword}, Pfeil ${arrow}, Lanze ${lance}, Kugel ${gun}`]);
  }
  const techs = !rule?.attack || rule.only ? [] : [
    ...(['sword', 'pike', 'lance'].includes(rule.weapon) ? ['blades', 'steel'] : rule.weapon === 'arrow' ? ['fletching', 'broadheads'] : ['gun', 'cannon', 'grenade', 'bomb'].includes(rule.weapon) ? ['powder', 'percussion', 'smokeless'] : []),
    ...(isBoat(kind) || ['cannon', 'stone', 'bolt', 'bomb'].includes(rule.weapon) ? [] : ['padding', 'mail']),
  ].filter((tech) => techsOf(civ).includes(tech));
  const { strong, weak } = rule && kind !== 'citizen' ? matchups(rule) : { strong: [], weak: [] };
  return {
    id: unit(civ, kind), group: isBoat(kind) ? t('Schiffe') : t('Truppen'), civ, title: hero ? heroName(civ, kind) : unitNames(civ, kind)[0],
    about: hero ? `${rulerOf(civ, kind)}${kind === 'marshal' ? t`, ab dem ${AGE_NAMES[3]}` : kind === 'general' ? t`, ab dem ${AGE_NAMES[4]}` : ''}` : `${CIV_NAMES[civ]}${age > 1 ? t`, ab dem ${AGE_NAMES[age]}` : ''}`,
    picture: { civ, key: kind, age }, cost: training.cost, seconds: training.seconds, facts,
    text: hero
      ? [t`${heroInfo(civ, kind).hint.trim()} Es gibt nur einen Helden pro Seite.`, `${specialInfo(civ, kind).name}: ${specialInfo(civ, kind).hint}`]
      : kind === 'citizen' ? [t('Sammelt Nahrung, Holz, Gold und Stein, baut und repariert. Bei Gefahr ruft die Glocke alle Bürger in Sicherheit.')]
      : [(OWN_HINTS[`${civ}|${kind}`] ?? UNIT_HINTS[kind] ?? PLAIN[kind] ?? '').trim()].filter(Boolean),
    strong, weak, tale: isChosen(kind) ? CHOSEN_TALES[kind] : kind === 'marshal' ? MARSHAL_TALES[civ] : kind === 'general' ? GENERAL_TALES[civ] : hero ? HERO_TALES[civ] : UNIT_TALES[`${civ}|${kind}`] ?? UNIT_TALES[kind],
    links: [`civ:${civ}`, building(civ, training.building), ...techs.map((t) => `tech:${t}`), ...(isBoat(kind) ? ['rule:sea'] : hero ? ['rule:heroes'] : strong.length ? ['rule:fight'] : [])],
  };
}

const WORK: Partial<Record<BuildingType, string>> = {
  house: t`Platz für ${POPULATION_HOUSE} Leute mehr, höchstens aber für ${POPULATION_MAX}.`,
  settlement: t('Bürger laden hier alles ab, was sie gesammelt haben. Baue es nahe an Wald, Gold und Stein: kurze Wege sind der beste Fortschritt. Ist dort nichts mehr zu holen, brich die Zelte ab: Du bekommst alles zurück und stellst sie anderswo wieder auf.'),
  town_center: t`Bildet Bürger und den Helden aus. Bis zu ${SHELTER.room} Bürger finden hier Schutz und schiessen aus den Fenstern.`,
  barracks: t('Bildet Fusstruppen und Schützen aus und erforscht, was sie besser macht.'),
  stable: t('Bildet Reiter aus.'), siege_workshop: t('Baut Belagerungsgeräte und Geschütze.'), temple: t('Hier werden Verwundete gesund.'),
  mill: t('Mahlt das Korn der Felder.'),
  market: t`Je ${MARKET.lot} Stück wechseln den Besitzer. Kaufen kostet mehr, als Verkaufen bringt, und jeder Handel verändert den Preis.`,
  factory: t('Die Dampfmaschine treibt über Wellen und Riemen alle Maschinen im Haus. Was sie herstellt, wählst Du im Feld unten; umstellen kostet nichts.'),
  station: t('Je zwei Bahnhöfe bilden eine Strecke. Die Gleise suchen ihren Weg selbst, um Häuser, Wald und Wasser herum und über Brücken. Je länger die Strecke, desto mehr bringt sie ein. Truppen steigen mit Rechtsklick ein und am anderen Ende wieder aus. Vor dem Zug weichen alle aus, niemand wird überfahren. Fällt ein Bahnhof, ist die Strecke verloren. Ein Pulverfass sprengt die Gleise: Dann fährt kein Zug, bis Bürger neben der Lücke stehen und neue Schienen legen.'),
  airfield: t('Von hier steigen Ballone, Eindecker und Luftschiffe auf. Sie sehen weit, auch über Berge. Nur Eindecker sind bewaffnet: Der Pilot wirft kleine Bomben von Hand. Eindecker und Luftschiffe fliegen über Wasser und Mauern. Nur Kugeln, Pfeile und Schnellfeuergeschütze erreichen sie. Stehen sie beim Flugfeld, werden sie geflickt.'),
  palisade: t('Stark gegen Fussvolk und Reiter ohne Gerät.'),
  moat: t('Er schützt eine Mauer oder Burg vor allem, was auf Rädern kommt, und vor Tunneln: Diese würden volllaufen. Pfeile und Steine fliegen darüber. Im Winter ist der Boden zu hart zum Graben.'),
  wicket: t('Etwas zäher als die Pfähle daneben. Feinde müssen es einschlagen.'),
  drawbridge: t('Sie liegt unten, bis ein Feind naht. Hältst Du sie oben, kommt niemand hinüber, bis Du sie wieder herunterlässt.'),
  rampart: t('Viel zäher als Holz. Steine und Kugeln schlagen ihn trotzdem nieder.'),
  caltrops: t('Streue sie vor Deine Schützen oder in einen Engpass, dann kommt kein Reiterangriff heil an.'),
  wire: t('Lege ihn vor Deine Maschinengewehre: Wer darin hängen bleibt, ist ein leichtes Ziel. Gegen Panzerwagen hilft er nicht.'),
  stakes: t('Vor Bogenschützen oder in eine Lücke setzen: So hielten die Engländer die französischen Ritter auf. Mit jedem Reiter brechen ein paar Pfähle.'),
  sap: t('Lautlos bis kurz vor dem Ziel: Erst dann hört der Gegner das Graben und kann einen Ausfall wagen. Fällt der Eingang, ist auch der Tunnel verloren. Unter Wasser geht es nicht hindurch. Hinter der eigenen Mauer dient der Eingang zum Horchen: Eine Schüssel Wasser zittert, sobald in der Nähe gegraben wird. Dann graben Deine Mineure einen Gegentunnel, lauern den fremden auf und bringen ihren Tunnel zum Einsturz.'),
  keep: t('Stark gegen alles, was zu Fuss kommt: hohe Mauern, vier Türme und Platz für eine ganze Besatzung. Trebuchets, Katapulte und später Kanonen reissen sie aber nieder. Zwischen zwei Burgen lässt sich ein Geheimgang graben: So kommt die Besatzung ungesehen von einer in die andere.'),
  fort: t('Niedrige, dicke Wälle, an denen Kanonenkugeln abprallen, und kein toter Winkel: Jede Bastion deckt die nächste. Mit Schwertern kommt man kaum hinein, mit Mörsern und Kanonen dauert es.'),
  smithy: t('Pflicht ist sie nicht: Auch in der Kaserne lässt sich alles erforschen. Aber wer eine baut, hat die besseren Klingen früher.'),
  brewery: t`Hier kommen die Soldaten vor dem Kampf zusammen. Wähle das Haus und schenke aus. Die nächste Runde gibt es nach ${BREWERY.wait} Sekunden.`,
  school: t('Hier lernen kluge Köpfe. Solange eine davon steht, geht jeder Fortschritt schneller, in allen Gebäuden. Eine zweite bringt nichts dazu.'),
  lighthouse: t('Der Wächter zündet das Feuer an, sobald es dunkel wird. Brennt der Turm selbst, sieht er nicht weiter als andere Gebäude.'),
  farm: t('Gibt Nahrung, solange jemand darauf arbeitet. Im Winter wächst weniger.'), wonder: t('Das grösste Bauwerk eines Volkes.'),
};
function buildingPage(civ: Civ, type: BuildingType): Article {
  const { cost, seconds, age = 1 } = BUILDINGS[civ][type];
  const trained = unitsOf(civ).filter((kind) => TRAINING[civ][kind]!.building === type);
  const studied = techsOf(civ).filter((kind) => teaches(type, kind));
  const shoots = isTower(type) ? TOWERS[civ] : type === 'fort' ? FORT : type === 'keep' ? KEEP : undefined;
  return {
    id: building(civ, type), group: t('Gebäude'), civ, title: buildingName(type, civ), about: `${type === 'wonder' ? t('Wunder: ') : ''}${CIV_NAMES[civ]}${age > 1 ? t`, ab dem ${AGE_NAMES[age as Age]}` : ''}`,
    ...(type === 'bridge' ? {} : { picture: { civ, key: type, age: age as Age } }), cost, seconds,
    facts: [[t('Leben'), String(healthOfType(civ, type))], ...(shoots ? [[t('Schaden'), String(shoots.attack)], [t('Reichweite'), number(shoots.range)]] as Article['facts'] : [])],
    text: [type === 'wonder' ? t`${WONDERS[civ].words} Das gilt, solange es steht. Jedes Volk kann nur eines haben.` : [WORK[type], BUILDING_HINTS[type]?.trim()].filter(Boolean).join(' ')].filter(Boolean),
    strong: [], weak: [], tale: type === 'wonder' ? WONDER_TALES[civ] : BUILDING_TALES[`${civ}|${type}`] ?? BUILDING_TALES[type],
    links: [`civ:${civ}`, ...trained.map((kind) => unit(civ, kind)), ...studied.map((kind) => `tech:${kind}`),
      ...(type === 'wonder' ? ['rule:wonders'] : type === 'pit' ? ['rule:hiding'] : ['trench', 'fireball', 'powder', 'petard'].includes(type) ? ['rule:fire'] : ['wall', 'postern', 'gate', 'tower', 'towngate', 'keep', 'fort', 'sap', 'palisade', 'rampart', 'stakes', 'caltrops', 'wire', 'moat', 'drawbridge', 'wicket'].includes(type) ? ['rule:siege'] : type === 'temple' ? ['rule:healing'] : ['farm', 'mill', 'market', 'settlement'].includes(type) ? ['rule:food'] : [])],
  };
}

function peoplePage(civ: Civ): Article {
  const period = PERIODS[periodOf(civ)];
  const others = chosenOf(civ).map((kind) => heroName(civ, kind));
  const first = others.length ? t`${[HERO_NAMES[civ], ...others.slice(0, -1)].join(', ')} oder ${others.at(-1)!}` : HERO_NAMES[civ];
  return {
    id: `civ:${civ}`, group: t('Völker'), civ, title: CIV_NAMES[civ], about: `${LAST_AGE[civ] > 1 ? t('Spätes Mittelalter') : period.name}${LAST_AGE[civ] > 1 ? t` bis ${LAST_AGE[civ] === 4 ? '1914' : t('Schiesspulver-Zeitalter')}` : ''}`,
    picture: { civ, key: 'wonder', age: 1 },
    facts: [[t('Held'), 'marshal' in TRAINING[civ] ? t`${first}, später ${heroName(civ, 'marshal')} und ${heroName(civ, 'general')}` : first], [t('Wunder'), WONDERS[civ].name], [t('Platz am Anfang'), POPULATION_START[civ] === POPULATION_MAX ? t`${POPULATION_MAX}, ohne Häuser` : String(POPULATION_START[civ])]],
    text: [PEOPLES[civ].plays], strong: [], weak: [], tale: PEOPLES[civ].tale,
    links: [`lines:${civ}:all`, unit(civ, 'hero'), ...[...['marshal', 'general'].filter((kind) => kind in TRAINING[civ]), ...chosenOf(civ)].map((kind) => unit(civ, kind)), building(civ, 'wonder'), ...unitsOf(civ).filter((kind) => OWN_HINTS[`${civ}|${kind}`] || ['berserker', 'shieldmaid', 'footknight', 'wagon', 'pikeman', 'rifleman'].includes(kind)).map((kind) => unit(civ, kind))],
  };
}

const linesPage = (civ: Civ): Article => ({
  id: `lines:${civ}:all`, group: t('Sprüche'), civ, title: titleOf(civ), about: t('Was die Leute im Spiel sagen, zum Lesen und Anhören'),
  facts: [], text: [], sayings: linesOf(civ), strong: [], weak: [], links: [`civ:${civ}`],
});

function techPage(kind: string): Article {
  const { building: place, cost, seconds, after } = RESEARCH[kind]!;
  const age = Math.max(RESEARCH[kind]!.from ?? 1, 1) as Age;
  const next = Object.keys(RESEARCH).filter((other) => RESEARCH[other]!.after === kind);
  const who = ALL_CIVS.filter((civ) => techsOf(civ).includes(kind));
  return {
    id: `tech:${kind}`, group: t('Fortschritt'), title: TECHS[kind]!.name, about: age > 1 ? t`Ab dem ${AGE_NAMES[age]}` : t('Von Anfang an'),
    picture: { icon: TECHS[kind]!.icon }, cost, seconds,
    facts: [[t('Erforscht in'), place === 'barracks' ? t`${buildingName(place, '')} oder Schmiede` : buildingName(place, '')], ...(after ? [[t('Zuerst'), TECHS[after]!.name]] as Article['facts'] : []), ...(who.length < ALL_CIVS.length ? [[t('Wer'), who.map((civ) => CIV_NAMES[civ]).join(', ')]] as Article['facts'] : [])],
    text: [TECHS[kind]!.hint], strong: [], weak: [],
    links: [...(after ? [`tech:${after}`] : []), ...next.map((other) => `tech:${other}`), 'rule:ages'],
  };
}

const rule = (name: string, title: string, about: string, text: string[], links: string[] = []): Article => ({ id: `rule:${name}`, group: t('Regeln'), title, about, facts: [], text, strong: [], weak: [], links });
const RULES: Article[] = [
  rule('start', t('Ein guter Anfang'), t('Die ersten Minuten'), [t('Schicke die Bürger sofort an Beeren, Wild und Bäume und bilde im Stadtzentrum immer neue aus.'), t('Fehlen noch Rohstoffe, plane schon voraus: Was blau und durchscheinend dasteht, bauen Deine Bürger von selbst, sobald genug da ist.'), t('Baue ein Sammellager nahe am Wald, dann eine Kaserne. Ein Rechtsklick auf ein Gebäude macht es zum Favoriten: Dann genügt ein Klick in der kleinen Leiste, und die nächsten Bürger bauen es. Wer keine Häuser baut, kann bald niemanden mehr ausbilden.'), t('Ein paar Soldaten früh schützen Dich vor dem ersten Angriff. Danach lohnen sich Fortschritte.')], ['rule:food', 'rule:fight', 'rule:ages']),
  rule('fight', t('Wer schlägt wen?'), t('Stein, Schere, Papier'), [t`Fusstruppen mit Schwert oder Axt sind stark gegen Reiter mit Lanze, diese gegen Schützen mit Bogen oder Armbrust, und Schützen gegen Fusstruppen: je ${BONUS - 100} % mehr Schaden.`, t`Spiesse machen Reitern ${MOUNTED === 200 ? t('doppelten') : `${MOUNTED} %`} Schaden, Bajonette ebenso.`, t`Stehen ${SQUARE.friends + 1} oder mehr Pikeniere dicht beisammen, nehmen sie von Hieben ${100 - SQUARE.damage} % weniger Schaden.`, t('Rüstung wird vom Schaden abgezogen. Darum prallen viele schwache Treffer an schwer Gerüsteten fast ab, Kugeln dagegen kaum.')], ['tech:blades', 'tech:broadheads', 'tech:mail', 'rule:hills']),
  rule('forms', t('Formationen'), t('Zusammen stehen'), [...SHAPES.map((shape) => `${FORMATIONS[shape].name}: ${FORMATIONS[shape].good} ${FORMATIONS[shape].bad}`), t('Den Schildwall können Krieger und Schildmaiden der Wikinger und die Schildträger der Angelsachsen, den Igel alle mit Spiess oder Bajonett, den Keil Reiter und Schwertkämpfer, die lockere Ordnung alle Soldaten.'), t('Taste M, dann eine Zahl. Mit gedrückter rechter Maustaste ziehst Du, wo und wie breit sie stehen und wohin sie schauen. Wer nicht mitmachen kann, stellt sich dahinter, beim Igel in die Mitte.'), t('Schildwall und Keil brauchen mindestens vier, der Igel sechs, die beisammen bleiben.')], ['rule:fight', 'rule:hills', 'unit:vikings:shieldmaid']),
  rule('hills', t('Hügel und Berge'), t('Höhe ist ein Vorteil'), [t`Wer auf einem Hügel steht, sieht weiter, schiesst weiter und macht nach unten ${HIGH.damage - 100} % mehr Schaden.`, t('Über Berge kommt niemand. Ein Pass lässt sich mit einer Mauer oder einem Turm sperren.'), t('Von einem Hügel lassen sich Brandkugeln hinunterrollen.')], ['rule:fire', 'rule:fight']),
  rule('food', t('Nahrung und Rohstoffe'), t('Was Bürger sammeln'), [t('Beeren und Pilze sind schnell geholt. Wild, Schafe und Wildschweine geben Fleisch; Wildschweine wehren sich, darum zu fünft jagen.'), t('Wer keine Tiere töten will, schaltet unter „Einstellungen“ „Tiere schützen“ ein: Dann jagt niemand, es gibt keine Wölfe, und Pferde laufen nach Hause, wenn ihr Reiter fällt. Gefischt wird weiterhin.'), t('Felder werden nie leer. Fischerboote bringen Nahrung aus Seen und Meer.'), t('Holz braucht man für fast alle Gebäude, Gold für gute Truppen und Fortschritte, Stein für Mauern, Türme und das Wunder.'), t`Eine Mühle lässt die Felder um sie herum ${MILL.more} % mehr bringen. Auf dem Marktplatz machst Du aus Überfluss Gold, oder aus Gold, was Dir fehlt.`], ['tech:axes', 'tech:plough', 'tech:mining', 'tech:carts']),
  rule('wolves', t('Wölfe'), t('Gefahr im Wald'), [t('In einer freien Schlacht lebt in den Wäldern um jedes Dorf ein Rudel. Es greift an, wer ihm zu nahe kommt; Bürger laufen dann nach Hause.'), t`Mit ${WOLVES.fear} oder mehr Soldaten legen sich Wölfe nicht an. Rechtsklick mit Soldaten vertreibt sie, und dann ist der Wald sicher.`, t('Von sich aus holt niemand Holz neben einem Rudel. Unter „Einstellungen“ lassen sich die Wölfe abschalten.'), t('In Wirklichkeit gehen Wölfe Menschen aus dem Weg. Hier dürfen sie so sein wie im Märchen.')], ['rule:food']),
  rule('ages', t('Die Zeitalter'), t('Vom Mittelalter bis 1914'), [t('„Schiesspulver“ führt im Stadtzentrum ins zweite Zeitalter. Dafür braucht es eine Kaserne.'), t('England, Frankreich, Österreich, Schweden und die Eidgenossen kommen mit der „Revolution“ in ein drittes, etwa 1700 bis 1870. Dafür braucht es eine Werkstatt.'), t('Wer eine Revolution hatte, kommt mit der „Industrie“ in ein viertes, etwa 1870 bis 1914. Dafür braucht es eine Fabrik. Mit dem Ersten Weltkrieg hört das Spiel auf.'), t('Alte Truppen bleiben, neue kommen dazu. Die Völker der Wikingerzeit bleiben in ihrer Epoche und treffen nur aufeinander.')], ['tech:gunpowder', 'tech:revolution', 'tech:industry']),
  rule('heroes', t('Helden'), t('Einer pro Seite'), [t('Der Held wird im Stadtzentrum ausgebildet und stärkt alle Soldaten in seiner Nähe.'), t('Jeder hat eine besondere Tat (Taste X). Danach muss er sich eine Weile ausruhen.'), t('Fällt er, kommt nach einer Pause ein neuer.'), t('Die Schotten haben zwei zur Wahl: Bruce schliesst die Speerträger zum Schiltron, Wallace stürmt mit allen voran.'), t('Die Eidgenossen haben bis zum Schiesspulver vier zur Wahl: Winkelried öffnet eine Gasse, Tell trifft einen einzelnen Gegner von sehr weit weg, Bubenberg hält Mauern und Türme, und Mère Royaume giesst heisse Suppe aus.'), t('Im Zeitalter der Revolutionen übernimmt jemand anderes: Napoleon, Wellington, Erzherzog Karl, Karl XII. oder Dufour. Wer dann schon im Feld steht, gibt den Befehl gleich weiter.'), t('Im Industriezeitalter wechselt der Befehl noch einmal: zu Wolseley, Denfert-Rochereau, Erzherzog Albrecht, Oscar II. oder Guisan.')], ALL_CIVS.flatMap((civ) => [unit(civ, 'hero'), ...[...['marshal', 'general'].filter((kind) => kind in TRAINING[civ]), ...chosenOf(civ)].map((kind) => unit(civ, kind))])),
  rule('wonders', t('Wunder'), t('Ein Bauwerk für die Ewigkeit'), [t('Jedes Volk kann ein einziges Wunder bauen. Es gibt seinem Volk einen Vorteil, solange es steht.'), t`Unter „Neue Partie“ kannst Du wählen, dass ein Wunder auch den Sieg bringt: Dann gewinnt, wessen Wunder ${WONDER_SECONDS / 60} Minuten steht. Oben läuft die Uhr, für alle sichtbar.`], ALL_CIVS.map((civ) => building(civ, 'wonder'))),
  rule('hiding', t('Verstecken und Fallen'), t('Wer nicht gesehen wird, schlägt zuerst'), [t`Bogenschützen, Jäger und Späher verstecken sich von selbst: Lass sie im Wald ${HIDING.still} Sekunden still stehen. Ein grüner Kreis zeigt, dass der Gegner sie nicht sieht.`, t`Der erste Schuss aus dem Versteck macht ${AMBUSH.damage - 100} % mehr Schaden, verrät sie aber. Auch wer ganz nahe kommt, entdeckt sie.`, t`Eine Fallgrube sieht der Gegner nicht. Wer darauf tritt, verliert ${PIT.foot} Leben, ein Reiter ${PIT.rider}. Danach decken Bürger sie wieder zu.`, t('Der Hund des Spähers wittert beides, bevor es zu spät ist.')], ['rule:fire']),
  rule('siege', t('Burgen und Belagerung'), t('Mauern bauen und brechen'), [t('Auf Mauern, Toren und Türmen können Schützen stehen: Dort sind sie geschützt und schiessen weiter.'), t('Pfeile richten gegen Mauern wenig aus. Rammböcke, Katapulte, Trebuchets und Kanonen reissen sie nieder, über den Belagerungsturm steigen Soldaten hinüber: Stelle ihn mit Rechtsklick an die Mauer.'), t('Vom Tor lässt sich heisses Pech giessen. Rechtsklick mit Bürgern repariert, was beschädigt ist.')], ['rule:fire', 'rule:hills']),
  rule('fire', t('Feuer und Pulver'), t('Für Freund und Feind gefährlich'), [t('Feuergräben und Pulverfässer zündet man mit Bogenschützen an. Sie treffen alle, auch die eigenen Leute.'), t('Häuser aus Holz und Stroh fangen leicht Feuer und stecken die Nachbarn an. Untätige Bürger löschen von selbst, die anderen mit Rechtsklick; im Regen brennt es kürzer.'), t('Brandkugeln, Pulverfässer und Feuergräben können warten, bis genug Feinde da sind, und lösen sich dann selbst aus: Falle anklicken und Zahl wählen.'), t('Felder kann jeder Soldat mit einem Schwert anzünden.'), t('Fässer auf einer Brücke sprengen sie, auch Steine und Kugeln zerstören sie mit der Zeit. Bürger bauen sie wieder auf. Auch Gleise lassen sich so sprengen.')], ['tech:gunpowder', 'rule:siege']),
  rule('healing', t('Heilen und reparieren'), t('Wer Pause macht, wird gesund'), [t('Neben der Kirche oder Moschee werden Verwundete langsam gesund. Wer keine baut, hat einen Heiler im Stadtzentrum.'), t('Schiffe werden neben dem eigenen Dock geflickt. Gebäude und Geräte reparieren die Bürger.')], ['rule:start', 'rule:stonehenge']),
  rule('sea', t('Auf dem Wasser'), t('Fische, Fähren und Kanonen'), [t('Ein Dock muss am Ufer stehen. Fischerboote fischen von selbst weiter, Transporter bringen Truppen an andere Ufer.'), t('Ein Brander fährt in ein feindliches Schiff und geht mit ihm in Flammen auf.'), t('Im Winter friert der Fluss zu: Leute und Pferde trägt das Eis, schwere Geräte nicht. Kugeln, Steine und Pulver brechen Löcher hinein.'), t('Ein Leuchtturm am Ufer sieht weit übers Wasser. Nachts sehen Deine Schiffe in seinem Schein so weit wie am Tag.'), t('In der Meerenge springen Delfine, und manchmal bläst ein Zwergwal. Robben sonnen sich am Ufer und rutschen ins Wasser, wenn jemand kommt. Im Winter ziehen Schwertwale durch, und bei den Robben liegen Walrosse. Niemand jagt sie.')], ['rule:winter']),
  rule('winter', t('Winter'), t('Schnee und Eis'), [t('Felder und Beeren geben weniger, die Jagd etwas mehr.'), t('Im Schnee geht alles langsamer, am meisten Reiter und Geräte. Schotten, Eidgenossen und Wikinger sind es zu Fuss gewohnt.'), t('Wo Schweden oder Wikinger daheim sind, ziehen Rentiere durch den Schnee, wo sonst Hirsche stehen. Bei ihnen tragen auch die Kühe ein Geweih.')], ['rule:sea', 'rule:food']),
  rule('night', t('Nacht, Regen und Nebel'), t('Was man nicht sieht'), [t('Unbekanntes Land liegt unter Wolken. Wo niemand von Dir steht, siehst Du nur, was Du zuletzt gesehen hast.'), t('Nachts tragen Soldaten Fackeln: Damit sehen sie mehr, werden aber auch gesehen. Taste N löscht sie zum Anschleichen.'), t('Bei Regen laden Büchsen langsamer, bis die Zündhütchen erfunden sind.'), t('Im Winter und in der Wüste ziehen Stürme vorüber, wenn Du sie beim Wetter wählst: Alle sehen weniger weit und kommen langsamer voran, auch Flugzeuge. Wer Schnee oder Sand von daheim kennt, geht zu Fuss und zu Pferd weiter wie immer.')], ['tech:percussion', 'rule:hills']),
  rule('oldmap', t('Die alte Karte'), t('Was am Rand geschrieben steht'), [t('Rund um das Spielfeld liegt Pergament, wie auf einer Karte aus der Zeit der Entdecker. Die lateinischen Worte erzählen, was man sich jenseits des Randes vorstellte.'), t('„Terra incognita“ heisst „unbekanntes Land“. So stand es auf alten Karten, wo noch niemand gewesen war. Den vermuteten Kontinent im Süden nannte man „Terra Australis Incognita“.'), t('„Hic sunt dracones“ heisst „Hier sind Drachen“. Der Satz ist berühmt, aber selten: Man kennt ihn vor allem von einem kleinen Globus aus Kupfer, der um 1510 entstand.'), t('„Mare tenebrosum“ heisst „finsteres Meer“. So nannte man den Atlantik, dessen anderes Ufer niemand kannte.'), t('„Montes ignoti“ heisst „unbekannte Berge“. Diese Worte haben wir selbst dazu erfunden.'), t('Wer es schlichter mag, stellt unter „Einstellungen“ den Kartenrand um.')], ['rule:night', 'rule:sea']),
  rule('oasis', t('Oase'), t('Karte in der Wüste'), [t('Sand, Dünen und in der Mitte ein Teich mit Palmen. Holz wächst nur am Wasser und in kleinen Hainen bei den Dörfern, dazwischen ist das Land offen. Es regnet und schneit nie.'), t('Statt Hirschen leben hier Gazellen. Kamele wandern am Ufer und trinken; sie gehören niemandem und niemand jagt sie.'), t('Du findest sie unter „Neue Partie“, „Selbst wählen“, „Karte“ und in der Schlacht bei den Pyramiden. Sie ist für zwei Seiten.')], ['rule:savanna']),
  rule('savanna', t('Savanne'), t('Karte mit Giraffen'), [t('Trockenes, hohes Gras, weit verstreute Akazien und in der Mitte ein Wasserloch. Hier und da steht ein Affenbrotbaum, der Wasser in seinem dicken Stamm speichert. Es regnet und schneit nie.'), t('Giraffen kommen zum Trinken ans Wasser. Sie müssen die Vorderbeine weit spreizen, damit ihr Maul es erreicht, und das Kalb stolpert manchmal. Zebras und Elefanten mit ihrem Jungen ziehen umher. Niemand jagt sie; jagen kannst Du die Gazellen.'), t('Du findest sie unter „Neue Partie“, „Selbst wählen“, „Karte“. Sie ist für zwei Seiten, und kein Volk des Spiels war je dort zu Hause: Sie ist zum Vergnügen da.')], ['rule:oasis']),
  rule('moor', t('Moor, Sumpf und Bach'), t('Boden, der nachgibt'), [t`Im Sumpf kommt jeder nur langsam voran: zu Fuss mit ${SOFT.mire.foot} % der gewohnten Geschwindigkeit, zu Pferd mit ${SOFT.mire.mounted} %, Belagerungsgerät mit ${SOFT.mire.heavy} %. Durch einen Bach watet man fast ohne Mühe. Bauen kann man in beiden nicht.`, t`Bogenschützen, Jäger und Späher verstecken sich im Schilf wie im Wald: ${HIDING.still} Sekunden still stehen genügt.`, t('Im Winter sind Sumpf und Bach gefroren und bremsen niemanden.'), t('Die Karte „Moor“ findest Du unter „Neue Partie“, „Selbst wählen“, „Karte“. Sie ist für zwei Seiten. Am Morgarten trieben die Eidgenossen 1315 ein Ritterheer zwischen Hang und sumpfigem Seeufer in die Enge.')], ['rule:hiding', 'rule:winter']),
  rule('stonehenge', t('Stonehenge'), t('Ein Steinkreis, älter als alle Völker'), [t('Spielst Du ein Volk von den Britischen Inseln, steht irgendwo auf der Karte ein Steinkreis, meist gleich weit von beiden Seiten. In der Wikingerzeit gibt es ihn auch für die Wikinger.'), t('Zwischen den Steinen werden Verwundete langsam gesund, halb so schnell wie neben einer Kirche. Das gilt für alle, auch für die Gegner. Bauen kann dort niemand.'), t('Die grossen Steine stehen seit rund 4500 Jahren. Die schwersten wiegen über 30 Tonnen, und die kleineren kamen aus Wales, mehr als 200 Kilometer weit. Am längsten Tag des Jahres geht die Sonne in der Richtung des Fersensteins auf, der allein vor dem Eingang steht.'), t('Im Mittelalter erzählte man, der Zauberer Merlin habe die Steine aus Irland geholt, und Wasser, das über sie geflossen sei, heile Wunden.')], ['rule:healing', 'civ:england']),
  rule('talk', t('Verhandeln'), t('Freunde und Feinde'), [t('Ein Klick auf ein Bild oben rechts öffnet die Karte eines Gegners: Waffenruhe, Bündnis und Geschenke.'), t('Verbündete siehst Du auf der Karte, und Ihr gewinnt gemeinsam. Mit Alt und Klick auf der Minikarte rufst Du sie an einen Ort.')], ['rule:start']),
];

const term = (name: string, title: string, about: string, text: string[], links: string[] = []): Article => ({ id: `term:${name}`, group: t('Begriffe'), title, about, facts: [], text, strong: [], weak: [], links });
/** Words of the game, explained in a sentence or two. */
const TERMS: Article[] = [
  term('unit', t('Einheit'), t('Alles, was sich bewegt'), [t('Jede Figur, jedes Geschütz und jedes Schiff, dem Du Befehle geben kannst: Bürger, Soldaten, Helden, Belagerungsgerät und Boote. Gebäude und Tiere zählen nicht dazu.')], ['term:citizen', 'term:soldier', 'term:hero']),
  term('citizen', t('Bürger'), t('Die Leute, die arbeiten'), [t('Bürgerinnen und Bürger sammeln Rohstoffe, bauen, reparieren und jagen. Kämpfen können sie kaum. Ausgebildet werden sie im Stadtzentrum.')], ['term:resource', 'rule:food']),
  term('soldier', t('Soldat'), t('Die Leute, die kämpfen'), [t('Alle Kämpfer zu Fuss und zu Pferd. Es gibt Nahkämpfer, Schützen und Reiter, und jede Art ist gegen eine andere stark.')], ['rule:fight', 'term:hero']),
  term('hero', t('Held'), t('Eine berühmte Person'), [t('Ein besonders starker Kämpfer mit eigener Fähigkeit. Jede Seite kann nur einen haben.')], ['rule:heroes']),
  term('engine', t('Belagerungsgerät'), t('Gegen Mauern und Gebäude'), [t('Rammböcke, Katapulte, Türme auf Rädern und Kanonen. Langsam und im Nahkampf wehrlos, darum immer mit Soldaten daneben.')], ['rule:siege']),
  term('people', t('Volk'), t('Wen Du spielst'), [t('Jedes Volk hat eigene Gebäude, Truppen, Helden und einen Vorteil. Die Völker gehören in ihre Zeit: Wikinger spielen gegen Angelsachsen und nicht gegen Musketiere.')]),
  term('age', t('Zeitalter'), t('Grosse Schritte in der Geschichte'), [t('Ein neues Zeitalter bringt neue Einheiten und Gebäude. Erforscht wird es im Stadtzentrum.')], ['rule:ages', 'term:research']),
  term('research', t('Forschung'), t('Fortschritt für alle'), [t('Was Du erforschst, gilt sofort für alle, auch für Soldaten, die schon auf dem Feld stehen. Niemand muss dafür zurück.'), t('Im Fenster „Fortschritt“ kannst Du auch anklicken, was noch nicht geht: Es kommt auf eine Liste und wird der Reihe nach von selbst erforscht, sobald Gebäude und Rohstoffe da sind.')], ['term:age']),
  term('resource', t('Rohstoffe'), t('Nahrung, Holz, Gold und Stein'), [t('Damit bezahlst Du alles. Deine Vorräte stehen oben in der Mitte.')], ['rule:food', 'term:camp']),
  term('camp', t('Sammellager'), t('Kurze Wege sparen Zeit'), [t('Bürger tragen, was sie gesammelt haben, zum nächsten Sammellager oder Stadtzentrum. Ein Lager gleich neben Wald oder Mine lohnt sich fast immer.')], ['term:resource']),
  term('population', t('Bevölkerung'), t('Wie viele Leute Platz haben'), [t('Oben steht zum Beispiel 10/40: Du hast 10 Leute und Platz für 40. Mehr Platz geben Häuser.')]),
  term('plan', t('Blaupause'), t('Geplant, aber noch nicht bezahlt'), [t('Reichen die Rohstoffe nicht, steht ein Bau blau und durchscheinend da. Sobald genug da ist, wird er bezahlt, und Bürger beginnen von selbst.')], ['rule:start']),
  term('stamp', t('Stempel'), t('Gebautes genau so nochmals bauen'), [
    t('Umschalt+C oder der Knopf mit dem Stempel neben den Favoriten öffnet Deine Stempel. „Neu“ anklicken, einen Rahmen um Gebautes ziehen und dem Stempel einen Namen geben. Das geht mit Mauern, Türmen und Toren ebenso wie mit einem ganzen Dorf.'),
    t('Zum Setzen den Stempel anklicken und dann den Platz. R dreht alles zusammen. Grün passt, rot hat keinen Platz und bleibt weg, blau wird gebaut, sobald die Rohstoffe reichen.'),
    t('Stempel bleiben im Browser gespeichert und gelten in jeder Partie. Was Dein Volk nicht bauen kann, fehlt beim Setzen. Weltwunder und Brücken lassen sich nicht speichern.'),
  ], ['term:plan', 'term:move']),
  term('move', t('Verschieben'), t('Ein Gebäude an einen besseren Platz'), [t('Wähle ein Gebäude und drücke M. Es hängt dann am Mauszeiger, R dreht es um 45 Grad, Umschalt+R um 15 Grad. Bürger bauen es am neuen Ort wieder auf, ohne Kosten und in der halben Zeit.'), t('Mauern, Tore und Wunder bleiben, wo sie sind, und was brennt, muss zuerst gelöscht werden.')], ['term:plan']),
  term('rally', t('Flagge'), t('Wohin neue Leute gehen'), [t('Wähle ein Gebäude und klicke rechts auf die Karte: Dort steht dann eine Flagge, und wer ausgebildet ist, geht dorthin. Steht sie an einem Baum oder einer Mine, beginnen Bürger gleich zu arbeiten. Jede Art von Truppen kann eine eigene Flagge haben.')]),
  term('spy', t('Spione'), t('Niemand hält sie für Fremde'), [t('Händler zogen früher von Stadt zu Stadt, und niemand fragte sie lange aus. Darum reisen auch Spione so verkleidet und kommen vom Marktplatz.'), t`Ein Spion geht mitten durch das Dorf der anderen und sogar durch ihre Tore. Nur Soldaten und Türme gleich neben ihm erkennen ihn, und Hunde der Späher wittern ihn. Dann ist er ${SPY.found} Sekunden lang in Gefahr.`, t`Mit Rechtsklick richtet er Schaden an, das dauert ${SPY.seconds} Sekunden: An Häusern und am Dorfzentrum vergiftet er den Brunnen, ein Tor schliesst er für ${SPY.gate} Sekunden für alle auf, und was brennen kann, zündet er an.`, t('Auch ein Wald brennt: Das Feuer springt von Baum zu Baum und nimmt den anderen ihr Holz. Bei Schnee und starkem Regen geht das nicht.'), t('Ist kein Tor da oder steht dort eine Wache, kriecht er durch einen fertigen eigenen Tunnel unter der Mauer hindurch, auch wieder zurück.'), t('Gegen fremde Spione helfen ein paar Soldaten im Dorf und ein Späher mit seinem Hund.')]),
  term('monk', t('Mönche, Prediger und Derwische'), t('Sie helfen, ohne zu kämpfen'), [t`An der Kirche oder Schule schreiben sie Bücher ab, das macht jede Forschung schneller. Verwundete neben ihnen werden gesund, solange gerade niemand auf sie losgeht.`, t`Schicke einen mit Rechtsklick zu einem Gegner: Nach höchstens ${MONK.preach.seconds} Sekunden wechselt dieser die Seite, wer verwundet ist, noch schneller. Danach muss sich der Mönch ${MONK.preach.rest} Sekunden sammeln.`, t('Jeder Schlag bringt ihn aus dem Text. Gegen einen einzelnen Soldaten kommt er an, gegen mehrere nicht. Helden, Geistliche, Geräte, Schiffe und Leute auf Mauern lassen sich nicht bekehren.'), t('Wikinger haben keine Mönche. Pikten und Iren haben dafür ihre Druiden.')], ['rule:healing', 'term:research']),
  term('musician', t('Feldmusiker'), t('Mit Musik marschiert es sich schneller'), [t`Jedes Volk hat seine eigenen: Dudelsackspieler bei Schotten und Iren, Tambouren bei den Eidgenossen, anderswo Trompeter, Trommler oder Hornbläser. Sie kommen aus der Kaserne und kämpfen nicht.`, t`Fusssoldaten im Umkreis von ${MUSIC.reach} Feldern marschieren ${MUSIC.pace - 100} % schneller. Schicke den Musiker mit Rechtsklick zu einem Soldaten, dann geht er mit.`], ['term:formation']),
  term('idle', t('Untätig'), t('Bürger ohne Arbeit'), [t('Unten links steht, wie viele Bürger nichts zu tun haben. Ein Klick darauf zeigt Dir den nächsten.')], ['term:citizen']),
  term('armour', t('Rüstung'), t('Was Treffer schwächer macht'), [t('Jeder Punkt Rüstung zieht vom Schaden eines Treffers etwas ab. Gegen Klingen, Pfeile, Lanzen und Kugeln schützt sie verschieden gut.')], ['rule:fight']),
  term('fog', t('Nebel'), t('Was Du nicht siehst'), [t('Wo niemand von Dir steht, siehst Du nur das Land und die Gebäude, die Du schon kennst, aber keine Gegner.')], ['rule:night']),
  term('formation', t('Formation'), t('Wie Soldaten zusammen stehen'), [t('Zum Beispiel Schildwall, Igel oder Keil. Jede hat einen Vorteil und einen Nachteil.')], ['rule:forms']),
];

const faq = (name: string, title: string, about: string, text: string[], links: string[]): Article => ({ id: `faq:${name}`, group: t('FAQ'), title, about, facts: [], text, strong: [], weak: [], links });
/** About the game itself. */
const QUESTIONS: Article[] = [
  { ...faq('name', t('Was bedeutet Halberdia?'), t('Der Name'), [t('„Halberd“ ist das englische Wort für Hellebarde. Die Endung „-ia“ macht daraus ein Land, wie bei Helvetia: Halberdia ist das Land der Hellebarden.'), t('Ausgesprochen wird es Hal-BER-dia, mit Betonung auf der zweiten Silbe. Das „ia“ am Schluss klingt wie in „Helvetia“.'), t('Das Land gibt es nur im Spiel. Der obere Teil einer Hellebarde ist auch unser Zeichen.')], ['unit:swiss:infantry', 'civ:swiss']), spoken: true },
  faq('children', t('Für welches Alter ist Halberdia?'), t('Für Kinder und Eltern'), [t('Unsere Empfehlung: den Kreativmodus ab etwa 6 Jahren zusammen mit einem Erwachsenen, ab etwa 8 Jahren allein. Schlachten gegen den Computer ab etwa 10 bis 12 Jahren. Das ist unsere eigene Einschätzung, keine amtliche Altersfreigabe.'), t('In den Schlachten wird gekämpft: Soldaten schiessen und fallen, bleiben etwa eine halbe Minute liegen und verschwinden dann, und Gebäude brennen. Blut zeigt das Spiel nicht.'), t('Im Kreativmodus gibt es keinen Gegner: Kinder bauen in Ruhe ihr eigenes Dorf, malen Wälder und setzen Tiere hinein. Rückgängig machen geht jederzeit.'), t('„Dein erster Ort“ erklärt den Kreativmodus in neun kurzen Schritten. Geschrieben ist er für Kinder um 11 Jahre.'), t('Kleine Wünsche: Ab und zu wünscht sich jemand im Dorf einen Brunnen, Bäume oder einen Hund. Ohne Zeitdruck, und überspringen darf man auch.'), t('Tiere schützen: Mit dieser Einstellung jagt niemand, es kommen keine Wölfe, und Pferde galoppieren nach Hause, wenn ihr Reiter fällt. Fischen bleibt erlaubt. Wölfe lassen sich auch einzeln ausschalten.'), t('Alle Tiere stehen hier im Nachschlagewerk, mit Bild und einem kurzen Text dazu, wie sie wirklich leben.'), t('Für den Anfang gibt es den Gegner „leicht“, und das Spiel läuft auf Wunsch halb so schnell.'), t('Es gibt keine Werbung, keine Käufe, kein Konto und keinen Chat. Zu zweit spielt nur, wer den Code des Raums bekommen hat.')], ['rule:wolves', 'rule:food']),
  faq('origin', t('Wie ist das Spiel entstanden?'), t('Der Ursprung'), [t('Es begann im Dezember 2026 mit einer Frage: Läuft ein grosses Strategiespiel wie früher heute auch einfach im Browser, ohne Installation?'), t('Am Anfang standen zwei Dörfer im Mittelalter. Dann kam eine Idee nach der anderen dazu: andere Völker, Schiffe, Burgen, Tiere, der Kreativmodus und Zeitalter bis 1914.'), t('Halberdia ist ein privates Projekt und noch nicht fertig. Den Programmcode schreibt eine künstliche Intelligenz, die Ideen und Entscheidungen kommen von einem Menschen.')], ['rule:ages']),
  faq('model', t('Welches Spiel war das Vorbild?'), t('Inspiriert von einem Klassiker'), [t('Inspiriert ist Halberdia von „Empires: Dawn of the Modern World“ aus dem Jahr 2003, einem Echtzeit-Strategiespiel von Stainless Steel Studios.'), t('Halberdia ist ein eigenes Spiel. Es enthält keine Bilder, Figuren, Töne oder Programmteile des Vorbilds und hat mit dessen Herstellern nichts zu tun.'), t('Vieles ist bei uns anders, zum Beispiel Wikinger und Eidgenossen, der Kreativmodus, das Wetter und die vielen Tiere.')], ['faq:origin']),
];

const beasts = (region: Region) => animalsOf(region).map((kind) => `animal:${kind}`);
const inBook = { group: t('Tiere'), facts: [], text: [], strong: [], weak: [], links: [] };
const ALL_REGIONS = Object.keys(REGIONS) as Region[];
/** All animals together, one page for each region, and one for each animal. */
const FAUNA: Article[] = [
  { ...inBook, id: 'animals:all', title: t('Alle Tiere'), about: t`${Object.keys(ANIMALS).length} Arten, nach Region. Ein Klick auf ein Bild zeigt mehr.`, gallery: ALL_REGIONS.map((region) => [REGIONS[region], beasts(region)]) },
  ...ALL_REGIONS.map((region): Article => ({ ...inBook, id: `animals:${region}`, title: REGIONS[region], about: t('Tiere, die hier leben'), gallery: [['', beasts(region)]] })),
  ...Object.entries(ANIMALS).map(([kind, { name, regions, where, does, tale }]): Article => ({
    ...inBook, id: `animal:${kind}`, title: name, about: regions.map((region) => REGIONS[region]).join(' · '), picture: { animal: kind }, hidden: true,
    facts: [[t('Zu finden'), where]], text: [does], tale, links: [...regions.map((region) => `animals:${region}`), 'animals:all', ...({ wolf: ['rule:wolves'], reindeer: ['rule:winter'], camel: ['rule:oasis'], giraffe: ['rule:savanna'], deer: ['rule:food'], sheep: ['rule:food'], boar: ['rule:food'], fish: ['rule:food'] }[kind] ?? [])],
  })),
];

const MUSIC_PAGE: Article = {
  id: 'music:all', group: t('Musik'), title: t('Alle Stücke'), about: t`${SONGS.reduce((n, [, songs]) => n + songs.length, 0)} Stücke zum Anhören`,
  facts: [], text: [t('Während Du hier etwas hörst, schweigt die Musik des Spiels.')], songs: SONGS, strong: [], weak: [], links: [],
};

let all: Map<string, Article> | null = null;
/** Every page there is, made on first use. */
export function articles(): Map<string, Article> {
  all ??= new Map([
    ...ALL_CIVS.map(peoplePage), ...ALL_CIVS.map(linesPage), MUSIC_PAGE,
    ...ALL_CIVS.flatMap((civ) => [...unitsOf(civ).map((kind) => unitPage(civ, kind)), ...buildingsOf(civ).map((type) => buildingPage(civ, type))]),
    ...ALL_TECHS.map(techPage), ...FAUNA, ...RULES, ...TERMS, ...QUESTIONS,
  ].map((a) => [a.id, a]));
  return all;
}

/** What the list shows for one people. */
export function listFor(civ: Civ): Record<Group, Article[]> {
  const techs = techsOf(civ).map((kind) => `tech:${kind}`);
  const shown = [...articles().values()].filter((a) => a.group === t('Völker') || !!a.sayings || (a.id.startsWith('tech:') ? techs.includes(a.id) : !a.civ || a.civ === civ));
  return Object.fromEntries(GROUPS.map((group) => [group, shown.filter((a) => a.group === group && !a.hidden)])) as Record<Group, Article[]>;
}

export const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[’']/g, '');
/** Titles first, then pages that mention it; the own people before the others. */
export function search(words: string, civ: Civ, most = 40): Article[] {
  const wanted = plain(words).split(/\s+/).filter(Boolean);
  if (!wanted.length) return [];
  const rank = (a: Article): number => {
    const title = plain(a.title), rest = plain([a.title, a.about, ...a.text, a.tale ?? '', ...(a.sayings ?? []).flatMap((s) => [s.language, ...s.when.flatMap((w) => w.lines.map((l) => `${l.text} ${l.means ?? ''}`))]), ...(a.songs ?? []).flatMap(([, songs]) => songs.map((s) => `${s.name} ${s.where}`))].join(' '));
    if (!wanted.every((w) => rest.includes(w))) return -1;
    return (title.startsWith(wanted[0]!) ? 0 : wanted.every((w) => title.includes(w)) ? 2 : 4) + (a.civ && a.civ !== civ ? 1 : 0);
  };
  return [...articles().values()].map((a) => ({ a, r: rank(a) })).filter(({ r }) => r >= 0).sort((x, y) => x.r - y.r).slice(0, most).map(({ a }) => a);
}

/** Famous battles of a people, for its page. */
export const battlesOf = (civ: Civ): string[] => BATTLES.filter(({ sides }) => [sides.own, sides.rival, ...(sides.more ?? [])].includes(civ)).map(({ name, year }) => `${name} ${year}`);
