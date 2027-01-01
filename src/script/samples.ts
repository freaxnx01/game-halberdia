import { english } from '../i18n';

/** To begin with, and to learn from. Tested in script.test.ts. */
const GERMAN: { name: string; about: string; text: string }[] = [
  {
    name: 'Wellen abwehren', about: 'Jede Minute kommt eine grössere Welle. Wer zehn Minuten durchhält, gewinnt.',
    text: `// Jede Minute kommt eine Welle, und jede ist grösser.
// Wer nach zehn Minuten noch steht, hat gewonnen.

state.wave = 0;

on('start', () => {
  say('Halte Dein Dorf zehn Minuten lang!');
  give(own, { wood: 300, stone: 200 });
});

every(60, () => {
  state.wave++;
  const soldiers = spawn(rival, 'infantry', [0, 0], state.wave * 2);
  attack(soldiers, home(own));
  say('Welle ' + state.wave + ': ' + soldiers.length + ' Schwertkämpfer!');
});

after(600, () => win('Du hast zehn Minuten durchgehalten'));

// Nur im Testlauf: Stimmt, was ich erwarte?
check(61, 'Nach einer Minute ist die erste Welle da', () => state.wave === 1);
`,
  },
  {
    name: 'Schatz in der Mitte', about: 'Wer zuerst zur Mitte der Karte kommt, bekommt Gold.',
    text: `// In der Mitte der Karte liegt ein Schatz.
// Wer zuerst dort ist, bekommt ihn.

const treasure = [0, 0, 5]; // x, z, Radius

on('start', () => say('In der Mitte der Karte liegt ein Schatz. Hol ihn Dir!'));

const waiting = on('enters', { area: treasure }, (unit) => {
  stop(waiting);
  give(unit.side, { gold: 500 });
  say(unit.side === own ? 'Du hast den Schatz: 500 Gold!' : 'Der Gegner war schneller.');
});
`,
  },
  {
    name: 'Helfer in der Not', about: 'Brennt es oder wirst Du angegriffen, kommen Ritter zu Hilfe.',
    text: `// Wirst Du angegriffen, kommen Verbündete zu Hilfe,
// aber höchstens dreimal.

state.helped = 0;

on('attacked', { side: own }, (hurt) => {
  if (state.helped >= 3) return;
  state.helped++;
  const knights = spawn(own, 'cavalry', home(own), 3);
  attack(knights, hurt);
  say('Drei Ritter kommen Dir zu Hilfe!');
});

on('fallen', { side: own, kind: 'hero' }, () => say('Dein Held ist gefallen. Halte durch!'));
`,
  },
  {
    name: 'Fleissiges Dorf', about: 'Freie Bürger sammeln von selbst, und es kommen immer neue nach.',
    text: `// Wer nichts zu tun hat, sammelt von selbst, und es kommen
// immer neue Bürger nach. Die drei Zeilen hier darfst Du ändern.

const most = 30; // so viele Bürger sollen es werden
const plan = { food: 4, wood: 4, gold: 2, stone: 1 }; // wie viele wofür, im Verhältnis
const houses = true; // baut ein Haus, wenn der Platz ausgeht

state.on = true;
state.jobs = {};
state.asked = -99;

button('Automatik aus', () => { state.on = false; say('Die Bürger warten auf Deine Befehle.'); });
button('Automatik an', () => { state.on = true; say('Die Bürger arbeiten von selbst.'); });

// Die Arbeit, für die im Verhältnis am meisten Leute fehlen, kommt zuerst.
const lacking = () => {
  const count = (good) => Object.values(state.jobs).filter((job) => job === good).length;
  return Object.keys(plan).filter((good) => plan[good] > 0).sort((a, b) => count(a) / plan[a] - count(b) / plan[b]);
};

every(2, () => {
  if (!state.on) return;
  const all = units({ side: own, kind: 'citizen' });
  const old = state.jobs;
  state.jobs = {};
  for (const u of all) if (!u.idle && old[u.id]) state.jobs[u.id] = old[u.id];
  for (const u of all.filter((one) => one.idle)) {
    const good = lacking().find((one) => gather(u, one));
    if (good) state.jobs[u.id] = good;
  }
});

on('trained', { side: own, kind: 'citizen' }, () => { state.asked = -99; });

every(3, () => {
  if (!state.on || time() - state.asked < 60) return;
  if (units({ side: own, kind: 'citizen' }).length >= most) return;
  if (train(own, 'citizen', 1)) { state.asked = time(); return; }
  // Nahrung ist da, und trotzdem geht es nicht: Es fehlt an Häusern.
  const building = buildings({ side: own, type: 'house' }).some((b) => !b.done);
  if (houses && !building && stock(own).food >= 60) build(own, 'house', near(own, 8, 8));
});

check(10, 'Niemand steht mehr herum', () => units({ side: own, kind: 'citizen', idle: true }).length === 0);
check(180, 'Es sind neue Bürger da', () => units({ side: own, kind: 'citizen' }).length > 5);
`,
  },
  {
    name: 'Knöpfe für das Dorf', about: 'Drei Knöpfe, die Dir Arbeit abnehmen: Untätige zum Holz, ein Haus, Alarm.',
    text: `// Drei Knöpfe erscheinen oben rechts, auch mit F6, F7 und F8.
// Mit „Aufnehmen“ schreibt das Spiel solche Abläufe selbst.

button('Untätige zum Holz', () => {
  const free = units({ side: own, kind: 'citizen', idle: true });
  if (!free.length) return say('Alle haben Arbeit');
  gather(free, 'wood');
});

routine('Haus und Bogenschützen', [
  [0, () => build(own, 'house', near(own, 7, 7))],
  [1, () => train(own, 'archer', 2)],
]);

button('Alarm', () => {
  const all = units({ side: own }).filter((u) => u.kind !== 'citizen');
  attack(all, home(own));
  say('Alle Soldaten zurück ins Dorf!');
});

check(20, 'Das Haus ist begonnen', () => buildings({ side: own, type: 'house' }).some((b) => !b.done));
`,
  },
  {
    name: 'Brandkugel-Falle', about: 'Kugeln rollen erst, wenn genug Feinde an zwei Stellen vorbei sind.',
    text: `// Setze zuerst Brandkugeln auf einen Hügel über dem Weg der Feinde.
// Sie rollen, wenn genug Feinde zuerst bei „first“ und dann bei „second“ waren.
// Es zählt nur, wen Du siehst: Stell einen Turm oder Späher in die Nähe.
// Die Ringe zeigen beide Stellen. Hat Deine Karte Gebiete, schreib ihre Namen.

const enough = 8; // so viele müssen es sein
const first = [...near(own, 24, 0), 7]; // hier kommen sie vorbei: x, z, Radius
const second = [...near(own, 16, 0), 7]; // hier rollen die Kugeln hin

state.passed = [];
mark(first);
mark(second);

every(1, () => {
  const seen = (area) => units({ side: rival, area, seen: true }).filter((u) => u.kind !== 'citizen').map((u) => u.id);
  for (const id of seen(first)) if (!state.passed.includes(id)) state.passed.push(id);
  if (seen(second).filter((id) => state.passed.includes(id)).length < enough) return;
  const balls = buildings({ side: own, type: 'fireball' }).filter((b) => b.done);
  if (balls.length && roll(balls, second)) {
    state.passed = [];
    say('Die Kugeln rollen!');
  }
});

check(5, 'Noch ist niemand in der Falle', () => state.passed.length === 0);
`,
  },
  {
    name: 'Kleine Mission', about: 'Drei Ziele nacheinander, mit Gesprächen zwischen den Anführern.',
    text: `// Eine Mission: Die Ziele stehen oben rechts, die Anführer sprechen.
// Hat Deine Karte Gebiete (Karteneditor), schreib ihren Namen: const meeting = 'Furt';

const meeting = [0, 0, 6]; // x, z, Radius

on('start', () => {
  talk(own, 'In der Mitte des Landes wurden Fremde gesehen. Seht nach, wer es ist!');
  goal('look', 'Erkunde die Mitte der Karte');
  mark(meeting);
});

const waiting = on('enters', { side: own, area: meeting }, () => {
  stop(waiting);
  done('look');
  mark(meeting, false);
  talk(rival, 'Dieses Land gehört mir. Verschwindet, solange Ihr könnt!');
  talk(own, 'Das wollen wir sehen. Baut Türme, sie werden kommen!');
  goal('towers', 'Baue zwei neue Türme', 2);
});

on('finished', { side: own, type: 'tower' }, () => {
  if (!isDone('look') || state.raid) return;
  state.towers = (state.towers ?? 0) + 1;
  progress('towers', state.towers);
  if (state.towers < 2) return;
  state.raid = spawn(rival, 'infantry', meeting, 8);
  attack(state.raid, home(own));
  goal('raid', 'Besiege die Angreifer', state.raid.length);
  talk(rival, 'Ihr wollt es nicht anders. Angriff!');
});

every(2, () => {
  if (!state.raid) return;
  const alive = units({ side: rival }).filter((u) => state.raid.includes(u.id)).length;
  progress('raid', state.raid.length - alive);
  if (isDone('raid')) win('Das Land gehört Dir');
});
`,
  },
];
const GERMAN_EMPTY = `// on(Ereignis, Funktion): Was soll wann geschehen?
on('start', () => {
  say('Es geht los!');
});
`;

export const SAMPLES = english?.SAMPLES ?? GERMAN;
export const EMPTY = english?.EMPTY ?? GERMAN_EMPTY;
