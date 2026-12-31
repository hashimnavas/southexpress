// The daily cartoon and the serial story. Everything is written and drawn beforehand, so nothing is asked of an AI each day.
// The next cartoon and the next part are already in the page, hidden, and static/turns.js shows them at their hour:
// a late site update changes nothing.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import cartoons from '../../tools/cartoon/cartoons.mjs';
import { addDays, istDay } from '../../play/day.mjs';
import { clip, esc } from './text.mjs';

const START = '2026-12-31', AHEAD = 4 * 36e5; // first cartoon; hours by which a page is ready before its time
const DAY = 864e5, clock = (day, hour) => Date.parse(`${day}T${hour}:00:00+05:30`);
const words = (t, o) => new Intl.DateTimeFormat('ml-IN', { ...o, timeZone: 'Asia/Kolkata', numberingSystem: 'latn' }).format(new Date(t));
const dayName = (t) => words(t, { day: 'numeric', month: 'long' });

// One cartoon a day in Indian time, until the list ends.
export const cartoonOf = (day) => { const n = Math.round((Date.parse(day) - Date.parse(START)) / DAY); return cartoons[n] ? { ...cartoons[n], n: n + 1, day, from: clock(day, '00') } : null; };
export function cartoonsNow(now) {
  const t = now.getTime(), all = cartoons.map((_, i) => cartoonOf(addDays(START, i))), past = all.filter((x) => x.from <= t).reverse(), soon = all[past.length];
  return { today: past[0] || null, past, next: soon && soon.from - t <= AHEAD ? soon : null };
}

// content/serial/<number>.md: "# title", "start:" (day of the first part), "about:", then for each part "## title", "> summary" and the text.
export function readSerial(text, id) {
  const [head, ...rest] = text.replace(/\r/g, '').split(/^## /m), field = (k) => head.match(new RegExp(`^${k}: *(.+)$`, 'm'))?.[1].trim();
  const start = field('start'), story = { id, title: head.match(/^# (.+)$/m)?.[1].trim(), about: field('about'), start };
  story.parts = rest.map((p, i) => {
    const [title, ...lines] = p.trim().split('\n').map((l) => l.trim()).filter(Boolean);
    // The first part is there from the first morning, the others come at 7 in the evening.
    return { n: i + 1, title, sum: lines.find((l) => l.startsWith('> '))?.slice(2) || '', body: lines.filter((l) => !l.startsWith('> ')), from: clock(addDays(start, i), i ? '19' : '00'), path: `/story/${id}/${i + 1}/` };
  });
  return story;
}
export const loadSerials = (dir) => readdirSync(dir).filter((f) => /^\d+\.md$/.test(f)).map((f) => readSerial(readFileSync(join(dir, f), 'utf8'), parseInt(f, 10))).sort((a, b) => a.start.localeCompare(b.start));
// The stories that have begun, newest first, each with the parts that are out (`out`) and the one whose hour is near (`next`).
export const serialsNow = (list, now) => list.map((s) => {
  const t = now.getTime(), out = s.parts.filter((p) => p.from <= t), soon = s.parts[out.length];
  return { ...s, out, soon, next: soon && soon.from - t <= AHEAD ? soon : null };
}).filter((s) => s.out.length).reverse();

const from = (t) => ` data-from="${t}" hidden`, until = (t) => ` data-until="${t}"`;
const say = (x) => `${x.t}. ${x.say.map((s) => s[0]).join(' – ')}`;
const wa = (text) => `<a class="send-wa" href="https://wa.me/?text=${encodeURIComponent(text)}" rel="noopener">WhatsApp-ൽ അയക്കാം</a>`;
const picture = (x, lazy = true) => `<img src="/cartoons/${x.n}.webp" alt="${esc(say(x))}" width="1000" height="1000"${lazy ? ' loading="lazy"' : ''} decoding="async">`;
const DRAWN = 'കഥാപാത്രങ്ങൾ സാങ്കൽപ്പികം. AI സഹായത്തോടെ വരച്ചത്.', FICTION = 'സാങ്കൽപ്പിക കഥ. ഇതിലെ ആളുകൾക്കും സ്ഥലങ്ങൾക്കും സംഭവങ്ങൾക്കും യാഥാർഥ്യവുമായി ബന്ധമില്ല. AI സഹായത്തോടെ എഴുതിയത്.';
const whenNext = (s, p) => `ഭാഗം ${p.n}: ${dayName(p.from)}, ഇന്ത്യൻ സമയം വൈകിട്ട് 7-ന്`;

// Both leave the front page by themselves at midnight, a full day after the last one: 31 January 2027. Their own pages stay.
const leaves = (s) => clock(addDays(istDay(s.parts.at(-1).from), 2), '00'), LAST = clock(addDays(START, cartoons.length + 1), '00');
export function funBox(toons, serials, url, now) {
  const s = serials.find((x) => now.getTime() < leaves(x));
  const one = (x, at) => `<div${at}><h3>${esc(x.t)}</h3><a href="/cartoon/${x.n}/">${picture(x)}</a>${wa(`${x.t}: ഇന്നത്തെ കാർട്ടൂൺ\n${url}/cartoon/${x.n}/`)}</div>`;
  const part = (p, at) => `<div${at}><p class="partno">ഭാഗം ${p.n} <span>/ ${s.parts.length}</span></p><h3><a href="${p.path}">${esc(p.title)}</a></h3><p class="body">${esc(clip(p.body.join(' '), 430))}</p><p class="fun-go"><a class="fun-read" href="${p.path}">തുടർന്ന് വായിക്കാം</a>${p.n > 1 ? `<a href="/story/${s.id}/1/">ആദ്യം മുതൽ</a>` : ''}${wa(`തുടർക്കഥ: ${s.title}, ഭാഗം ${p.n}\n${url}${p.path}`)}</p>${s.parts[p.n] ? `<p class="fun-then">${whenNext(s, s.parts[p.n])}</p>` : '<p class="fun-then">കഥ ഇവിടെ പൂർത്തിയാകുന്നു.</p>'}</div>`;
  const turn = (now, next, draw) => (now ? draw(now, next ? until(next.from) : '') + (next ? draw(next, from(next.from)) : '') : '');
  const toon = now.getTime() < LAST ? turn(toons.today, toons.next, one) : '', tale = s ? turn(s.out.at(-1), s.next, part) : '';
  if (!toon && !tale) return '';
  return `<section class="sec fun" id="fun"${until(Math.max(toon ? LAST : 0, tale ? leaves(s) : 0))} aria-labelledby="fn"><h2 id="fn">${tale ? 'കാർട്ടൂണും കഥയും' : 'കാർട്ടൂൺ'}<a href="/cartoon/">എല്ലാ കാർട്ടൂണും</a></h2><div class="funs">${toon ? `<div class="toon"${until(LAST)}><p class="fun-tag">ഇന്നത്തെ കാർട്ടൂൺ</p>${toon}<p class="note">${DRAWN}</p></div>` : ''}${tale ? `<div class="tale"${until(leaves(s))}><p class="fun-tag">തുടർക്കഥ</p><p class="fun-name"><a href="/story/">${esc(s.title)}</a></p>${tale}<p class="note">${FICTION}</p></div>` : ''}</div></section>`;
}

// Every page of both: [{ path, title, description, image, body }]
export function funPages(toons, serials, url) {
  const all = [...(toons.next ? [toons.next] : []), ...toons.past], list = [];
  if (toons.today) {
    list.push({ path: '/cartoon/', title: 'കാർട്ടൂൺ', description: 'കേരളത്തിലെ ജീവിതം ചിരിയോടെ: ദിവസവും ഒരു പുതിയ കാർട്ടൂൺ.', image: `/cartoons/${toons.today.n}.jpg`, body: `<h1 class="ptitle">കാർട്ടൂൺ</h1><p class="rules">കേരളത്തിലെ ജീവിതം, ദിവസവും ഒരു ചിരി.</p><ul class="toons">${all.map((x, i) => `<li${x === toons.next ? from(x.from) : ''}><a href="/cartoon/${x.n}/">${picture(x, i > 1)}<b>${esc(x.t)}</b><span>${dayName(x.from)}</span></a></li>`).join('')}</ul><p class="note">${DRAWN}</p>` });
    all.forEach((x, i) => { const older = all[i + 1], newer = all[i - 1]; list.push({ path: `/cartoon/${x.n}/`, title: `കാർട്ടൂൺ: ${x.t}`, description: x.say.map((s) => s[0]).join(' – '), image: `/cartoons/${x.n}.jpg`, body: `<article class="story toonpage"><p class="meta"><a href="/cartoon/">കാർട്ടൂൺ</a> ${dayName(x.from)}</p><h1>${esc(x.t)}</h1>${picture(x, false)}<p class="share"><a href="https://wa.me/?text=${encodeURIComponent(`കാർട്ടൂൺ: ${x.t}\n${url}/cartoon/${x.n}/`)}" rel="noopener">WhatsApp-ൽ പങ്കിടുക</a><button type="button" data-copy="${url}/cartoon/${x.n}/">ലിങ്ക് പകർത്തുക</button></p><nav class="fun-turns" aria-label="മറ്റു കാർട്ടൂണുകൾ">${older ? `<a href="/cartoon/${older.n}/" rel="prev">‹ ${esc(older.t)}</a>` : ''}${newer ? `<a class="on" href="/cartoon/${newer.n}/" rel="next"${newer === toons.next ? from(newer.from) : ''}>${esc(newer.t)} ›</a>` : ''}</nav><p class="note">${DRAWN}</p></article>` }); });
  }
  if (serials.length) list.push({ path: '/story/', title: 'തുടർക്കഥ', description: `${serials[0].title}: ${serials[0].about}`, body: `<h1 class="ptitle">തുടർക്കഥ</h1>${serials.map((s) => `<section class="tale all"><h2>${esc(s.title)}</h2><p class="body">${esc(s.about)}</p><p class="fun-go"><a class="fun-read" href="/story/${s.id}/1/">ആദ്യം മുതൽ വായിക്കാം</a></p><ol>${[...s.out, ...(s.next ? [s.next] : [])].map((p) => `<li${p === s.next ? from(p.from) : ''}><a href="${p.path}"><b>${esc(p.title)}</b></a></li>`).join('')}</ol>${s.soon ? `<p class="fun-then"${until(s.soon.from)}>${whenNext(s, s.soon)}. ആകെ ${s.parts.length} ഭാഗങ്ങൾ.</p>` : ''}</section>`).join('')}<p class="note">${FICTION}</p>` });
  for (const s of serials) for (const p of [...s.out, ...(s.next ? [s.next] : [])]) {
    const before = s.parts[p.n - 2], after = s.parts[p.n], open = after && (s.out.includes(after) || after === s.next);
    list.push({ path: p.path, title: `${s.title}, ഭാഗം ${p.n}: ${p.title}`, type: 'article', description: clip(p.body.join(' '), 180), body: `<article class="story part"><p class="meta"><a href="/story/">തുടർക്കഥ: ${esc(s.title)}</a> ഭാഗം ${p.n} / ${s.parts.length}</p><h1>${esc(p.title)}</h1>${before ? `<p class="recap"><b>കഴിഞ്ഞ ഭാഗത്തിൽ:</b> ${esc(before.sum)}</p>` : ''}<div class="text">${p.body.map((x) => `<p>${esc(x)}</p>`).join('')}</div>${after ? `${open ? `<p class="fun-go"${from(after.from)}><a class="fun-read" href="${after.path}" rel="next">ഭാഗം ${after.n}: ${esc(after.title)}</a></p>` : ''}<p class="fun-then"${until(after.from)}>തുടരും. ${whenNext(s, after)}.</p>` : '<p class="fun-then">അവസാനിച്ചു.</p>'}<p class="share"><a href="https://wa.me/?text=${encodeURIComponent(`തുടർക്കഥ: ${s.title}, ഭാഗം ${p.n}\n${url}${p.path}`)}" rel="noopener">WhatsApp-ൽ പങ്കിടുക</a><button type="button" data-copy="${url}${p.path}">ലിങ്ക് പകർത്തുക</button></p><nav class="fun-turns" aria-label="മറ്റു ഭാഗങ്ങൾ">${before ? `<a href="${before.path}" rel="prev">‹ ഭാഗം ${before.n}</a>` : ''}<a href="/story/">എല്ലാ ഭാഗങ്ങളും</a></nav><p class="note">${FICTION}</p></article>` });
  }
  return list;
}
