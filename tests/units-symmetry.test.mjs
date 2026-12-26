import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { unitSteps } from '../assets/core/units.js';
import { SHAPES, isAxis } from '../assets/core/symmetry.js';

const end = (...a) => unitSteps(...a).at(-1);

test('multiplying trades full boxes, also more than one', () => {
  assert.deepEqual(unitSteps('*', 2, 35, 3, 100).map((s) => s.kind), ['start', 'times', 'trade-up']);
  assert.deepEqual([end('*', 2, 35, 3, 100).big, end('*', 2, 35, 3, 100).small], [7, 5]);
  assert.deepEqual([end('*', 1, 50, 4, 60).big, end('*', 1, 50, 4, 60).small], [7, 20]);
  assert.equal(end('*', 2, 10, 3, 100).kind, 'times');
});

test('dividing trades what is left over', () => {
  assert.deepEqual(end('/', 5, 20, 4, 60).share, { big: 1, small: 20 });
  assert.deepEqual(unitSteps('/', 6, 30, 3, 60).map((s) => s.kind), ['start', 'share-big', 'share-small']);
  assert.throws(() => unitSteps('/', 1, 1, 2, 60));
});

test('every unit box in the lessons works out to the same total', () => {
  const per = { 'm-cm': 100, 'h-min': 60, 'ft-in': 12, 'kg-g': 1000, 'lb-oz': 16 };
  let n = 0;
  for (const f of readdirSync(new URL('../lessons/', import.meta.url))) {
    for (const tag of readFileSync(new URL(`../lessons/${f}`, import.meta.url), 'utf8').match(/<mq-unit-box[^>]*op=[^>]*>/g) ?? []) {
      const a = (k) => (new RegExp(` ${k}="([^"]*)"`).exec(tag) ?? [])[1];
      const p = per[a('unit')];
      const [big, small, by] = ['big', 'small', 'by'].map((k) => Number(a(k)));
      const last = end(a('op'), big, small, by, p);
      const total = big * p + small;
      if (a('op') === '*') assert.equal(last.big * p + last.small, total * by, tag);
      else assert.equal((last.share.big * p + last.share.small) * by, total, tag);
      n += 1;
    }
  }
  assert.ok(n >= 4);
});

test('the shapes have the right lines of symmetry', () => {
  const count = (shape) => Array.from({ length: 360 }, (_, i) => i / 2).filter((a) => isAxis(SHAPES[shape], a)).length;
  const want = { butterfly: 1, heart: 1, parallelogram: 0, rectangle: 2, square: 4, triangle: 3, pentagon: 5, hexagon: 6 };
  for (const [shape, n] of Object.entries(want)) assert.equal(count(shape), n, shape);
  assert.equal(isAxis(SHAPES.rectangle, (Math.atan2(60, 90) * 180) / Math.PI), false);
});
