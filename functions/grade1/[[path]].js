// The private learning game. The work is in play/grade1.mjs.
import { gate } from '../../play/grade1.mjs';
export async function onRequest({ request, env }) {
  if (!['GET', 'HEAD'].includes(request.method)) return new Response('', { status: 405 });
  if (new URL(request.url).hostname.endsWith('.pages.dev')) return new Response('Not found', { status: 404 });
  const ask = (url) => env.ASSETS.fetch(new Request(url, { headers: request.headers }));
  try { return await gate(request, env.DB, ask); } catch (e) { console.error(e.message); return new Response('Please try again later.', { status: 503 }); }
}
