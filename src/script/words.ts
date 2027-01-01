import { english, t } from '../i18n';
import { BUILDINGS, TRAINING, type Civ } from '../sim/rules';

/** What a script can say, for the list beside it and for an AI. `insert` is what a click writes. */
export const WORDS: { title: string; words: { sign: string; about: string; insert: string }[] }[] = [
  { title: t('Wann?'), words: [
    { sign: "on('start', …)", about: t('wenn die Partie beginnt'), insert: "on('start', () => {\n  \n});\n" },
    { sign: 'every(60, …)', about: t('alle 60 Sekunden'), insert: 'every(60, () => {\n  \n});\n' },
    { sign: 'after(300, …)', about: t('einmal, nach 300 Sekunden'), insert: 'after(300, () => {\n  \n});\n' },
    { sign: "on('finished', …)", about: t('ein Gebäude ist fertig: b.side, b.type, b.x, b.z'), insert: "on('finished', { side: own, type: 'tower' }, (b) => {\n  \n});\n" },
    { sign: "on('destroyed', …)", about: t('ein Gebäude ist zerstört'), insert: "on('destroyed', { side: rival }, (b) => {\n  \n});\n" },
    { sign: "on('aflame', …)", about: t('ein Gebäude hat Feuer gefangen'), insert: "on('aflame', { side: own }, (b) => {\n  \n});\n" },
    { sign: "on('trained', …)", about: t('eine Einheit ist ausgebildet: u.side, u.kind'), insert: "on('trained', { side: own, kind: 'archer' }, (u) => {\n  \n});\n" },
    { sign: "on('fallen', …)", about: t('eine Einheit ist gefallen: u.side, u.kind, u.x, u.z'), insert: "on('fallen', { side: rival }, (u) => {\n  \n});\n" },
    { sign: "on('attacked', …)", about: t('jemand wird angegriffen, je Seite höchstens alle 20 Sekunden'), insert: "on('attacked', { side: own }, (hurt) => {\n  \n});\n" },
    { sign: "on('enters', …)", about: t('eine Einheit betritt ein Gebiet [x, z, Radius]; „leaves“: sie verlässt es'), insert: "on('enters', { area: [0, 0, 5] }, (u) => {\n  \n});\n" },
    { sign: "on('age', …)", about: t('eine Seite erreicht ein neues Zeitalter: e.side, e.age (1 bis 3)'), insert: "on('age', { side: rival }, (e) => {\n  \n});\n" },
    { sign: "on('night', …)", about: t('es wird Nacht; „day“: es wird Tag'), insert: "on('night', () => {\n  \n});\n" },
    { sign: 'stop(hook)', about: t('beendet, was on, every oder after zurückgegeben hat'), insert: 'stop(hook);' },
  ] },
  { title: t('Was geschieht?'), words: [
    { sign: "say('…')", about: t('zeigt einen Text'), insert: "say('');" },
    { sign: 'give(own, { wood: 100 })', about: t('gibt food, wood, gold oder stone; mit Minus nimmt es weg'), insert: 'give(own, { wood: 100 });' },
    { sign: "spawn(own, 'archer', [x, z], 5)", about: t('bringt Einheiten auf die Karte und gibt ihre Nummern zurück'), insert: "spawn(own, 'archer', [0, 0], 5)" },
    { sign: 'move(units, [x, z])', about: t('schickt Einheiten an einen Ort'), insert: 'move(units(own), [0, 0]);' },
    { sign: 'attack(units, [x, z])', about: t('dasselbe, sie kämpfen unterwegs'), insert: 'attack(units({ side: rival, kind: \'infantry\' }), home(own));' },
    { sign: "win('…'), lose('…')", about: t('beendet die Partie für Dich'), insert: `win('${t('Geschafft')}');` },
  ] },
  { title: t('Befehle geben'), words: [
    { sign: "take(own, { archer: 5 })", about: t('sucht Leute aus, zuerst freie; merken in state'), insert: "state.group = take(own, { archer: 5 });" },
    { sign: 'near(own, 5, -3)', about: t('ein Ort, vom Dorf dieser Seite aus gemessen'), insert: 'near(own, 5, 5)' },
    { sign: "gather(units, 'wood')", about: t('sammeln: wood, gold, stone, food (auch forage, farm, hunt, fish), wenn gewünscht bei einem Ort'), insert: "gather(take(own, 'citizen', 3), 'wood');" },
    { sign: "build(own, 'house', near(own, 7, 7))", about: t('bauen, dort oder gleich daneben; danach dürfen Bürger stehen, die es tun sollen'), insert: "build(own, 'house', near(own, 7, 7));" },
    { sign: 'wall(own, a, b)', about: t('eine Mauer von a nach b'), insert: 'wall(own, near(own, 10, -5), near(own, 10, 5));' },
    { sign: "train(own, 'archer', 3)", about: t('ausbilden; auch Fortschritte erforschen'), insert: "train(own, 'archer', 3);" },
    { sign: "form(units, 'wedge', [x, z])", about: t('Formation mit Blick zu einem Ort: wall (Schildwall), hedge (Igel), wedge (Keil), loose (locker), null: auflösen'), insert: "form(take(own, { infantry: 6 }), 'wedge', home(rival));" },
    { sign: "rally(own, 'barracks', [x, z])", about: t('Sammelpunkt; repair(units, [x, z]) baut weiter oder flickt, explore(units) erkundet'), insert: "rally(own, 'barracks', near(own, 6, 6));" },
    { sign: 'roll(ball, [x, z])', about: t('lässt eine Brandkugel den Hang hinunter zu einem Ort rollen; false, wenn es dort nicht hinabgeht'), insert: "roll(buildings({ side: own, type: 'fireball' }), near(own, 10, 0));" },
    { sign: 'serve(own)', about: t('eine Runde in der Brauerei für die Soldaten in der Nähe'), insert: 'serve(own);' },
  ] },
  { title: t('Knöpfe und Abläufe'), words: [
    { sign: `button('${t('Hilfe!')}', …)`, about: t('ein Knopf im Spiel, die ersten vier auch mit F6 bis F9'), insert: `button('${t('Hilfe!')}', () => {\n  \n});\n` },
    { sign: `routine('${t('Holz')}', [[0, …], [5, …]])`, about: t('ein Knopf für einen Ablauf: Sekunden nach dem vorigen Schritt und was zu tun ist. Sagt ein Schritt false (zum Beispiel build, wenn Holz fehlt), wird er wiederholt'), insert: `routine('${t('Holz und Haus')}', [\n  [0, () => gather(take(own, 'citizen', 2), 'wood')],\n  [5, () => build(own, 'house', near(own, 7, 7))],\n]);\n` },
    { sign: `press('${t('Holz')}')`, about: t('drückt einen Knopf vom Skript aus'), insert: `press('${t('Holz')}');` },
  ] },
  { title: t('Missionen'), words: [
    { sign: "talk(rival, '…')", about: t('der Anführer dieser Seite spricht, mit Bild'), insert: "talk(rival, '');" },
    { sign: `goal('${t('turm')}', '…', 2)`, about: t('ein Ziel am Bildschirmrand: Name, Text und wie oft (darf fehlen)'), insert: `goal('${t('turm')}', '${t('Baue zwei Türme')}', 2);` },
    { sign: `progress('${t('turm')}', 1)`, about: t('so weit ist das Ziel; ist die Zahl erreicht, ist es geschafft'), insert: `progress('${t('turm')}', 1);` },
    { sign: `done('${t('turm')}')`, about: t('das Ziel ist geschafft; „failGoal“: es ist verfehlt'), insert: `done('${t('turm')}');` },
    { sign: `isDone('${t('turm')}', …)`, about: t('sind diese Ziele alle geschafft?'), insert: `if (isDone('${t('turm')}')) win('${t('Geschafft')}');` },
    { sign: `area('${t('Furt')}')`, about: t('ein Gebiet aus dem Karteneditor: [x, z, Radius]. Der Name allein geht überall, wo ein Ort oder Gebiet hingehört'), insert: `area('${t('Furt')}')` },
    { sign: `mark('${t('Furt')}')`, about: t('zeigt das Gebiet auf dem Boden und auf der kleinen Karte; mark(…, false) nimmt es weg'), insert: "mark([0, 0, 5]);" },
  ] },
  { title: t('Was weiss ich?'), words: [
    { sign: 'own, rival, sides', about: t('Deine Seite, der erste Gegner, alle'), insert: 'own' },
    { sign: 'units({ side, kind, area, idle, seen })', about: t('Liste von Einheiten: id, side, kind, x, z, health, idle. Mit seen: true nur, wen Deine Seite sieht'), insert: 'units({ side: own })' },
    { sign: 'buildings({ side, type, area })', about: t('Liste von Gebäuden: id, side, type, x, z, done, damage'), insert: "buildings({ side: own, type: 'tower' })" },
    { sign: 'stock(own).wood', about: t('Vorrat'), insert: 'stock(own).wood' },
    { sign: 'population(own)', about: t('wie viele Leute'), insert: 'population(own)' },
    { sign: 'home(own)', about: t('wo das Dorf steht: [x, z]'), insert: 'home(own)' },
    { sign: 'time()', about: t('Sekunden seit Beginn'), insert: 'time()' },
    { sign: 'distance(a, b)', about: t('Abstand zweier Orte oder Einheiten'), insert: 'distance(a, b)' },
    { sign: 'random()', about: t('Zufallszahl von 0 bis 1'), insert: 'random()' },
    { sign: 'state', about: t('merkt sich Werte, auch in gespeicherten Spielen'), insert: 'state.count = 0;\n' },
  ] },
  { title: t('Nur im Testlauf'), words: [
    { sign: "check(60, '…', () => …)", about: t('prüft nach 60 Sekunden, ob etwas stimmt'), insert: `check(60, '${t('Es steht ein Turm')}', () => buildings({ side: own, type: 'tower' }).length > 0);\n` },
    { sign: 'log(…)', about: t('schreibt etwas ins Protokoll'), insert: 'log();' },
  ] },
];

/** What goes into the letter to an AI, in either language. */
export interface Facts { own: string; half: number; commands: string; sides: { side: string; at: string }[]; water: string; rocks: string; areas: string; units: string; buildings: string; text: string; mistakes: string }
const german = ({ own, half, commands, sides, water, rocks, areas, units, buildings, text, mistakes }: Facts): string => `Schreibe ein Skript für mein Echtzeit-Strategiespiel (Mittelalter, Dorf gegen Dorf). Es läuft abgeschottet in QuickJS: nur JavaScript und die Befehle unten, kein DOM, kein setTimeout, kein import, keine Promises.

MEIN WUNSCH: (hier beschreiben, was geschehen soll)

BEFEHLE
${commands}

REGELN
- on(Ereignis, Filter, Funktion): Der Filter darf fehlen. Seine Werte dürfen Listen sein: { kind: ['archer', 'infantry'] }.
- build, train, gather und wall antworten false, wenn es gerade nicht geht.
- on, every, after, button und routine gehören nach aussen, nicht in andere Funktionen: Sonst fehlen sie nach dem Laden eines Spielstands.
- Merken nur in state (einfache Werte und Listen). Zeiten in Sekunden, Orte als [x, z].
- Texte für die Spieler auf Deutsch, Schweizer Schreibweise (ss statt ß).
- Füge zwei bis drei check(…) an, die im Testlauf zeigen, dass es funktioniert.
- Antworte nur mit dem Skript.

KARTE
- Von ${-half} bis ${half} in x und z. Ich spiele ${own}, alle Seiten: ${sides.map(({ side, at }) => `${side} (Dorf bei ${at})`).join(', ')}
- Wasser [x, z, Radius]: ${water || 'keine'}
- Berge [x, z, Radius]: ${rocks || 'keine'}
- Gebiete mit Namen: ${areas || 'keine'}

EINHEITEN
${units}

GEBÄUDE
${buildings}

MEIN SKRIPT BISHER
${text || '(noch leer)'}
${mistakes && `\nFEHLER IM TESTLAUF, bitte beheben\n${mistakes}\n`}`;

/** Everything an AI has to know to write a script for this map. Nothing about the player. */
export function briefing({ own, sides, home, areas = [], half, water, rocks, text, mistakes }: {
  own: Civ; sides: Civ[]; home(side: Civ): { x: number; z: number }; areas?: { name: string; x: number; z: number; r: number }[]; half: number;
  water: { x: number; z: number; r: number }[]; rocks: { x: number; z: number; r: number }[]; text: string; mistakes: string[];
}): string {
  const round = (all: { x: number; z: number; r: number }[]) => all.slice(0, 25).map(({ x, z, r }) => `[${x.toFixed(0)}, ${z.toFixed(0)}, ${r.toFixed(0)}]`).join(' ') ;
  return (english?.scriptBriefing ?? german)({
    own, half, water: round(water), rocks: round(rocks), text: text.trim(),
    commands: WORDS.map(({ title, words }) => `${title}\n${words.map((w) => `- ${w.sign}: ${w.about}. ${t('Beispiel')}: ${w.insert.trim().replace(/\n\s*/g, ' ')}`).join('\n')}`).join('\n\n'),
    sides: sides.map((side) => ({ side, at: `[${home(side).x.toFixed(0)}, ${home(side).z.toFixed(0)}]` })),
    areas: areas.map((a) => `„${a.name}“ [${a.x}, ${a.z}, ${a.r}]`).join(' '),
    units: sides.map((s) => `- ${s}: ${Object.keys(TRAINING[s]).join(', ')}`).join('\n'),
    buildings: Object.keys(BUILDINGS[own]).join(', '), mistakes: mistakes.map((m) => `- ${m}`).join('\n'),
  });
}
