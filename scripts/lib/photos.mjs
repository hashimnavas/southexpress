// File photos: the checked list, and fetching new ones from Wikimedia Commons with their credit.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { crime, same } from './guard.mjs';
import { plain, safeUrl } from './text.mjs';
import { ROOT } from './store.mjs';

const API = 'https://commons.wikimedia.org/w/api.php';
const UA = process.env.SITE_UA || 'NewsSiteBuilder/1.0';
const DIR = join(ROOT, 'static/photos');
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

// The photo of a story comes only from content/checked-photos.json, where a person or Claude has looked at every picture.
// A person must be named in the title; a place may also be in the text. "also" asks for a second word, for common names.
const has = (text, words) => words.some((w) => new RegExp(`(?<![\\u0d00-\\u0d7f])${same(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'u').test(text));
export function checkedPhoto(story, list, avoid = new Set()) {
  const title = same(story.title), all = `${title} ${same(story.summary || '')}`;
  const fits = (x, text) => (x.district ? x.district === story.district : has(text, x.words)) && (!x.also || has(all, x.also));
  // Beside news of an arrest, a face would look like the person arrested.
  const found = [...(crime(story.title) ? [] : list.filter((x) => x.person && fits(x, title))), ...list.filter((x) => !x.person && fits(x, title)), ...list.filter((x) => !x.person && fits(x, all))];
  const p = found.find((x) => !avoid.has(x.title)) || found[0];
  if (!p) return undefined;
  avoid.add(p.title);
  const { words, also, person, district, ...photo } = p;
  return photo;
}

// A general photo for a story without its own: by a word in the title, in the order of the list, then by the topic
// the AI chose while writing (p.topic), then by place. When nothing fits there is no photo: scenery beside hard news looks wrong.
// "seen" holds the photos already on the page; another photo of a fitting topic takes their place.
export function stockFor(p, stock, seen = new Set()) {
  const title = same(p.title), topics = stock.topics || [];
  const place = crime(p.title) ? [] : (stock[p.district] || stock[p.section] || []).filter((x) => x.only && has(title, x.only));
  const sets = [
    ...topics.filter((t) => !t.last && (!t.sections || t.sections.includes(p.section)) && (!t.words || has(title, t.words))).map((t) => t.photos),
    ...topics.filter((t) => t.topic === p.topic).map((t) => t.photos),
    place,
    ...topics.filter((t) => t.last && (!t.sections || t.sections.includes(p.section)) && has(title, t.words || [])).map((t) => t.photos),
  ];
  const start = [...p.id].reduce((n, x) => n + x.charCodeAt(0), 0);
  for (const set of sets) for (let n = 0; n < set.length; n++) { const x = set[(start + n) % set.length]; if (!seen.has(x.src)) return x; }
  return null;
}

// What the AI may choose from: each topic with a few English words on what its photos show.
export const topicRule = (stock) => `- topic: what a general photo beside this story should show. Choose the one name from this list that fits the main subject of the story, or "none" when no name clearly fits. ${(stock.topics || []).filter((t) => t.about).map((t) => `${t.topic} (${t.about})`).join('; ')}.`;
export const knownTopic = (name, stock) => ((stock.topics || []).some((t) => t.topic === name) ? name : undefined);
