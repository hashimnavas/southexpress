// Fetches today's main banners from /sell/ (play/posters.mjs) for content/posters.json, and their pictures into static/posters/.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { BANNERS, stampOf } from '../../play/posters.mjs';
import { cleanJpeg } from '../../play/snaps.mjs';

export async function posters(get, getPicture, dir) {
  const now = await get();
  // Anything but a proper answer keeps the old ads; their last day is checked again when the site is built.
  if (!Array.isArray(now?.list)) throw new Error('no list');
  mkdirSync(dir, { recursive: true });
  const list = [];
  for (const { id, spot, name, url, from, to, v } of now.list) {
    if (!/^[0-9a-f]{12}$/.test(id) || !Number.isInteger(v) || !Object.hasOwn(BANNERS, spot)) continue;
    const image = `own-${id}-${v}.jpg`;
    // An ad without its picture is left out of the stamp too, so the next update tries again.
    try { if (!existsSync(join(dir, image))) writeFileSync(join(dir, image), await getPicture(id)); } catch (e) { console.warn(`::warning::banner ${id}: ${e.message}`); continue; }
    const size = cleanJpeg(readFileSync(join(dir, image)).toString('base64'), 100);
    list.push({ id, spot, name, url, from, to, v, image, ...(size ? { w: size.w, h: size.h } : {}) });
  }
  const used = new Set(list.map((a) => a.image));
  for (const f of readdirSync(dir)) if (/^own-.*\.jpg$/.test(f) && !used.has(f)) rmSync(join(dir, f));
  return { stamp: stampOf(list), list };
}
