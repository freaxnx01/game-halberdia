import { expect, test } from 'vitest';
import { contentsOf, fileName, readBackup, resultOf, takeIn, writeBackup, type Shelf } from './backup';
import { CAMPAIGNS, nameOf, PROGRESS_KEY, STARS_KEY } from './campaign';
import { usual, writeCustom } from './custom';
import { DAILY_KEY } from './daily';
import { OwnMaps } from './ownMaps';
import { emptyPlan, writePlan } from './plan';
import { Saves } from './saves';
import { OwnScripts } from './script/store';

function device(room = Infinity): Shelf & { kept: Map<string, string> } {
  const kept = new Map<string, string>();
  const storage = {
    getItem: (k: string) => kept.get(k) ?? null, removeItem: (k: string) => void kept.delete(k),
    setItem: (k: string, v: string) => { if (v.length > room) throw new Error('full'); kept.set(k, v); },
  } as unknown as Storage;
  return { kept, storage, saves: new Saves<object>(storage), maps: new OwnMaps(storage), scripts: new OwnScripts(storage) };
}
const [one, two] = [writePlan(emptyPlan('small', 2)), writePlan(emptyPlan('large', 4))];
const game = (more: object = {}) => ({ format: 1, look: 'own', sim: { time: 50 }, ...more });
const SCRIPT = "say('<b>Hallo</b>'); // ä & \"";

async function desktop() {
  const d = device();
  d.saves.put('Burg', 'England, 12 Minuten', game({ rules: writeCustom({ ...usual(), stock: { food: 1000 }, names: { england: 'Bärenland' } }), script: { name: 'Wellen', text: SCRIPT, memory: '{"n":1}' } }), 1000);
  d.saves.keep('Wikinger', game(), 2000, true);
  d.maps.put('Fjord', one);
  d.scripts.put('Wellen', SCRIPT);
  d.maps.bind('Fjord', 'Wellen');
  d.kept.set(PROGRESS_KEY, '{"burgundy":3}');
  d.kept.set(DAILY_KEY, '{"2026-12-25":600,"2026-12-26":500}');
  return { d, file: await writeBackup(d, 5000) };
}

test('what is on one device gets to the other one, and only once', async () => {
  const { d, file } = await desktop();
  const other = device();
  const backup = readBackup(file)!;
  expect([backup.date, backup.damaged]).toEqual([5000, 0]);
  expect(contentsOf(backup)).toBe('Darin: 2 Spielstände, 1 Karte, 1 Skript und Fortschritt im Feldzug und in den täglichen Partien.');
  const taken = await takeIn(backup, other);
  expect(resultOf(taken)).toBe('Übernommen: 2 Spielstände, 1 Karte und 1 Skript.');
  expect(other.saves.list().map((s) => [s.name, s.date])).toEqual([['Automatisch', 2000], ['Burg', 1000]]);
  // nobody has played here yet
  expect(other.saves.last()).toBeNull();
  expect(await other.saves.open(other.saves.list()[1]!.id)).toEqual(await d.saves.open(d.saves.list()[1]!.id));
  expect([other.maps.list(), other.scripts.list()]).toEqual([d.maps.list(), d.scripts.list()]);
  expect(resultOf(await takeIn(backup, other))).toBe('Alles war schon da.');
  expect(resultOf(await takeIn(backup, d))).toBe('Alles war schon da.');
});

test('nothing that is here already is changed', async () => {
  const { file } = await desktop();
  const other = device();
  other.maps.put('Fjord', two, 'mine');
  other.scripts.put('Wellen', 'say(1)');
  await takeIn(readBackup(file)!, other);
  expect(other.maps.list()).toEqual([{ name: 'Fjord', code: two, rules: 'mine' }, { name: 'Fjord (2)', code: one, script: 'Wellen (2)' }]);
  expect(other.scripts.list()).toEqual([{ name: 'Wellen', text: 'say(1)' }, { name: 'Wellen (2)', text: SCRIPT }]);
});

test('of what was won, the best of both devices counts', async () => {
  const from = device(), to = device();
  from.kept.set(DAILY_KEY, '{"2026-12-25":600,"2026-12-26":500}');
  to.kept.set(DAILY_KEY, '{"2026-12-26":400,"2026-12-24":300}');
  const campaign = CAMPAIGNS[0]!;
  const [name, battle] = [campaign.id, nameOf({ campaign, at: 0 })];
  from.kept.set(PROGRESS_KEY, `{"${name}":1}`);
  from.kept.set(STARS_KEY, `{"${battle}":{"won":true,"fast":true}}`);
  to.kept.set(PROGRESS_KEY, `{"${name}":2}`);
  to.kept.set(STARS_KEY, `{"${battle}":{"won":true,"spared":true}}`);
  await takeIn(readBackup(await writeBackup(from, 1))!, to);
  expect(JSON.parse(to.kept.get(DAILY_KEY)!)).toEqual({ '2026-12-24': 300, '2026-12-25': 600, '2026-12-26': 400 });
  expect(JSON.parse(to.kept.get(PROGRESS_KEY)!)[name]).toBe(2);
  expect(JSON.parse(to.kept.get(STARS_KEY)!)[battle]).toEqual({ won: true, fast: true, spared: true, task: false });
});

test('other files and damaged entries do no harm', async () => {
  for (const text of ['', '{', 'null', '[]', '{"kind":"other"}', '{"kind":"rts-backup","version":2}']) expect(readBackup(text), text).toBeNull();
  const { file } = await desktop();
  const bad = (change: (f: ReturnType<typeof JSON.parse>) => void) => { const f = JSON.parse(file); change(f); return readBackup(JSON.stringify(f))!; };
  for (const change of [
    (f) => { f.games[0].date = 9e15; }, (f) => { f.games[0].name = 7; }, (f) => { f.games[0].game.sim.owner = '<img src=x onerror=alert(1)>'; }, (f) => { f.games[0].game = null; },
    (f) => { f.games[1].game.script = { name: 'x', text: 5, memory: '' }; }, (f) => { f.maps[0].code = 'nonsense'; }, (f) => { f.scripts[0].text = 'x'.repeat(50_000); }, (f) => { f.maps.push(null); },
  ] as ((f: ReturnType<typeof JSON.parse>) => void)[]) expect(bad(change).damaged, String(change)).toBe(1);
  expect(bad((f) => { f.games = 5; f.maps = null; delete f.progress; }).scripts).toHaveLength(1);
  expect(bad((f) => { f.maps[0].rules = '<b>'; }).maps[0]).toEqual({ name: 'Fjord', code: one, script: 'Wellen' });
  expect(contentsOf(bad((f) => { f.maps[0].code = 'x'; }))).toContain('Ein Eintrag ist beschädigt und bleibt weg.');
});

test('it says when there is no room', async () => {
  const { file } = await desktop();
  const taken = await takeIn(readBackup(file)!, device(10));
  expect(taken).toMatchObject({ games: 0, maps: 0, failed: 4 });
  expect(resultOf(taken)).toBe('Für 4 war kein Platz mehr im Browser.');
  expect(fileName(new Date(2026, 11, 26, 23, 59))).toBe('halberdia-sicherung-2026-12-26.json');
});

test('templates travel along, and those that are here stay as they are', async () => {
  const setup = { sides: { own: 'scots', rival: 'england' }, season: 'winter', water: 'lakes', time: 'day', play: 'battle', weather: 'fair', wonder: false, from: 1, size: 'small' };
  const [from, to] = [device(), device()];
  from.kept.set('rts.templates', JSON.stringify([{ name: 'A', setup }, { name: 'B', setup }]));
  to.kept.set('rts.templates', JSON.stringify([{ name: 'A', setup: { ...setup, season: 'summer' } }]));
  await takeIn(readBackup(await writeBackup(from, 1))!, to);
  const all = JSON.parse(to.kept.get('rts.templates')!) as { name: string; setup: { season: string } }[];
  expect(all.map((t) => [t.name, t.setup.season])).toEqual([['A', 'summer'], ['B', 'winter']]);
});

test('stamps travel along as well, the same one only once', async () => {
  const parts = [{ type: 'wall', x: 0, z: 0, turns: 0 }];
  const other = [{ type: 'tower', x: 0, z: 0, turns: 0 }];
  const [from, to] = [device(), device()];
  from.kept.set('rts.stamps', JSON.stringify([{ name: 'A', parts }, { name: 'B', parts: other }]));
  to.kept.set('rts.stamps', JSON.stringify([{ name: 'B', parts }]));
  await takeIn(readBackup(await writeBackup(from, 1))!, to);
  const all = JSON.parse(to.kept.get('rts.stamps')!) as { name: string; parts: unknown }[];
  expect(all.map((s) => s.parts)).toEqual([parts, other]);
  expect(new Set(all.map((s) => s.name)).size).toBe(2);
});
