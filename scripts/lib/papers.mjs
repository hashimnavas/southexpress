// Old papers: every past day is put together again from its stories at each build.
// So a corrected story is corrected there too, and a removed one is gone.
import { clip, esc, similarity } from './text.mjs';
import { istDay } from '../../play/day.mjs';

const FEW = 5; // A day with fewer stories makes no paper.
const PLACES = [(p) => p.section === 'world', (p) => p.section === 'kerala' && !p.district, (p) => p.district === 'thiruvananthapuram', (p) => p.section === 'india', (p) => p.section === 'gulf'];
const STAND_IN = (p) => p.section === 'districts' || p.section === 'kerala';

// Past days in Indian time, newest first: [{ day, posts }]
export function papersOf(posts, now = new Date()) {
  const today = istDay(now.getTime()), days = new Map();
  for (const p of posts) { const d = istDay(Date.parse(p.date)); if (d < today) days.set(d, [...(days.get(d) || []), p]); }
  return [...days].map(([day, list]) => ({ day, posts: list })).filter((x) => x.posts.length >= FEW).sort((a, b) => b.day.localeCompare(a.day));
}

// The front keeps the site's fixed order: World leads, then Kerala, Thiruvananthapuram, India, Gulf.
export function edition(posts, sections, hasPhoto = () => true) {
  const list = [...posts].sort((a, b) => b.importance - a.importance || b.date.localeCompare(a.date)), used = new Set();
  const take = (ok, n, beside) => {
    const out = [];
    for (const p of list) {
      if (out.length === n) break;
      if (!used.has(p.id) && ok(p) && ![...beside, ...out].some((o) => similarity(o.title, p.title) > 0.5)) { out.push(p); used.add(p.id); }
    }
    return out;
  };
  const lead = [];
  PLACES.forEach((ok, i) => {
    let one = i ? [] : take((p) => ok(p) && hasPhoto(p), 1, lead);
    if (!one.length) one = take(ok, 1, lead);
    if (!one.length && i === 2) one = take(STAND_IN, 1, lead);
    lead.push(...(one.length ? one : take(() => true, 1, lead)));
  });
  lead.push(...take(hasPhoto, 2, lead)); // two more fill the last row
  const blocks = sections.map((s) => ({ s, list: take((p) => p.section === s.id, 4, lead) })).filter((b) => b.list.length);
  return { lead, blocks, rest: list.filter((p) => !used.has(p.id)) };
}

export const noon = (day) => new Date(`${day}T12:00:00+05:30`);
const words = (day, o) => new Intl.DateTimeFormat('ml-IN', { ...o, timeZone: 'Asia/Kolkata', numberingSystem: 'latn' }).format(noon(day));
export const dayName = (day) => words(day, { day: 'numeric', month: 'long', year: 'numeric' });
const monthName = (day) => words(day, { month: 'long', year: 'numeric' });
const weekday = (day) => words(day, { weekday: 'long' });

// papers: [{ day, posts, first }], where first is the day's top story. The newest one lies on top with its front page up.
export function pile(papers, photo) {
  const [top, ...under] = papers;
  return `<div class="oldpile"><a class="oldtop" href="/papers/${top.day}/"><span class="oldsheet"><img src="/logo-ink.png" alt="" width="1434" height="347" loading="lazy"><b>${weekday(top.day)}, ${dayName(top.day)}</b><span class="oldlead">${photo(top.first)}<strong>${esc(clip(top.first.title, 90))}</strong></span></span></a>${under.length ? `<ol>${under.map((x) => `<li><a href="/papers/${x.day}/"><b>${dayName(x.day)}</b><span>${esc(x.first.title)}</span></a></li>`).join('')}</ol>` : ''}</div>`;
}
export const papersBox = (papers, photo) => (papers.length ? `<section class="sec" id="papers" aria-labelledby="op"><h2 id="op">പഴയ പത്രങ്ങൾ<a href="/papers/">എല്ലാ ദിവസവും</a></h2><p class="oldsay">ഒരു ദിവസം തിരഞ്ഞെടുക്കൂ, അന്നത്തെ പത്രം തുറക്കാം.</p>${pile(papers.slice(0, 7), photo)}</section>` : '');

export function papersPage(papers, photo) {
  const months = Map.groupBy(papers, (x) => x.day.slice(0, 7));
  return `<h1 class="ptitle">പഴയ പത്രങ്ങൾ</h1>${papers.length ? `<form class="oldpick" hidden><label for="oldday">ഏതു ദിവസത്തെ പത്രം വേണം?</label><input id="oldday" type="date" required min="${papers.at(-1).day}" max="${papers[0].day}" value="${papers[0].day}"><button>പത്രം തുറക്കാം</button><p role="status"></p></form>
${[...months.values()].map((l) => `<section class="oldmonth"><h2>${monthName(l[0].day)}</h2>${pile(l, photo)}</section>`).join('')}` : '<p class="empty">ആദ്യത്തെ പഴയ പത്രം നാളെ ഇവിടെ കാണാം.</p>'}`;
}
