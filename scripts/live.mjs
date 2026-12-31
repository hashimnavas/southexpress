// Refreshes gold, currency, cricket and weather. Each keeps its last good values when its source fails.
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadConfig, readJson, ROOT } from './lib/store.mjs';
import { market } from './lib/market.mjs';
import { cricket } from './lib/cricket.mjs';
import { playerPhoto } from './lib/player.mjs';
import { weather } from './lib/weather.mjs';
import { own } from './lib/own.mjs';
import { posters } from './lib/posters.mjs';
const get = async (url) => {
  const r = await fetch(url, { headers: { 'user-agent': process.env.SITE_UA || 'SouthExpressBot/1.0' }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
};
const game = async () => {
  const c = await cricket(get);
  if (c.last) try { c.last.photo = await playerPhoto(get, c.last.bestPage, old('cricket')?.last?.photo); } catch (e) { console.warn(`player photo: ${e.message}`); }
  return c;
};
// Ads that shops booked and an editor allowed (play/bookings.mjs).
const booked = async () => { const { list } = await get(`${loadConfig().url}/api/play/ads`); if (!Array.isArray(list)) throw new Error('no list'); return list; };
const jpeg = (what) => async (id) => {
  const r = await fetch(`${loadConfig().url}/api/play/${what}?id=${id}`, { headers: { 'user-agent': process.env.SITE_UA || 'SouthExpressBot/1.0' }, signal: AbortSignal.timeout(20000) });
  if (!r.ok || r.headers.get('content-type') !== 'image/jpeg') throw new Error(`HTTP ${r.status}`);
  const b = Buffer.from(await r.arrayBuffer());
  if (b[0] !== 0xff || b[1] !== 0xd8) throw new Error('not a JPEG');
  return b;
};
// The editor's own stories from /write/.
const stories = () => own(() => get(`${loadConfig().url}/api/play/stories`), jpeg('photo'), old('own'), join(ROOT, 'static/photos'));
// The main banners from /sell/.
const shown = () => posters(() => get(`${loadConfig().url}/api/play/posters`), jpeg('poster'), join(ROOT, 'static/posters'));
const jobs = { market: () => market(get, old('market')), cricket: game, weather: () => weather(get, old('weather')), booked, own: stories, posters: shown };
const file = (n) => join(ROOT, 'content', `${n}.json`);
const old = (n) => (existsSync(file(n)) ? readJson(file(n), null) : null);
for (const [n, job] of Object.entries(jobs)) {
  try { writeFileSync(file(n), `${JSON.stringify(await job(), null, n === 'weather' ? 0 : 1)}\n`); console.log(`${n}: updated`); } catch (e) { console.warn(`::warning::${n} kept its old values: ${e.message}`); }
}
