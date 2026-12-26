// Local server: the static site plus the account API on an in-process database.
// Accounts made here live in .dev-db/ and never touch the real site.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { createApi } from '../api/_lib/app.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const port = Number(process.env.PORT) || 8765;
const db = new PGlite(join(root, '.dev-db'));
await db.exec(await readFile(join(root, 'api/_lib/schema.sql'), 'utf8'));
const api = createApi(async (text, params) => (await db.query(text, params)).rows);

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.md': 'text/plain' };

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname.startsWith('/api/')) {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const response = await api(new Request(url, { method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined }));
    res.writeHead(response.status, Object.fromEntries(response.headers));
    return res.end(await response.text());
  }
  const path = normalize(decodeURIComponent(url.pathname)).replace(/\/$/, '/index.html');
  try {
    if (path.split('/').some((p) => p.startsWith('.'))) throw new Error('hidden');
    const file = await readFile(join(root, path));
    res.writeHead(200, { 'content-type': `${TYPES[extname(path)] ?? 'application/octet-stream'}; charset=utf-8`, 'cache-control': 'no-cache' });
    res.end(file);
  } catch {
    res.writeHead(404).end('Not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
