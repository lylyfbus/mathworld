import { neon } from '@neondatabase/serverless';
import { createApi } from './_lib/app.js';

let api;
function handle(request) {
  if (!api) {
    const sql = neon(process.env.DATABASE_URL);
    api = createApi((text, params) => sql.query(text, params));
  }
  return api(request);
}

export const GET = handle;
export const POST = handle;
