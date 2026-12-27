// Shows dist/ at http://localhost:8080
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { ROOT } from './lib/store.mjs';
const dir = join(ROOT, process.argv[2] || 'dist');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain' };
const CSP = existsSync(join(dir, '_headers')) && readFileSync(join(dir, '_headers'), 'utf8').match(/Content-Security-Policy: (.*)/)?.[1];
createServer((q, r) => {
  let f = join(dir, normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)));
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  const ok = f.startsWith(dir) && existsSync(f);
  if (!ok) f = join(dir, '404.html');
  r.writeHead(ok ? 200 : 404, { 'content-type': TYPES[extname(f)] || 'application/octet-stream', ...(CSP ? { 'content-security-policy': CSP } : {}) });
  r.end(readFileSync(f));
}).listen(process.env.PORT || 8080, '127.0.0.1', () => console.log('http://localhost:8080'));
