// Looks after accounts on the real site. Needs DATABASE_URL, which `vercel env pull .env.local` fetches:
//   node --env-file=.env.local scripts/admin.mjs setup
//   node --env-file=.env.local scripts/admin.mjs list
//   node --env-file=.env.local scripts/admin.mjs reset-pin 1001
//   node --env-file=.env.local scripts/admin.mjs delete 1001
import { randomInt } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { neon } from '@neondatabase/serverless';
import { hashPin, isEasyPin } from '../api/_lib/pin.js';

const [command, arg] = process.argv.slice(2);
const number = Number(arg);
const sql = neon(process.env.DATABASE_URL);

if (command === 'setup') {
  const schema = readFileSync(new URL('../api/_lib/schema.sql', import.meta.url), 'utf8');
  for (const statement of schema.split(';').map((s) => s.trim()).filter(Boolean)) await sql.query(statement);
  console.log('Tables are ready.');
} else if (command === 'list') {
  console.table(await sql.query('SELECT number, nickname, created_at, locked_until FROM students ORDER BY number'));
} else if (command === 'reset-pin' && number) {
  let pin;
  do pin = String(randomInt(10000)).padStart(4, '0'); while (isEasyPin(pin));
  const rows = await sql.query('UPDATE students SET pin_hash = $2, fails = 0, locked_until = NULL WHERE number = $1 RETURNING nickname', [number, await hashPin(pin)]);
  if (rows.length) await sql.query('DELETE FROM sessions WHERE student = $1', [number]);
  console.log(rows.length ? `${rows[0].nickname} (${number}): new PIN ${pin}` : `No student ${number}`);
} else if (command === 'delete' && number) {
  const rows = await sql.query('DELETE FROM students WHERE number = $1 RETURNING nickname', [number]);
  console.log(rows.length ? `Deleted ${rows[0].nickname} (${number}) and their progress` : `No student ${number}`);
} else {
  console.log('Commands: setup, list, reset-pin <number>, delete <number>');
}
