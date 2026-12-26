import test from 'node:test';
import assert from 'node:assert/strict';
import { clean, merge, same } from '../assets/core/merge.js';

const s = (solved, o = {}) => ({ solved, total: 10, done: false, at: 1, reset: 0, ...o });

test('answers from both devices are kept, and the later copy decides "done"', () => {
  const m = merge(s([0, 1], { at: 5, done: true }), s([1, 2], { at: 9 }));
  assert.deepEqual(m, s([0, 1, 2], { at: 9 }));
});

test('merging in either order gives the same result', () => {
  const a = s([3], { at: 2, done: true });
  const b = s([1], { at: 7 });
  assert.ok(same(merge(a, b), merge(b, a)));
});

test('starting over beats older answers', () => {
  assert.deepEqual(merge(s([0, 1, 2], { at: 99 }), s([], { reset: 1 })).solved, []);
});

test('bad data becomes safe data', () => {
  assert.deepEqual(clean(null).solved, []);
  assert.deepEqual(clean({ solved: [2, 2, -1, 'x', 900, 0], total: 'a', done: 1, at: -4 }), { solved: [0, 2], total: 0, done: false, at: 0, reset: 0 });
});

test('old progress without a time survives being merged into an empty account', () => {
  const old = { solved: [0, 1], total: 12, done: true };
  for (const m of [merge(undefined, old), merge(old, undefined)]) assert.deepEqual(m, { ...old, at: 0, reset: 0 });
});
