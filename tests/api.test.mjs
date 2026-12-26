import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { createApi } from '../api/_lib/app.js';

const db = new PGlite();
await db.exec(readFileSync(new URL('../api/_lib/schema.sql', import.meta.url), 'utf8'));
const api = createApi(async (text, params) => (await db.query(text, params)).rows);

let ip = 0;
function device(address = `10.0.0.${++ip}`) {
  let cookie = '';
  return async (method, action, body, headers = {}) => {
    const res = await api(new Request(`https://site.test/api/${action}`, {
      method,
      headers: { 'content-type': 'application/json', 'x-real-ip': address, host: 'site.test', cookie, ...headers },
      body: body && JSON.stringify(body),
    }));
    const set = res.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    return { status: res.status, set, ...(await res.json()) };
  };
}
const state = (solved, o = {}) => ({ solved, total: 10, done: false, at: 1, reset: 0, ...o });
const L = 'g1-addition-within-10';

test('numbers are given in order from 1001 and the session cookie is protected', async () => {
  const a = await device()('POST', 'register', { nickname: ' 小星星 ', pin: '2580' });
  const b = await device()('POST', 'register', { nickname: 'Leo', pin: '9071' });
  assert.deepEqual(a.student, { number: 1001, nickname: '小星星' });
  assert.equal(b.student.number, 1002);
  for (const flag of ['HttpOnly', 'Secure', 'SameSite=Lax']) assert.ok(a.set.includes(flag));
});

test('refuses bad nicknames and easy PINs', async () => {
  const d = device();
  for (const nickname of ['', '   ', 'x'.repeat(13), 5]) assert.equal((await d('POST', 'register', { nickname, pin: '2580' })).error, 'nickname');
  for (const pin of ['12', '12a4', 2580]) assert.equal((await d('POST', 'register', { nickname: 'a', pin })).error, 'pin');
  for (const pin of ['1234', '0000']) assert.equal((await d('POST', 'register', { nickname: 'a', pin })).error, 'easy_pin');
});

test('PINs and session tokens are not stored in the clear', async () => {
  const dump = JSON.stringify([(await db.query('SELECT * FROM students')).rows, (await db.query('SELECT * FROM sessions')).rows]);
  assert.ok(!dump.includes('"2580"'));
  assert.ok((await db.query('SELECT pin_hash FROM students WHERE number = 1001')).rows[0].pin_hash.length > 90);
});

test('progress follows the student to another device and both sides merge', async () => {
  const tablet = device();
  const laptop = device();
  await tablet('POST', 'login', { number: 1001, pin: '2580' });
  await tablet('POST', 'progress', { number: 1001, items: { [L]: state([0, 1]), 'no-such-lesson': state([1]) } });
  const login = await laptop('POST', 'login', { number: '1001', pin: '2580' });
  assert.deepEqual(login.progress, { [L]: state([0, 1]) });
  await Promise.all([
    tablet('POST', 'progress', { number: 1001, items: { [L]: state([2], { at: 2 }) } }),
    laptop('POST', 'progress', { number: 1001, items: { [L]: state([3], { at: 3, done: true }) } }),
  ]);
  assert.deepEqual((await tablet('GET', 'me')).progress[L], state([0, 1, 2, 3], { at: 3, done: true }));
});

test('one student cannot read or write another', async () => {
  const d = device();
  assert.equal((await d('GET', 'me')).status, 401);
  assert.equal((await d('POST', 'progress', { number: 1001, items: {} })).status, 401);
  await d('POST', 'login', { number: 1002, pin: '9071' });
  assert.equal((await d('POST', 'progress', { number: 1001, items: { [L]: state([9]) } })).status, 409);
  assert.deepEqual((await d('GET', 'me')).progress, {});
});

test('five wrong PINs lock the account, even for the right PIN, even in parallel', async () => {
  const { student } = await device()('POST', 'register', { nickname: 'Lock', pin: '2580' });
  const tries = await Promise.all(Array.from({ length: 12 }, () => device()('POST', 'login', { number: student.number, pin: '1111' })));
  assert.equal(tries.filter((t) => t.error === 'wrong').length, 5);
  const right = await device()('POST', 'login', { number: student.number, pin: '2580' });
  assert.equal(right.error, 'locked');
  assert.equal(right.minutes, 5);
  await db.query(`UPDATE students SET locked_until = now() - interval '1 second' WHERE number = $1`, [student.number]);
  assert.equal((await device()('POST', 'login', { number: student.number, pin: '2580' })).status, 200);
  assert.equal((await db.query('SELECT fails FROM students WHERE number = $1', [student.number])).rows[0].fails, 0);
});

test('one address cannot try the same PIN on every account', async () => {
  const d = device('9.9.9.9');
  let last;
  for (let i = 0; i < 61; i++) last = await d('POST', 'login', { number: 500000 + i, pin: '7391' });
  assert.equal(last.error, 'busy');
});

test('changing the PIN needs the old one and signs out other devices', async () => {
  const here = device();
  const there = device();
  const { student } = await here('POST', 'register', { nickname: 'Pin', pin: '2580' });
  await there('POST', 'login', { number: student.number, pin: '2580' });
  assert.equal((await here('POST', 'pin', { pin: '9999', newPin: '8642' })).error, 'wrong');
  assert.equal((await here('POST', 'pin', { pin: '2580', newPin: '8642' })).status, 200);
  assert.equal((await here('GET', 'me')).status, 200);
  assert.equal((await there('GET', 'me')).status, 401);
  assert.equal((await there('POST', 'login', { number: student.number, pin: '8642' })).status, 200);
});

test('logout ends the session, and other sites cannot post', async () => {
  const d = device();
  await d('POST', 'login', { number: 1002, pin: '9071' });
  assert.equal((await d('POST', 'logout', {}, { origin: 'https://evil.test' })).status, 403);
  assert.equal((await d('GET', 'me')).status, 200);
  await d('POST', 'logout', {});
  assert.equal((await d('GET', 'me')).status, 401);
  assert.equal((await d('GET', 'nothing')).status, 404);
});
