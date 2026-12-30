// Refreshes gold, currency, cricket and weather. Each keeps its last good values when its source fails.
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadConfig, readJson, ROOT } from './lib/store.mjs';
import { market } from './lib/market.mjs';
import { cricket } from './lib/cricket.mjs';
import { playerPhoto } from './lib/player.mjs';
import { weather } from './lib/weather.mjs';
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
const jobs = { market: () => market(get, old('market')), cricket: game, weather: () => weather(get, old('weather')), booked };
const file = (n) => join(ROOT, 'content', `${n}.json`);
const old = (n) => (existsSync(file(n)) ? readJson(file(n), null) : null);
for (const [n, job] of Object.entries(jobs)) {
  try { writeFileSync(file(n), `${JSON.stringify(await job(), null, n === 'weather' ? 0 : 1)}\n`); console.log(`${n}: updated`); } catch (e) { console.warn(`::warning::${n} kept its old values: ${e.message}`); }
}
