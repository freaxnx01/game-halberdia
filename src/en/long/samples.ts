/** The samples of script/samples.ts in English: the same code, other words. */
export const SAMPLES: { name: string; about: string; text: string }[] = [
  {
    name: 'Beat Off the Waves', about: 'A larger wave comes every minute. Whoever holds out for ten minutes wins.',
    text: `// A wave comes every minute, and each is larger.
// Whoever is still standing after ten minutes has won.

state.wave = 0;

on('start', () => {
  say('Hold your village for ten minutes!');
  give(own, { wood: 300, stone: 200 });
});

every(60, () => {
  state.wave++;
  const soldiers = spawn(rival, 'infantry', [0, 0], state.wave * 2);
  attack(soldiers, home(own));
  say('Wave ' + state.wave + ': ' + soldiers.length + ' swordsmen!');
});

after(600, () => win('You have held out for ten minutes'));

// Only in the test run: is it as I expect?
check(61, 'After one minute the first wave is here', () => state.wave === 1);
`,
  },
  {
    name: 'Treasure in the Middle', about: 'Whoever gets to the middle of the map first is given gold.',
    text: `// There is a treasure in the middle of the map.
// Whoever is there first gets it.

const treasure = [0, 0, 5]; // x, z, radius

on('start', () => say('There is a treasure in the middle of the map. Go and get it!'));

const waiting = on('enters', { area: treasure }, (unit) => {
  stop(waiting);
  give(unit.side, { gold: 500 });
  say(unit.side === own ? 'You have the treasure: 500 gold!' : 'The opponent was faster.');
});
`,
  },
  {
    name: 'Friends in Need', about: 'When you are attacked, knights come to help.',
    text: `// When you are attacked, allies come to help,
// but no more than three times.

state.helped = 0;

on('attacked', { side: own }, (hurt) => {
  if (state.helped >= 3) return;
  state.helped++;
  const knights = spawn(own, 'cavalry', home(own), 3);
  attack(knights, hurt);
  say('Three knights are coming to help you!');
});

on('fallen', { side: own, kind: 'hero' }, () => say('Your hero has fallen. Hold out!'));
`,
  },
  {
    name: 'Busy village', about: 'Free citizens gather by themselves, and new ones keep coming.',
    text: `// Whoever has nothing to do gathers by himself, and there are
// always new citizens. The three lines here are yours to change.

const most = 30; // this many citizens there shall be
const plan = { food: 4, wood: 4, gold: 2, stone: 1 }; // how many for what, in proportion
const houses = true; // builds a house when there is no more room

state.on = true;
state.jobs = {};
state.asked = -99;

button('Automatic off', () => { state.on = false; say('The citizens wait for your orders.'); });
button('Automatic on', () => { state.on = true; say('The citizens work by themselves.'); });

// The work that lacks the most people in proportion comes first.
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
  // There is food, and still it does not work: houses are missing.
  const building = buildings({ side: own, type: 'house' }).some((b) => !b.done);
  if (houses && !building && stock(own).food >= 60) build(own, 'house', near(own, 8, 8));
});

check(10, 'Nobody stands around any more', () => units({ side: own, kind: 'citizen', idle: true }).length === 0);
check(180, 'There are new citizens', () => units({ side: own, kind: 'citizen' }).length > 5);
`,
  },
  {
    name: 'Buttons for the Village', about: 'Three buttons that save you work: idle citizens to the wood, a house, an alarm.',
    text: `// Three buttons appear at the top right, also with F6, F7 and F8.
// With “Record” the game writes such sequences itself.

button('Idle to the Wood', () => {
  const free = units({ side: own, kind: 'citizen', idle: true });
  if (!free.length) return say('Everybody has work');
  gather(free, 'wood');
});

routine('House and Archers', [
  [0, () => build(own, 'house', near(own, 7, 7))],
  [1, () => train(own, 'archer', 2)],
]);

button('Alarm', () => {
  const all = units({ side: own }).filter((u) => u.kind !== 'citizen');
  attack(all, home(own));
  say('All soldiers back to the village!');
});

check(20, 'The house has been begun', () => buildings({ side: own, type: 'house' }).some((b) => !b.done));
`,
  },
  {
    name: 'Fireball Trap', about: 'The balls roll only once enough enemies have passed two places.',
    text: `// First put fireballs on a hill above the way of the enemies.
// They roll once enough enemies have been at “first” and then at “second”.
// Only those you see count: put a tower or a scout nearby.
// The rings show both places. If your map has areas, write their names.

const enough = 8; // so many are needed
const first = [...near(own, 24, 0), 7]; // they pass here: x, z, radius
const second = [...near(own, 16, 0), 7]; // the balls roll to this place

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
    say('The balls are rolling!');
  }
});

check(5, 'Nobody is in the trap yet', () => state.passed.length === 0);
`,
  },
  {
    name: 'A Small Mission', about: 'Three goals one after the other, with the leaders talking.',
    text: `// A mission: the goals are at the top right, the leaders speak.
// If your map has areas (map editor), write their name: const meeting = 'Ford';

const meeting = [0, 0, 6]; // x, z, radius

on('start', () => {
  talk(own, 'Strangers have been seen in the middle of the land. Go and see who they are!');
  goal('look', 'Explore the middle of the map');
  mark(meeting);
});

const waiting = on('enters', { side: own, area: meeting }, () => {
  stop(waiting);
  done('look');
  mark(meeting, false);
  talk(rival, 'This land belongs to me. Go away while you can!');
  talk(own, 'We shall see about that. Build towers, they will come!');
  goal('towers', 'Build two new towers', 2);
});

on('finished', { side: own, type: 'tower' }, () => {
  if (!isDone('look') || state.raid) return;
  state.towers = (state.towers ?? 0) + 1;
  progress('towers', state.towers);
  if (state.towers < 2) return;
  state.raid = spawn(rival, 'infantry', meeting, 8);
  attack(state.raid, home(own));
  goal('raid', 'Defeat the attackers', state.raid.length);
  talk(rival, 'You leave me no choice. Attack!');
});

every(2, () => {
  if (!state.raid) return;
  const alive = units({ side: rival }).filter((u) => state.raid.includes(u.id)).length;
  progress('raid', state.raid.length - alive);
  if (isDone('raid')) win('The land is yours');
});
`,
  },
];
export const EMPTY = `// on(event, function): what should happen when?
on('start', () => {
  say('Here we go!');
});
`;
