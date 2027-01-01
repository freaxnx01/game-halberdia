import { expect, test } from 'vitest';
import { CAMPAIGNS, nameOf } from './campaign';
import { BUILDINGS, TRAINING } from './sim/rules';
import { TASKS, taskNow, taskState } from './tasks';

test('every battle has a task that can be done there', () => {
  const places = CAMPAIGNS.flatMap((campaign) => campaign.missions.map((m, at) => ({ name: nameOf({ campaign, at }), m })));
  expect(Object.keys(TASKS)).toEqual(places.map((p) => p.name));
  for (const { name, m: { sides, help } } of places) {
    for (const what of TASKS[name]!.count) {
      const [deed, kind] = what.split(':') as [string, string?];
      if (!kind) expect(['sacrifice', 'special', 'poured', 'pact', 'torched', 'ring', 'railway', 'countered', 'undermined', 'passage'], name).toContain(deed);
      else if (deed === 'down' || deed === 'razed' || deed === 'built') expect(BUILDINGS[deed !== 'razed' ? sides.own : sides.rival], name).toHaveProperty(kind);
      else if (deed === 'beat') expect(TASKS[name]!.count.some((c) => TRAINING[sides.rival][c.split(':')[1]!]), name).toBe(true);
      else expect(TRAINING[sides.own][kind] ?? help?.[kind], name).toBeDefined();
      if (deed === 'torched') expect(sides.own, name).toBe('vikings');
    }
  }
});

test('some tasks want enough, others not too much', () => {
  const beat = { words: '', count: ['beat:cavalry', 'beat:cavalier'], many: 3 };
  expect(taskState(beat, { 'beat:cavalry': 1, 'beat:cavalier': 1, 'beat:archer': 9 })).toEqual({ have: 2, met: false });
  expect(taskNow(beat, { 'beat:cavalry': 1 })).toBe('1 von 3');
  expect(taskNow(beat, { 'beat:cavalry': 3 })).toBe('geschafft');
  const spare = { words: '', count: ['lost:wagon'], many: 0, atMost: true } as const;
  expect(taskNow({ ...spare, count: ['lost:wagon'] })).toBe('bisher ja');
  expect(taskNow({ ...spare, count: ['lost:wagon'], many: 1 }, { 'lost:wagon': 1 })).toBe('bisher 1');
  expect(taskNow({ ...spare, count: ['lost:wagon'] }, { 'lost:wagon': 1 })).toBe('verfehlt');
});
