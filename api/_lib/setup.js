// Creates any missing tables. Vercel runs this before each deployment goes live.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { neon } from '@neondatabase/serverless';

export async function setup(sql) {
  const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');
  for (const statement of schema.split(';').map((s) => s.trim()).filter(Boolean)) await sql.query(statement);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.env.DATABASE_URL) {
    await setup(neon(process.env.DATABASE_URL));
    console.log('Tables are ready.');
  } else {
    console.log('No DATABASE_URL here (a preview?), so no tables to set up.');
  }
}
