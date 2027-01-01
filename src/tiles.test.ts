import { describe, expect, test } from 'vitest';
import { placeHint, tilesOf } from './tiles';

describe('pictures of the selection', () => {
  const part = (health: number) => ({ health, full: 100 });
  test('one picture per kind, the hero first, citizens and boats last', () => {
    const units = [['citizen', 100], ['archer', 50], ['hero', 80], ['archer', 100], ['infantry', 10]] as const;
    const tiles = tilesOf(units.map(([kind, health], id) => ({ id, civ: 'vikings', kind, ...part(health) })));
    expect(tiles.map((t) => [t.kind, t.count])).toEqual([['hero', 1], ['archer', 2], ['infantry', 1], ['citizen', 1]]);
  });
  test('the bar shows what all of a kind have left together, and never nothing', () => {
    const tiles = tilesOf([{ id: 1, civ: 'saxons', kind: 'archer', ...part(50) }, { id: 2, civ: 'saxons', kind: 'archer', ...part(100) }, { id: 3, civ: 'saxons', kind: 'pikeman', ...part(1) }]);
    expect(tiles.map((t) => t.percent)).toEqual([75, 5]);
  });
  test('the same kind of two sides stays apart', () => {
    expect(tilesOf(['vikings', 'saxons'].map((civ, id) => ({ id, civ, kind: 'archer', ...part(100) })))).toHaveLength(2);
  });
});

describe('place of the hint', () => {
  const screen = { width: 1000, height: 600 };
  test('in the middle above the button', () => {
    expect(placeHint({ left: 400, top: 500, width: 80, height: 86 }, { width: 200, height: 100 }, screen)).toEqual({ left: 340, top: 392 });
  });
  test('stays on the screen', () => {
    expect(placeHint({ left: 5, top: 500, width: 80, height: 86 }, { width: 200, height: 100 }, screen).left).toBe(8);
    expect(placeHint({ left: 950, top: 500, width: 48, height: 86 }, { width: 200, height: 100 }, screen).left).toBe(792);
  });
  test('below, when there is no room above', () => {
    expect(placeHint({ left: 400, top: 20, width: 80, height: 30 }, { width: 200, height: 100 }, screen).top).toBe(58);
  });
});
