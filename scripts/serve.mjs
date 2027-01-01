// Shows dist/ at http://localhost:8080. The games run on a database in memory.
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { loadConfig, readJson, ROOT } from './lib/store.mjs';
import { memoryDb } from './lib/memory-db.mjs';
import { card } from '../play/card.mjs';
import { noticeLink } from '../play/notice-link.mjs';
import { play } from '../play/server.mjs';
import { gate } from '../play/grade1.mjs';
const dir = join(ROOT, process.argv[2] || 'dist'), port = process.env.PORT || 8080;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain' };
const CSP = existsSync(join(dir, '_headers')) && readFileSync(join(dir, '_headers'), 'utf8').match(/Content-Security-Policy: (.*)/)?.[1];
const DB = memoryDb();
createServer(async (q, r) => {
  const url = new URL(q.url, `http://localhost:${port}`);
  if (url.pathname.startsWith('/api/play/')) {
    const parts = []; for await (const p of q) parts.push(p);
    const a = await play(new Request(url, { method: q.method, headers: q.headers, ...(parts.length ? { body: Buffer.concat(parts) } : {}) }), { DB }, { clientId: loadConfig().googleClientId, districts: loadConfig().districts.map((d) => d.id), sections: loadConfig().sections.map((s) => s.id), facts: { places: readJson(join(ROOT, 'content/places.json'), null), cricket: readJson(join(ROOT, 'content/cricket.json'), null), market: readJson(join(ROOT, 'content/market.json'), null), sponsors: readJson(join(ROOT, 'content/sponsors.json'), null), banners: readJson(join(ROOT, 'content/banners.json'), null) }, prices: loadConfig().adPrices, noticePrices: loadConfig().noticePrices, chaiPrice: loadConfig().chaiPrice });
    r.writeHead(a.status, { ...Object.fromEntries(a.headers), 'set-cookie': a.headers.getSetCookie() });
    return r.end(Buffer.from(await a.arrayBuffer()));
  }
  if (url.pathname.startsWith('/c/')) { const a = await card(DB, url); r.writeHead(a.status, Object.fromEntries(a.headers)); return r.end(await a.text()); }
  if (url.pathname.startsWith('/n/')) { const a = await noticeLink(DB, url); r.writeHead(a.status, Object.fromEntries(a.headers)); return r.end(await a.text()); }
  if (/^\/grade1(\/|$)/i.test(url.pathname)) {
    if (url.pathname.startsWith('/G')) { r.writeHead(302, { location: '/grade1/' }); return r.end(); }
    const a = await gate(new Request(url, { headers: q.headers }), DB, async (u) => { let f = join(dir, normalize(u.pathname)); if (f.endsWith('/')) f += 'index.html'; return existsSync(f) ? new Response(readFileSync(f), { headers: { 'content-type': TYPES[extname(f)] || 'application/octet-stream' } }) : new Response('', { status: 404 }); });
    r.writeHead(a.status, Object.fromEntries(a.headers)); return r.end(Buffer.from(await a.arrayBuffer()));
  }
  let f = join(dir, normalize(decodeURIComponent(url.pathname)));
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  const ok = f.startsWith(dir) && existsSync(f);
  if (!ok) f = join(dir, '404.html');
  r.writeHead(ok ? 200 : 404, { 'content-type': TYPES[extname(f)] || 'application/octet-stream', ...(CSP ? { 'content-security-policy': CSP } : {}) });
  r.end(readFileSync(f));
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
