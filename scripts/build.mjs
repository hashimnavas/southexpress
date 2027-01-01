// Turns content/ into a finished website in dist/. Use --preview for a small copy with relative links.
import { earlierBox, matcher, SAME } from './lib/events.mjs';
import { isKeralaStory } from './lib/headlines.mjs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readFileSync, cpSync, existsSync, mkdirSync, rmSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { wholeLetters } from '../static/letters.js';
import { clip, esc, safeUrl, similarity } from './lib/text.mjs';
import { keepWithin, loadConfig, loadFolder, loadOwnPosts, readJson, ROOT } from './lib/store.mjs';
import { stockFor } from './lib/photos.mjs';
import fixedPages from './lib/pages.mjs';
import { istDay } from '../play/day.mjs';
import { gregorian, hijri, kollavarsham, printed } from '../static/calendar.js';
import { PLACES } from './lib/weather.mjs';
import { huntBox, todayBox, calendarBox, cricketBox, mineBox, goldBox, gamesBox, moneyBoard, playPage, approvePage, photoBox, photoPage, writePage, visitorsPage, guessBox, reportBox, weatherBox, helpBox, helpSection } from './lib/boxes.mjs';
import { myPaperBox, myPaperPage } from './lib/mypaper.mjs';
import { banner, bannersOn } from './lib/banners.mjs';
import { sellPage } from './lib/sell.mjs';
import { adsPage, noticesOn, RATES_PDF, lineAd, ratesPage, ratesText, readTariff, sponsorsOn, tableAd, teaAd } from './lib/ads.mjs';
import { CHAI, chaiBox, chaiLine, chaiOn, chaiPage } from './lib/chai.mjs';
import { NOTICE_PAGES, noticesBox, noticesPage } from './lib/notices.mjs';
import { frontKinds, KINDS, tipOf } from './lib/daily.mjs';
import { dayName, edition, noon, papersBox, papersOf, papersPage } from './lib/papers.mjs';
import { asPosts } from './lib/own.mjs';
import { festivals } from './lib/festivals.mjs';
import { adLine, onAir, radioIndex, radioKey, radioTool } from './lib/radio.mjs';
import { cartoonsNow, funBox, funPages, loadSerials, serialsNow } from './lib/serial.mjs';
import { instaPage, PAGE } from './lib/insta.mjs';
import { redirects } from './lib/redirects.mjs';
import { releasesFirst } from './lib/releases.mjs';
import { topFirst } from './lib/top.mjs';
import { keepLocal, ofDistrict } from './lib/local.mjs';

const preview = process.argv.includes('--preview');
const c = loadConfig();
const OUT = join(ROOT, preview ? 'preview' : 'dist');
const now = new Date();
const sectionName = Object.fromEntries(c.sections.map((s) => [s.id, s.name]));
const districtName = Object.fromEntries(c.districts.map((d) => [d.id, d.name]));
const pages = fixedPages(c);
// Games, sign-in and leaderboards need the server, so the preview has none.
const arena = !!c.googleClientId && !preview;
const notices = arena && noticesOn(c), chai = arena && chaiOn(c);
const sponsors = sponsorsOn(readJson(join(process.env.CONTENT_DIR || join(ROOT, 'content'), 'sponsors.json'), {}), istDay(now.getTime()), console.warn, readJson(join(process.env.CONTENT_DIR || join(ROOT, 'content'), 'booked.json'), []));
const banners = bannersOn(readJson(join(process.env.CONTENT_DIR || join(ROOT, 'content'), 'banners.json'), {}), istDay(now.getTime()), join(ROOT, 'static/posters'), console.warn, readJson(join(process.env.CONTENT_DIR || join(ROOT, 'content'), 'posters.json'), null)), poster = (id) => banner(banners, id);
const privateRates = readTariff(process.env.AD_TARIFF);
if (privateRates) c.tariff = privateRates;
// Says only where the rates came from: this log is public.
console.log(`Main ad rates: ${privateRates ? 'private setting' : c.tariff ? 'config.json' : 'missing, so there is no /rates/ page'}`);
const LOGO = existsSync(join(ROOT, 'static/logo-ink.png'));

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
// Photos are copied further down, once it is known which stories stay.
const PHOTOS = join(ROOT, 'static/photos');
cpSync(join(ROOT, 'static'), OUT, { recursive: true, filter: (f) => f !== PHOTOS });

const content = process.env.CONTENT_DIR || join(ROOT, 'content');
const ownFile = readJson(join(content, 'own.json'), { list: [], gone: [] });
let posts = [
  ...asPosts(ownFile, PHOTOS).map((p) => ({ ...p, path: `/news/${p.slug}/` })),
  ...loadFolder(join(content, 'posts')).map((p) => ({ ...p, path: `/news/${p.slug}/` })),
  ...loadOwnPosts(join(content, 'my-posts')).map((p) => ({ ...p, path: `/news/${p.slug}/` })),
].filter((p) => Date.parse(p.date) <= now.getTime() + 6e5 && sectionName[p.section])
  .sort((a, b) => b.date.localeCompare(a.date));

// Daily cartoon and serial story. Cartoons whose day has not come stay out of the site.
const toons = cartoonsNow(now), serials = serialsNow(loadSerials(join(ROOT, 'content/serial')), now), funs = funPages(toons, serials, c.url);
for (const f of readdirSync(join(OUT, 'cartoons'))) if (![...toons.past, toons.next].some((x) => x?.n === parseInt(f, 10))) rmSync(join(OUT, 'cartoons', f));

// A story's picture: its own, a file photo, or a general one for its topic. Some have none.
const stock = readJson(join(content, 'stock-photos.json'), {});
const picture = (p) => {
  if (p.image) return { src: p.image, w: p.imageWidth, h: p.imageHeight, by: p.photoBy, own: true };
  if (p.photo && safeUrl(p.photo.page)) return p.photo;
  return stockFor(p, stock);
};

// Cloudflare's free plan holds 20,000 files. When the space is full the oldest stories leave the site; hand-written ones always stay.
// Browsers keep styles and scripts for hours. New ones get a new address, so that nobody sees an old one with a new page.
const code = readdirSync(OUT, { recursive: true }).filter((f) => /\.(css|js)$/.test(f)).sort();
const codeVersion = createHash('sha1').update(code.map((f) => readFileSync(join(OUT, f))).join('')).digest('hex').slice(0, 8);
if (!preview) for (const f of code) if (f.endsWith('.js')) writeFileSync(join(OUT, f), readFileSync(join(OUT, f), 'utf8').replace(/((?:from |import\()['`]\.{1,2}\/[^'`]+\.js)(?=['`])/g, `$1?v=${codeVersion}`));
const count = (dir) => readdirSync(dir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).length;
const fixed = count(OUT) + c.sections.length * 40 + c.districts.length * 40 + pages.length + 50 + funs.length + papersOf(posts, now).length;
posts = preview ? posts.slice(0, 36) : keepWithin(posts, (c.maxFiles || 19000) - fixed, (p) => picture(p)?.src);
if (existsSync(PHOTOS)) {
  mkdirSync(join(OUT, 'photos'), { recursive: true });
  for (const src of new Set([...posts.map((p) => picture(p)?.src), ...Object.values(stock).flat().flatMap((t) => t.photos || [t]).map((x) => x.src), readJson(join(content, 'cricket.json'), {}).last?.photo?.src])) if (src?.startsWith('/photos/') && existsSync(join(ROOT, 'static', src))) cpSync(join(ROOT, 'static', src), join(OUT, src));
  // Light copies need Python with Pillow. Without it the site simply shows the full photos.
  if (!preview) spawnSync('python3', [join(ROOT, 'tools/small.py'), OUT], { stdio: 'inherit' });
}
const light = (src) => { const s = src?.startsWith('/photos/') && src.replace('/photos/', '/photos/s/').replace(/\.\w+$/, '.webp'); return s && existsSync(join(OUT, s)) ? s : null; };

const stamp = (d) => {
  const f = (o) => new Intl.DateTimeFormat('ml-IN', { ...o, timeZone: 'Asia/Kolkata', numberingSystem: 'latn' }).format(new Date(d));
  const day = f({ day: 'numeric', month: 'long', year: 'numeric' });
  return now - new Date(d) > 7 * 864e5 ? day : `${day}, ${f({ hour: 'numeric', minute: '2-digit' })}`;
};
const time = (d) => `<time datetime="${d}">${stamp(d)}</time>`;
const label = (p) => p.district ? districtName[p.district] : sectionName[p.section];
const labelPath = (p) => p.district ? `/districts/${p.district}/` : `/${p.section}/`;

const wordmark = LOGO
  ? `<img src="/logo-ink.png" alt="${esc(c.name)}" width="1434" height="347">`
  : `<span>സൗത്ത്</span><svg viewBox="0 0 40 72" aria-hidden="true"><path d="M31 2C12 4 2 16 5 28c3 11 20 13 18 25-1 7-8 10-17 9 5 8 18 9 25 1 9-10 5-22-4-29-9-7-12-12-10-19 1-6 6-10 14-13z"/></svg><span>എക്സ്പ്രസ്സ്</span>`;

function layout({ title, description, path, body, active, type = 'website', image, jsonld, noindex, prev, next, bare, script }) {
  const full = title ? `${title} | ${c.name}` : `${c.name}: മലയാളം വാർത്തകൾ | ${c.nameEn}`;
  const desc = esc(clip(description || c.description, 200));
  const url = c.url + encodeURI(path), newsy = active && !['play', 'story', 'cartoon', 'papers', 'mypaper', 'family', 'classifieds'].includes(active);
  return `<!DOCTYPE html>
<html lang="ml"><head><meta charset="utf-8"><title>${esc(full)}</title>${preview ? '<meta name="claude:search" content="Preview of a Malayalam news website with section pages, district pages, articles and search. The front page is a newspaper and a glass of tea on a wooden table; scrolling opens the paper.">' : ''}
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${desc}">
<link rel="canonical" href="${url}">${noindex || c.testing ? '<meta name="robots" content="noindex">' : '<meta name="robots" content="max-image-preview:large">'}${prev ? `<link rel="prev" href="${prev}">` : ''}${next ? `<link rel="next" href="${next}">` : ''}
<meta property="og:type" content="${type}"><meta property="og:site_name" content="${esc(c.name)}"><meta property="og:title" content="${esc(title || c.name)}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${url}"><meta property="og:image" content="${c.url}${image || '/share.png'}"><meta property="og:locale" content="ml_IN"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#5b3420"><link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="manifest" href="/manifest.webmanifest"><link rel="alternate" type="application/rss+xml" title="${esc(c.name)}" href="/feed.xml">
<link rel="preload" href="/fonts/anek-ml.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/style.css">${path === '/' || path.startsWith('/papers/') ? '<link rel="stylesheet" href="/papers.css">' : ''}${path === '/' ? '<link rel="stylesheet" href="/live.css"><link rel="stylesheet" href="/radio.css">' : ''}${['/', '/daily/'].includes(path) ? '<link rel="stylesheet" href="/daily.css">' : ''}${path === '/' || /^\/(story|cartoon)\//.test(path) ? '<link rel="stylesheet" href="/fun.css">' : ''}${!preview && ['/', '/mypaper/'].includes(path) ? '<link rel="stylesheet" href="/mypaper.css">' : ''}${arena && ['/', '/play/', '/approve/'].includes(path) ? '<link rel="stylesheet" href="/play.css">' : ''}${arena && ['/', '/approve/'].includes(path) ? '<link rel="stylesheet" href="/ask.css">' : ''}${notices && ['/', '/family/', '/classifieds/', '/approve/'].includes(path) ? '<link rel="stylesheet" href="/notices.css">' : ''}${['/rates/', '/advertise/'].includes(path) ? '<link rel="stylesheet" href="/tariff.css">' : ''}${['/', '/play/', '/advertise/', '/family/', '/classifieds/', '/chai/'].includes(path) ? '<link rel="stylesheet" href="/ads.css">' : ''}${chai && (type === 'article' || ['/', '/chai/'].includes(path)) ? '<link rel="stylesheet" href="/chai.css">' : ''}${arena && ['/', '/photo/', '/approve/'].includes(path) ? `${path === '/photo/' ? '<link rel="stylesheet" href="/play.css">' : ''}<link rel="stylesheet" href="/snap.css">${path === '/' ? '<link rel="stylesheet" href="/today.css">' : ''}` : ''}${arena && path === '/write/' ? '<link rel="stylesheet" href="/play.css"><link rel="stylesheet" href="/write.css">' : ''}${arena && path === '/sell/' ? '<link rel="stylesheet" href="/play.css"><link rel="stylesheet" href="/write.css"><link rel="stylesheet" href="/sell.css">' : ''}${arena && path === '/visitors/' ? '<link rel="stylesheet" href="/play.css"><link rel="stylesheet" href="/visitors.css">' : ''}${path === PAGE ? '<link rel="stylesheet" href="/insta.css">' : ''}${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>` : ''}</head>
<body${path === '/' ? ' class="home"' : ''}><a class="skip" href="#main">ഉള്ളടക്കത്തിലേക്ക്</a>
${path === '/' ? '' : `<header class="mast"><div class="wrap top"><p id="dates">${gregorian(now)}<span>കൊല്ലവർഷം ${kollavarsham(now).text}</span><span>ഹിജ്റ ${hijri(now)}</span></p></div>
<div class="wrap brand"><a class="logo${LOGO ? ' img' : ''}" href="/" aria-label="${esc(c.name)}, ഹോം">${wordmark}</a><form role="search" action="/search/"><label class="hide" for="q">വാർത്ത തിരയുക</label><input id="q" name="q" type="search" placeholder="വാർത്ത തിരയുക" autocomplete="off"><button>തിരയുക</button></form></div></header>`}
${path === '/' ? '' : `${worldTick()}
<nav class="sections" aria-label="വിഭാഗങ്ങൾ"><div class="wrap">${[{ id: '', name: 'ഹോം' }, { id: 'headlines', name: 'തലക്കെട്ടുകൾ' }, { id: 'daily', name: 'അറിഞ്ഞിരിക്കാം' }, ...(serials.length ? [{ id: 'story', name: 'തുടർക്കഥ' }] : []), ...(toons.today ? [{ id: 'cartoon', name: 'കാർട്ടൂൺ' }] : []), { id: 'papers', name: 'പഴയ പത്രങ്ങൾ' }, ...(notices ? NOTICE_PAGES.map((x) => ({ id: x.path.slice(1, -1), name: x.title })) : []), ...(arena ? [{ id: 'play', name: 'കളികൾ' }] : []), ...(preview ? [] : [{ id: 'mypaper', name: 'എന്റെ പത്രം' }]), ...c.sections].map((s) => `<a href="${s.id ? `/${s.id}/` : '/'}"${active === s.id ? ' aria-current="page"' : ''}>${s.name}</a>`).join('')}</div></nav>`}
${path === '/' ? body : `<main id="main"><div class="page${bare ? '' : ' wrap'}">${newsy ? poster('top') : ''}${body}</div></main>`}
${breakingTick()}${path === '/' ? '' : `<footer>${newsy ? poster('foot') : ''}<div class="wrap"><div><p class="fname">${esc(c.name)}</p><p>ചുരുക്കത്തിൽ, ഉറവിടം സഹിതം.</p><p><a href="${c.whatsapp}" rel="noopener">WhatsApp ചാനൽ</a> <a href="${c.instagram}" rel="noopener">Instagram</a> <a href="/feed.xml">RSS</a></p></div><nav aria-label="സൈറ്റ് വിവരങ്ങൾ">${chai ? `<a href="/chai/">${CHAI.title}</a>` : ''}${pages.map((p) => `<a href="/${p.slug}/">${p.title}</a>`).join('')}</nav></div></footer>`}
<script type="module" src="/site.js"></script>${script ? `<script type="module" src="${script}"></script>` : ''}${path === '/' ? '<script type="module" src="/turns.js"></script><script type="module" src="/paper.js"></script><script type="module" src="/live.js"></script><noscript><link rel="stylesheet" href="/flat.css"></noscript>' : ''}</body></html>`;
}

const stop = '<button type="button" aria-label="ടിക്കർ നിർത്തുക" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="a" d="M7 5h4v14H7zM13 5h4v14h-4z"/><path class="b" d="M8 5l12 7-12 7z"/></svg></button>';
const breakingTick = () => { const l = posts.slice(0, 14); return l.length ? `<aside class="tick live" aria-label="ബ്രേക്കിങ് ന്യൂസ്"><b>ബ്രേക്കിങ്</b><div><ul>${l.map((p) => `<li><a href="${p.path}"><em>${label(p)}</em>${esc(p.title)}</a></li>`).join('')}</ul></div>${stop}</aside>` : ''; };
const worldTick = () => { const l = headlines.slice(0, 16); return l.length ? `<aside class="tick slow" aria-label="മറ്റു മാധ്യമങ്ങളിലെ തലക്കെട്ടുകൾ"><div><ul>${l.map((h) => `<li><a href="${esc(h.url)}" rel="noopener nofollow"><em>${esc(h.site.replace(/\.com$/, ''))}</em>${esc(clip(h.title, 90))}</a></li>`).join('')}</ul></div>${stop}</aside>` : ''; };
const written = new Set();
function save(path, html) {
  const file = join(OUT, path.endsWith('/') ? `${path}index.html` : path);
  if (written.has(file)) throw new Error(`Two pages at ${path}`);
  written.add(file);
  if (preview && file.endsWith('.html')) {
    html = html.replace(/<link rel="(manifest|alternate)"[^>]*>/g, '').replace('<a href="/feed.xml">RSS</a>', '');
    const up = '../'.repeat(path.split('/').length - 2) || './';
    html = html.replace(/ (href|src|action|srcset|poster)="\/(?!\/)([^"]*)"/g, (m, a, p) => ` ${a}="${up}${p.replace(/(^|\/)$/, '$1index.html')}"`).replace(/ crossorigin/g, '').replace('<html ', `<html data-root="${up}" `);
  }
  if (!preview && file.endsWith('.html')) html = html.replace(/ (href|src)="(\/[\w/-]+\.(?:css|js))"/g, ` $1="$2?v=${codeVersion}"`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, wholeLetters(html));
}

const img = (p, lazy = true, i = picture(p)) => { const s = i && light(i.src); return i ? `<img src="${esc(i.src)}"${s ? ` srcset="${s} 900w, ${esc(i.src)} ${i.w || 1280}w" sizes="(max-width:640px) 60vw, 420px"` : ''} alt=""${i.w ? ` width="${i.w}" height="${i.h}"` : ''}${lazy ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async">` : '<span class="nophoto"></span>'; };
const credit = (i) => `${i.title ? `${esc(clip(i.title.replace(/\.jpe?g$/i, '').trim(), 60))}. ` : ''}<a href="${esc(i.page)}" rel="noopener">${esc(i.credit)}</a>, ${i.licenseUrl ? `<a href="${esc(i.licenseUrl)}" rel="noopener license">${esc(i.license)}</a>` : esc(i.license)}`;
// Marks a story that we wrote ourselves, so that readers can tell it from the AI summaries.
const ours = (p) => (p.own ? '<b class="ours">സ്വന്തം വാർത്ത</b> ' : p.release ? '<b class="ours gov">സർക്കാർ അറിയിപ്പ്</b> ' : '');
const kicker = (p) => `<p class="meta">${ours(p)}<a href="${labelPath(p)}">${label(p)}</a> ${time(p.date)}</p>`;
const card = (p, { h = 3, sum = true, pic = picture } = {}) => `<article class="card"><a class="ph" href="${p.path}" tabindex="-1" aria-hidden="true">${img(p, true, pic(p))}</a><div><h${h}><a href="${p.path}">${esc(p.title)}</a></h${h}>${sum && p.summary ? `<p>${esc(clip(p.summary, 150))}</p>` : ''}${kicker(p)}</div></article>`;

// Front page: one newspaper. A story appears once only.
const shown = new Set(), onFront = []; let leading = true;
const fresh = (list, n) => { const out = []; for (const p of list) { if (out.length === n) break; if (shown.has(p.id) || [...out, ...onFront].some((o) => similarity(o.title, p.title) > 0.5 || (Math.abs(Date.parse(o.date) - Date.parse(p.date)) < 2 * 864e5 && alike(o, p) >= (leading ? 0.3 : SAME)))) continue; out.push(p); } out.forEach((p) => { shown.add(p.id); onFront.push(p); }); return out; };
const alike = matcher(posts.filter((p) => now - Date.parse(p.date) < 8 * 864e5));
// Two stories about one event never stand together on the front page: the first one stays.
const ranked = posts.slice(0, 80).sort((a, b) => (Date.parse(b.date) + b.importance * 5 * 36e5) - (Date.parse(a.date) + a.importance * 5 * 36e5));
// The front page keeps one order: World leads, Kerala beside it, then Thiruvananthapuram, India and the Gulf below.
// Each place takes its best story of the last three days, or else its newest one.
const recent = (p) => now - Date.parse(p.date) < 3 * 864e5;
const best = (list) => { const l = ranked.filter((p) => recent(p) && list(p)); return l.length ? l : posts.filter(list); };
const from = (...ids) => (p) => ids.includes(p.section);
const world = topFirst(best(from('world')), now, picture);
// Beside them, today's government releases go before other news (Hashim, 2026-12-30).
const official = (list) => releasesFirst(list, now);
const capital = official(ranked.filter((p) => recent(p) && p.district === 'thiruvananthapuram'));
const taken = capital.length ? capital.slice(0, 1) : [];
// With no fresh story from the capital, another Kerala district stands in.
const places = [world, official(best((p) => p.section === 'kerala' && !p.district)), [...taken, ...official(best(from('districts'))), ...official(best(from('kerala')))], best(from('india')), best(from('gulf'))];
const lead = places.flatMap((list) => { const one = fresh(list, 1); return one.length ? one : fresh(ranked, 1); });
// The three more below are from Kerala when there are enough (Hashim, 2026-12-31: at least half of the paper).
lead.push(...fresh(official(ranked.filter((p) => recent(p) && isKeralaStory(p))), 3));
lead.push(...fresh(official(ranked), 8 - lead.length)); leading = false;
const heads = readJson(join(content, 'headlines.json'), null);
const headlines = heads ? heads.items.filter((h) => safeUrl(h.url) && now - Date.parse(h.at) < 2 * 864e5) : [];
const headline = (h) => `<li><a href="${esc(h.url)}" rel="noopener nofollow">${esc(h.title)}</a> <span>${esc(h.site)}, ${time(h.at)}</span></li>`;
const gdelt = '<p class="note">തലക്കെട്ടുകൾ അതത് പ്രസാധകരുടേത്; വായിക്കാൻ അവരുടെ സൈറ്റ് തുറക്കും. ലിങ്കുകൾ കണ്ടെത്തിയത് <a href="https://www.gdeltproject.org/" rel="noopener">GDELT Project</a> വഴി.</p>';

const blocks = c.sections.map((s) => ({ s, list: fresh(official(posts.filter((p) => p.section === s.id)), { kerala: 10, districts: 9, gulf: 4 }[s.id] || 3) })).filter((b) => b.list.length);
const words = (p) => ((p.brief || !p.body.length ? p.summary : p.body.join(' ')) || p.summary).replace(/(^|\s)[#*]+|[#*]+(?=\s|$)/g, '$1').trim();
// A file photo appears once on a page, not beside itself; another one of the same topic takes its place, or the same one again further below.
const once = () => {
  const at = new Map(); let n = 0;
  return (p) => {
    const mine = picture(p); n++;
    if (!mine || p.image) return mine;
    const i = at.has(mine.src) ? stockFor(p, stock, at) || (n - at.get(mine.src) > 3 ? mine : null) : mine;
    if (i) at.set(i.src, n);
    return i;
  };
};
const onPage = once(), onPaper = once();
// A story printed on the page. Long ones continue on their own page.
const piece = (p, { h = 3, photo = true, room = 330, cls = '', first = false, pic = onPage } = {}) => {
  const all = words(p), i = photo && pic(p), more = all.length > room + 60 || (p.brief && p.body.length > 1);
  return `<article class="piece ${cls}"><p class="meta">${ours(p)}<a href="${labelPath(p)}">${label(p)}</a> ${time(p.date)}</p><h${h}><a href="${p.path}">${esc(p.title)}</a></h${h}>${i ? `<figure><a href="${p.path}" tabindex="-1" aria-hidden="true">${img(p, !first, i)}</a>${i.own ? (p.release && i.by ? `<figcaption>ഫോട്ടോ: ${esc(i.by)}</figcaption>` : '') : `<figcaption>ഫയൽ ചിത്രം: ${credit(i)}</figcaption>`}</figure>` : ''}<p class="body">${esc(clip(all, all.length > room + 60 ? room : all.length))}${more ? ` <a class="more" href="${p.path}">തുടർന്ന് വായിക്കാം</a>` : ''}</p></article>`;
};
const print = (p, n) => ({ t: p.title, s: clip(words(p), n), l: label(p), i: ((x) => light(x) || x)(onPaper(p)?.src) });
const [a1, a2, a3, a4, a5, ...inner] = lead;
const spare = [...inner, ...blocks.flatMap((b) => b.list)].sort((a, b) => !(a.photo || a.image) - !(b.photo || b.image));
// Start year and registration number, set in config.json. Each shows only once it is filled in.
const facts = [c.since && `സ്ഥാപിതം ${c.since}`, c.regNo && `രജി. നം. ${c.regNo}`].filter(Boolean);
const leafDay = printed(now);
const proof = { facts: facts.join('  •  '), day: gregorian(now), date: leafDay, one: [a1, a2, a3, a4, a5].filter(Boolean).map((p) => print(p, 420)), two: spare.slice(0, 8).map((p) => print(p, 560)), three: spare.slice(8, 16).map((p) => print(p, 560)) };
// Live boxes fill the gaps the stories leave: gold after the front stories, currency in Kerala, cricket beside a short section.
const market = readJson(join(content, 'market.json'), null), game = readJson(join(content, 'cricket.json'), null);
const gold = market ? goldBox(market, stamp, lineAd(sponsors.gold)) : '', money = market ? moneyBoard(market, stamp) : '', cricket = game ? cricketBox(game, now) : '';
const sky = readJson(join(content, 'weather.json'), null);
const weather = sky && now - Date.parse(sky.at) < 30 * 36e5 ? weatherBox(sky) : '', calendar = calendarBox(now);
if (weather) save('/weather.json', JSON.stringify(sky.places));
// Helpful boxes: three a day here, all six on /daily/. Yesterday's explainer and good news stay until the new ones are written.
const today = istDay(now.getTime()), tips = readJson(join(content, 'tips.json'), { sources: {} }), dailyFile = readJson(join(content, 'daily.json'), null);
const helpful = Object.fromEntries(KINDS.map(([id]) => {
  if (id === 'why' || id === 'good') return [id, dailyFile && Date.parse(today) - Date.parse(dailyFile.day) <= 2 * 864e5 ? dailyFile[id] : null];
  const t = tipOf(tips, id, today);
  return [id, t && { title: t.t, text: t.p, do: t.do, source: t.source }];
}));
const help = (id, h) => { const d = helpful[id], at = d.path && posts.some((p) => p.path === d.path) ? d.path : null; return helpBox(KINDS.find((k) => k[0] === id), d, { url: `${c.url}/daily/`, h, link: at }); };
const helps = helpSection(frontKinds(today, (id) => helpful[id]).map((id) => help(id, 3)));
const longest = blocks.find((b) => b.s.id === 'kerala' && b.list.length > 2) || blocks.find((b) => b.list.length > 4) || blocks[0];
const short = blocks.find((b) => b !== longest && b.list.length === 2) || blocks.find((b) => b !== longest && b.list.length === 1) || blocks.find((b) => b !== longest && b.s.id === 'sports') || blocks.at(-1);
const roomy = blocks.filter((b) => b !== longest && b !== short && b.list.length > 2), find = (id, not) => roomy.find((b) => b.s.id === id && b !== not) || roomy.find((b) => b !== not);
const forWeather = weather && find('districts'), forCalendar = calendar && find('gulf', forWeather);
const withBox = (b, items) => {
  if (b === short && cricket) items.splice(b === longest ? items.length : 1, 0, cricket);
  if (b === longest && money) items.push(money);
  if (b === forWeather) items.push(weather);
  if (b === forCalendar) items.push(calendar);
  return items;
};
// Only tables whose pictures exist for both phones and computers are offered to readers.
const sceneTables = readdirSync(join(ROOT, 'static/table/tall')).filter((t) => ['tall', 'wide'].every((k) => existsSync(join(ROOT, 'static/table', k, t, 'cam.json')))).join(' ');
// Festival tables come and go by themselves; static/pick.js looks at the day.
const feasts = festivals().filter((f) => f.from < '2036' && sceneTables.split(' ').includes(f.table)).map((f) => `${f.table}/${f.from}/${f.to}`).join(' ');
const sceneVersion = createHash('sha1').update(sceneTables.split(' ').flatMap((t) => ['tall', 'wide'].map((k) => readFileSync(join(ROOT, 'static/table', k, t, 'cam.json')))).join('')).digest('hex').slice(0, 8);
// Old papers: past days, each with its own top story.
const papers = papersOf(posts, now).map((x) => { const e = edition(x.posts, c.sections, picture); return { ...x, ...e, first: e.lead[0] }; });
const fun = funBox(toons, serials, c.url, now);
const home = lead.length ? `<section class="desk" aria-label="മേശപ്പുറത്തെ പത്രം"><div class="pin" data-tables="${sceneTables}" data-feasts="${feasts}" data-v="${sceneVersion}" data-alt="മേശപ്പുറത്ത് ആവി പറക്കുന്ന ഗ്ലാസും ഇന്നത്തെ സൗത്ത് എക്സ്പ്രസ്സ് പത്രവും"><noscript><img src="/table/wide/wood/still-chai.jpg" alt=""></noscript><script src="/pick.js"></script><canvas aria-hidden="true"></canvas>
${worldTick()}${weather ? `<p class="now" hidden ${PLACES.slice(0, 14).map(([id, name]) => `data-${id}="${name}"`).join(' ')}></p>` : ''}${teaAd(sponsors.tea)}${tableAd(sponsors.table)}${preview ? '' : radioKey(sponsors.radio ? ` data-shop="${esc(sponsors.radio.name)}"` : '')}
<a class="cue" href="#main"><span>പത്രം തുറക്കാൻ താഴേക്ക് നീക്കുക</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></a></div></section>
<main id="main" class="broad"><header class="plate"><div class="title"><p id="day"><b>${leafDay.num}</b><span>${leafDay.month}</span><span>${leafDay.week}</span><span>${leafDay.era}</span></p><h1><img src="/logo-ink.png" alt="${esc(c.name)}" width="1434" height="347"></h1></div>${facts.length ? `<p class="facts">${facts.map((x) => `<span>${esc(x)}</span>`).join('')}</p>` : ''}
<nav class="index" aria-label="ഈ പേജിലെ വിഭാഗങ്ങൾ">${preview ? '' : radioIndex}${arena ? '<a class="toplay" href="/play/">കളികൾ</a>' : ''}${blocks.map(({ s }) => `<a href="#${s.id}">${s.name}</a>`).join('')}${notices ? NOTICE_PAGES.map((x) => `<a href="#${x.page}">${x.title}</a>`).join('') : ''}${fun ? `<a href="#fun"${fun.match(/ data-until="\d+"/)[0]}>കാർട്ടൂൺ</a>` : ''}<a href="#helps">അറിഞ്ഞിരിക്കാം</a>${arena ? '<a href="#photo">ഇന്നത്തെ ഫോട്ടോ</a><a href="#today">ഇന്നത്തെ കളികൾ</a><a href="#predict">പ്രവചിക്കൂ</a><a href="#problems">നാട്ടിലെ പ്രശ്നം</a>' : ''}${preview ? '' : '<a href="#mypaper">എന്റെ പത്രം</a>'}${chai ? `<a href="#chai">${CHAI.title}</a>` : ''}${papers.length ? '<a href="#papers">പഴയ പത്രങ്ങൾ</a>' : ''}${headlines.length ? '<a href="#others">മറ്റു മാധ്യമങ്ങളിൽ</a>' : ''}<a href="/search/">തിരയുക</a></nav></header>
${mineBox(c.districts)}${arena ? huntBox() : ''}${poster('top')}<section class="front" aria-label="പ്രധാന വാർത്തകൾ">${lead.map((p, i) => piece(p, { h: 2, cls: i ? 'side' : 'lead', room: i ? (p.release ? 130 : 260) : 700, first: !i })).join('')}${gold}</section>${poster('front')}
${blocks.map((b) => ({ ...b, items: withBox(b, b.list.map((p, i) => piece(p, { cls: `${i ? '' : 'big'}${i > 2 ? ' extra' : ''}`, room: i ? 280 : 620 }))) })).map(({ s, list, items }) => `<section class="sec" id="${s.id}" aria-labelledby="s-${s.id}"><h2 id="s-${s.id}">${s.name}<a href="/${s.id}/">എല്ലാ വാർത്തകളും</a></h2><div class="cols n${items.length > list.length && list.length < 3 ? 2 : Math.min(items.length, 4)}">${items.join('')}</div>${list.length > 3 ? `<a class="show" href="/${s.id}/">കൂടുതൽ ${s.name} വാർത്തകൾ</a>` : ''}</section>`).join('')}
${notices ? noticesBox(c) : ''}
${fun}
${helps}
${arena ? photoBox() : ''}
${arena ? todayBox(c.districts) : ''}
${arena ? guessBox() + reportBox(c.districts) : ''}
${arena ? gamesBox() : ''}
${preview ? '' : myPaperBox()}
${chai ? chaiBox(c) : ''}
${papersBox(papers, img)}
${headlines.length ? `<section class="sec" id="others" aria-labelledby="el"><h2 id="el">മറ്റു മാധ്യമങ്ങളിൽ<a href="/headlines/">എല്ലാം കാണാം</a></h2><div class="else"><ul>${headlines.slice(0, 24).map(headline).join('')}</ul>${gdelt}</div></section>` : ''}
<section class="sec mydist" aria-labelledby="md"><h2 id="md">ജില്ലകളിലെ വാർത്തകൾ</h2><div class="dl">${c.districts.map((d) => `<a href="/districts/${d.id}/" data-d="${d.id}">${d.name}</a>`).join('')}</div></section>
${poster('foot')}<div class="imprint"><p><b>${esc(c.name)}</b> ചുരുക്കത്തിൽ, ഉറവിടം സഹിതം.</p><p><a href="${c.whatsapp}" rel="noopener">WhatsApp ചാനൽ</a> <a href="${c.instagram}" rel="noopener">Instagram</a> <a href="/feed.xml">RSS</a> ${pages.map((p) => `<a href="/${p.slug}/">${p.title}</a>`).join(' ')}</p><p class="ai">${[posts.some((p) => p.own) && '“സ്വന്തം വാർത്ത” എന്നു കാണുന്നവ ഞങ്ങൾ എഴുതിയത്.', posts.some((p) => p.release) && '“സർക്കാർ അറിയിപ്പ്” എന്നു കാണുന്നവ സർക്കാരിന്റെ പത്രക്കുറിപ്പുകൾ.'].filter(Boolean).join(' ')} ${posts.some((p) => p.own || p.release) ? 'മറ്റുള്ളവ' : 'ഇവിടത്തെ വാർത്തകൾ'} AI സഹായത്തോടെ ചുരുക്കിയതാണ്; ഉറവിടം അവയിലുണ്ട്. <a href="/about/">കൂടുതൽ അറിയാം</a></p></div></main>
<p class="tools">${arena ? '<a class="playbtn" href="/play/"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 6h10a5 5 0 015 5l.8 5.2a2.6 2.6 0 01-4.6 1.9L16 15H8l-2.200 3.100a2.600 2.600 0 01-4.600-1.900L2 11a5 5 0 015-5zm0 3v1.500H5.500v1.500H7v1.500h1.500V12H10v-1.500H8.500V9zm8.500 0a1.200 1.200 0 100 2.400 1.200 1.200 0 000-2.400zm2.500 2.200a1.200 1.200 0 100 2.400 1.200 1.200 0 000-2.400z" fill-rule="evenodd"/></svg>കളിക്കാം</a>' : ''}<button type="button" class="sound" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 5V4L8 9z"/><path class="on" d="M16 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>കിളിനാദം കേൾക്കാം</span></button>${preview ? '' : radioTool}</p>${preview ? '' : onAir(lineAd(sponsors.radio))}
${market ? `<script type="application/json" id="market">${JSON.stringify({ ...market, days: market.days.slice(-3) })}</script>` : ''}
<script type="application/json" id="print">${JSON.stringify(proof).replace(/</g, '\\u003c')}</script>`
  : '<main id="main"><h1>വാർത്തകൾ ഉടൻ എത്തും</h1></main>';
save('/', layout({ path: '/', active: '', bare: true, body: home, jsonld: { '@context': 'https://schema.org', '@type': 'NewsMediaOrganization', name: c.nameEn, alternateName: c.name, url: c.url, email: c.email, sameAs: [c.whatsapp, c.instagram] } }));

// What the radio reads: scripts/radio.mjs adds the sound to this file.
if (!preview) save('/radio.json', JSON.stringify({ at: now.toISOString(), list: lead.slice(0, 5).map((p) => ({ title: p.title, say: clip(p.summary || words(p), 260), path: p.path })), ...(sponsors.radio ? { ad: { name: sponsors.radio.name, say: adLine(sponsors.radio.name) } } : {}) }));

for (const x of funs) save(x.path, layout({ ...x, active: x.path.split('/')[1], script: '/turns.js' }));
// For visitors from Instagram. The cards (scripts/insta.mjs) are only in the finished site, where Instagram fetches them.
if (!preview) {
  const cards = join(ROOT, '.insta'), sent = readJson(join(content, 'insta.json'), { posts: [] }).posts; sent.today = istDay(now.getTime());
  if (existsSync(cards)) cpSync(cards, join(OUT, 'insta'), { recursive: true, filter: (f) => !f.endsWith('.html') });
  save(PAGE, layout({ title: 'ഇൻസ്റ്റഗ്രാം', path: PAGE, noindex: true, body: instaPage(sent, { online: (slug) => posts.some((p) => p.slug === slug), shown: (p) => existsSync(join(OUT, 'insta', `${p.id}-1.jpg`)), news: lead.map((p) => card(p, { sum: false })).join(''), ad: poster('top') }) }));
}
save('/headlines/', layout({ title: 'മറ്റു മാധ്യമങ്ങളിലെ തലക്കെട്ടുകൾ', path: '/headlines/', active: 'headlines', noindex: true, body: `<h1 class="ptitle">മറ്റു മാധ്യമങ്ങളിൽ</h1>${gdelt}<div class="else page"><ul>${headlines.map(headline).join('') || '<li>ഇപ്പോൾ തലക്കെട്ടുകളില്ല.</li>'}</ul></div>` }));

// Old papers. The stories have their own pages, so search engines are asked to leave out the pages of the days.
save('/papers/', layout({ title: 'പഴയ പത്രങ്ങൾ', path: '/papers/', active: 'papers', description: 'കഴിഞ്ഞ ദിവസങ്ങളിലെ സൗത്ത് എക്സ്പ്രസ്സ് പത്രങ്ങൾ: ഒരു ദിവസം തിരഞ്ഞെടുത്ത് അന്നത്തെ വാർത്തകൾ വായിക്കാം.', script: '/papers.js', body: papersPage(papers, img) }));
papers.forEach((x, n) => {
  const pic = once(), date = noon(x.day), at = `/papers/${x.day}/`, older = papers[n + 1], newer = papers[n - 1];
  const nav = `<nav class="oldnav" aria-label="മറ്റു ദിവസങ്ങൾ">${older ? `<a href="/papers/${older.day}/" rel="prev">‹ ${dayName(older.day)}</a>` : '<span></span>'}<a href="/papers/">എല്ലാ പഴയ പത്രങ്ങളും</a>${newer ? `<a href="/papers/${newer.day}/" rel="next">${dayName(newer.day)} ›</a>` : '<a href="/">ഇന്നത്തെ പത്രം ›</a>'}</nav>`;
  save(at, layout({ title: `${dayName(x.day)}: അന്നത്തെ പത്രം`, path: at, active: 'papers', bare: true, noindex: true, image: picture(x.first)?.src, description: `${dayName(x.day)}: ${x.first.title}`, body: `<div class="oldpaper">${nav}<header class="plate"><img src="/logo-ink.png" alt="" width="1434" height="347"><h1>${gregorian(date)}</h1><p><span>കൊല്ലവർഷം ${kollavarsham(date).text}</span><span>${x.posts.length} വാർത്തകൾ</span><span>ഹിജ്റ ${hijri(date)}</span></p><p class="note">അന്ന് ഇവിടെ വന്ന വാർത്തകൾ. പിന്നീട് തിരുത്തിയവ തിരുത്തിയ രൂപത്തിലാണ്.</p></header>
<section class="front" aria-label="പ്രധാന വാർത്തകൾ">${x.lead.map((p, i) => piece(p, { h: 2, cls: i ? 'side' : 'lead', room: i ? 260 : 700, first: !i, pic })).join('')}</section>
${x.blocks.map(({ s, list }) => `<section class="sec"><h2>${s.name}</h2><div class="cols n${list.length}">${list.map((p, i) => piece(p, { cls: i ? '' : 'big', room: i ? 280 : 620, pic })).join('')}</div></section>`).join('')}
${x.rest.length ? `<section class="sec"><h2>അന്നത്തെ മറ്റു വാർത്തകൾ</h2><div class="else"><ul class="oldrest">${x.rest.map((p) => `<li><a href="${p.path}">${esc(p.title)}</a></li>`).join('')}</ul></div></section>` : ''}${nav}</div>` }));
});

// Section and district lists
function listing(base, title, list, active, extra = '') {
  const total = Math.max(1, Math.min(preview ? 1 : 40, Math.ceil(list.length / c.perPage)));
  const at = (n) => (n === 1 ? base : `${base}page/${n}/`);
  for (let n = 1; n <= total; n++) {
    const part = list.slice((n - 1) * c.perPage, n * c.perPage), pic = once();
    const pager = total > 1 ? `<nav class="pager" aria-label="പേജുകൾ">${n > 1 ? `<a href="${at(n - 1)}">പുതിയവ</a>` : ''}<span>${n} / ${total}</span>${n < total ? `<a href="${at(n + 1)}">പഴയവ</a>` : ''}</nav>` : '';
    save(at(n), layout({ title: n > 1 ? `${title}, പേജ് ${n}` : title, description: `${title}: ഏറ്റവും പുതിയ മലയാളം വാർത്തകൾ.`, path: at(n), active, noindex: !list.length, prev: n > 1 && at(n - 1), next: n < total && at(n + 1),
      body: `<h1 class="ptitle">${title}</h1>${extra}<div class="list">${part.map((p) => card(p, { h: 2, pic })).join('') || '<p class="empty">ഇവിടെ ഇപ്പോൾ വാർത്തകളില്ല. പുതിയവ വരുമ്പോൾ ഈ പേജിൽ കാണാം.</p>'}</div>${pager}` }));
  }
}
const chips = (on) => `<div class="dl">${c.districts.map((d) => `<a href="/districts/${d.id}/"${d.id === on ? ' aria-current="page"' : ''}>${d.name}</a>`).join('')}</div>`;
for (const s of c.sections) listing(`/${s.id}/`, s.name, posts.filter((p) => p.section === s.id || (s.id === 'districts' && p.district)), s.id, s.id === 'districts' ? chips() : '');
// "My district" on the front page reads these small files (static/mine.js).
const local = (heads ? heads.local || keepLocal(heads.items, [], now) : []).filter((h) => safeUrl(h.url));
for (const d of c.districts) {
  const { news, more } = ofDistrict(d.id, posts, local, now);
  save(`/districts/${d.id}/news.json`, JSON.stringify({ news: news.map((p) => ({ t: p.title, u: preview ? `${p.path.slice(1)}index.html` : p.path, d: p.date })), more: more.map((h) => ({ t: h.title, u: h.url, s: h.site, d: h.at })) }));
}
for (const d of c.districts) listing(`/districts/${d.id}/`, d.name, posts.filter((p) => p.district === d.id), 'districts', chips(d.id));

// Articles
const link = (s) => esc(s).replace(/https?:\/\/[^\s<]*[^\s<.,;)]/g, (u) => `<a href="${u}" rel="noopener">${u}</a>`).replace(c.email, `<a href="mailto:${c.email}">${c.email}</a>`);
const first = (list, n, ok) => { const out = []; for (const x of list) { if (out.length === n) break; if (ok(x)) out.push(x); } return out; };
posts.forEach((p) => {
  const url = c.url + encodeURI(p.path);
  const near = first(posts, 5, (x) => x.id !== p.id && ((p.district && x.district === p.district) || x.section === p.section));
  const related = [...near, ...first(posts, 5, (x) => x.id !== p.id && !near.includes(x))].slice(0, 5);
  const pic = picture(p);
  const src = p.source && safeUrl(p.source.url);
  const share = encodeURIComponent(`${p.title}\n${url}`);
  save(p.path, layout({ title: p.title, description: p.summary, path: p.path, type: 'article', image: pic?.src, active: p.section,
    jsonld: { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: clip(p.title, 110), datePublished: p.first || p.date, dateModified: p.corrected?.at || p.updated || p.date, inLanguage: 'ml', description: p.summary, mainEntityOfPage: url, image: [c.url + (pic?.src || '/share.png')], articleSection: sectionName[p.section], author: p.release ? { '@type': 'GovernmentOrganization', name: 'Information and Public Relations Department, Government of Kerala', url: 'https://prdlive.kerala.gov.in/' } : p.by ? { '@type': 'Person', name: p.by } : { '@type': 'Organization', name: c.nameEn, url: c.url }, publisher: { '@type': 'NewsMediaOrganization', name: c.nameEn, logo: { '@type': 'ImageObject', url: `${c.url}/share.png` } }, ...(src ? { isBasedOn: src } : {}) },
    bare: true, body: `${pic ? `<figure class="hero${pic.w && pic.w < 900 ? ' small' : ''}"><div>${img(p, false)}</div><figcaption class="wrap">${pic.own ? (pic.by ? `ഫോട്ടോ: ${esc(pic.by)}` : '') : `ഫയൽ ചിത്രം: ${credit(pic)}`}</figcaption></figure>` : ''}<div class="wrap read"><article class="story">${kicker(p)}<h1>${esc(p.title)}</h1>${p.ai && !p.brief ? `<p class="sum">${esc(p.summary)}</p>` : ''}<div class="text">${p.body.map((x) => `<p>${p.release ? link(x) : esc(x)}</p>`).join('')}</div>${earlierBox(p, time)}${poster('story')}${p.corrected ? `<p class="fix"><b>തിരുത്ത്, ${time(p.corrected.at)}:</b> ${esc(p.corrected.note)}</p>` : ''}
${p.own ? `<aside class="src">${p.by ? `<p><b>എഴുതിയത്:</b> ${esc(p.by)}</p>` : ''}<p>സൗത്ത് എക്സ്പ്രസ്സ് നേരിട്ട് തയ്യാറാക്കിയ വാർത്ത.</p></aside>` : ''}${src ? `<aside class="src"><p><b>ഉറവിടം:</b> <a href="${esc(src)}" rel="noopener">${esc(p.source.name)}</a></p>${p.release ? '<p>കേരള സർക്കാരിന്റെ ഇൻഫർമേഷൻ-പബ്ലിക് റിലേഷൻസ് വകുപ്പ് മാധ്യമങ്ങൾക്ക് നൽകിയ പത്രക്കുറിപ്പ്, പൂർണരൂപത്തിൽ.</p>' : ''}${p.ai ? '<p>ഉറവിടത്തെ ആധാരമാക്കി AI സഹായത്തോടെ തയ്യാറാക്കിയ ചുരുക്കം. <a href="/about/">കൂടുതൽ അറിയാം</a></p>' : ''}</aside>` : ''}${p.links ? `<aside class="src"><p><b>കൂടുതൽ വിവരങ്ങൾ ഈ മാധ്യമങ്ങളിൽ:</b></p><ul>${p.links.filter((l) => safeUrl(l.url)).map((l) => `<li><a href="${esc(l.url)}" rel="noopener nofollow">${esc(l.title)}</a> <span>${esc(l.name)}</span></li>`).join('')}</ul><p>ഈ മാധ്യമങ്ങളുടെ തലക്കെട്ടുകളെ മാത്രം ആധാരമാക്കി AI സഹായത്തോടെ തയ്യാറാക്കിയ ചുരുക്കം. <a href="/about/">കൂടുതൽ അറിയാം</a></p></aside>` : ''}
<p class="share"><a href="https://wa.me/?text=${share}" rel="noopener">WhatsApp-ൽ പങ്കിടുക</a><button type="button" data-copy="${esc(url)}">ലിങ്ക് പകർത്തുക</button><a href="mailto:${c.email}?subject=${encodeURIComponent('തിരുത്തൽ: ' + url)}">പിശക് അറിയിക്കുക</a></p>${chai ? chaiLine(c) : ''}${poster('below')}</article>
${related.length ? `<aside class="rel" aria-labelledby="rl"><h2 id="rl">കൂടുതൽ വായിക്കാം</h2>${related.map((x, i) => card(x, { sum: false }) + (i === Math.min(1, related.length - 1) ? poster('side') : '')).join('')}${poster('small')}</aside>` : ''}</div>` }));
});

// Fixed pages, search, 404
for (const p of pages) save(`/${p.slug}/`, layout({ title: p.title, path: `/${p.slug}/`, description: p.body[0], script: p.slug === 'advertise' && !preview ? '/ads.js' : '', body: p.slug === 'advertise' ? adsPage(c) : `<article class="story fixed"><h1>${p.title}</h1><div class="text">${p.body.map((x) => x.startsWith('## ') ? `<h2>${esc(x.slice(3))}</h2>` : `<p>${link(x)}</p>`).join('')}</div></article>` }));
if (!preview && ratesPage(c)) save('/rates/', layout({ title: 'പരസ്യ നിരക്കുകൾ', path: '/rates/', noindex: true, description: ratesText(c), body: ratesPage(c) }));
if (arena) save('/play/', layout({ title: 'കളിക്കളം', path: '/play/', active: 'play', description: 'ക്രിക്കറ്റ്, ഓട്ടോ ഓട്ടം, സ്വർണവില, ക്രിക്കറ്റ് പ്രവചനം: ലീഡർബോർഡ് സഹിതം മലയാളം കളികൾ.', script: '/play.js', body: playPage(c.districts, sponsors.cricket, sponsors.auto) }));
if (!preview) save('/mypaper/', layout({ title: 'നിങ്ങളുടെ പേരും പത്രത്തിൽ', path: '/mypaper/', active: 'mypaper', image: '/mypaper-share.jpg', description: 'പിറന്നാളിനും വിവാഹത്തിനും പ്രിയപ്പെട്ടവരുടെ പേരിൽ ഒരു ഒന്നാം പേജ് ഉണ്ടാക്കി പങ്കിടാം. വിനോദത്തിനു മാത്രം.', script: '/mypaper.js', body: myPaperPage(c.districts) }));
if (arena) save('/photo/', layout({ title: 'ഇന്നത്തെ ഫോട്ടോ', path: '/photo/', description: 'കേരളത്തിലോ ഗൾഫിലോ നിങ്ങൾ എടുത്ത ഫോട്ടോ അയക്കാം. തിരഞ്ഞെടുത്താൽ നിങ്ങളുടെ പേരോടെ സൗത്ത് എക്സ്പ്രസ്സിന്റെ മുൻപേജിൽ.', script: '/photo.js', body: photoPage() }));
if (chai) save(CHAI.path, layout({ title: CHAI.title, path: CHAI.path, description: CHAI.about, script: '/chai.js', body: chaiPage(c) }));
if (notices) for (const x of NOTICE_PAGES) save(x.path, layout({ title: x.title, path: x.path, active: x.path.slice(1, -1), description: x.about, script: '/notices.js', body: noticesPage(c, x.page) }));
if (arena) save('/visitors/', layout({ title: 'സന്ദർശകർ', path: '/visitors/', noindex: true, script: '/visitors.js', body: visitorsPage() }));
if (arena) save('/write/', layout({ title: 'വാർത്ത എഴുതാം', path: '/write/', noindex: true, script: '/write.js', body: writePage(c.sections, c.districts) }));
if (arena) save('/sell/', layout({ title: 'ബാനർ പരസ്യങ്ങൾ', path: '/sell/', noindex: true, script: '/sell.js', body: sellPage() }));
if (arena) save('/approve/', layout({ title: 'പരിശോധിക്കാൻ', path: '/approve/', noindex: true, script: '/approve.js', body: approvePage(c.districts) }));
save('/daily/', layout({ title: 'അറിഞ്ഞിരിക്കാം', path: '/daily/', active: 'daily', description: 'ആരോഗ്യം, പണം, തട്ടിപ്പുകൾ, പ്രവാസി സഹായം, നല്ല വാർത്ത, ഒരു വലിയ വാർത്തയുടെ ലളിതമായ വിശദീകരണം: ദിവസവും പുതിയത്.', body: `<h1 class="ptitle">അറിഞ്ഞിരിക്കാം</h1><p class="rules">${gregorian(now)}. ദിവസവും പുതിയ വിവരങ്ങൾ.</p><div class="helpers all">${KINDS.filter(([id]) => helpful[id]).map(([id]) => help(id, 2)).join('')}</div><p class="note">നൽകിയിരിക്കുന്ന ഉറവിടങ്ങൾ നോക്കി AI സഹായത്തോടെ തയ്യാറാക്കിയത്. നിയമങ്ങളും തുകകളും മാറാം; തീരുമാനമെടുക്കും മുമ്പ് ഉറവിടം നോക്കുക. ആരോഗ്യക്കുറിപ്പുകൾ ഡോക്ടറുടെ ഉപദേശത്തിന് പകരമല്ല. <a href="/about/">കൂടുതൽ അറിയാം</a></p>` }));
for (const slug of ownFile.gone) if (!(c.removed || []).includes(slug)) save(`/news/${slug}/`, layout({ title: 'ഈ വാർത്ത പിൻവലിച്ചു', path: `/news/${slug}/`, noindex: true, body: '<h1 class="ptitle">ഈ വാർത്ത പിൻവലിച്ചു</h1><p><a href="/">പുതിയ വാർത്തകൾ കാണാം</a>.</p>' }));
save('/search/', layout({ title: 'തിരയുക', path: '/search/', noindex: true, body: '<h1 class="ptitle">തിരയുക</h1><p id="found" role="status">മുകളിലെ കള്ളിയിൽ ഒരു വാക്ക് എഴുതൂ.</p><div id="results" class="list"></div>' }));
// Cloudflare keeps a deleted page online for days, so a removed story gets a page that says so.
for (const slug of c.removed || []) save(`/news/${slug}/`, layout({ title: 'ഈ വാർത്ത നീക്കം ചെയ്തു', path: `/news/${slug}/`, noindex: true, body: `<h1 class="ptitle">ഈ വാർത്ത നീക്കം ചെയ്തു</h1><p>ഞങ്ങളുടെ എഡിറ്റോറിയൽ ചട്ടങ്ങൾ പാലിക്കാത്തതിനാലാണ് ഇത് നീക്കിയത്. <a href="/">പുതിയ വാർത്തകൾ കാണാം</a>.</p>` }));
save('/404.html', layout({ title: 'പേജ് കണ്ടെത്താനായില്ല', path: '/404.html', noindex: true, body: `<h1 class="ptitle">പേജ് കണ്ടെത്താനായില്ല</h1><p>ലിങ്ക് മാറിയിരിക്കാം. <a href="/">പുതിയ വാർത്തകൾ കാണാം</a>.</p>` }));
save('/search.json', JSON.stringify(posts.slice(0, 3000).map((p) => [p.title, preview ? `${p.path.slice(1)}index.html` : p.path, label(p), p.date])));

// Feeds and files for search engines
const xml = (s) => esc(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
if (!preview) {
  save('/feed.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${xml(c.name)}</title><link>${c.url}/</link><description>${xml(c.description)}</description><language>ml</language>${posts.slice(0, 40).map((p) => `<item><title>${xml(p.title)}</title><link>${c.url}${encodeURI(p.path)}</link><guid>${c.url}${encodeURI(p.path)}</guid><pubDate>${new Date(p.date).toUTCString()}</pubDate><description>${xml(p.summary)}</description></item>`).join('')}</channel></rss>`);
  const map = [['/', now.toISOString()], ...c.sections.map((s) => [`/${s.id}/`]), ...c.districts.map((d) => [`/districts/${d.id}/`]), ['/daily/', now.toISOString()], ...funs.filter((x) => ![toons.next && `/cartoon/${toons.next.n}/`, serials[0]?.next?.path].includes(x.path)).map((x) => [x.path]), ...(arena ? [['/play/'], ['/photo/']] : []), ...(notices ? NOTICE_PAGES.map((x) => [x.path]) : []), ...(chai ? [[CHAI.path]] : []), ['/mypaper/'], ...(papers.length ? [['/papers/']] : []), ...pages.map((p) => [`/${p.slug}/`]), ...posts.map((p) => [p.path, p.date])];
  save('/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${map.map(([p, d]) => `<url><loc>${c.url}${encodeURI(p)}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('')}</urlset>`);
  save('/news-sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">${posts.filter((p) => now - Date.parse(p.date) < 1728e5).map((p) => `<url><loc>${c.url}${encodeURI(p.path)}</loc><news:news><news:publication><news:name>${xml(c.nameEn)}</news:name><news:language>ml</news:language></news:publication><news:publication_date>${p.first || p.date}</news:publication_date><news:title>${xml(p.title)}</news:title></news:news></url>`).join('')}</urlset>`);
  save('/robots.txt', `User-agent: *\nAllow: /\nDisallow: /search/\n\nSitemap: ${c.url}/sitemap.xml\nSitemap: ${c.url}/news-sitemap.xml\n`);
  const old = { kerala: 'kerala', 'ആരോഗ്യം': 'health', 'ജില്ലാ-വാർത്തകൾ': 'districts', 'തൊഴിൽ-വാർത്തകൾ': 'jobs', 'പൊതു-വാർത്തകൾ': 'kerala', 'മന്ത്രിസഭാ-തീരുമാനങ്ങൾ': 'kerala', 'വിദ്യഭ്യാസം': 'education', 'സർക്കാർ-ഉത്തരവുകൾ': 'kerala', 'സാംസ്കാരികം': 'culture' };
  save('/_redirects', redirects({ categories: old, pages: pages.filter((p) => p.old).map((p) => [p.old, p.slug]), posts: readJson(join(content, 'old-links.json'), []) }));
  save('/_headers', `/*\n  X-Content-Type-Options: nosniff\n${c.testing ? '  X-Robots-Tag: noindex\n' : ''}  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: DENY\n  Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; base-uri 'none'; media-src 'self'; form-action 'self'; frame-ancestors 'none'\n${RATES_PDF}\n  X-Robots-Tag: noindex\n  Cache-Control: no-cache\n/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n/table/*\n  Cache-Control: public, max-age=604800\n/live/*\n  Cache-Control: public, max-age=86400\n/flags/*\n  Cache-Control: public, max-age=604800\n`);
}
if (preview) {
  const used = new Set(posts.map((p) => picture(p)?.src));
  rmSync(join(OUT, 'logo.png'), { force: true });
  for (const f of ['manifest.webmanifest', '404.html', 'fonts/OFL-Anek.txt', 'fonts/OFL-NotoSerif.txt', 'share.png']) rmSync(join(OUT, f), { force: true });
}
// The Grade 1 game works without internet: its service worker keeps the list of all its files, and a new version when one of them changes.
{
  const at = join(OUT, 'grade1'), list = readdirSync(at, { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && f.name !== 'sw.js').map((f) => join(f.parentPath, f.name).slice(at.length + 1).replaceAll('\\', '/')).filter((f) => !f.startsWith('lock')).sort();
  const sum = createHash('sha1'); for (const f of list) sum.update(f).update(readFileSync(join(at, f)));
  writeFileSync(join(at, 'sw.js'), readFileSync(join(at, 'sw.js'), 'utf8').replace("'__VERSION__'", `'${sum.digest('hex').slice(0, 12)}'`).replace('[/* files */]', JSON.stringify(list.map((f) => (f === 'index.html' ? './' : f)))));
}
const files = count(OUT);
if (files > 19500) throw new Error(`${files} files; Cloudflare's free plan allows 20,000. Lower maxFiles in config.json.`);
console.log(`Built ${posts.length} stories, ${files} files in ${preview ? 'preview' : 'dist'}/`);
