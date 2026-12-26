import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { tenSteps } from '../assets/core/ten.js';
import { SOLIDS, cubeCount, edgesOf, facing, foldNet, netWorks, oppositeOf, parseHeights, parseNet, turn } from '../assets/core/solid.js';

test('through ten: every sum and difference that crosses ten comes out right', () => {
  const left = (s) => s.cells.filter((c) => c && c !== 'x').length;
  for (let a = 1; a <= 9; a++) for (let b = 10 - a; b <= 9; b++) {
    const steps = tenSteps('+', a, b);
    for (const s of steps) assert.equal(left(s), a + b);
    assert.equal(steps.at(-1).total, a + b);
    assert.ok(steps[2].cells.slice(0, 10).every(Boolean), 'the first box is full');
  }
  for (let a = 11; a <= 18; a++) for (let b = a - 9; b <= 9; b++) {
    const s = tenSteps('-', a, b).at(-1);
    assert.equal(s.total, a - b);
    assert.equal(left(s), a - b);
  }
  assert.throws(() => tenSteps('+', 3, 4));
});

test('solids have the right numbers of faces, edges and vertices', () => {
  const want = { cuboid: [6, 12, 8], cube: [6, 12, 8], triprism: [5, 9, 6], pyramid: [5, 8, 5], hexprism: [8, 18, 12] };
  for (const [k, n] of Object.entries(want)) {
    const s = SOLIDS[k];
    assert.deepEqual([s.faces.length, edgesOf(s).length, s.points.length], n, k);
    assert.ok(edgesOf(s).every((e) => e.faces.length === 2), k);
  }
});

test('a cuboid seen from above and the side shows three faces', () => {
  const p = SOLIDS.cuboid.points.map((q) => turn(q, 0.5, -0.42));
  const seen = SOLIDS.cuboid.faces.map((f) => facing(f.map((i) => p[i])) > 0.001);
  assert.equal(seen.filter(Boolean).length, 3);
  assert.equal(seen[0], true, 'the top is visible');
});

test('exactly 11 different nets fold into a cube', () => {
  const key = (cells) => {
    const forms = [];
    let c = cells;
    for (let i = 0; i < 8; i++) {
      c = c.map(([r, k]) => [k, -r]);
      if (i === 4) c = c.map(([r, k]) => [r, -k]);
      const r0 = Math.min(...c.map((p) => p[0]));
      const k0 = Math.min(...c.map((p) => p[1]));
      forms.push(c.map(([r, k]) => `${r - r0}-${k - k0}`).sort().join());
    }
    return forms.sort()[0];
  };
  let shapes = new Map([['0-0', [[0, 0]]]]);
  for (let n = 1; n < 6; n++) {
    const next = new Map();
    for (const s of shapes.values()) for (const [r, c] of s) for (const p of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
      if (s.some(([a, b]) => a === p[0] && b === p[1])) continue;
      const bigger = [...s, p];
      next.set(key(bigger), bigger);
    }
    shapes = next;
  }
  assert.equal(shapes.size, 35);
  assert.equal([...shapes.values()].filter(netWorks).length, 11);
});

test('folding never stretches a square', () => {
  for (const sq of foldNet(parseNet('1-2,2-1,2-2,2-3,2-4,3-2'), 0.37)) {
    sq.forEach((p, i) => assert.ok(Math.abs(Math.hypot(...p.map((v, k) => v - sq[(i + 1) % 4][k])) - 1) < 1e-9));
  }
});

test('nets and cube stacks in the lessons match their answers', () => {
  let n = 0;
  for (const f of readdirSync(new URL('../lessons/', import.meta.url))) {
    const html = readFileSync(new URL(`../lessons/${f}`, import.meta.url), 'utf8');
    for (const [, right, cells] of html.matchAll(/<button( data-correct)?>\s*<mq-net cells="([^"]*)"/g)) {
      assert.equal(netWorks(parseNet(cells)), Boolean(right), cells);
      n += 1;
    }
    for (const [, cells, of, answer] of html.matchAll(/<mq-net cells="([^"]*)" labels data-of="(\d)"[\s\S]*?<mq-fill answer="(\d)"/g)) {
      assert.equal(oppositeOf(parseNet(cells), of - 1) + 1, Number(answer));
      n += 1;
    }
    for (const [, heights, answer] of html.matchAll(/<mq-cubes heights="([^"]*)" data-count[^>]*>[\s\S]*?<mq-fill answer="(\d+)"/g)) {
      assert.equal(cubeCount(parseHeights(heights)), Number(answer));
      n += 1;
    }
  }
  assert.ok(n >= 6);
});
