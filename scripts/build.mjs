// Turns content/ into a finished website in dist/. Use --preview for a small copy with relative links.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { clip, esc, safeUrl, similarity } from './lib/text.mjs';
import { loadConfig, loadFolder, loadOwnPosts, readJson, ROOT } from './lib/store.mjs';
import fixedPages from './lib/pages.mjs';
import { gregorian, hijri, kollavarsham } from '../static/calendar.js';

const preview = process.argv.includes('--preview');
const c = loadConfig();
const OUT = join(ROOT, preview ? 'preview' : 'dist');
const now = new Date();
const sectionName = Object.fromEntries(c.sections.map((s) => [s.id, s.name]));
const districtName = Object.fromEntries(c.districts.map((d) => [d.id, d.name]));
const pages = fixedPages(c);
const LOGO = existsSync(join(ROOT, 'static/logo.png'));

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
cpSync(join(ROOT, 'static'), OUT, { recursive: true });

const content = process.env.CONTENT_DIR || join(ROOT, 'content');
let posts = [
  ...loadFolder(join(content, 'posts')).map((p) => ({ ...p, path: `/news/${p.slug}/` })),
  ...loadOwnPosts(join(content, 'my-posts')).map((p) => ({ ...p, path: `/news/${p.slug}/` })),
  ...loadFolder(join(content, 'legacy')).map((p) => ({ ...p, path: `/${preview ? p.id : p.legacySlug}/` })),
].filter((p) => Date.parse(p.date) <= now.getTime() + 6e5 && sectionName[p.section])
  .sort((a, b) => b.date.localeCompare(a.date)).slice(0, preview ? 22 : c.maxArticlePages);

const stamp = (d) => {
  const f = (o) => new Intl.DateTimeFormat('ml-IN', { ...o, timeZone: 'Asia/Kolkata', numberingSystem: 'latn' }).format(new Date(d));
  const day = f({ day: 'numeric', month: 'long', year: 'numeric' });
  return now - new Date(d) > 7 * 864e5 ? day : `${day}, ${f({ hour: 'numeric', minute: '2-digit' })}`;
};
const time = (d) => `<time datetime="${d}">${stamp(d)}</time>`;
const label = (p) => p.district ? districtName[p.district] : sectionName[p.section];
const labelPath = (p) => p.district ? `/districts/${p.district}/` : `/${p.section}/`;

const wordmark = LOGO
  ? `<img src="/logo.png" alt="${esc(c.name)}" width="1434" height="347">`
  : `<span>സൗത്ത്</span><svg viewBox="0 0 40 72" aria-hidden="true"><path d="M31 2C12 4 2 16 5 28c3 11 20 13 18 25-1 7-8 10-17 9 5 8 18 9 25 1 9-10 5-22-4-29-9-7-12-12-10-19 1-6 6-10 14-13z"/></svg><span>എക്സ്പ്രസ്സ്</span>`;

function layout({ title, description, path, body, active, type = 'website', image, jsonld, noindex, prev, next }) {
  const full = title ? `${title} | ${c.name}` : `${c.name}: മലയാളം വാർത്തകൾ | ${c.nameEn}`;
  const desc = esc(clip(description || c.description, 200));
  const url = c.url + encodeURI(path);
  return `<!DOCTYPE html>
<html lang="ml"><head><meta charset="utf-8"><title>${esc(full)}</title>${preview ? '<meta name="claude:search" content="Preview of a Malayalam news website with section pages, district pages, articles and search. White pages under a deep violet masthead.">' : ''}
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${desc}">
<link rel="canonical" href="${url}">${noindex ? '<meta name="robots" content="noindex">' : '<meta name="robots" content="max-image-preview:large">'}${prev ? `<link rel="prev" href="${prev}">` : ''}${next ? `<link rel="next" href="${next}">` : ''}
<meta property="og:type" content="${type}"><meta property="og:site_name" content="${esc(c.name)}"><meta property="og:title" content="${esc(title || c.name)}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${url}"><meta property="og:image" content="${c.url}${image || '/share.png'}"><meta property="og:locale" content="ml_IN"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#170a2b"><link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="manifest" href="/manifest.webmanifest"><link rel="alternate" type="application/rss+xml" title="${esc(c.name)}" href="/feed.xml">
<link rel="preload" href="/fonts/anek-ml.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/style.css">${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>` : ''}</head>
<body><a class="skip" href="#main">ഉള്ളടക്കത്തിലേക്ക്</a>
<header class="mast"><div class="wrap top"><p id="dates">${gregorian(now)}<span>കൊല്ലവർഷം ${kollavarsham(now).text}</span><span>ഹിജ്റ ${hijri(now)}</span></p></div>
<div class="wrap brand"><a class="logo${LOGO ? ' img' : ''}" href="/" aria-label="${esc(c.name)}, ഹോം">${wordmark}</a><form role="search" action="/search/"><label class="hide" for="q">വാർത്ത തിരയുക</label><input id="q" name="q" type="search" placeholder="വാർത്ത തിരയുക" autocomplete="off"><button>തിരയുക</button></form></div></header>
<nav class="sections" aria-label="വിഭാഗങ്ങൾ"><div class="wrap">${[{ id: '', name: 'ഹോം' }, { id: 'headlines', name: 'തലക്കെട്ടുകൾ' }, ...c.sections].map((s) => `<a href="${s.id ? `/${s.id}/` : '/'}"${active === s.id ? ' aria-current="page"' : ''}>${s.name}</a>`).join('')}</div></nav>
<main id="main" class="wrap">${body}</main>
<footer><div class="wrap"><div><p class="fname">${esc(c.name)}</p><p>ചുരുക്കത്തിൽ, ഉറവിടം സഹിതം.</p><p><a href="${c.whatsapp}" rel="noopener">WhatsApp ചാനൽ</a> <a href="${c.instagram}" rel="noopener">Instagram</a> <a href="/feed.xml">RSS</a></p></div><nav aria-label="സൈറ്റ് വിവരങ്ങൾ">${pages.map((p) => `<a href="/${p.slug}/">${p.title}</a>`).join('')}</nav></div></footer>
<script type="module" src="/site.js"></script></body></html>`;
}

const written = new Set();
function save(path, html) {
  const file = join(OUT, path.endsWith('/') ? `${path}index.html` : path);
  if (written.has(file)) throw new Error(`Two pages at ${path}`);
  written.add(file);
  if (preview && file.endsWith('.html')) {
    html = html.replace(/<link rel="(manifest|alternate)"[^>]*>/g, '').replace('<a href="/feed.xml">RSS</a>', '');
    const up = '../'.repeat(path.split('/').length - 2) || './';
    html = html.replace(/ (href|src|action)="\/(?!\/)([^"]*)"/g, (m, a, p) => ` ${a}="${up}${p.replace(/(^|\/)$/, '$1index.html')}"`).replace(/ crossorigin/g, '').replace('<html ', `<html data-root="${up}" `);
  }
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

const img = (p, lazy = true) => p.image ? `<img src="${esc(p.image)}" alt=""${p.imageWidth ? ` width="${p.imageWidth}" height="${p.imageHeight}"` : ''}${lazy ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async">` : '';
const kicker = (p) => `<p class="meta"><a href="${labelPath(p)}">${label(p)}</a> ${time(p.date)}</p>`;
const card = (p, { h = 3, pic = true, sum = true } = {}) => `<article class="card${pic && p.image ? ' pic' : ''}">${pic && p.image ? `<a class="ph" href="${p.path}" tabindex="-1" aria-hidden="true">${img(p)}</a>` : ''}<div><h${h}><a href="${p.path}">${esc(p.title)}</a></h${h}>${sum && p.summary ? `<p>${esc(clip(p.summary, 150))}</p>` : ''}${kicker(p)}</div></article>`;

// Front page. A story appears once only.
const shown = new Set();
const fresh = (list, n) => { const out = []; for (const p of list) { if (out.length === n) break; if (shown.has(p.id) || [...out].some((o) => similarity(o.title, p.title) > 0.5)) continue; out.push(p); } out.forEach((p) => shown.add(p.id)); return out; };
const ranked = posts.slice(0, 80).sort((a, b) => (Date.parse(b.date) + b.importance * 5 * 36e5) - (Date.parse(a.date) + a.importance * 5 * 36e5));
const [lead] = fresh(ranked, 1);
const seconds = fresh(ranked, 4);
const today = posts.filter((p) => now - Date.parse(p.date) < 3 * 864e5 && !shown.has(p.id));
const latest = fresh(today.length > 3 ? today : posts, 9);
const heads = readJson(join(content, 'headlines.json'), null);
const headlines = heads ? heads.items.filter((h) => safeUrl(h.url) && now - Date.parse(h.at) < 2 * 864e5) : [];
const headline = (h) => `<li><a href="${esc(h.url)}" rel="noopener nofollow">${esc(h.title)}</a> <span>${esc(h.site)}, ${time(h.at)}</span></li>`;
const credit = '<p class="note">തലക്കെട്ടുകൾ അതത് പ്രസാധകരുടേത്; വായിക്കാൻ അവരുടെ സൈറ്റ് തുറക്കും. ലിങ്കുകൾ കണ്ടെത്തിയത് <a href="https://www.gdeltproject.org/" rel="noopener">GDELT Project</a> വഴി.</p>';

const blocks = c.sections.map((s) => ({ s, list: fresh(posts.filter((p) => p.section === s.id), 5) })).filter((b) => b.list.length);
const home = lead ? `<h1 class="hide">${esc(c.name)}: ഇന്നത്തെ വാർത്തകൾ</h1>
<section class="front"><article class="lead">${lead.image ? `<a href="${lead.path}" tabindex="-1" aria-hidden="true">${img(lead, false)}</a>` : ''}<h2><a href="${lead.path}">${esc(lead.title)}</a></h2><p class="sum">${esc(clip(lead.summary, 220))}</p>${kicker(lead)}<div class="four">${seconds.map((p) => card(p)).join('')}</div></article>
<section class="latest" aria-labelledby="lt"><h2 id="lt">പുതിയ വാർത്തകൾ</h2><ol>${latest.map((p) => `<li>${time(p.date)}<a href="${p.path}">${esc(p.title)}</a></li>`).join('')}</ol></section></section>
<section class="mydist" aria-labelledby="md"><div><h2 id="md">നിങ്ങളുടെ ജില്ല</h2><p>ജില്ല തിരഞ്ഞെടുക്കൂ. അടുത്ത തവണയും അത് ആദ്യം കാണാം.</p></div><div class="dl">${c.districts.map((d) => `<a href="/districts/${d.id}/" data-d="${d.id}">${d.name}</a>`).join('')}</div></section>
${blocks.map(({ s, list }) => `<section class="block" aria-labelledby="s-${s.id}"><h2 id="s-${s.id}"><a href="/${s.id}/">${s.name}</a></h2><div class="grid n${Math.min(list.length, 5)}">${list.map((p, i) => card(p, { pic: i === 0, sum: i === 0 })).join('')}</div></section>`).join('')}
${headlines.length ? `<section class="else" aria-labelledby="el"><h2 id="el"><a href="/headlines/">മറ്റു മാധ്യമങ്ങളിൽ</a></h2><ul>${headlines.slice(0, 14).map(headline).join('')}</ul>${credit}</section>` : ''}`
  : '<h1>വാർത്തകൾ ഉടൻ എത്തും</h1>';
save('/', layout({ path: '/', active: '', body: home, jsonld: { '@context': 'https://schema.org', '@type': 'NewsMediaOrganization', name: c.nameEn, alternateName: c.name, url: c.url, email: c.email, sameAs: [c.whatsapp, c.instagram] } }));

save('/headlines/', layout({ title: 'മറ്റു മാധ്യമങ്ങളിലെ തലക്കെട്ടുകൾ', path: '/headlines/', active: 'headlines', noindex: true, body: `<h1 class="ptitle">മറ്റു മാധ്യമങ്ങളിൽ</h1>${credit}<div class="else page"><ul>${headlines.map(headline).join('') || '<li>ഇപ്പോൾ തലക്കെട്ടുകളില്ല.</li>'}</ul></div>` }));

// Section and district lists
function listing(base, title, list, active, extra = '') {
  const total = Math.max(1, Math.min(preview ? 1 : 40, Math.ceil(list.length / c.perPage)));
  const at = (n) => (n === 1 ? base : `${base}page/${n}/`);
  for (let n = 1; n <= total; n++) {
    const part = list.slice((n - 1) * c.perPage, n * c.perPage);
    const pager = total > 1 ? `<nav class="pager" aria-label="പേജുകൾ">${n > 1 ? `<a href="${at(n - 1)}">പുതിയവ</a>` : ''}<span>${n} / ${total}</span>${n < total ? `<a href="${at(n + 1)}">പഴയവ</a>` : ''}</nav>` : '';
    save(at(n), layout({ title: n > 1 ? `${title}, പേജ് ${n}` : title, description: `${title}: ഏറ്റവും പുതിയ മലയാളം വാർത്തകൾ.`, path: at(n), active, noindex: !list.length, prev: n > 1 && at(n - 1), next: n < total && at(n + 1),
      body: `<h1 class="ptitle">${title}</h1>${extra}<div class="list">${part.map((p) => card(p, { h: 2 })).join('') || '<p class="empty">ഇവിടെ ഇപ്പോൾ വാർത്തകളില്ല. പുതിയവ വരുമ്പോൾ ഈ പേജിൽ കാണാം.</p>'}</div>${pager}` }));
  }
}
const chips = (on) => `<div class="dl">${c.districts.map((d) => `<a href="/districts/${d.id}/"${d.id === on ? ' aria-current="page"' : ''}>${d.name}</a>`).join('')}</div>`;
for (const s of c.sections) listing(`/${s.id}/`, s.name, posts.filter((p) => p.section === s.id || (s.id === 'districts' && p.district)), s.id, s.id === 'districts' ? chips() : '');
for (const d of c.districts) listing(`/districts/${d.id}/`, d.name, posts.filter((p) => p.district === d.id), 'districts', chips(d.id));

// Articles
posts.forEach((p) => {
  const url = c.url + encodeURI(p.path);
  const others = posts.filter((x) => x.id !== p.id);
  const near = others.filter((x) => (p.district && x.district === p.district) || x.section === p.section).slice(0, 5);
  const related = [...near, ...others.filter((x) => !near.includes(x))].slice(0, 5);
  const src = p.source && safeUrl(p.source.url);
  const share = encodeURIComponent(`${p.title}\n${url}`);
  save(p.path, layout({ title: p.title, description: p.summary, path: p.path, type: 'article', image: p.image, active: p.section,
    jsonld: { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: clip(p.title, 110), datePublished: p.date, dateModified: p.date, inLanguage: 'ml', description: p.summary, mainEntityOfPage: url, image: [c.url + (p.image || '/share.png')], articleSection: sectionName[p.section], author: { '@type': 'Organization', name: c.nameEn, url: c.url }, publisher: { '@type': 'NewsMediaOrganization', name: c.nameEn, logo: { '@type': 'ImageObject', url: `${c.url}/share.png` } }, ...(src ? { isBasedOn: src } : {}) },
    body: `<div class="read"><article class="story">${kicker(p)}<h1>${esc(p.title)}</h1>${p.ai && !p.brief ? `<p class="sum">${esc(p.summary)}</p>` : ''}${p.image ? `<figure>${img(p, false)}</figure>` : ''}<div class="text">${p.body.map((x) => `<p>${esc(x)}</p>`).join('')}</div>
${src ? `<aside class="src"><p><b>ഉറവിടം:</b> <a href="${esc(src)}" rel="noopener">${esc(p.source.name)}</a></p>${p.ai ? '<p>ഉറവിടത്തെ ആധാരമാക്കി AI സഹായത്തോടെ തയ്യാറാക്കിയ ചുരുക്കം. <a href="/about/">കൂടുതൽ അറിയാം</a></p>' : ''}</aside>` : ''}${p.links ? `<aside class="src"><p><b>കൂടുതൽ വിവരങ്ങൾ ഈ മാധ്യമങ്ങളിൽ:</b></p><ul>${p.links.filter((l) => safeUrl(l.url)).map((l) => `<li><a href="${esc(l.url)}" rel="noopener nofollow">${esc(l.title)}</a> <span>${esc(l.name)}</span></li>`).join('')}</ul><p>ഈ മാധ്യമങ്ങളുടെ തലക്കെട്ടുകളെ മാത്രം ആധാരമാക്കി AI സഹായത്തോടെ തയ്യാറാക്കിയ ചുരുക്കം. <a href="/about/">കൂടുതൽ അറിയാം</a></p></aside>` : ''}
<p class="share"><a href="https://wa.me/?text=${share}" rel="noopener">WhatsApp-ൽ പങ്കിടുക</a><button type="button" data-copy="${esc(url)}">ലിങ്ക് പകർത്തുക</button><a href="mailto:${c.email}?subject=${encodeURIComponent('തിരുത്തൽ: ' + url)}">പിശക് അറിയിക്കുക</a></p></article>
${related.length ? `<aside class="rel" aria-labelledby="rl"><h2 id="rl">കൂടുതൽ വായിക്കാം</h2>${related.map((x) => card(x, { pic: false, sum: false })).join('')}</aside>` : ''}</div>` }));
});

// Fixed pages, search, 404
const link = (s) => esc(s).replace(/https:\/\/[^\s<]+/g, (u) => `<a href="${u}" rel="noopener">${u}</a>`).replace(c.email, `<a href="mailto:${c.email}">${c.email}</a>`);
for (const p of pages) save(`/${p.slug}/`, layout({ title: p.title, path: `/${p.slug}/`, description: p.body[0], body: `<article class="story fixed"><h1>${p.title}</h1><div class="text">${p.body.map((x) => x.startsWith('## ') ? `<h2>${esc(x.slice(3))}</h2>` : `<p>${link(x)}</p>`).join('')}</div></article>` }));
save('/search/', layout({ title: 'തിരയുക', path: '/search/', noindex: true, body: '<h1 class="ptitle">തിരയുക</h1><p id="found" role="status">മുകളിലെ കള്ളിയിൽ ഒരു വാക്ക് എഴുതൂ.</p><div id="results" class="list"></div>' }));
save('/404.html', layout({ title: 'പേജ് കണ്ടെത്താനായില്ല', path: '/404.html', noindex: true, body: `<h1 class="ptitle">പേജ് കണ്ടെത്താനായില്ല</h1><p>ലിങ്ക് മാറിയിരിക്കാം. <a href="/">പുതിയ വാർത്തകൾ കാണാം</a>.</p>` }));
save('/search.json', JSON.stringify(posts.slice(0, 3000).map((p) => [p.title, preview ? `${p.path.slice(1)}index.html` : p.path, label(p), p.date])));

// Feeds and files for search engines
const xml = (s) => esc(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
if (!preview) {
  save('/feed.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${xml(c.name)}</title><link>${c.url}/</link><description>${xml(c.description)}</description><language>ml</language>${posts.slice(0, 40).map((p) => `<item><title>${xml(p.title)}</title><link>${c.url}${encodeURI(p.path)}</link><guid>${c.url}${encodeURI(p.path)}</guid><pubDate>${new Date(p.date).toUTCString()}</pubDate><description>${xml(p.summary)}</description></item>`).join('')}</channel></rss>`);
  const map = [['/', now.toISOString()], ...c.sections.map((s) => [`/${s.id}/`]), ...c.districts.map((d) => [`/districts/${d.id}/`]), ...pages.map((p) => [`/${p.slug}/`]), ...posts.map((p) => [p.path, p.date])];
  save('/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${map.map(([p, d]) => `<url><loc>${c.url}${encodeURI(p)}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('')}</urlset>`);
  save('/news-sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">${posts.filter((p) => now - Date.parse(p.date) < 1728e5).map((p) => `<url><loc>${c.url}${encodeURI(p.path)}</loc><news:news><news:publication><news:name>${xml(c.nameEn)}</news:name><news:language>ml</news:language></news:publication><news:publication_date>${p.date}</news:publication_date><news:title>${xml(p.title)}</news:title></news:news></url>`).join('')}</urlset>`);
  save('/robots.txt', `User-agent: *\nAllow: /\nDisallow: /search/\n\nSitemap: ${c.url}/sitemap.xml\nSitemap: ${c.url}/news-sitemap.xml\n`);
  const old = { kerala: 'kerala', 'ആരോഗ്യം': 'health', 'ജില്ലാ-വാർത്തകൾ': 'districts', 'തൊഴിൽ-വാർത്തകൾ': 'jobs', 'പൊതു-വാർത്തകൾ': 'kerala', 'മന്ത്രിസഭാ-തീരുമാനങ്ങൾ': 'kerala', 'വിദ്യഭ്യാസം': 'education', 'സർക്കാർ-ഉത്തരവുകൾ': 'kerala', 'സാംസ്കാരികം': 'culture' };
  save('/_redirects', [...Object.entries(old).map(([a, b]) => `/category/${encodeURI(a)}/* /${b}/ 301`), ...pages.filter((p) => p.old).map((p) => `/${encodeURI(p.old)}/ /${p.slug}/ 301`), '/live/ / 302', '/feed/ /feed.xml 301', '/wp-sitemap.xml /sitemap.xml 301'].join('\n') + '\n');
  save('/_headers', `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: DENY\n  Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'\n/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n/legacy/*\n  Cache-Control: public, max-age=2592000\n`);
}
if (preview) {
  const used = new Set(posts.map((p) => p.image).filter(Boolean));
  for (const f of readdirSync(join(OUT, 'legacy'))) if (!used.has(`/legacy/${f}`)) rmSync(join(OUT, 'legacy', f));
  for (const f of ['manifest.webmanifest', '404.html', 'fonts/OFL-Anek.txt', 'fonts/OFL-NotoSerif.txt', 'share.png']) rmSync(join(OUT, f), { force: true });
}
const files = readdirSync(OUT, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).length;
if (files > 19500) throw new Error(`${files} files; Cloudflare's free plan allows 20,000. Lower maxArticlePages in config.json.`);
console.log(`Built ${posts.length} stories, ${files} files in ${preview ? 'preview' : 'dist'}/`);
