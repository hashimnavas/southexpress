// Kerala government press releases (PRD Live). They are given to newspapers to print, so they run in full, word for word, without AI.
import { wholeLetters } from '../../static/letters.js';
import { similarity } from './text.mjs';

export const HOURS = 24; // For so long a release goes before other news on the front page.
const isMalayalam = (s) => (s.match(/[\u0d00-\u0d7f]/g) || []).length >= (s.match(/\p{L}/gu) || []).length * 0.6;
const neat = (s) => wholeLetters(s.replace(/^[\s*#•]+|[\s*#]+$/g, '')).trim();

// The first sentences, up to n letters. A dot after an initial, as in "വി.ഡി. സതീശൻ", does not end a sentence.
export function opening(text, n = 240) {
  if (text.length <= n) return text;
  let end = 0;
  for (const m of text.matchAll(/(?<=[\u0d00-\u0d7f]{4})[.!?](?=\s)/gu)) if (m.index < n) end = m.index + 1;
  return end > 60 ? text.slice(0, end) : `${text.slice(0, text.lastIndexOf(' ', n))}…`;
}

// Returns a story, or null when the item is too thin or not in Malayalam (the AI writer may still use it).
export function toRelease(item, { id, slug, source }) {
  const body = item.text.split('\n').map(neat).filter((p) => /[\p{L}\p{N}]/u.test(p));
  const title = neat(item.title).replace(/\.$/, ''), all = body.join(' ');
  if (similarity(body[0] || '', title) > 0.8) body.shift();
  if (title.length < 6 || all.length < 150 || !isMalayalam(all)) return null;
  // The first line is often only a place or a subheading.
  const summary = opening(body.find((p) => p.length > 80) || all);
  const [section, importance] = Object.entries(source.categorySections).find(([c]) => (item.categories || []).includes(Number(c.slice(1))))?.[1] || (item.district ? ['districts', 3] : ['kerala', 3]);
  return { id, slug, release: true, title, summary, body, section, district: item.district, importance, date: item.date, source: { name: source.name, url: item.url }, sourceTitle: item.title };
}

// The release's own photo, in the size of 1024 pixels: { url, w, h }, or null.
// PRD also uses old stock pictures bought from agencies. Those are not PRD's to give, so only photos uploaded with the release count.
export function photoOf(item) {
  const m = item.media, s = m?.media_details?.sizes?.large, days = Math.abs(Date.parse(`${m?.date_gmt || m?.date}Z`) - Date.parse(item.date)) / 864e5;
  if (!s || s.mime_type !== 'image/jpeg' || !(days < 14) || s.width < s.height * 1.1 || /istock|shutterstock|getty|alamy|dreamstime|adobe/i.test(m.source_url)) return null;
  return URL.canParse(s.source_url) && new URL(s.source_url).host === 'prdlive.kerala.gov.in' ? { url: s.source_url, w: s.width, h: s.height } : null;
}

// Fresh releases first, the rest in the order it had. Routine notices, such as job interviews, do not jump the queue.
export const releasesFirst = (list, now) => {
  const up = (p) => p.release && p.importance >= 3 && now - Date.parse(p.date) < HOURS * 36e5;
  return [...list.filter(up), ...list.filter((p) => !up(p))];
};
