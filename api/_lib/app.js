// The account API. createApi(query) takes query(sql, params) -> rows, so the same code runs on
// the hosted database and on the in-process one used for tests and local work.
import { createHash, randomBytes } from 'node:crypto';
import { COURSES, lessonsOf } from '../../assets/core/catalog.js';
import { clean, merge, same } from '../../assets/core/merge.js';
import { checkPin, hashPin, isEasyPin, isPin } from './pin.js';

const COOKIE = 'mw_session';
const SESSION_DAYS = 180;
const LESSONS = new Set(COURSES.flatMap(lessonsOf).map((l) => l.id));
const PER_HOUR = { register: 20, login: 60 };

class Refusal extends Error {
  constructor(status, code, extra) {
    super(code);
    Object.assign(this, { status, code, extra });
  }
}

const sha = (s) => createHash('sha256').update(s).digest('hex');
const json = (body, status = 200, cookie) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...(cookie && { 'set-cookie': cookie }) },
  });

function readNickname(v) {
  const name = typeof v === 'string' ? v.replace(/[\p{C}\s]+/gu, ' ').trim() : '';
  if (!name || [...name].length > 12) throw new Refusal(400, 'nickname');
  return name;
}

function readNewPin(v) {
  if (!isPin(v)) throw new Refusal(400, 'pin');
  if (isEasyPin(v)) throw new Refusal(400, 'easy_pin');
  return v;
}

export function createApi(query) {
  const one = async (sql, params) => (await query(sql, params))[0];

  async function limit(request, action) {
    const ip = request.headers.get('x-real-ip') ?? 'local';
    await query('DELETE FROM rate WHERE resets_at < now()', []);
    const row = await one(
      `INSERT INTO rate (key, hits, resets_at) VALUES ($1, 1, now() + interval '1 hour')
       ON CONFLICT (key) DO UPDATE SET hits = rate.hits + 1 RETURNING hits`,
      [sha(`${action}:${ip}`)],
    );
    if (row.hits > PER_HOUR[action]) throw new Refusal(429, 'busy');
  }

  function cookie(request, value, seconds) {
    const secure = new URL(request.url).protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https';
    return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${seconds}${secure ? '; Secure' : ''}`;
  }

  const tokenOf = (request) => new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]+)`).exec(request.headers.get('cookie') ?? '')?.[1];

  async function openSession(request, number) {
    const old = tokenOf(request);
    if (old) await query('DELETE FROM sessions WHERE token_hash = $1', [sha(old)]);
    const token = randomBytes(32).toString('base64url');
    await query('DELETE FROM sessions WHERE expires_at < now()', []);
    await query(`INSERT INTO sessions (token_hash, student, expires_at) VALUES ($1, $2, now() + $3 * interval '1 day')`, [sha(token), number, SESSION_DAYS]);
    return cookie(request, token, SESSION_DAYS * 86400);
  }

  async function signedIn(request) {
    const token = tokenOf(request);
    const student = token && (await one(
      `SELECT s.number, s.nickname FROM sessions t JOIN students s ON s.number = t.student
       WHERE t.token_hash = $1 AND t.expires_at > now()`, [sha(token)]));
    if (!student) throw new Refusal(401, 'signed_out');
    return student;
  }

  // Counts the try before looking at the PIN, in one statement, so parallel guesses cannot slip past.
  // The 5th miss in a row locks the account for 5 minutes, the 10th for an hour, then every 5th for a day.
  async function verify(number, pin) {
    const row = await one(
      `UPDATE students SET fails = fails + 1,
         locked_until = CASE WHEN (fails + 1) % 5 <> 0 THEN NULL
           WHEN fails + 1 = 5 THEN now() + interval '5 minutes'
           WHEN fails + 1 = 10 THEN now() + interval '1 hour'
           ELSE now() + interval '1 day' END
       WHERE number = $1 AND (locked_until IS NULL OR locked_until <= now())
       RETURNING number, nickname, pin_hash`, [number]);
    if (!row) {
      const locked = await one('SELECT ceil(extract(epoch FROM locked_until - now()) / 60)::int AS minutes FROM students WHERE number = $1', [number]);
      if (locked) throw new Refusal(429, 'locked', { minutes: Math.max(1, locked.minutes ?? 1) });
      throw new Refusal(401, 'wrong');
    }
    if (!(await checkPin(pin, row.pin_hash))) throw new Refusal(401, 'wrong');
    await query('UPDATE students SET fails = 0, locked_until = NULL WHERE number = $1', [number]);
    return { number: row.number, nickname: row.nickname };
  }

  async function progressOf(number) {
    const rows = await query('SELECT lesson, state FROM progress WHERE student = $1', [number]);
    return Object.fromEntries(rows.map((r) => [r.lesson, clean(r.state)]));
  }

  // Two devices may save at once: only write over the copy we merged with, otherwise try again.
  async function store(number, lesson, incoming) {
    for (let i = 0; i < 5; i++) {
      const row = await one('SELECT state FROM progress WHERE student = $1 AND lesson = $2', [number, lesson]);
      const next = merge(row?.state, incoming);
      if (row && same(row.state, next)) return next;
      const saved = row
        ? await one('UPDATE progress SET state = $3::jsonb WHERE student = $1 AND lesson = $2 AND state = $4::jsonb RETURNING lesson', [number, lesson, JSON.stringify(next), JSON.stringify(row.state)])
        : await one('INSERT INTO progress (student, lesson, state) VALUES ($1, $2, $3::jsonb) ON CONFLICT DO NOTHING RETURNING lesson', [number, lesson, JSON.stringify(next)]);
      if (saved) return next;
    }
    throw new Refusal(503, 'busy');
  }

  const routes = {
    'GET me': async (request) => {
      const student = await signedIn(request);
      return json({ student, progress: await progressOf(student.number) });
    },
    'POST register': async (request, body) => {
      const nickname = readNickname(body.nickname);
      const pin = readNewPin(body.pin);
      await limit(request, 'register');
      const student = await one('INSERT INTO students (nickname, pin_hash) VALUES ($1, $2) RETURNING number, nickname', [nickname, await hashPin(pin)]);
      return json({ student, progress: {} }, 200, await openSession(request, student.number));
    },
    'POST login': async (request, body) => {
      const number = Number(body.number);
      if (!Number.isInteger(number) || number < 1 || number > 2147483647 || !isPin(body.pin)) throw new Refusal(401, 'wrong');
      await limit(request, 'login');
      const student = await verify(number, body.pin);
      return json({ student, progress: await progressOf(number) }, 200, await openSession(request, number));
    },
    'POST logout': async (request) => {
      const token = tokenOf(request);
      if (token) await query('DELETE FROM sessions WHERE token_hash = $1', [sha(token)]);
      return json({}, 200, cookie(request, '', 0));
    },
    'POST pin': async (request, body) => {
      const { number } = await signedIn(request);
      const pin = readNewPin(body.newPin);
      if (!isPin(body.pin)) throw new Refusal(401, 'wrong');
      await verify(number, body.pin);
      await query('UPDATE students SET pin_hash = $2 WHERE number = $1', [number, await hashPin(pin)]);
      // Sign out every other device.
      await query('DELETE FROM sessions WHERE student = $1 AND token_hash <> $2', [number, sha(tokenOf(request))]);
      return json({});
    },
    'POST progress': async (request, body) => {
      const { number } = await signedIn(request);
      // Another tab may have switched to a different child: never mix their progress.
      if (body.number !== number) throw new Refusal(409, 'other_student');
      const items = Object.entries(body.items ?? {}).filter(([lesson]) => LESSONS.has(lesson));
      const progress = {};
      for (const [lesson, state] of items) {
        const incoming = clean(state);
        // A device with a wrong clock must not win every later comparison.
        incoming.at = Math.min(incoming.at, Date.now());
        progress[lesson] = await store(number, lesson, incoming);
      }
      return json({ progress });
    },
  };

  return async function handle(request) {
    try {
      const url = new URL(request.url);
      const route = routes[`${request.method} ${url.pathname.replace(/^\/api\//, '')}`];
      if (!route) throw new Refusal(404, 'not_found');
      if (request.method === 'GET') return await route(request);
      const origin = request.headers.get('origin');
      if (origin && new URL(origin).host !== (request.headers.get('host') ?? url.host)) throw new Refusal(403, 'origin');
      if (!request.headers.get('content-type')?.startsWith('application/json')) throw new Refusal(415, 'json');
      const text = await request.text();
      if (text.length > 100_000) throw new Refusal(413, 'too_big');
      let body;
      try {
        body = JSON.parse(text || '{}');
      } catch {
        throw new Refusal(400, 'json');
      }
      if (!body || typeof body !== 'object') throw new Refusal(400, 'json');
      return await route(request, body);
    } catch (e) {
      if (e instanceof Refusal) return json({ error: e.code, ...e.extra }, e.status);
      console.error(e);
      return json({ error: 'server' }, 500);
    }
  };
}
