// Adds the sound to dist/radio.json after the site is built. The voice is asked for only when the five stories changed; otherwise the sound that is online now is used again. Nothing is kept in the repository.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadConfig, readJson, ROOT } from './lib/store.mjs';
import { broadcast, keyOf, script, seconds, speak, stillGood } from './lib/radio.mjs';
const DIST = join(ROOT, 'dist'), FILE = join(DIST, 'radio.json'), live = loadConfig().url;
const want = readJson(FILE, null), key = want?.list?.length ? keyOf(want.list) : null;
const get = (path) => fetch(`${live}${path}`, { headers: { 'user-agent': process.env.SITE_UA || 'SouthExpressBot/1.0' }, signal: AbortSignal.timeout(30000) });
const put = (x) => writeFileSync(FILE, JSON.stringify(x));
async function keep(old) {
  try {
    const r = await get(old.file), b = Buffer.from(await r.arrayBuffer());
    if (!r.ok || !/audio\/mpeg/.test(r.headers.get('content-type')) || b.length < 50000) throw new Error(`HTTP ${r.status}, ${b.length} bytes`);
    mkdirSync(join(DIST, 'radio'), { recursive: true }); writeFileSync(join(DIST, old.file), b); put(old); return true;
  } catch (e) { console.warn(`  the sound online could not be used again: ${e.message}`); return false; }
}
async function record() {
  if (!process.env.GEMINI_API_KEY) { console.warn('  no GEMINI_API_KEY'); return false; }
  const said = await speak(script(want.list), process.env.GEMINI_API_KEY); if (!said) return false;
  const wav = broadcast(said.wav), file = `/radio/${key}.mp3`;
  mkdirSync(join(DIST, 'radio'), { recursive: true });
  const r = spawnSync('python3', [join(ROOT, 'tools/mp3.py'), join(DIST, file)], { input: wav, stdio: ['pipe', 'inherit', 'inherit'] });
  if (r.status !== 0 || !existsSync(join(DIST, file))) return false;
  put({ at: want.at, key, file, sec: Math.round(seconds(wav)), list: want.list });
  console.log(`Radio: ${Math.round(seconds(wav))} seconds by ${said.model}, ${Math.round(statSync(join(DIST, file)).size / 1024)} KB`); return true;
}
if (key) {
  let old = null; try { const r = await get(`/radio.json?${Date.now()}`); if (r.ok) old = await r.json(); } catch { /* none yet */ }
  const online = new Set(readJson(join(DIST, 'search.json'), []).map((x) => x[1])); // a withdrawn story keeps a page, but is not in the search
  const good = stillGood(old, (p) => online.has(p));
  if (good && old.key === key && await keep(old)) console.log('Radio: same stories, same sound');
  else if (!(await record())) console.warn(good && await keep(old) ? '::warning::Radio kept its last bulletin' : '::warning::Radio has no sound; readers with a Malayalam voice on their phone hear that');
}
