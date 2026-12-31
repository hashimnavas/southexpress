// A free photo of the player, only from places tied to that exact person. Without one the box draws a team shirt (shirt.mjs).
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { api } from './photos.mjs';
import { plain, safeUrl } from './text.mjs';
import { ROOT } from './store.mjs';
const FREE = /^(cc0|cc[ -]by([ -]sa)?[ -]\d|public domain|pd\b|godl)/i;

export function credited(page) {
  const i = page?.imageinfo?.[0], v = (k) => plain(String(i?.extmetadata?.[k]?.value ?? ''));
  if (!i || i.mime !== 'image/jpeg' || !FREE.test(v('LicenseShortName')) || /\b(nc|nd)\b/i.test(v('LicenseShortName'))) return null;
  const small = i.thumburl && i.thumbwidth < i.width;
  return { url: small ? i.thumburl : i.url, w: small ? i.thumbwidth : i.width, h: small ? i.thumbheight : i.height, page: i.descriptionurl, credit: v('Artist').slice(0, 80) || 'Wikimedia Commons', license: v('LicenseShortName'), licenseUrl: safeUrl(v('LicenseUrl')) || '' };
}
// A file found by who is in it must name only that player: no group photos, no "with" or "and".
export const showsOnly = (title, name) => {
  const t = title.replace(/^File:/, '').replace(/[_-]+/g, ' ');
  const words = name.replace(/\s*\([^)]*\)$/, '').split(/\s+/);
  return words.every((w) => t.toLowerCase().includes(w.toLowerCase())) && !/\b(with|and|v|vs|versus|meets?|team|squad|signature|autograph|stadium|statue|fans?|bowled|dismiss\w*|celebrat\w*)\b|&/i.test(t);
};
const usable = (p) => p && p.w >= 250 && p.h >= p.w * 0.6;
// Wikipedia's own picture first, then the one on the player's Wikidata entry, then Commons files marked as showing the player.
async function find(get, name) {
  const q = new URLSearchParams({ action: 'query', prop: 'pageimages|pageprops', ppprop: 'wikibase_item|disambiguation', piprop: 'name', pilicense: 'free', redirects: '1', format: 'json', formatversion: '2', titles: name });
  const page = (await get(`https://en.wikipedia.org/w/api.php?${q}`)).query?.pages?.[0], id = page?.pageprops?.wikibase_item;
  if (!page || page.missing || page.pageprops?.disambiguation !== undefined) return null;
  const one = async (file) => { const p = file && credited((await api({ titles: `File:${file}` }))[0]); return usable(p) ? { file, ...p } : null; };
  const first = await one(page.pageimage);
  if (first || !/^Q\d+$/.test(id || '')) return first;
  const claims = (await get(`https://www.wikidata.org/w/api.php?${new URLSearchParams({ action: 'wbgetentities', ids: id, props: 'claims', format: 'json' })}`)).entities?.[id]?.claims || {};
  const value = (k) => claims[k]?.[0]?.mainsnak?.datavalue?.value;
  const second = await one(value('P18'));
  if (second) return second;
  const category = value('P373');
  for (const what of [category && { generator: 'categorymembers', gcmtitle: `Category:${category}`, gcmtype: 'file', gcmlimit: '30' }, { generator: 'search', gsrnamespace: '6', gsrlimit: '20', gsrsearch: `haswbstatement:P180=${id}` }]) {
    if (!what) continue;
    const good = (await api(what)).filter((x) => showsOnly(x.title, page.title)).map((x) => ({ file: x.title.replace(/^File:/, ''), ...credited(x) })).filter((p) => p.url && usable(p));
    if (good.length) return good.sort((a, b) => b.w * b.h - a.w * a.h)[0];
  }
  return null;
}
export async function playerPhoto(get, name, before) {
  if (!name) return null;
  if (before?.of === name && existsSync(join(ROOT, 'static', before.src))) return before;
  const p = await find(get, name);
  if (!p) return null;
  const r = await fetch(p.url, { headers: { 'user-agent': process.env.SITE_UA || 'SouthExpressBot/1.0' }, signal: AbortSignal.timeout(40000) });
  if (!r.ok || !/^image\/jpeg/.test(r.headers.get('content-type') || '')) throw new Error(`photo HTTP ${r.status}`);
  const { url, file, ...rest } = p, src = `/photos/player-${createHash('sha256').update(file).digest('hex').slice(0, 12)}.jpg`;
  mkdirSync(join(ROOT, 'static/photos'), { recursive: true });
  writeFileSync(join(ROOT, 'static', src), Buffer.from(await r.arrayBuffer()));
  return { of: name, src, ...rest };
}
