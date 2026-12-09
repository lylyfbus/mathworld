import test from 'node:test';
import assert from 'node:assert/strict';
import { add, sub, mul, div, cmp, round, norm, fixed, evalExpr } from '../assets/core/decimal.js';

test('add / sub are exact', () => {
  assert.equal(add('0.1', '0.2'), '0.3');
  assert.equal(sub('5', '1.25'), '3.75');
  assert.equal(sub('0.3', '0.3'), '0');
});

test('mul / div are exact', () => {
  assert.equal(mul('0.7', '3'), '2.1');
  assert.equal(mul('0.3', '0.4'), '0.12');
  assert.equal(div('1.2', '4'), '0.3');
  assert.equal(div('7', '4'), '1.75');
  assert.throws(() => div('1', '3'), RangeError);
  assert.throws(() => div('1', '0'), RangeError);
});

test('cmp', () => {
  assert.equal(cmp('0.5', '0.50'), 0);
  assert.equal(cmp('0.37', '0.4'), -1);
  assert.equal(cmp('2', '1.99'), 1);
});

test('round half up, norm, fixed', () => {
  assert.equal(round('2.45', 1), '2.5');
  assert.equal(round('3.5', 0), '4');
  assert.equal(round('3.49', 0), '3');
  assert.equal(norm('00.50'), '0.5');
  assert.equal(norm('.5'), '0.5');
  assert.equal(norm('-0'), '0');
  assert.equal(fixed('1.8', 2), '1.80');
  assert.equal(fixed('5', 2), '5.00');
});

test('evalExpr', () => {
  assert.equal(evalExpr('3+4'), '7');
  assert.equal(evalExpr('2.4 × 3 − 0.2'), '7');
  assert.equal(evalExpr('(1.5+0.5)÷4'), '0.5');
  assert.equal(evalExpr('10 - 2 * 3'), '4');
});
