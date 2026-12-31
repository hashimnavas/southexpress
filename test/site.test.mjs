import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { parsePage, parseRss, parseWp } from '../scripts/lib/feeds.mjs';
import { esc, mixedScript, paragraphs, safeUrl, similarity, tidy, unsupportedNumbers } from '../scripts/lib/text.mjs';
import { checkBrief, cleanTitle, parseGkg, toBrief } from '../scripts/lib/headlines.mjs';
import { check, createWriter, withNewModels } from '../scripts/lib/writer.mjs';
import { keepWithin, loadConfig, parseOwnPost } from '../scripts/lib/store.mjs';
import { choose, knownTopic, stockFor, thumbOf, topicRule } from '../scripts/lib/photos.mjs';
import { kollavarsham } from '../static/calendar.js';
const config = loadConfig();
const good = { skip: false, title: 'അബുദാബിയിൽ പാഡൽ ടൂർണമെന്റ് 2027ൽ', summary: 'സീസണിലെ ആദ്യ ടൂർണമെന്റ് അബുദാബിയിൽ നടക്കും.', body: ['പ്രീമിയർ പാഡൽ സീസണിലെ ആദ്യ ടൂർണമെന്റിന് അബുദാബി വേദിയാകുമെന്ന് അബുദാബി മീഡിയ ഓഫീസ് അറിയിച്ചു.', 'പുതുതായി ഉൾപ്പെടുത്തിയ മൂന്ന് വേദികളിൽ ഒന്നാണിത്. മത്സരങ്ങൾ വൈകുന്നേരങ്ങളിൽ നടക്കും.'], section: 'sports', district: 'none', importance: 2 };
const item = { title: 'Abu Dhabi to host 2027 opener', text: 'The 2027 season opens there.', section: 'sports', sourceName: 'ADMO' };
const reply = (story, status = 200) => ({ ok: status === 200, status, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(story) }] } }] }) });

test('reads an RSS item with CDATA and entities', () => {
  const [i] = parseRss('<rss><item><title>A &amp; B</title><link>https://x.in/1</link><pubDate>Tue, 15 Dec 2026 12:01:50 +0000</pubDate><description>short</description><content:encoded><![CDATA[<p>One</p><script>bad()</script><p>Two</p>]]></content:encoded></item></rss>');
  assert.deepEqual(i, { title: 'A & B', url: 'https://x.in/1', date: '2026-12-15T12:01:50.000Z', text: 'One\nTwo' });
});
test('drops items with unsafe links', () => assert.equal(parseRss('<item><title>x</title><link>javascript:alert(1)</link></item>').length, 0));
test('maps WordPress categories to districts', () => {
  const [p] = parseWp(JSON.stringify([{ title: { rendered: 'T' }, link: 'https://x.in/2', date_gmt: '2026-12-15T12:00:00', content: { rendered: '<p>b</p>' }, categories: [155] }]), { categoryDistricts: { 155: 'kannur' } });
  assert.equal(p.district, 'kannur');
});
test('reads text and date from a PIB page', () => {
  const r = parsePage(`<div class="innner-page-main-about-us-content-right-part"><p>${'Text '.repeat(20)}</p>Posted On: 26 DEC 2026 9:48PM by PIB Delhi</div><footer>${'no '.repeat(30)}</footer>`, { start: 'innner-page-main-about-us-content-right-part', date: 'pib' });
  assert.equal(r.date, '2026-12-26T16:18:00.000Z');
  assert.ok(r.text.startsWith('Text') && !r.text.includes('no no'));
});
test('numbers must come from the source', () => {
  assert.deepEqual(unsupportedNumbers('1,000 കോടി, 75 ശതമാനം', 'Rs 1000 crore'), ['75']);
  assert.deepEqual(unsupportedNumbers('2355', '२३५५'), []);
});
test('rejects stories that are not Malayalam or invent numbers', () => {
  assert.equal(check(good, 'season 2027', config), null);
  assert.match(check(good, 'no year', config), /numbers/);
  assert.equal(check({ ...good, title: 'English headline here', summary: 'x', body: ['English text '.repeat(20)] }, '', config), 'not Malayalam');
});
test('moves to the next model when the free limit is reached', async () => {
  const asked = [];
  const { write } = createWriter({ key: 'k', models: ['a', 'b'], config, wait: async () => {}, fetcher: async (u) => { asked.push(u.split('/').pop()); return u.includes('/a:') ? reply(null, 429) : reply(good); } });
  assert.equal((await write(item)).title, good.title);
  assert.deepEqual(asked, ['a:generateContent', 'b:generateContent']);
});
test('retries once, then rejects', async () => {
  let n = 0;
  const { write } = createWriter({ key: 'k', models: ['a'], config, wait: async () => {}, fetcher: async () => { n++; return reply({ ...good, summary: '99 പേർ' }); } });
  assert.match((await write(item)).rejected, /99/);
  assert.equal(n, 2);
});
test('escapes HTML and refuses script links', () => {
  assert.equal(esc('<img onerror="x">'), '&lt;img onerror=&quot;x&quot;&gt;');
  assert.equal(safeUrl('javascript:alert(1)'), null);
  assert.deepEqual(paragraphs('<p>a<br>b</p>'), ['a', 'b']);
});
test('spots the same story twice', () => {
  assert.ok(similarity('തലസ്ഥാന വികസനത്തിന് പ്രധാന പരിഗണന: മുഖ്യമന്ത്രി', 'തലസ്ഥാന വികസനത്തിന് പ്രധാന പരിഗണനയെന്ന് മുഖ്യമന്ത്രി') > 0.55);
  assert.ok(similarity('കാർഷിക യന്ത്രങ്ങളുടെ സർവീസ് ക്യാമ്പ്', 'തീർഥാടകരോട് മോശം പെരുമാറ്റം ഉണ്ടാകരുത്') < 0.2);
});
test('Kollavarsham', () => {
  for (const [d, t] of [['2024-04-14', '1199 മേടം 1'], ['2024-08-17', '1200 ചിങ്ങം 1'], ['2025-08-17', '1201 ചിങ്ങം 1']]) assert.equal(kollavarsham(new Date(`${d}T06:00:00Z`)).text, t);
});
test('reads a hand-written story', () => {
  const p = parseOwnPost('x', '---\ntitle: T: one\ndate: 2026-12-27 09:30\nsection: kerala\n---\nA\n\nB\n');
  assert.equal(p.title, 'T: one'); assert.equal(p.date, '2026-12-27T04:00:00.000Z'); assert.deepEqual(p.body, ['A', 'B']);
});

const list = [{ site: 'a.com', url: 'https://a.com/1', title: 'J&K snow: 10 dead, nine missing' }, { site: 'b.com', url: 'https://b.com/1', title: 'Kashmir snowfall toll reaches 10' }, { site: 'a.com', url: 'https://a.com/2', title: 'Kashmir airport shut' }];
const brief = { title: 'കശ്മീരിൽ കനത്ത മഞ്ഞുവീഴ്ച; മരണം 10', text: 'ജമ്മു കശ്മീരിലെ മഞ്ഞുവീഴ്ചയിൽ മരിച്ചവരുടെ എണ്ണം 10 ആയി. ഏതാനും പേരെ കാണാതായിട്ടുണ്ട്.', ids: [1, 2], section: 'india', district: 'none', importance: 5 };
test('a brief needs two different sites and only their numbers', () => {
  assert.equal(checkBrief(brief, list, config), null);
  assert.equal(checkBrief({ ...brief, ids: [1, 3] }, list, config), 'fewer than two sites');
  assert.equal(checkBrief({ ...brief, ids: [1, 99] }, list, config), 'fewer than two sites');
  assert.match(checkBrief({ ...brief, text: brief.text + ' 25 വിമാനങ്ങൾ റദ്ദാക്കി.' }, list, config), /25/);
  assert.deepEqual(toBrief(brief, list).links.map((l) => l.name), ['a.com', 'b.com']);
});
test('reads headlines and leaves out blocked ones', () => {
  const row = (site, title) => { const c = Array(27).fill(''); c[1] = '20261227061500'; c[3] = site; c[4] = `https://${site}/x`; c[9] = '1#Kerala, India#IN#IN17#1#1#x'; c[26] = `<PAGE_TITLE>${title}</PAGE_TITLE>`; return c.join('\t'); };
  const out = parseGkg([row('a.com', 'Heavy snowfall strands hundreds in Kashmir | A News'), row('a.com', 'Rape case: accused in custody today'), row('z.com', 'A long enough headline from another site')].join('\n'), new Set(['a.com']), /rape/i);
  assert.equal(out.length, 1);
  assert.equal(out[0].title, 'Heavy snowfall strands hundreds in Kashmir');
  assert.deepEqual([out[0].at, out[0].places], ['2026-12-27T06:15:00.000Z', ['IN']]);
  assert.equal(cleanTitle('Heavy Snowfall in Kashmir | കശ്മീരിൽ വീണ്ടും ഹിമപാതം; ഗതാഗതം സ്തംഭിച്ചു'), 'കശ്മീരിൽ വീണ്ടും ഹിമപാതം; ഗതാഗതം സ്തംഭിച്ചു');
});

const pageOf = (title, license, extra = {}) => ({ title: `File:${title}`, index: 1, imageinfo: [{ width: 3000, height: 2000, mime: 'image/jpeg', url: `https://upload.wikimedia.org/wikipedia/commons/a/ab/${title.replace(/ /g, '_')}`, descriptionurl: 'https://commons.wikimedia.org/wiki/X', extmetadata: { LicenseShortName: { value: license }, Artist: { value: '<a href="x">Asha</a>' } }, ...extra }] });
test('takes only freely licensed photos that match every word', () => {
  const list = [pageOf('Marine Drive Kochi.jpg', 'CC BY-SA 4.0'), pageOf('Kochi harbour.jpg', 'CC BY-NC 2.0'), pageOf('Kochi beach.jpg', 'Fair use'), pageOf('Marine Drive Mumbai.jpg', 'CC0'), pageOf('Map of Kochi.jpg', 'CC0'), pageOf('Kochi small.jpg', 'CC0', { width: 600, height: 400 })];
  assert.deepEqual(choose(list, 'Marine Drive Kochi').map((p) => [p.title, p.credit]), [['Marine Drive Kochi.jpg', 'Asha']]);
  assert.deepEqual(choose(list, 'Kochi').map((p) => p.title), ['Marine Drive Kochi.jpg']);
});
test('asks for the ready-made copy of a photo', () => assert.equal(thumbOf('https://upload.wikimedia.org/wikipedia/commons/a/ab/K_1.jpg?utm=1'), 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/K_1.jpg/960px-K_1.jpg'));

test('repairs doubled vowel signs and refuses letters from another script', () => {
  assert.equal(tidy('ഒത്തുുകളി'), 'ഒത്തുകളി');
  assert.equal(tidy('ക കാലിഫോർണിയയിലെ വെടിവെപ്പിൽ'), 'കാലിഫോർണിയയിലെ വെടിവെപ്പിൽ');
  assert.equal(tidy('പോലീസ് ക കാലിഫോർണിയയിൽ'), 'പോലീസ് കാലിഫോർണിയയിൽ');
  for (const fine of ['ഈ വർഷം', 'ആ ആന', 'എ എസ് നായർ', 'കെ കരുണാകരൻ', '‘ക’ എന്ന അക്ഷരം']) assert.equal(tidy(fine), fine);
  assert.equal(mixedScript('പദ്ധ\u0ba4ി'), true);
  assert.equal(mixedScript('പദ്ധതി 2027 AI'), false);
  assert.equal(mixedScript('വൈസ് ചെയർമാൻ ളായെൻ'), true);
  assert.match(check({ ...good, title: `${good.title} \u0ba4` }, 'Abu Dhabi 2027', config), /another script/);
});

test('a stadium named after a person is not a photo of them', () => {
  const file = (title, index) => ({ title: `File:${title}`, index, imageinfo: [{ width: 2000, height: 1200, mime: 'image/jpeg', url: `https://upload.wikimedia.org/wikipedia/commons/a/ab/${title}`, extmetadata: { LicenseShortName: { value: 'CC BY-SA 4.0' } } }] });
  const list = [file('Asha Menon Stadium view.jpg', 1), file('Asha Menon 2016.jpg', 2)];
  assert.deepEqual(choose(list, 'asha menon').map((p) => p.title), ['Asha Menon 2016.jpg']);
  assert.equal(choose(list, 'asha menon stadium').length, 1);
});
test('a photo of one city is not put on a story about another', () => {
  const stock = { gulf: [{ src: 'dubai', only: ['ദുബായ്'] }] };
  assert.equal(stockFor({ id: 'a', section: 'gulf', title: 'ഒമാനിൽ വോട്ടെടുപ്പ്' }, stock), null);
  assert.equal(stockFor({ id: 'a', section: 'gulf', title: 'ദുബായ് മെട്രോ' }, stock).src, 'dubai');
});
test('a story gets a photo of its topic, or none', () => {
  const stock = JSON.parse(readFileSync(new URL('../content/stock-photos.json', import.meta.url), 'utf8')), topic = (section, title) => { const p = stockFor({ id: 'a', section, title }, stock); return p && stock.topics.find((t) => t.photos.some((x) => x.src === p.src)).topic; };
  assert.equal(topic('kerala', 'എഡിജിപി അജിത് കുമാറിന്റെ സസ്പെൻഷൻ പിൻവലിച്ചത് നടപടിക്രമം പാലിച്ചെന്ന് മുഖ്യമന്ത്രി'), 'Kerala Police');
  assert.equal(topic('world', 'ഗൂഗിൾ ജെമിനി എഐ മോഡലുകളുടെ കോഡ് ഹാക്കർമാർ ചോർത്തി'), 'Computers');
  assert.equal(topic('kerala', 'ചരിത്രകാരി അന്തരിച്ചു'), 'Tributes');
  assert.equal(topic('districts', 'പുതിയ മേയർ ചുമതലയേറ്റു'), null);
  for (const t of stock.topics) for (const x of t.photos) assert.ok(existsSync(new URL(`../static${x.src}`, import.meta.url)) && x.license && x.page && x.credit, `${t.topic}: ${x.title}`);
});
test('the topic the AI named is used when no word in the title fits, and a photo is not shown twice', () => {
  const stock = { topics: [{ topic: 'A', about: 'a', words: ['മഴ'], photos: [{ src: '1' }, { src: '2' }] }, { topic: 'B', about: 'b', words: ['കാറ്റ്'], photos: [{ src: '3' }] }, { topic: 'C', last: true, words: ['ഇന്ത്യ'], photos: [{ src: '4' }] }] };
  const p = { id: 'a', section: 'india', title: 'ഇന്ത്യ: പുതിയ വാർത്ത', topic: 'B' }, seen = new Set();
  assert.equal(stockFor(p, stock).src, '3');
  assert.equal(stockFor({ ...p, topic: 'x' }, stock).src, '4');
  assert.deepEqual([1, 2, 3].map(() => { const x = stockFor({ id: 'a', section: 'india', title: 'മഴ' }, stock, seen); if (x) seen.add(x.src); return x?.src; }).sort(), ['1', '2', undefined]);
  assert.deepEqual([knownTopic('A', stock), knownTopic('none', stock), knownTopic(undefined, stock)], ['A', undefined, undefined]);
  assert.match(topicRule(stock), /A \(a\); B \(b\)\./);
});
test('moves to the next model when one does not answer in time', async () => {
  const { write } = createWriter({ key: 'k', models: ['a', 'b'], config, wait: async () => {}, fetcher: async (u) => { if (u.includes('/a:')) throw new DOMException('late', 'TimeoutError'); return reply(good); } });
  assert.equal((await write(item)).title, good.title);
});
test('gives a busy model one more chance, then stops', async () => {
  const asked = [];
  const { write } = createWriter({ key: 'k', models: ['a', 'b'], config, wait: async () => {}, fetcher: async (u) => { asked.push(u.split('/').pop()[0]); return reply(null, 503); } });
  await assert.rejects(write(item));
  assert.deepEqual(asked, ['a', 'b', 'a', 'b']);
});
test('a match only in the description of a photo is not enough', () => {
  const p = pageOf('Village gate.jpg', 'CC0');
  p.imageinfo[0].extmetadata.ImageDescription = { value: 'Children in Uttar Pradesh' };
  assert.deepEqual(choose([p], 'uttar pradesh'), []);
});
test('a full site drops its oldest stories and keeps hand-written ones', () => {
  const posts = [{ id: 1, i: '/photos/a' }, { id: 2, i: '/photos/a' }, { id: 3, i: '/photos/b' }, { id: 4 }, { id: 5, own: true, i: '/legacy/x' }];
  assert.deepEqual(keepWithin(posts, 5, (p) => p.i).map((p) => p.id), [1, 2, 5]);
  assert.equal(keepWithin(posts, 100, (p) => p.i).length, 5);
});
test('adds newer Flash models and drops retired ones', async () => {
  const m = (name) => ({ name: `models/${name}`, supportedGenerationMethods: ['generateContent'] });
  const f = async () => ({ ok: true, json: async () => ({ models: ['gemini-3.8-flash', 'gemini-4.2-flash', 'gemini-4.2-flash-lite', 'gemini-4-flash-image', 'gemini-2.5-flash'].map(m) }) });
  assert.deepEqual(await withNewModels(['gemini-3.8-flash', 'gemini-3.6-flash'], 'k', f), ['gemini-3.8-flash', 'gemini-4.2-flash']);
  assert.deepEqual(await withNewModels(['a'], 'k', async () => { throw new Error('x'); }), ['a']);
});
test('a longer name is not taken for the same person', () => {
  const list = [pageOf('Asha Menon Pillai.jpg', 'CC0'), pageOf('Asha Menon at Kochi.jpg', 'CC0'), pageOf('Asha Menon.jpg', 'CC0')];
  assert.deepEqual(choose(list, 'asha menon').map((p) => p.title), ['Asha Menon at Kochi.jpg', 'Asha Menon.jpg']);
});

test('a brief names a leader only when a headline does', async () => {
  const { unnamedLeaders } = await import('../scripts/lib/headlines.mjs');
  assert.deepEqual(unnamedLeaders('മുഖ്യമന്ത്രി പിണറായി വിജയൻ', 'Keralam CM orders police probe'), ['പിണറായി']);
  assert.deepEqual(unnamedLeaders('പിണറായി വിജയൻ', 'Pinarayi Vijayan replies'), []);
});

test('broken Malayalam letters are mended', async () => {
  const { nth, wholeLetters } = await import('../static/letters.js'), { kind } = await import('../static/teams.js');
  for (const [from, to] of [
    ['50-\u0d3eം സ്ഥാനം, 15\u0d3eമത്', '50-ആം സ്ഥാനം, 15ആമത്'], ['1-\u0d3eം ഏകദിനം, 2-ആം, 10\u0d3eമത്', 'ഒന്നാം ഏകദിനം, രണ്ടാം, പത്താമത്'],
    ['11-\u0d3eം, 2.1-\u0d3eം', '11-ആം, 2.1-ആം'], ['ഇ\u0d57ദ്', 'ഈദ്'], ['ഒ\u0d3eണം', 'ഓണം'], ['എ\u0d46ക്യം', 'ഐക്യം'], ['ഇസ\u0d4d\u0d4dലാമി', 'ഇസ്ലാമി'],
    ['അത\u0d4d\u0d41', 'അത\u0d41\u0d4d'], ['ക\u0d02\u0d3e', 'കാം'], ['കൊച്ചി 81-ലേക്ക് https://a.in/50-\u0d3eം', 'കൊച്ചി 81-ലേക്ക് https://a.in/50-\u0d3eം'],
  ]) { assert.equal(wholeLetters(from), to); assert.equal(wholeLetters(to), to); }
  for (const t of ['എന്റെ, എൻ്റെ, സിംബാബ്\u200cവെ, ന്\u200d, ദുഃഖം, അതു്, കൗൺസിൽ', '<b>5</b> പേർ', 'ISRO-യുടെ 2-ന്']) assert.equal(wholeLetters(t), t);
  assert.equal(nth(12), '12-ആം');
  assert.equal(kind({ no: 1, type: 'ODI' }), 'ഒന്നാം ഏകദിനം');
});
// Words put together in the code skip the mending above when a browser draws them, as "${n}-" and a vowel sign once did.
test('no Malayalam vowel sign in the code stands without a letter', () => {
  const lone = /(?<![\u0d00-\u0d7f\u200b-\u200d\]?])[\u0d02\u0d3e-\u0d4d\u0d57].{0,20}/g;
  for (const dir of ['static', 'play', 'functions', 'scripts']) for (const f of readdirSync(new URL(`../${dir}/`, import.meta.url), { recursive: true })) {
    if (!/\.(m?js|html|css|webmanifest)$/.test(f) || f === 'letters.js') continue;
    assert.deepEqual(readFileSync(new URL(`../${dir}/${f}`, import.meta.url), 'utf8').match(lone), null, `${dir}/${f}`);
  }
});
test('no other part of the site styles the body of the front page by accident', () => {
  for (const f of ['play', 'ask', 'live', 'daily', 'mypaper', 'ads']) assert.doesNotMatch(readFileSync(new URL(`../static/${f}.css`, import.meta.url), 'utf8'), /(^|[},]\s*)\.home\b/m, f);
});
test('old WordPress links: plain rules come before the ones with a star', async () => {
  const { redirects } = await import('../scripts/lib/redirects.mjs');
  const posts = JSON.parse(readFileSync(new URL('../content/old-links.json', import.meta.url), 'utf8'));
  const lines = redirects({ categories: { 'ആരോഗ്യം': 'health' }, pages: [], posts }).trim().split('\n');
  const star = lines.findIndex((l) => l.includes('*'));
  assert.ok(lines.slice(star).every((l) => l.includes('*')));
  for (const x of posts) assert.ok(lines.slice(0, star).includes(`/${encodeURI(x)}/ / 301`), x);
  assert.ok(lines.slice(0, star).includes('/live/ / 302'));
});
