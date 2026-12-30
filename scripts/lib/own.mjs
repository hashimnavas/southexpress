// Fetches the stories written on /write/ (play/stories.mjs) into content/own.json, and their photos into static/photos/.
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { clip } from './text.mjs';
const ID = /^\d{8}-[0-9a-f]{8}$/;
export const photoName = (s) => `own-${s.id}-${s.photo.v}.jpg`;

// A story leaves only when the site says that it was taken off, so an empty answer can never wipe out the others.
export function merge(old, now) {
  if (!Array.isArray(now?.list) || !Array.isArray(now.gone)) throw new Error('no list');
  const list = now.list.filter((s) => ID.test(s?.id) && s.title && s.body && s.at), here = new Set(list.map((s) => s.id)), gone = now.gone.filter((id) => ID.test(id) && !here.has(id));
  const kept = (old?.list || []).filter((s) => !here.has(s.id) && !gone.includes(s.id));
  return { changed: now.changed || 0, list: [...list, ...kept], gone: [...new Set([...gone, ...(old?.gone || []).filter((id) => !here.has(id))])] };
}
export async function own(get, getPhoto, old, dir) {
  const all = merge(old, await get());
  mkdirSync(dir, { recursive: true });
  for (const s of all.list) {
    if (!s.photo || existsSync(join(dir, photoName(s)))) continue;
    // Without its photo the story still goes online; the next update tries again.
    try { writeFileSync(join(dir, photoName(s)), await getPhoto(s.id)); } catch (e) { console.warn(`::warning::photo of ${s.id}: ${e.message}`); }
  }
  const used = new Set(all.list.filter((s) => s.photo).map(photoName));
  for (const f of readdirSync(dir)) if (/^own-.*\.jpg$/.test(f) && !used.has(f)) rmSync(join(dir, f));
  return all;
}
// As the build needs them.
export const asPosts = (file, dir) => (file?.list || []).map((s) => {
  const body = s.body.split('\n'), shot = s.photo && existsSync(join(dir, photoName(s)));
  return { id: s.id, slug: s.id, own: true, title: s.title, summary: clip(body[0], 220), body, section: s.section, district: s.district || undefined, date: new Date(s.at).toISOString(), updated: s.edited > s.at ? new Date(s.edited).toISOString() : undefined, importance: s.top ? 5 : 4, by: s.by || undefined,
    ...(shot ? { image: `/photos/${photoName(s)}`, imageWidth: s.photo.w, imageHeight: s.photo.h, photoBy: s.photo.by || undefined } : {}) };
});
