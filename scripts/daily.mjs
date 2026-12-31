// Once a day: the explainer and the good news for the helpful boxes. Uses about 3 Gemini requests.
import { join } from 'node:path';
import { istDay } from '../play/day.mjs';
import { makeDaily } from './lib/daily.mjs';
import { createWriter, withNewModels } from './lib/writer.mjs';
import { loadConfig, loadFolder, readJson, ROOT, writeJson } from './lib/store.mjs';

const file = join(ROOT, 'content/daily.json'), old = readJson(file, null), day = istDay(), key = process.env.GEMINI_API_KEY;
const settings = readJson(join(ROOT, 'sources.json'));
if (old?.day === day && old.why && old.good) console.log('daily: already written today');
else if (!key) console.log('GEMINI_API_KEY is not set, so the daily explainer was not written.');
else {
  let asked = 0, last = 0;
  const wait = async () => { const pause = last + settings.secondsBetweenRequests * 1000 - Date.now(); if (pause > 0) await new Promise((r) => setTimeout(r, pause)); last = Date.now(); asked++; };
  const get = async (url) => { const r = await fetch(url, { headers: { 'user-agent': process.env.SITE_UA || 'SouthExpressBot/1.0' }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); };
  const posts = loadFolder(join(ROOT, 'content/posts')).filter((p) => Date.now() - Date.parse(p.date) < 2 * 864e5).map((p) => ({ ...p, path: `/news/${p.slug}/` })).sort((a, b) => b.importance - a.importance || b.date.localeCompare(a.date));
  const writer = createWriter({ key, models: await withNewModels(settings.models, key), config: loadConfig(), wait });
  // A slow model must not hold up the news: no new request after five minutes, and the workflow ends this step after nine.
  const stopAt = Date.now() + 3e5;
  // A box that worked is saved even when the model stops before the other one.
  let quota = null;
  const request = async (...a) => {
    if (!quota && Date.now() > stopAt) quota = new Error('out of time');
    // On a busy day every try costs one of the free requests that the news needs. The next update goes on.
    if (!quota && asked >= 5) quota = new Error('enough requests for one update');
    if (quota) return { rejected: quota.message };
    try { return await writer.request(...a); } catch (e) { quota = e; return { rejected: e.message || 'the model is busy' }; }
  };
  const made = await makeDaily({ day, old, posts, request, get, save: (v) => writeJson(file, v) });
  writeJson(file, made);
  console.log(`daily: explainer ${made.why ? 'ready' : 'missing'}, good news ${made.good ? 'ready' : 'missing'}, ${asked} requests${quota ? `, stopped: ${quota.message}` : ''}`);
}
