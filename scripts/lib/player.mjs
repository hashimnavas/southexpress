// The free photo that the player's own Wikipedia article shows, so it is always the right person. No free photo, no picture.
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
export async function playerPhoto(get, name, before) {
  if (!name) return null;
  if (before?.of === name && existsSync(join(ROOT, 'static', before.src))) return before;
  const q = new URLSearchParams({ action: 'query', prop: 'pageimages', piprop: 'name', pilicense: 'free', redirects: '1', format: 'json', formatversion: '2', titles: name });
  const file = (await get(`https://en.wikipedia.org/w/api.php?${q}`)).query?.pages?.[0]?.pageimage;
  const p = file && credited((await api({ titles: `File:${file}` }))[0]);
  if (!p || p.w < 250 || p.h < p.w * 0.6) return null;
  const r = await fetch(p.url, { headers: { 'user-agent': process.env.SITE_UA || 'SouthExpressBot/1.0' }, signal: AbortSignal.timeout(40000) });
  if (!r.ok || !/^image\/jpeg/.test(r.headers.get('content-type') || '')) throw new Error(`photo HTTP ${r.status}`);
  const { url, ...rest } = p, src = `/photos/player-${createHash('sha256').update(file).digest('hex').slice(0, 12)}.jpg`;
  mkdirSync(join(ROOT, 'static/photos'), { recursive: true });
  writeFileSync(join(ROOT, 'static', src), Buffer.from(await r.arrayBuffer()));
  return { of: name, src, ...rest };
}
