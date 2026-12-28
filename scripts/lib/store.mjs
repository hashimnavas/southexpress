import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const readJson = (p, fallback) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : fallback);
export function writeJson(p, v) { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, JSON.stringify(v, null, 1) + '\n'); }
export const loadConfig = () => readJson(join(ROOT, 'config.json'));

export function loadFolder(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.json')).map((f) => readJson(join(dir, f)));
}

// Stories written by hand: a small header, a blank line, then paragraphs.
export function parseOwnPost(name, raw) {
  const m = raw.replace(/\r/g, '').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${name}: the header between the two --- lines is missing`);
  const h = Object.fromEntries(m[1].split('\n').filter((l) => l.includes(':')).map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]));
  const time = Date.parse(/^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(h.date || '') ? h.date.replace(' ', 'T') + ':00+05:30' : h.date);
  if (!h.title || Number.isNaN(time)) throw new Error(`${name}: title and date (like 2026-12-27 09:30) are needed`);
  const body = m[2].trim().split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);
  return { id: name, slug: name, own: true, title: h.title, summary: h.summary || body[0] || '', body, section: h.section || 'kerala', district: h.district || undefined, image: h.image || undefined, date: new Date(time).toISOString(), importance: Number(h.importance) || 4 };
}
export function loadOwnPosts(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith('.md') && f !== 'README.md').flatMap((f) => {
    try { return [parseOwnPost(f.slice(0, -3), readFileSync(join(dir, f), 'utf8'))]; } catch (e) { console.warn(`Skipped ${e.message}`); return []; }
  });
}

// Hand-written stories always stay; the newest of the others fill the room that is left. A photo shared by stories counts once.
export function keepWithin(posts, room, photoOf) {
  const seen = new Set();
  const cost = (p) => { const src = photoOf(p), add = src?.startsWith('/photos/') && !seen.has(src); if (add) seen.add(src); return add ? 2 : 1; };
  let left = room;
  for (const p of posts) if (p.own) left -= cost(p);
  let full = false;
  return posts.filter((p) => {
    if (p.own) return true;
    if (full) return false;
    left -= cost(p);
    full = left < 0;
    return !full;
  });
}
