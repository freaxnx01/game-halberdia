import { describe, expect, test } from 'vitest';
import { clipFrame, lodForZoom, sampleTimes } from './animation';
import { edgeScroll, groundPan, leftThrough, pushedPan, snapYaw } from './cameraMath';
import { formation, lineHeading, lineUp, turnTowards, wagonRing } from './movement';
import { normaliseRect, pick, inRect, sameKind } from './selection';

describe('movement', () => {
  test('a unit turns towards its walking direction the short way round, at a limited rate', () => {
    const start = Math.PI * 0.9;
    const turned = turnTowards(start, -1, -100, 0.01); // wanted heading is just past -PI
    expect(turned).toBeCloseTo(start + 0.09);
    expect(Math.cos(turnTowards(start, -1, -100, 10))).toBeCloseTo(-1, 3);
  });

  test('formation slots are distinct and centred on the target', () => {
    const slots = formation({ x: 5, z: -2 }, 7, 0.5, 0.3);
    expect(new Set(slots.map((s) => `${s.x.toFixed(3)},${s.z.toFixed(3)}`)).size).toBe(7);
    for (const s of slots) expect(Math.hypot(s.x - 5, s.z + 2)).toBeLessThan(1.5);
  });

  test('a single unit goes exactly to the clicked point', () => {
    expect(formation({ x: 5, z: -2 }, 1, 0.5, 1)).toEqual([{ x: 5, z: -2 }]);
  });
});

describe('selection', () => {
  test('a rectangle dragged up and left is normalised', () => {
    expect(normaliseRect(10, 20, 4, 5)).toEqual({ left: 4, top: 5, right: 10, bottom: 20 });
  });

  test('only points inside the rectangle are selected', () => {
    const rect = normaliseRect(0, 0, 10, 10);
    expect(inRect(rect, 5, 5)).toBe(true);
    expect(inRect(rect, 11, 5)).toBe(false);
  });

  test('a click picks the nearest unit in reach, or none', () => {
    const points = [{ x: 0, y: 0 }, { x: 30, y: 0 }];
    expect(pick(points, 22, 0, 15)).toBe(1);
    expect(pick(points, 100, 100, 15)).toBe(-1);
  });
});

describe('camera', () => {
  test('panning follows the screen axes at every rotation', () => {
    // camera looking along -z: right is +x, up is -z
    expect(groundPan(0, 1, 0).x).toBeCloseTo(1);
    // a finger that goes right and down shows what is left and above
    expect(pushedPan(0, 10, 0, 0.1, 0.5).x).toBeCloseTo(-1);
    expect(pushedPan(0, 0, 10, 0.1, 0.5).z).toBeCloseTo(-2);
    expect(groundPan(0, 0, 1).z).toBeCloseTo(-1);
    // a quarter turn later the screen axes have turned with it
    expect(groundPan(Math.PI / 2, 1, 0).z).toBeCloseTo(-1);
  });

  test('rotation snaps to 45 degree steps', () => {
    expect(snapYaw(0.8)).toBeCloseTo(Math.PI / 4);
  });
});

describe('animation', () => {
  const clip = { start: 10, end: 13, frameMs: 100 };

  test('a looping clip blends its last frame into its first', () => {
    expect(clipFrame(clip, 350, true)).toEqual({ a: 13, b: 10, mix: 0.5, done: false });
  });

  test('a one-shot clip holds its last frame', () => {
    expect(clipFrame(clip, 9999, false)).toEqual({ a: 13, b: 13, mix: 0, done: true });
  });

  test('a clip without duration stands still', () => {
    expect(clipFrame({ start: 5, end: 5, frameMs: 0 }, 123, true)).toEqual({ a: 5, b: 5, mix: 0, done: false });
  });

  test('a loop is sampled without its duplicate last pose, a one-shot with it', () => {
    expect(sampleTimes(1, 250, true)).toEqual([0, 0.25, 0.5, 0.75]);
    expect(sampleTimes(1, 250, false)).toEqual([0, 0.25, 0.5, 0.75, 1]);
  });

  test('zooming out picks a coarser model', () => {
    expect(lodForZoom(3, 4)).toBe(0);
    expect(lodForZoom(40, 4)).toBe(3);
  });
});

describe('map scrolling at the border', () => {
  const at = (x: number, y: number) => edgeScroll(x, y, 1000, 800);
  test('all four sides, and two at once in a corner', () => {
    expect(at(500, 400)).toEqual({ right: 0, up: 0 });
    expect(at(2, 400)).toEqual({ right: -1, up: 0 });
    expect(at(998, 400)).toEqual({ right: 1, up: 0 });
    expect(at(2, 2)).toEqual({ right: -1, up: 1 });
    expect(at(500, 798)).toEqual({ right: 0, up: -1 });
  });
  test('generous at every border, but not in the middle', () => {
    for (const [x, y] of [[25, 400], [975, 400], [500, 25], [500, 775]] as const) expect(Object.values(at(x, y)).some(Boolean)).toBe(true);
    expect(at(60, 60)).toEqual({ right: 0, up: 0 });
  });
  test('it knows through which side the pointer has slipped out', () => {
    const out = (x: number, y: number) => leftThrough(x, y, 1000, 800);
    expect(out(-3, 400)).toEqual({ right: -1, up: 0 });
    expect(out(60, 400)).toEqual({ right: -1, up: 0 }); // too fast for a last step at the border
    expect(out(1002, 300)).toEqual({ right: 1, up: 0 });
    expect(out(500, -1)).toEqual({ right: 0, up: 1 });
    expect(out(500, 801)).toEqual({ right: 0, up: -1 });
  });
});

test('a double click takes everything of the same kind and side that is on the screen', () => {
  const units = [['england', 'archer'], ['england', 'archer'], ['france', 'archer'], ['england', 'infantry'], ['england', 'archer']]
    .map(([civ, kind]) => ({ civ: civ!, kind: kind! }));
  const points = [[10, 10], [90, 50], [20, 20], [30, 30], [120, 50]].map(([x, y]) => ({ x: x!, y: y! }));
  expect(sameKind(units, points, units[0]!, { left: 0, top: 0, right: 100, bottom: 100 })).toEqual([true, true, false, false, false]);
});

describe('line of soldiers', () => {
  const man = (x: number, z: number, rank = 0) => ({ x, z, rank });

  test('stands between both ends and looks forward, the left wing on the left', () => {
    // looking along +z the left hand is on +x
    expect(lineHeading({ x: 2, z: 0 }, { x: -2, z: 0 })).toBeCloseTo(0);
    const slots = lineUp({ x: 2, z: 0 }, { x: -2, z: 0 }, [man(-3, -5), man(0, -5), man(3, -5)], 0.5);
    expect(slots.map((s) => s.z)).toEqual([0, 0, 0].map(() => expect.closeTo(0)));
    expect(slots[0]!.x).toBeLessThan(slots[1]!.x);
    expect(slots[1]!.x).toBeLessThan(slots[2]!.x);
  });

  test('archers stand behind the others when the line is too short for all', () => {
    const troop = [man(0, -5, 1), man(1, -5, 1), man(0, -6), man(1, -6)];
    const slots = lineUp({ x: 0.25, z: 0 }, { x: -0.25, z: 0 }, troop, 0.5);
    expect(slots[2]!.z).toBeCloseTo(0);
    expect(slots[3]!.z).toBeCloseTo(0);
    expect(slots[0]!.z).toBeCloseTo(-0.5);
    expect(slots[1]!.z).toBeCloseTo(-0.5);
  });

  test('nobody shares his place', () => {
    const troop = Array.from({ length: 23 }, (_, i) => man(i % 5, -i, i % 3));
    const slots = lineUp({ x: 1, z: 3 }, { x: 4, z: 1 }, troop, 0.5);
    for (const [i, a] of slots.entries()) for (const b of slots.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.45);
  });
});

test('wagons form a ring with their left sides out, and the others stand inside', () => {
  const wagons = Array.from({ length: 6 }, (_, i) => ({ x: i - 9, z: (i % 2) - 4 }));
  const ring = wagonRing({ x: 3, z: 2 }, wagons, 8, 0);
  const away = (p: { x: number; z: number }) => Math.hypot(p.x - 3, p.z - 2);
  for (const w of ring.wagons) {
    expect(away(w)).toBeCloseTo(away(ring.wagons[0]!));
    // left of somebody who looks along +z is +x
    expect([Math.cos(w.heading) * away(w), -Math.sin(w.heading) * away(w)].map((n) => +n.toFixed(6))).toEqual([w.x - 3, w.z - 2].map((n) => +n.toFixed(6)));
  }
  const gaps = ring.wagons.flatMap((a, i) => ring.wagons.slice(i + 1).map((b) => Math.hypot(a.x - b.x, a.z - b.z)));
  expect(Math.min(...gaps)).toBeGreaterThan(1.4);
  expect(ring.others).toHaveLength(8);
  for (const p of ring.others.slice(0, 5)) expect(away(p)).toBeLessThan(away(ring.wagons[0]!) - 0.6);
});
