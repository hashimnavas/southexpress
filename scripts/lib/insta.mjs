// Instagram: what is posted when, the words under a post, and the cards. scripts/insta.mjs does the work. README "Instagram".
import { namesOf, placeOf } from '../../play/places.mjs';
import { istDay } from '../../play/day.mjs';
import { gregorian } from '../../static/calendar.js';
import { wordsOf } from '../../static/dialect-words.js';
import { LAND, SIZE } from '../../static/kerala.js';
import { matcher } from './events.mjs';
import { isKeralaStory } from './headlines.mjs';
import { clip, esc, similarity } from './text.mjs';

export const PAGE = '/insta/';
// Hours in India time. An update inside these hours makes the post; if none comes, that post is left out for the day.
export const SLOTS = [{ id: 'morning', from: 7, to: 11 }, { id: 'noon', from: 12, to: 17 }, { id: 'evening', from: 18, to: 22 }];
const istHour = (now) => new Date(now + 198e5).getUTCHours();
// Before the day "full" (2027-01-08, India time) only the evening post goes out: a slow start for a quiet account.
export const slotNow = (now, full = '') => SLOTS.find((s) => istHour(now) >= s.from && istHour(now) < s.to && (s.id === 'evening' || new Date(now + 198e5).toISOString().slice(0, 10) >= full))?.id;

// News that does not belong on Instagram, or that could get the account flagged: suicide, sexual crime, drugs, killings.
const NOT = /ആത്മഹത്യ|ജീവനൊടുക്ക|മരിച്ച നിലയിൽ|തൂങ്ങിമരി|പീഡന|പീഡിപ്പി|ബലാത്സംഗ|ലൈംഗിക|പോക്സോ|അണ്ഡം|നഗ്ന|കഞ്ചാവ്|ഹാഷിഷ്|എംഡിഎംഎ|ലഹരി|മയക്കുമരുന്ന്|കൊലപ്പെടുത്തി|കൊലപാതക|വെട്ടിക്കൊ|കുത്തിക്കൊ|കൊന്നു|മൃതദേഹ|ബോംബ|ഭീകര|തീവ്രവാദ/;
export const allowed = (p) => !NOT.test(`${p.title} ${p.summary}`);
const weight = (p) => p.importance * 2 + Math.min(8, p.links?.length || (p.release ? 2 : 0)) / 2;

// The five of the morning: the most reported ones of the last day, at least two from Kerala, at most two from abroad, each event once.
export function topFive(posts, now) {
  const list = posts.filter((p) => now - Date.parse(p.date) < 24 * 36e5 && Date.parse(p.date) <= now && p.importance >= 3 && allowed(p)).sort((a, b) => weight(b) - weight(a) || b.date.localeCompare(a.date));
  const alike = matcher(posts.filter((p) => now - Date.parse(p.date) < 8 * 864e5)), out = [];
  const add = (from, n) => { for (const p of from) { if (n <= 0 || out.length === 5) return; if (out.includes(p) || out.some((o) => similarity(o.title, p.title) > 0.4 || alike(o, p) >= 0.3)) continue; out.push(p); n--; } };
  const home = (p) => isKeralaStory(p), away = (p) => p.section === 'world';
  add(list.filter(home), 2); add(list.filter((p) => !home(p) && !away(p)), 2); add(list.filter(away), 1); add(list.filter((p) => !away(p)), 5); add(list.filter(away), 1);
  return out.length >= 3 ? out : [];
}

// Hashtags: few and fitting. Many of them, or the same long row every day, look like spam.
const TAGS = { morning: '#malayalamnews #keralanews #southexpress', place: '#kerala #keralatourism #southexpress', dialect: '#malayalam #kerala #southexpress', evening: '#malayalamnews #kerala #southexpress' };
const SITE = 'southexpressnews.com', GO = `🔗 ബയോയിലെ ലിങ്ക് തൊടൂ: ${SITE}`;
const photoLine = (list) => { const l = [...new Set(list.filter((x) => x?.credit).map((x) => `${x.credit} (${x.license})`))]; return l.length ? `\n\nഫോട്ടോ: ${l.join('; ')}, Wikimedia Commons` : ''; };
const slim = (x) => x && ({ src: x.src, credit: x.credit, license: x.license, page: x.page });

// Returns the post for one slot, or null when there is nothing good to post.
// "picture" gives a story's photo. Only free photos with a licence are used here, never those of the government or readers.
export function makePost(slot, { now, posts, daily, places, districts, picture, used = [] }) {
  const day = istDay(now), id = `${day}-${slot}`, date = gregorian(new Date(now)), seen = new Set();
  const free = (p) => { const x = picture(p, seen); if (!x?.license || !x.credit) return null; seen.add(x.src); return slim(x); };
  const label = (p) => p.district ? districts[p.district] : { kerala: 'കേരളം', districts: 'കേരളം', india: 'ഇന്ത്യ', gulf: 'ഗൾഫ്', world: 'ലോകം', sports: 'കായികം', cinema: 'സിനിമ', education: 'വിദ്യാഭ്യാസം', jobs: 'തൊഴിൽ', health: 'ആരോഗ്യം', culture: 'സംസ്കാരം' }[p.section];
  if (slot === 'morning') {
    const five = topFive(posts, now); if (!five.length) return null;
    const stories = five.map((p) => ({ slug: p.slug, title: p.title, text: p.summary, label: label(p), photo: free(p) }));
    // The cover needs a photo when there is one.
    const first = stories.findIndex((s) => s.photo); if (first > 0) stories.unshift(...stories.splice(first, 1));
    return { id, kind: 'morning', day, date, stories, link: PAGE,
      caption: `ഇന്നത്തെ ${stories.length} പ്രധാന വാർത്തകൾ ☕\n\n${stories.map((s, i) => `${i + 1}. ${s.title}`).join('\n')}\n\nഓരോന്നും ഉറവിടം സഹിതം വായിക്കാം.\n${GO}${photoLine(stories.map((s) => s.photo))}\n\n${TAGS.morning}` };
  }
  // One day a place, the next day a word.
  if (slot === 'noon' && Math.round(Date.parse(day) / 864e5) % 2 && places.length) {
    const p = placeOf(day, places), names = namesOf(day, places).map((x) => x.name);
    return { id, kind: 'place', day, date, names, photo: { src: `/places/${p.file}-a.jpg`, credit: p.credit, license: p.license }, link: '/#today',
      caption: `ഈ സ്ഥലം ഏതാണ്? 👀\n\nഊഹം കമന്റിൽ എഴുതൂ. ഉത്തരം ഇന്ന് രാത്രി 8 മണിക്ക് സൈറ്റിൽ. അവിടെ കളിച്ചാൽ പോയിന്റും കിട്ടും.\n${GO}${photoLine([p])}\n\n${TAGS.place}` };
  }
  if (slot === 'noon') {
    const w = wordsOf(day)[0];
    return { id, kind: 'dialect', day, date, word: w.word, say: w.say, link: '/#today',
      caption: `“${w.word}” എന്നു കേട്ടിട്ടുണ്ടോ? 🤔\n\nഎന്താണ് അർഥം? ഏതു ജില്ലയിലാണ് ഇങ്ങനെ പറയുന്നത്? കമന്റിൽ എഴുതൂ.\nഉത്തരവും ഇന്നത്തെ മറ്റു രണ്ടു വാക്കുകളും സൈറ്റിലെ കളിയിലുണ്ട്.\n${GO}\n\n${TAGS.dialect}` };
  }
  // Evening: the explainer of the day's big story, whose other answers are on the site; without a new one, the most reported Kerala story.
  const why = daily?.day === day && daily.why?.points?.length === 3 && !NOT.test(daily.why.title) ? daily.why : null;
  if (slot === 'evening' && why) {
    return { id, kind: 'why', day, date, title: why.title, points: [why.points[0], ...why.points.slice(1).map((x) => ({ q: x.q }))], link: '/daily/',
      caption: `${why.title}\n\n${why.points.map((x) => `▪️ ${x.q}`).join('\n')}\n\nഉത്തരങ്ങൾ ലളിതമായ മലയാളത്തിൽ സൈറ്റിൽ വായിക്കാം.\n${GO}\n\n${TAGS.evening}` };
  }
  if (slot !== 'evening') return null;
  const p = posts.filter((x) => isKeralaStory(x) && now - Date.parse(x.date) < 24 * 36e5 && Date.parse(x.date) <= now && x.importance >= 3 && allowed(x) && !used.includes(x.slug)).sort((a, b) => weight(b) - weight(a) || b.date.localeCompare(a.date))[0];
  if (!p) return null;
  const story = { slug: p.slug, title: p.title, text: p.summary, label: label(p), photo: free(p) };
  return { id, kind: 'story', day, date, stories: [story], link: `/news/${p.slug}/`, caption: `${p.title}\n\n${clip(p.summary, 300)}\n\nഉറവിടങ്ങളും കൂടുതൽ വാർത്തകളും സൈറ്റിൽ.\n${GO}${photoLine([story.photo])}\n\n${TAGS.evening}` };
}

// The page the link in the profile opens: what was posted, with its links. "online" says which stories still stand, "shown" which cards exist.
export function instaPage(list, { online, shown, news, ad }) {
  const TITLE = { morning: 'ഇന്നത്തെ വാർത്തകൾ', place: 'ഈ സ്ഥലം ഏതാണ്?', dialect: 'ഏതു നാട്ടിലെ വാക്ക്?' }, GO = { place: 'ഉത്തരം പറയാം', dialect: 'ഉത്തരം കാണാം', why: 'ഉത്തരങ്ങൾ വായിക്കാം', story: 'വാർത്ത വായിക്കാം' };
  const items = list.slice(0, 4).map((p) => {
    const links = (p.stories || []).filter((s) => online(s.slug)); if (p.stories && !links.length) return '';
    const title = p.kind === 'why' ? p.title : p.kind === 'story' ? links[0].title : TITLE[p.kind];
    // A quiz changes every day, so an old one has no answer to show.
    if (['place', 'dialect'].includes(p.kind) && p.day !== list.today) return '';
    return `<article class="post${shown(p) ? '' : ' bare'}">${shown(p) ? `<img src="/insta/${p.id}-1.jpg" alt="" width="1080" height="1350">` : ''}<div><h2>${esc(title)}</h2><p class="meta">${esc(p.date)}</p>${p.kind === 'morning' ? `<ol>${links.map((s) => `<li><a href="/news/${s.slug}/">${esc(s.title)}</a></li>`).join('')}</ol>` : `<a class="go" href="${p.link}">${GO[p.kind]}</a>`}</div></article>`;
  }).join('');
  return `<h1 class="ptitle">ഇൻസ്റ്റഗ്രാമിൽ നിന്ന് സ്വാഗതം</h1><div class="insta">${items}</div>${ad}<h2 class="ptitle small">ഇപ്പോഴത്തെ പ്രധാന വാർത്തകൾ</h2><div class="list">${news}</div><p class="insta"><a class="go" href="/">മുഴുവൻ പത്രം തുറക്കാം</a></p>`;
}

// ---- Cards: 1080 x 1350, the paper lying on the table. ----
const foot = (more) => `<footer><b>${more}</b><span>${SITE}</span></footer>`;
const by = (x) => (x?.credit ? `<small class="by">${x.src.startsWith('/places/') ? 'ഫോട്ടോ' : 'ഫയൽ ചിത്രം'}: ${esc(x.credit)}, ${esc(x.license)}</small>` : '');
const pic = (x) => (x ? `<figure><img src="${esc(x.src)}" alt="">${by(x)}</figure>` : '');
const head = (date) => `<header><img src="/logo-ink.png" alt=""><p>${esc(date.replace(', ', '\n'))}</p></header>`;
const tag = (t) => `<p class="tag">${esc(t)}</p>`;
const end = () => ['end', `<img class="big" src="/logo-ink.png" alt=""><h1 class="fit" data-max="104">മുഴുവൻ വാർത്തകളും ഉറവിടം സഹിതം സൈറ്റിൽ</h1><p class="way">ബയോയിലെ ലിങ്ക് തൊടൂ</p>${foot('എന്നും പുതിയ വാർത്തകൾ')}`];

// Each card is [class, html].
export function cardsOf(post) {
  if (post.kind === 'morning') {
    const n = post.stories.length;
    return [...post.stories.map((s, i) => i === 0
      ? ['cover', `${head(post.date)}<p class="strip">ഇന്നത്തെ ${n} വാർത്തകൾ</p>${pic(s.photo)}<h1 class="fit" data-max="100">${esc(s.title)}</h1>${foot('നീക്കി നോക്കൂ →')}`]
      : [s.photo ? 'story' : 'story plain', `<p class="no">${i + 1}<i>/${n}</i></p>${tag(s.label)}${pic(s.photo)}<h1 class="fit" data-max="${s.photo ? 84 : 124}">${esc(s.title)}</h1><p class="text">${esc(s.text)}</p>${foot(i + 1 < n ? 'അടുത്ത വാർത്ത →' : 'ഇനിയുമുണ്ട് →')}`]), end()];
  }
  if (post.kind === 'story') {
    const s = post.stories[0];
    return [['cover', `${head(post.date)}<p class="strip">ഇന്ന് കേരളം സംസാരിച്ചത്</p>${pic(s.photo)}<h1 class="fit" data-max="${s.photo ? 100 : 140}">${esc(s.title)}</h1>${foot('നീക്കി നോക്കൂ →')}`],
      ['story plain', `${tag(s.label)}<p class="text large fit" data-max="58">${esc(clip(s.text, 420))}</p><p class="way">ബയോയിലെ ലിങ്ക് തൊടൂ</p>${foot('ഉറവിടം സഹിതം വായിക്കാം')}`]];
  }
  if (post.kind === 'why') {
    return [['cover why', `${head(post.date)}<p class="strip">അറിഞ്ഞിരിക്കാം</p><h1 class="fit" data-max="150">${esc(post.title)}</h1><ol>${post.points.map((x) => `<li>${esc(x.q)}</li>`).join('')}</ol>${foot('നീക്കി നോക്കൂ →')}`],
      ['story plain', `${tag(post.title)}<h1 class="fit" data-max="92">${esc(post.points[0].q)}</h1><p class="text large fit" data-max="64">${esc(post.points[0].a)}</p>${foot('അടുത്ത ചോദ്യം →')}`],
      ['story plain rest', `${tag('ബാക്കി ഉത്തരങ്ങൾ സൈറ്റിൽ')}${post.points.slice(1).map((x) => `<h2>${esc(x.q)}</h2>`).join('')}<p class="way">ബയോയിലെ ലിങ്ക് തൊടൂ</p>${foot('ലളിതമായ മലയാളത്തിൽ')}`]];
  }
  if (post.kind === 'place') return [['quiz place', `${head(post.date)}<h1 class="fit" data-max="118">ഈ സ്ഥലം ഏതാണ്?</h1>${pic(post.photo)}<ul>${post.names.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${foot('ഉത്തരം രാത്രി 8-ന് സൈറ്റിൽ')}`]];
  const map = `<svg viewBox="0 0 ${SIZE.join(' ')}">${Object.values(LAND).map((l) => `<path d="${l.d}"/>`).join('')}</svg>`;
  return [['quiz dialect', `${head(post.date)}<div class="two"><div><p class="strip">നാട്ടുഭാഷ</p><h1 class="fit" data-max="150">${esc(post.word)}</h1><blockquote>${esc(post.say)}</blockquote><p class="ask">അർഥം അറിയാമോ? ഏതു ജില്ലയിലെ വാക്കാണ്?</p></div><figure>${map}<small class="by">മാപ്പ്: DataMeet, CC BY 2.5 IN</small></figure></div>${foot('ഉത്തരം സൈറ്റിലെ കളിയിൽ')}`]];
}

export const cardPage = ([cls, html], base, n = 0) => `<!DOCTYPE html><html lang="ml"><meta charset="utf-8"><base href="${base}"><link rel="stylesheet" href="insta-card.css"><body><main class="${cls}" style="--turn:${[-0.7, 0.5, -0.4, 0.6, -0.5, 0.4][n % 6]}deg">${html.replaceAll('src="/', 'src="')}</main>
<script>document.fonts.ready.then(()=>{const m=document.querySelector('main'),f=document.querySelector('footer');for(const h of document.querySelectorAll('.fit')){let s=+h.dataset.max;const bad=()=>m.scrollHeight>m.clientHeight+1||h.scrollWidth>h.clientWidth+1||[...m.children].some(c=>c!==f&&c.getBoundingClientRect().bottom>f.getBoundingClientRect().top-18);h.style.fontSize=s+'px';while(s>44&&bad())h.style.fontSize=(s-=2)+'px'}})</script></body></html>`;
