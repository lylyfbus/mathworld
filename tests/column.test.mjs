import test from 'node:test';
import assert from 'node:assert/strict';
import { columnSteps } from '../assets/core/column.js';
import { add, sub, mul, div } from '../assets/core/decimal.js';

test('addition pads and carries', () => {
  const r = columnSteps('+', '2.35', '1.8');
  assert.deepEqual(r.rows, ['2.35', '1.80']);
  assert.equal(r.result, '4.15');
  assert.equal(r.raw, '4.15');
  assert.ok(r.steps.some((s) => s.carry === '1'));
});

test('addition can grow a digit', () => {
  const r = columnSteps('+', '7.6', '5.4');
  assert.equal(r.result, '13');
  assert.equal(r.raw, '13.0');
});

test('subtraction pads and borrows across zeros', () => {
  const r = columnSteps('-', '5', '1.25');
  assert.deepEqual(r.rows, ['5.00', '1.25']);
  assert.equal(r.result, '3.75');
  assert.ok(r.steps.some((s) => s.borrow === true));
  assert.throws(() => columnSteps('-', '1', '2'), RangeError);
});

test('multiplication by one digit', () => {
  assert.equal(columnSteps('*', '0.7', '3').result, '2.1');
  assert.equal(columnSteps('*', '2.46', '4').result, '9.84');
  assert.equal(columnSteps('*', '0.02', '3').raw, '0.06');
  assert.throws(() => columnSteps('*', '2.4', '12'), RangeError);
});

test('division by one digit', () => {
  assert.equal(columnSteps('/', '1.2', '4').result, '0.3');
  const r = columnSteps('/', '7.5', '6');
  assert.equal(r.result, '1.25');
  assert.equal(r.rows[0], '7.50');
  assert.equal(columnSteps('/', '9', '4').result, '2.25');
  assert.throws(() => columnSteps('/', '1', '3'), RangeError);
});

test('results agree with exact arithmetic, and every step is bilingual', () => {
  const as = ['0.5', '1.2', '3.75', '4', '6.08', '9.9', '12.5', '20.04', '7.3', '0.96'];
  const bs = ['0.25', '1.2', '0.8', '3.99'];
  const ds = ['2', '3', '4', '5', '6', '8', '9'];
  const check = (op, a, b, want) => {
    const r = columnSteps(op, a, b);
    assert.equal(r.result, want, `${a} ${op} ${b}`);
    assert.ok(r.steps.length > 0);
    for (const s of r.steps) assert.ok(s.zh && s.en, `step text missing for ${a} ${op} ${b}`);
    // The digits the steps write, read back, must spell the displayed answer.
    const digits = r.raw.replace('.', '');
    const written = r.steps.filter((s) => s.write !== undefined && s.write !== '');
    if (op === '/') {
      assert.equal(written.map((s) => s.write).join(''), digits, `${a} ÷ ${b} digits`);
    } else {
      const byCol = [];
      for (const s of written) byCol[s.col] = s.write;
      const spelled = byCol.reverse().join('').replace(/^0+(?=\d)/, '');
      assert.equal(spelled, digits.replace(/^0+(?=\d)/, ''), `${a} ${op} ${b} digits`);
    }
  };
  for (const a of as) {
    for (const b of bs) {
      check('+', a, b, add(a, b));
      if (Number(a) >= Number(b)) check('-', a, b, sub(a, b));
    }
    for (const d of ds) {
      check('*', a, d, mul(a, d));
      let want;
      try { want = div(a, d); } catch { continue; }
      if (want.replace(/^\d+\.?/, '').length - a.replace(/^\d+\.?/, '').length > 4) continue;
      check('/', a, d, want);
    }
  }
});
