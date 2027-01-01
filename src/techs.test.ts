import { expect, test } from 'vitest';
import { ALL_CIVS, RESEARCH } from './sim/rules';
import { Sim } from './sim/sim';
import { earlier, firstNeeded, without, withNeeds } from './agenda';
import { ALL_TECHS, BRANCHES, COLUMNS, TECHS } from './techs';

test('the tree shows every progress once, each one to the right of what it needs', () => {
  const shown = ALL_TECHS;
  expect([...shown].sort()).toEqual(Object.keys(RESEARCH).sort());
  const column = (kind: string) => BRANCHES.find(({ row }) => row.includes(kind))!.row.indexOf(kind);
  for (const kind of shown) {
    const { after, from } = RESEARCH[kind]!;
    if (after) expect(column(after), kind).toBeLessThan(column(kind));
    expect(COLUMNS[column(kind)], kind).toBeGreaterThanOrEqual(from ?? 1);
  }
  for (const kind of shown) expect([TECHS[kind]!.name.length > 3, TECHS[kind]!.hint.length > 10, TECHS[kind]!.icon.includes('<')]).toEqual([true, true, true]);
});

test('every side finds something in the tree', () => {
  const sim = new Sim({ halfSize: 240000, circles: [], deposits: [], boxes: [] });
  for (const civ of ALL_CIVS) expect(Object.keys(RESEARCH).filter((k) => sim.progress(civ, k) === 'open').length).toBeGreaterThan(5);
});

test('whatever is still locked says what comes first, for every side and at the beginning', () => {
  const sim = new Sim({ halfSize: 240000, circles: [], deposits: [], boxes: [] });
  for (const civ of ALL_CIVS) for (const kind of Object.keys(RESEARCH)) {
    if (sim.progress(civ, kind) === 'locked') expect(TECHS[firstNeeded(kind, (k) => sim.progress(civ, k) === 'done') ?? '']?.name, `${civ} ${kind}`).toBeTruthy();
  }
  expect(firstNeeded('telegraph', (k) => k === 'gunpowder' || k === 'revolution')).toBe('industry');
  expect(firstNeeded('percussion', (k) => k === 'powder')).not.toBe('powder');
});

test('whoever wants a later one gets what comes before it, too', () => {
  const done = new Set(['blades']);
  const with_ = (list: string[], kind: string) => withNeeds(list, kind, (k) => done.has(k));
  expect(with_([], 'steel')).toEqual(['steel']);
  expect(with_(['padding'], 'percussion')).toEqual(['padding', 'gunpowder', 'powder', 'revolution', 'percussion']);
  expect(without(['gunpowder', 'padding', 'powder', 'percussion'], 'gunpowder')).toEqual(['padding']);
  expect(earlier(['blades', 'masonry', 'padding'], 'padding')).toEqual(['blades', 'padding', 'masonry']);
  expect(earlier(['masonry', 'axes', 'carts'], 'carts')).toEqual(['axes', 'carts', 'masonry']);
  expect(earlier(['axes', 'carts'], 'carts')).toEqual(['axes', 'carts']);
});
