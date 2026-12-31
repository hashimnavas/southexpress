// The seven main banners of the tariff at /rates/. The editor puts them up on /sell/; content/posters.json has those of today, content/banners.json any put in by hand. The pictures are in static/posters.
// ("posters", because ad blockers hide addresses with "ads" or "banner" in them.)
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { BANNERS } from '../../play/posters.mjs';
import { esc, safeUrl } from './text.mjs';
export { BANNERS };

const DAY = /^\d{4}-\d\d-\d\d$/;

// The banners whose time it is today. A place holds one ad, or a list of ads with different days. A faulty one is left out and named in the log; it never stops the news.
export function bannersOn(file, today, folder, warn = console.warn, posters = null) {
  const out = {};
  for (const id of Object.keys(BANNERS)) for (const b of [file?.[id], ...(posters?.list || []).filter((p) => p.spot === id)].flat()) {
    if (!b || out[id]) continue;
    const wrong = typeof b.name !== 'string' || !b.name.trim() ? 'name' : !/^[\w-]+\.(webp|jpe?g|png)$/.test(b.image) || !existsSync(join(folder, b.image)) ? 'image' : !safeUrl(b.url) ? 'url' : !DAY.test(b.from) || !DAY.test(b.to) || b.from > b.to ? 'from and to' : '';
    if (wrong) { warn(`banner "${id}" is left out, check ${wrong}`); continue; }
    if (b.from <= today && today <= b.to) out[id] = { name: b.name.trim(), image: b.image, url: safeUrl(b.url), ...(BANNERS[id].tall && b.w > 0 && b.h > 0 ? { w: b.w, h: b.h } : {}) };
  }
  return out;
}
export const banner = (on, id) => { const b = on[id], { w, h } = b?.w ? b : BANNERS[id]; return b ? `<p class="poster p-${id}"><small>പരസ്യം</small><a href="${esc(b.url)}" rel="sponsored noopener" target="_blank"><img src="/posters/${esc(b.image)}" alt="${esc(b.name)}" width="${w}" height="${h}"${id === 'top' ? '' : ' loading="lazy"'} decoding="async"></a></p>` : ''; };
