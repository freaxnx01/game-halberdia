import { expect, test } from 'vitest';
import { itemsOf } from './creative';
import { COURSES, LESSONS, Lessons, readLessons, type Doings } from './lessons';

const start: Doings = { x: 0, z: 0, chosen: 0, wood: 0, food: 0, houses: 4, barracks: 0, citizens: 5, soldiers: 5, scouts: 0, progress: false, posted: 0, sheltered: 0, poured: 0, engines: 0, walls: 40, trees: 9, animals: 6, paving: 0, undone: 0, taken: 0, granted: 0 };

test('one lesson follows the other when it is done, up to the last one', () => {
  const lessons = new Lessons();
  const now = { ...start };
  expect(lessons.update(now)).toBe(false);
  const steps: Partial<Doings>[] = [{ x: 4 }, { chosen: 3 }, { wood: 2 }, { food: 2 }, { houses: 5 }, { citizens: 6 }, { barracks: 1 }, { soldiers: 8 }, { scouts: 1 }, { progress: true }];
  expect(steps).toHaveLength(LESSONS.length - 1);
  steps.forEach((step, i) => {
    lessons.update(now);
    expect(lessons.at).toBe(i);
    Object.assign(now, step);
    expect(lessons.update(now), LESSONS[i]!.name).toBe(true);
  });
  expect(lessons.isLast).toBe(true);
  expect(lessons.update(now)).toBe(false);
  lessons.next();
  expect(lessons.isOver).toBe(true);
  expect(lessons.update(now)).toBe(false);
});

test('a house that was there before does not count, and one can skip', () => {
  const lessons = new Lessons(4);
  expect(lessons.update({ ...start, houses: 9 })).toBe(false);
  expect(lessons.update({ ...start, houses: 9 })).toBe(false);
  expect(lessons.update({ ...start, houses: 10 })).toBe(true);
  lessons.next();
  expect(lessons.at).toBe(6);
});

test('they begin on the first visit, go on later, and stay away once they are done', () => {
  expect(readLessons(null)).toBe(0);
  expect(readLessons('3')).toBe(3);
  for (const over of ['done', '99', '-1', 'x']) expect(readLessons(over)).toBe(null);
});

test('holding a town and storming one have their own lessons', () => {
  const courses = {
    siege: [{ posted: 2 }, { food: 3 }, { soldiers: 8 }, { sheltered: 1 }, { poured: 1 }],
    storm: [{ engines: 1 }, { wood: 3 }, { soldiers: 10 }, { walls: 39 }],
  };
  for (const course of ['siege', 'storm'] as const) {
    const [lessons, now] = [new Lessons(0, course), { ...start }];
    expect(courses[course]).toHaveLength(COURSES[course].lessons.length - 1);
    for (const step of courses[course]) {
      expect(lessons.update(now)).toBe(false);
      Object.assign(now, step);
      expect(lessons.update(now), JSON.stringify(step)).toBe(true);
    }
    expect(lessons.isLast).toBe(true);
    expect(readLessons('5', 'storm')).toBe(null);
    expect(readLessons('5', 'siege')).toBe(5);
  }
});

test('the creative mode shows step by step how to build a place, and every step can be done', () => {
  const [lessons, now] = [new Lessons(0, 'creative'), { ...start }];
  const steps: Partial<Doings>[] = [{ x: 4 }, { houses: 5 }, { trees: 17 }, { animals: 9 }, { undone: 1 }, { taken: 1 }, { paving: 6 }, { granted: 1 }];
  const { lessons: all } = COURSES.creative;
  expect(steps).toHaveLength(all.length - 1);
  for (const step of steps) {
    expect(lessons.update(now)).toBe(false);
    Object.assign(now, step);
    expect(lessons.update(now), JSON.stringify(step)).toBe(true);
  }
  expect(lessons.isLast).toBe(true);
  // short enough for children, and what is to be clicked exists
  for (const { how, page, item } of all) {
    expect(how.replace(/<.*?>/g, '').length, how).toBeLessThan(170);
    if (page && item) expect(itemsOf(page, { buildings: ['house'], units: [], trees: ['oak_1'], water: false, winter: false })).toContain(item);
  }
});
