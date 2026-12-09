import test from 'node:test';
import assert from 'node:assert/strict';
import { isCorrect, parseAnswer } from '../assets/core/check.js';

test('accepts equivalent forms', () => {
  assert.equal(isCorrect('0.50', '0.5'), true);
  assert.equal(isCorrect(' .5 ', '0.5'), true);
  assert.equal(isCorrect('７', '7'), true);
  assert.equal(isCorrect('０．５', '0.5'), true);
  assert.equal(isCorrect('07', '7'), true);
});

test('wrong numbers are false', () => {
  assert.equal(isCorrect('8', '7'), false);
  assert.equal(isCorrect('0.05', '0.5'), false);
});

test('non-numbers are null (try not counted)', () => {
  assert.equal(isCorrect('', '7'), null);
  assert.equal(isCorrect('   ', '7'), null);
  assert.equal(isCorrect('abc', '7'), null);
  assert.equal(isCorrect('1.2.3', '7'), null);
  assert.equal(parseAnswer('.'), null);
});

test('fractions compare as written', () => {
  assert.equal(isCorrect('37/100', '37/100'), true);
  assert.equal(isCorrect(' 37 / 100 ', '37/100'), true);
  assert.equal(isCorrect('3/10', '37/100'), false);
  assert.equal(isCorrect('0.37', '37/100'), false);
  assert.equal(isCorrect('x/y', '37/100'), null);
});
