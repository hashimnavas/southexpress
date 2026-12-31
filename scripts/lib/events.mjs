// Tells when two stories are about the same event, although their titles differ. No AI is needed for this.
import { esc } from './text.mjs';

const words = (s) => new Set((s.normalize('NFC').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || []).filter((w) => w.length > 3).map((w) => w.slice(0, 5)));
const ours = (p) => words(`${p.title} ${p.summary || ''}`);
const theirs = (p) => words((p.links || []).map((l) => l.title || '').filter((t) => /[a-z]{3}/i.test(t)).join(' '));

// Words that few stories have count more than common ones.
function weigher(sets) {
  const n = new Map(); for (const s of sets) for (const w of s) n.set(w, (n.get(w) || 0) + 1);
  const total = Math.max(sets.length, 30), weight = (w) => Math.log(total / Math.min(n.get(w) || 1, total)) ** 2;
  return (a, b) => {
    let both = 0, x = 0, y = 0;
    for (const w of a) { x += weight(w); if (b.has(w)) both += weight(w); }
    for (const w of b) y += weight(w);
    return x && y ? both / Math.sqrt(x * y) : 0;
  };
}

// alike(a, b): from 0 to 1. Tried on 282 stories of December 2026: from 0.4 two stories were about one event, below 0.3 mostly not.
export const SAME = 0.4;
export function matcher(posts) {
  const mine = weigher(posts.map(ours)), links = weigher(posts.map(theirs)), kept = new WeakMap();
  const of = (p) => { if (!kept.has(p)) kept.set(p, [ours(p), theirs(p)]); return kept.get(p); };
  return (a, b) => {
    const [a1, a2] = of(a), [b1, b2] = of(b), text = mine(a1, b1);
    // The same English headlines count only when our own words agree a little too.
    return Math.max(text, text > 0.2 && a2.size > 5 && b2.size > 5 ? links(a2, b2) : 0);
  };
}

// Headlines that another site has too, best first: what only one site has can't become a story, and is mostly minor.
export function shared(items, n) {
  const sets = items.map((i) => words(i.title)), near = weigher(sets);
  return items.map((i, k) => ({ i, k, score: Math.max(0, ...items.map((o, m) => (o.site === i.site ? 0 : near(sets[k], sets[m])))) }))
    .filter((x) => x.score > 0.2).sort((a, b) => b.score - a.score).slice(0, n).sort((a, b) => a.k - b.k).map((x) => x.i);
}

export const JOIN_HOURS = 36;
const EARLIER = 5;
// Puts an update into the story it continues: the new text comes first, the older one stays below with its time. The address stays.
export function join(old, brief, date) {
  const links = [...brief.links, ...(old.links || [])].filter((l, i, all) => all.findIndex((x) => x.url === l.url) === i).slice(0, 8);
  return {
    ...old, title: brief.title, summary: brief.summary, body: [brief.summary, ...brief.more], importance: Math.max(old.importance, brief.importance), date, first: old.first || old.date, links,
    earlier: [{ at: old.date, text: old.body }, ...(old.earlier || [])].slice(0, EARLIER),
  };
}
// The story a brief continues: the one the AI named, if our own look does not speak against it, or else the one that is clearly alike.
export function continues(brief, named, posts, alike, now) {
  const open = posts.filter((p) => p.brief && !p.corrected && now - Date.parse(p.date) < JOIN_HOURS * 36e5);
  if (named && open.includes(named) && alike(brief, named) > 0.12) return named;
  return open.map((p) => [alike(brief, p), p]).filter(([s]) => s >= SAME).sort((a, b) => b[0] - a[0])[0]?.[1] || null;
}

// The older parts on the story's page.
export const earlierBox = (p, time) => (p.earlier?.length ? `<section class="earlier"><h2>നേരത്തെ വന്നത്</h2>${p.earlier.map((e) => `<div><p class="meta">${time(e.at)}</p>${e.text.map((t) => `<p>${esc(t)}</p>`).join('')}</div>`).join('')}</section>` : '');
