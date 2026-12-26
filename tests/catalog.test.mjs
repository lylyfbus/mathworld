import test from 'node:test';
import assert from 'node:assert/strict';
import { COURSES, FOLD_ABOVE, courseOfLesson, courseView, lessonsOf, pickCourse } from '../assets/core/catalog.js';

const make = (...sizes) => {
  let k = 0;
  return { id: 'x', units: sizes.map((s) => ({ lessons: Array.from({ length: s }, () => ({ id: 'l' + ++k })) })) };
};
const reader = (map) => (id) => ({ solved: [], total: 0, done: false, at: 0, ...map[id] });

test('lesson ids are unique', () => {
  const ids = COURSES.flatMap(lessonsOf).map((l) => l.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('a new learner starts at the first lesson', () => {
  const v = courseView(make(2, 2), reader({}));
  assert.equal(v.next.id, 'l1');
  assert.equal(v.cleared, 0);
  assert.deepEqual(v.units.flatMap((u) => u.lessons.map((l) => l.n)), [1, 2, 3, 4]);
});

test('carries on with the lesson worked on most recently', () => {
  const v = courseView(make(4), reader({ l1: { done: true, solved: [0] }, l2: { solved: [0], at: 5 }, l4: { solved: [0], at: 9 } }));
  assert.equal(v.next.id, 'l4');
  assert.deepEqual(v.units[0].lessons.map((l) => l.state), ['done', 'doing', 'todo', 'doing']);
});

test('a skipped lesson comes next, and nothing is next when all are cleared', () => {
  assert.equal(courseView(make(3), reader({ l1: { done: true }, l3: { done: true } })).next.id, 'l2');
  const v = courseView(make(2), reader({ l1: { done: true }, l2: { done: true } }));
  assert.equal(v.next, null);
  assert.equal(v.cleared, v.total);
});

test('finished units fold only in long courses', () => {
  const done = { l1: { done: true }, l2: { done: true } };
  assert.deepEqual(courseView(make(2, 2), reader(done)).units.map((u) => u.folded), [false, false]);
  assert.deepEqual(courseView(make(2, FOLD_ABOVE), reader(done)).units.map((u) => u.folded), [true, false]);
});

test('opens the saved course, else one with progress, else the first', () => {
  assert.equal(pickCourse('g4', reader({})).id, 'g4');
  assert.equal(pickCourse(null, reader({ 'g4-decimals': { solved: [0] } })).id, 'g4');
  assert.equal(pickCourse('gone', reader({})).id, 'g1');
  assert.equal(courseOfLesson('g4-decimals').id, 'g4');
});
