// Finds a freely licensed file photo on Wikimedia Commons and keeps the credit with it.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { plain, safeUrl } from './text.mjs';
import { readJson, ROOT, writeJson } from './store.mjs';

const API = 'https://commons.wikimedia.org/w/api.php';
const UA = process.env.SITE_UA || 'NewsSiteBuilder/1.0';
const DIR = join(ROOT, 'static/photos');
const CACHE = join(ROOT, 'content/photos.json');
const FREE = /^(cc0|cc[ -]by([ -]sa)?[ -]\d|public domain|pd\b)/i;
const NOT_PHOTO = /\b(map|logo|flag|coat of arms|emblem|seal|diagram|chart|graph|poster|stamp|painting|drawing|engraving|montage|collage|screenshot|plan|banner|icon|signature|locator|satellite|greenhouse|botanical|flower|flora|insect|bird|food|dish|man|woman|men|women|boy|girl|child|children|kid|kids|tourist|tourists|beggar|selfie)\b/i;

// The library's own 960-pixel copy of a file.
export function thumbOf(url) {
  const u = String(url).split('?')[0];
  return u.replace('/wikipedia/commons/', '/wikipedia/commons/thumb/') + `/960px-${u.split('/').pop()}`;
}

// A place named after a person is not a photo of that person.
const PLACE = '(stadium|airport|road|street|bridge|station|statue|university|college|hospital|park|museum)';
const namedAfter = (title, words) => words.length > 1 && new RegExp(`${words.join('[^\\p{L}\\p{N}]+')}[^\\p{L}\\p{N}]+${PLACE}`, 'iu').test(title);

// "Asha Menon Pillai" is not "Asha Menon": another name straight after the words can be somebody else.
const longerName = (title, words) => words.length > 1 && new RegExp(`${words.join('[^\\p{L}\\p{N}]+')} +(?!(at|in|on|with|during|and|of|the|for|from|by|as|addressing|speaking|meets|visits|view|town|city|portrait|official|photo|skyline|night|cropped)\\b)\\p{L}{3,}`, 'iu').test(title);

// Every word must be in the file's own name: a match in its description or categories can be a photo of anything.
export function choose(pages, query) {
  const words = query === null ? null : query.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2 && !['the', 'and', 'for'].includes(w));
  return pages.map((p) => {
    const i = p.imageinfo?.[0], m = i?.extmetadata || {};
    const v = (k) => plain(String(m[k]?.value ?? ''));
    return i && { title: p.title.replace(/^File:/, ''), rank: p.index, w: i.width, h: i.height, mime: i.mime, thumb: thumbOf(i.url), tw: i.thumbwidth, th: i.thumbheight, page: i.descriptionurl, license: v('LicenseShortName'), licenseUrl: safeUrl(v('LicenseUrl')), credit: v('Artist').slice(0, 80) || 'Wikimedia Commons' };
  }).filter((x) => x && x.mime === 'image/jpeg' && x.w > 1280 && x.w / x.h > 1.2 && x.w / x.h < 2.6 && FREE.test(x.license) && !/\b(nc|nd)\b/i.test(x.license) && !NOT_PHOTO.test(x.title) && (words === null || (words.length > 0 && words.every((w) => x.title.toLowerCase().includes(w)) && !namedAfter(x.title, words) && !longerName(x.title.replace(/\.jpe?g$/i, ''), words))))
    .sort((a, b) => a.rank - b.rank);
}

export async function api(what) {
  const q = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', ...what, prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: '960' });
  let problem;
  // The library is shared and sometimes busy: wait as long as it asks, a little longer each time.
  for (let n = 0; n < 5; n++) {
    const r = await fetch(`${API}?${q}`, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(25000) });
    if (r.ok) {
      const d = await r.json();
      if (!d.error) return d.query?.pages || [];
      problem = d.error.code;
    } else problem = `HTTP ${r.status}`;
    if (r.status >= 400 && r.status !== 429 && r.status < 500) break;
    await new Promise((ok) => setTimeout(ok, (Number(r.headers.get('retry-after')) || 1) * 1000 * 2 ** n));
  }
  throw new Error(`Wikimedia Commons: ${problem}`);
}

export const slim = ({ title, thumb, tw, th, page, license, licenseUrl, credit }) => ({ title, thumb, w: tw, h: th, page, license, licenseUrl, credit });

async function save(p) {
  const file = `${createHash('sha256').update(p.title).digest('hex').slice(0, 12)}.jpg`;
  if (!existsSync(join(DIR, file))) {
    let r;
    for (let n = 0; n < 5; n++) {
      r = await fetch(p.thumb, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(40000) });
      if (r.status !== 429) break;
      await new Promise((ok) => setTimeout(ok, Math.min(60, Number(r.headers.get('retry-after')) || 2 * 2 ** n) * 1000));
    }
    if (!r.ok || !/^image\/jpeg/.test(r.headers.get('content-type') || '')) throw new Error(`photo HTTP ${r.status}`);
    mkdirSync(DIR, { recursive: true });
    writeFileSync(join(DIR, file), Buffer.from(await r.arrayBuffer()));
  }
  return { src: `/photos/${file}`, w: p.w, h: p.h, title: p.title, page: p.page, license: p.license, licenseUrl: p.licenseUrl, credit: p.credit };
}

// Photos picked by hand, by their exact file names on Commons.
export async function photosByTitle(titles) {
  const found = choose(await api({ titles: titles.map((t) => `File:${t}`).join('|') }), null).map(slim);
  const out = [];
  for (const p of found) try { out.push(await save(p)); } catch (e) { console.log(`${p.title}: ${e.message}`); }
  return out;
}

// The name of a whole state or country alone finds a photo of anything at all there.
const WIDE = new Set('kerala keralam india indian jammu kashmir and karnataka tamil nadu uttar pradesh bihar uae oman saudi arabia qatar kuwait bahrain gulf bangladesh pakistan china israel iran lebanon snow snowfall'.split(' '));
export const tooWide = (query) => query.toLowerCase().split(/[^a-z]+/).filter(Boolean).every((w) => WIDE.has(w));

// "avoid" holds photos already used lately, so neighbours do not share one.
export async function findPhoto(query, avoid = new Set()) {
  const cache = readJson(CACHE, {});
  const key = query.trim().toLowerCase();
  if (!key || tooWide(key)) return null;
  if (!cache[key]) {
    cache[key] = choose(await api({ generator: 'search', gsrnamespace: '6', gsrlimit: '20', gsrsearch: `${key} filetype:bitmap` }), key).slice(0, 4).map(slim);
    writeJson(CACHE, cache);
  }
  const p = cache[key].find((x) => !avoid.has(x.title));
  if (!p) return null;
  avoid.add(p.title);
  return save(p);
}

// A picked photo for the story's district or section. One that shows a named place is only for stories that name it.
export function stockFor(p, stock) {
  const about = `${p.title} ${p.summary || ''}`;
  const set = (stock[p.district] || stock[p.section] || []).filter((x) => !x.only || x.only.some((w) => about.includes(w)));
  return set.length ? set[[...p.id].reduce((n, x) => n + x.charCodeAt(0), 0) % set.length] : null;
}
