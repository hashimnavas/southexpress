// Copies posts, their pictures and the logo from the old WordPress site. Safe to run again.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { get } from './lib/feeds.mjs';
import { clip, paragraphs, plain, safeUrl } from './lib/text.mjs';
import { ROOT, writeJson } from './lib/store.mjs';

const site = process.env.OLD_SITE || 'https://southexpressnews.com';
const SECTION = { 3: 'kerala', 5: 'districts', 6: 'kerala', 7: 'education', 8: 'jobs', 9: 'kerala', 10: 'health', 11: 'culture', 12: 'kerala' };
const LOGO = `${site}/wp-content/uploads/2026/06/cropped-CRROP.png`;

async function picture(url, file) {
  const path = join(ROOT, 'static/legacy', file);
  if (existsSync(path)) return true;
  const r = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!r.ok || !/^image\//.test(r.headers.get('content-type') || '')) return false;
  mkdirSync(join(ROOT, 'static/legacy'), { recursive: true });
  writeFileSync(path, Buffer.from(await r.arrayBuffer()));
  return true;
}

let count = 0, pictures = 0;
for (let page = 1, more = true; more; page++) {
  const list = JSON.parse(await get(`${site}/wp-json/wp/v2/posts?per_page=50&page=${page}&_embed=wp:featuredmedia`, { timeout: 60000 }));
  for (const p of list) {
    const body = paragraphs(p.content.rendered);
    const media = p._embedded?.['wp:featuredmedia']?.[0];
    let image;
    if (media?.source_url && safeUrl(media.source_url)) {
      const ext = extname(new URL(media.source_url).pathname).toLowerCase();
      const file = `${p.id}${/^\.(jpe?g|png|webp|gif)$/.test(ext) ? ext : '.jpg'}`;
      try { if (await picture(media.source_url, file)) { pictures++; image = `/legacy/${file}`; } } catch { console.log(`Picture missing for post ${p.id}`); }
    }
    writeJson(join(ROOT, 'content/legacy', `${p.id}.json`), {
      id: `wp${p.id}`, legacySlug: decodeURIComponent(p.slug), title: plain(p.title.rendered), summary: clip(body.find((x) => x.length > 60) || body[0] || '', 180), body,
      section: p.categories.map((c) => SECTION[c]).find(Boolean) || 'kerala', image, imageWidth: media?.media_details?.width, imageHeight: media?.media_details?.height,
      date: new Date(p.date_gmt + 'Z').toISOString(), importance: 2,
    });
    count++;
  }
  more = list.length === 50;
  if (more) { const next = await fetch(`${site}/wp-json/wp/v2/posts?per_page=50&page=${page + 1}&_fields=id`); more = next.ok; }
}
try {
  const r = await fetch(LOGO);
  if (r.ok) writeFileSync(join(ROOT, 'static/logo.png'), Buffer.from(await r.arrayBuffer()));
} catch { console.log('Logo not copied'); }
console.log(`Imported ${count} posts and ${pictures} pictures.`);
