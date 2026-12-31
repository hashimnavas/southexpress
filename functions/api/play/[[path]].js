// The games' address. The work is in play/server.mjs.
import config from '../../../config.json';
import banners from '../../../content/banners.json';
import cricket from '../../../content/cricket.json';
import market from '../../../content/market.json';
import places from '../../../content/places.json';
import sponsors from '../../../content/sponsors.json';
import { play } from '../../../play/server.mjs';
export async function onRequest({ request, env, waitUntil }) {
  // The lists are the same for everybody, so one answer serves many readers.
  const { pathname, hostname, searchParams } = new URL(request.url), pic = /^\/api\/play\/(notice)?pic$/.test(pathname), board = request.method === 'GET' && (pic || /^\/api\/play\/(board|districts|guess|reports|photoday|notices|chai)$/.test(pathname));
  const key = board && new Request(new URL(pic ? `${pathname}?id=${encodeURIComponent(searchParams.get('id') || '')}` : pathname, request.url));
  // Cloudflare's speed limit guards our own address only, so the games don't open at the pages.dev one.
  if (hostname.endsWith('.pages.dev')) return Response.json({ error: 'rest' }, { status: 404 });
  try {
    const kept = board && await caches.default.match(key);
    if (kept) return kept;
    const r = await play(request, env, { clientId: config.googleClientId, facts: { cricket, market, places, sponsors, banners }, prices: config.adPrices, noticePrices: config.noticePrices, chaiPrice: config.chaiPrice, districts: config.districts.map((d) => d.id), sections: config.sections.map((s) => s.id), later: (p) => waitUntil(p.catch(() => {})) });
    // A photo that is not public yet is never kept.
    if (board && r.ok && /public/.test(r.headers.get('cache-control'))) waitUntil(caches.default.put(key, r.clone()));
    return r;
  } catch (e) {
    // The free plan's daily limit also ends up here: the games rest until the next day.
    console.error(e.message);
    return Response.json({ error: 'rest' }, { status: 503, headers: { 'cache-control': 'no-store' } });
  }
}
