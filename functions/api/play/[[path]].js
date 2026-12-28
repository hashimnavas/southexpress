// The games' address. The work is in play/server.mjs.
import quiz from '../../../content/quiz.json';
import config from '../../../config.json';
import { play } from '../../../play/server.mjs';
export async function onRequest({ request, env, waitUntil }) {
  const board = request.method === 'GET' && new URL(request.url).pathname === '/api/play/board';
  const key = board && new Request(new URL('/api/play/board', request.url));
  try {
    const kept = board && await caches.default.match(key);
    if (kept) return kept;
    const r = await play(request, env, { quiz, clientId: config.googleClientId, later: (p) => waitUntil(p.catch(() => {})) });
    if (board && r.ok) waitUntil(caches.default.put(key, r.clone()));
    return r;
  } catch (e) {
    // The free plan's daily limit also ends up here: the games rest until the next day.
    console.error(e.message);
    return Response.json({ error: 'rest' }, { status: 503, headers: { 'cache-control': 'no-store' } });
  }
}
