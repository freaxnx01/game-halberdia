import type { Tally } from './sim/chronicle';
import { t } from './i18n';

/** Something of its own to do in a battle of a campaign, for a star more. */
export interface Task {
  words: string;
  /** These deeds of the own side together, see `Tally.deeds`. */
  count: string[];
  many: number;
  /** No more than `many`, instead of at least. */
  atMost?: true;
}

export function taskState({ count, many, atMost }: Task, deeds: Tally['deeds'] = {}): { have: number; met: boolean } {
  const have = count.reduce((n, what) => n + (deeds[what] ?? 0), 0);
  return { have, met: atMost ? have <= many : have >= many };
}

/** How far it is, in brackets. */
export function taskNow(task: Task, deeds?: Tally['deeds']): string {
  const { have, met } = taskState(task, deeds);
  if (task.atMost) return met ? (task.many ? t`bisher ${have}` : t('bisher ja')) : t('verfehlt');
  return met ? t('geschafft') : t`${have} von ${task.many}`;
}

const KNIGHTS = ['beat:cavalry', 'beat:footknight', 'beat:cavalier'];
const ENGINES = ['beat:ram', 'beat:catapult', 'beat:trebuchet', 'beat:siege_tower', 'beat:cannon', 'beat:mortar'];
const HOME = ['house', 'settlement', 'town_center', 'barracks', 'stable', 'temple', 'tower', 'towngate', 'siege_workshop', 'dock', 'mill', 'market', 'lighthouse', 'school', 'fort', 'factory', 'station', 'airfield', 'brewery', 'smithy', 'keep'].map((type) => `down:${type}`);

/** By the name of the battle, see `nameOf`. The computer playing against itself would manage nearly all of them. */
export const TASKS: Record<string, Task> = {
  'swiss.0': { words: t('Besiege fünf Ritter'), count: KNIGHTS, many: 5 },
  'swiss.1': { words: t('Winkelried öffnet eine Gasse'), count: ['sacrifice'], many: 1 },
  'swiss.2': { words: t('Verliere kein Gebäude'), count: HOME, many: 0, atMost: true },
  'swiss.3': { words: t('Schliesse mit einem Gegner Waffenruhe oder ein Bündnis'), count: ['pact'], many: 1 },
  'swiss.4': { words: t('Zerstöre zwölf Belagerungsgeräte'), count: ENGINES, many: 12 },
  'swiss.5': { words: t('Kein Schweizergardist darf fallen'), count: ['lost:guard'], many: 0, atMost: true },
  'bund.0': { words: t('Mère Royaume giesst zweimal ihre Suppe aus'), count: ['special'], many: 2 },
  'bund.1': { words: t('Besiege acht Soldaten der französischen Linie'), count: ['beat:line'], many: 8 },
  'bund.2': { words: t('Verliere höchstens zwei Gebäude'), count: HOME, many: 2, atMost: true },
  'bund.3': { words: t('General Dufour darf nicht fallen'), count: ['lost:marshal'], many: 0, atMost: true },
  'bund.4': { words: t('Bilde zwei Krankenwagen aus'), count: ['trained:ambulance'], many: 2 },
  'bund.5': { words: t('Bilde drei Maschinengewehre aus'), count: ['trained:maxim'], many: 3 },
  'bund.6': { words: t('Schliesse mit einem Gegner Waffenruhe oder ein Bündnis'), count: ['pact'], many: 1 },
  'vikings.0': { words: t('Stecke drei Gebäude in Brand'), count: ['torched'], many: 3 },
  'vikings.1': { words: t('Besiege sechs Reiter der Pikten'), count: ['beat:cavalry'], many: 6 },
  'vikings.2': { words: t('Besiege den Anführer der Stadt'), count: ['beat:hero'], many: 1 },
  'vikings.3': { words: t('Giesse dreimal heisses Pech aus'), count: ['poured'], many: 3 },
  'vikings.4': { words: t('Besiege Alfred'), count: ['beat:hero'], many: 1 },
  'vikings.5': { words: t('Besiege acht Leibwächter des Hochkönigs'), count: ['beat:guard'], many: 8 },
  'scots.0': { words: t('Besiege fünf englische Ritter'), count: KNIGHTS, many: 5 },
  'scots.1': { words: t('Besiege zehn englische Reiter'), count: KNIGHTS, many: 10 },
  'scots.2': { words: t('Zerstöre zwei Trebuchets, eines davon ist der Warwolf'), count: ['beat:trebuchet'], many: 2 },
  'scots.3': { words: t('Robert the Bruce darf nicht fallen'), count: ['lost:hero'], many: 0, atMost: true },
  'jeanne.0': { words: t('Jeanne hebt dreimal ihr Banner'), count: ['special'], many: 3 },
  'jeanne.1': { words: t('Besiege vier Bogenschützen'), count: ['beat:archer'], many: 4 },
  'jeanne.2': { words: t('Verliere höchstens zwei Gebäude'), count: HOME, many: 2, atMost: true },
  'jeanne.3': { words: t('Verliere keine Kanone'), count: ['lost:cannon'], many: 0, atMost: true },
  'castles.0': { words: t('Baue eine Burg'), count: ['built:keep'], many: 1 },
  'castles.1': { words: t('Bring einen Tunnel der Mineure zum Einsturz'), count: ['countered'], many: 1 },
  'castles.2': { words: t('Bilde zwei Trebuchets aus'), count: ['trained:trebuchet'], many: 2 },
  'castles.3': { words: t('Schicke eine Besatzung durch einen Geheimgang'), count: ['passage'], many: 1 },
  'castles.4': { words: t('Bring mit einem Tunnel etwas zum Einsturz'), count: ['undermined'], many: 1 },
  'castles.5': { words: t('Reisse sechs Stücke der Stadtmauer nieder'), count: ['razed:wall', 'razed:gate'], many: 6 },
  'hussites.0': { words: t('Verliere keinen Wagen'), count: ['lost:wagon'], many: 0, atMost: true },
  'hussites.1': { words: t('Verliere kein Gebäude'), count: HOME, many: 0, atMost: true },
  'hussites.2': { words: t('Verliere höchstens einen Wagen'), count: ['lost:wagon'], many: 1, atMost: true },
  'hussites.3': { words: t('Besiege zwölf Ritter'), count: KNIGHTS, many: 12 },
  'hussites.4': { words: t('Kette vier Wagen zu einem Ring zusammen'), count: ['ring'], many: 1 },
  'ottomans.0': { words: t('Bilde fünf Janitscharen aus'), count: ['trained:guard'], many: 5 },
  'ottomans.1': { words: t('Besiege zwölf Reiter'), count: [...KNIGHTS, 'beat:horsearcher'], many: 12 },
  'ottomans.2': { words: t('Reisse fünf Stücke der Stadtmauer nieder'), count: ['razed:wall', 'razed:gate'], many: 5 },
  'ottomans.3': { words: t('Verliere kein Gebäude'), count: HOME, many: 0, atMost: true },
  'napoleon.0': { words: t('Besiege acht Soldaten der österreichischen Linie'), count: ['beat:line'], many: 8 },
  'napoleon.1': { words: t('Besiege acht Reiter der Mamluken'), count: [...KNIGHTS, 'beat:horsearcher'], many: 8 },
  'napoleon.2': { words: t('Besiege fünf ungarische Husaren'), count: ['beat:hussar'], many: 5 },
  'napoleon.3': { words: t('Versenke zwei englische Kriegsschiffe'), count: ['beat:liner', 'beat:warship', 'beat:carrack'], many: 2 },
  'napoleon.4': { words: t('Kein Gardegrenadier darf fallen'), count: ['lost:guard'], many: 0, atMost: true },
  'napoleon.5': { words: t('Bilde fünf Feldgeschütze aus'), count: ['trained:fieldgun'], many: 5 },
  'napoleon.6': { words: t('Besiege zwölf Rotröcke'), count: ['beat:line'], many: 12 },
  'steam.0': { words: t('Lass fünfmal einen Zug ankommen'), count: ['railway'], many: 5 },
  'steam.1': { words: t('Der Ballon darf nicht fallen'), count: ['lost:balloon'], many: 0, atMost: true },
  'steam.2': { words: t('Besiege zwölf englische Füsiliere'), count: ['beat:fusilier'], many: 12 },
  'steam.3': { words: t('Bilde drei Eindecker aus'), count: ['trained:monoplane'], many: 3 },
  'channel.0': { words: t('Verliere höchstens zwei Gebäude'), count: HOME, many: 2, atMost: true },
  'channel.1': { words: t('Bring mit einem Tunnel etwas zum Einsturz'), count: ['undermined'], many: 1 },
  'channel.2': { words: t('Bilde zwei Panzerkreuzer aus'), count: ['trained:cruiser'], many: 2 },
  'channel.3': { words: t('Bilde zwei Unterseeboote aus'), count: ['trained:submarine'], many: 2 },
  'channel.4': { words: t('Bilde drei Flugabwehrkanonen aus'), count: ['trained:skygun'], many: 3 },
  'channel.5': { words: t('Das Luftschiff darf nicht fallen'), count: ['lost:airship'], many: 0, atMost: true },
  'sweden.0': { words: t('Höchstens ein Geschütz verlieren'), count: ['lost:cannon'], many: 1, atMost: true },
  'sweden.1': { words: t('Baue die Vasa'), count: ['trained:vasa'], many: 1 },
  'sweden.2': { words: t('Lass zwei Salven schiessen'), count: ['special'], many: 2 },
  'sweden.3': { words: t('Besiege acht Soldaten mit Gewehr'), count: ['beat:gunner', 'beat:guard'], many: 8 },
  'sweden.4': { words: t('Gustav Adolf darf nicht fallen'), count: ['lost:hero'], many: 0, atMost: true },
  'sweden.5': { words: t('Besiege fünf Reiter'), count: [...KNIGHTS, 'beat:horsearcher'], many: 5 },
  'sweden.6': { words: t('Rufe zweimal „Gå på!“'), count: ['special'], many: 2 },
};
