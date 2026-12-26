// Scans every lesson page: answers must match their expressions, both languages
// must be present in equal measure, and the exercise counts must follow the spec.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { evalExpr, cmp } from '../assets/core/decimal.js';
import { parseAnswer } from '../assets/core/check.js';
import { COURSES, lessonsOf } from '../assets/core/catalog.js';

const dir = fileURLToPath(new URL('../lessons/', import.meta.url));
const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.html') && !f.startsWith('_')) : [];

const attr = (tag, name) => (new RegExp(`\\s${name}="([^"]*)"`).exec(tag) || [])[1];
const count = (s, re) => (s.match(re) || []).length;

test('lesson scan runs', () => {
  assert.ok(Array.isArray(files));
});

test('every catalog lesson has a page', () => {
  for (const l of COURSES.flatMap(lessonsOf)) assert.ok(files.includes(l.id + '.html'), l.id);
});

for (const file of files) {
  const html = readFileSync(dir + file, 'utf8');

  test(`${file}: answers match their expressions`, () => {
    const tags = html.match(/<mq-(fill|task)\b[^>]*>/g) || [];
    assert.ok(tags.length > 0, 'no exercises found');
    for (const tag of tags) {
      const answer = attr(tag, 'answer');
      assert.ok(answer !== undefined && answer !== '', `missing answer: ${tag}`);
      if (!answer.includes('/')) assert.notEqual(parseAnswer(answer), null, `answer is not a number: ${tag}`);
      const expr = attr(tag, 'expr');
      if (expr !== undefined) assert.equal(cmp(evalExpr(expr), answer), 0, `${expr} is not ${answer}`);
    }
  });

  test(`${file}: every choice has exactly one correct option`, () => {
    for (const block of html.match(/<mq-choice\b[\s\S]*?<\/mq-choice>/g) || []) {
      assert.equal(count(block, /<button[^>]*\sdata-correct/g), 1, block.slice(0, 120));
      assert.ok(count(block, /<button/g) >= 2, 'a choice needs at least two options');
    }
  });

  test(`${file}: zh and en are both present everywhere`, () => {
    assert.equal(count(html, /\slang="zh"/g), count(html, /\slang="en"/g), 'lang="zh" vs lang="en" count');
    assert.equal(count(html, /\shint-zh="/g), count(html, /\shint-en="/g), 'hint-zh vs hint-en count');
    assert.equal(count(html, /\slabel-zh="/g), count(html, /\slabel-en="/g), 'label-zh vs label-en count');
  });

  test(`${file}: every picture task points at a widget on the page`, () => {
    for (const tag of html.match(/<mq-task\b[^>]*>/g) || []) {
      const id = attr(tag, 'for');
      assert.ok(new RegExp(`<mq-[a-z-]+ id="${id}"`).test(html), `no widget with id "${id}"`);
    }
  });

  test(`${file}: exercise numbers are all different`, () => {
    const numbers = (html.match(/<mq-(fill|choice|task)\b[^>]*>/g) || []).map((tag, i) => Number(attr(tag, 'data-n') ?? i));
    assert.equal(new Set(numbers).size, numbers.length);
  });

  test(`${file}: is in the catalog under the same title`, () => {
    const id = file.replace('.html', '');
    const entry = COURSES.flatMap(lessonsOf).find((l) => l.id === id);
    assert.ok(entry, 'missing from assets/core/catalog.js');
    assert.ok(html.includes(`<title>${entry.zh} · ${entry.en}</title>`));
    assert.ok(html.includes(`data-lesson="${id}"`));
  });

  test(`${file}: section structure follows the spec`, () => {
    const sections = html.match(/<section class="kp[^"]*"[\s\S]*?<\/section>/g) || [];
    assert.ok(sections.length >= 4, 'expected knowledge-point sections');
    for (const s of sections) {
      const n = count(s, /<mq-(fill|choice|task)\b/g);
      const id = attr(s, 'id');
      assert.ok(n >= 1 && n <= 2, `section ${id} has ${n} exercises; expected 1–2`);
      assert.ok(id, 'section needs an id');
      if (!/class="kp[^"]*capstone/.test(s)) assert.ok(s.includes('class="parent-tip"'), `section ${id} needs a parent tip`);
    }
    assert.equal(count(html, /<section class="kp advanced"/g), 1, 'exactly one advanced section');
    assert.equal(count(html, /<section class="kp capstone"/g), 1, 'exactly one capstone section');
    assert.equal(count(html, /<section class="summary"/g), 1, 'exactly one summary');
    assert.match(html, /<body class="g[14]" data-lesson="[a-z0-9-]+"/);
  });
}
