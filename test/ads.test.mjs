import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adsPage, lineAd, ratesPage, ratesText, RATES_PDF, readTariff, SPOTS, tableAd, sponsorsOn, withPdf, teaAd } from '../scripts/lib/ads.mjs';
import { BANNERS, banner, bannersOn } from '../scripts/lib/banners.mjs';
import { memoryDb } from '../scripts/lib/memory-db.mjs';
import { SPOTS as BOOKED } from '../play/bookings.mjs';
import { LIMITS, play } from '../play/server.mjs';
const ok = { name: 'A & B <Shop>', url: 'https://shop.example/', from: '2027-01-01', to: '2027-01-31' };

test('a sponsor shows only on its days, and a faulty entry is left out', () => {
  const on = (s, day = '2027-01-10') => !!sponsorsOn({ tea: s }, day, () => {}).tea;
  assert.ok(on(ok) && on(ok, '2027-01-01') && on(ok, '2027-01-31'));
  assert.ok(!on(ok, '2026-12-31') && !on(ok, '2027-02-01') && !on(null));
  for (const bad of [{ url: 'javascript:alert(1)' }, { name: '' }, { name: 'x'.repeat(25) }, { from: '1 Jan' }, { to: undefined }]) assert.ok(!on({ ...ok, ...bad }), JSON.stringify(bad));
  assert.deepEqual(sponsorsOn(undefined, '2027-01-10'), {});
});
test('every sponsor is labelled, and a free place says nothing false', () => {
  for (const html of [teaAd(ok), lineAd(ok), tableAd(ok)]) { assert.match(html, /പരസ്യം/); assert.match(html, /rel="sponsored noopener"/); assert.ok(html.includes('A &amp; B &lt;Shop&gt;')); }
  assert.equal(teaAd(undefined), ''); assert.match(tableAd(undefined), /href="\/advertise\/"/); assert.ok(!tableAd(undefined).includes('data-shop')); assert.match(lineAd(undefined), /href="\/advertise\/"/);
});
test('the booking places are the same on the site and the server', () => assert.deepEqual(SPOTS, BOOKED));
test('WhatsApp appears only when a number is given', () => {
  assert.ok(!adsPage({ email: 'a@b.c', adsWhatsapp: '' }).includes('wa.me')); assert.ok(adsPage({ email: 'a@b.c', adsWhatsapp: '+971 50 000 0000' }).includes('wa.me/971500000000?'));
});
test('the price list uses the booking prices and is absent without them', () => {
  const c = { email: 'a@b.c', url: 'https://x.example', adsWhatsapp: '919800000000', adsPay: '9800000000', adPrices: { tea: 1000, cricket: 500, gold: 700, auto: 600, radio: 1100, table: 1300 }, tariff: readTariff('910000, 820000,730000,640000,55000,46000,37000') };
  for (const sum of ['₹1,000', '₹4,000', '₹500', '₹2,000', '₹700', '₹2,800', '₹600', '₹4,400', '₹5,200', '₹9,10,000', '₹46,000']) assert.ok(ratesPage(c).includes(`<td>${sum}</td>`), sum);
  assert.ok(!ratesPage(c).includes(RATES_PDF)); assert.ok(withPdf(ratesPage(c)).includes(`href="${RATES_PDF}" download`)); assert.ok(!adsPage(c).includes(RATES_PDF));
  const open = adsPage(c); assert.match(open, /Footer Banner/); for (const sum of ['₹9,10,000', '₹8,20,000', '₹7,30,000', '₹6,40,000', '₹55,000', '₹46,000', '₹37,000', '/rates']) assert.ok(!open.includes(sum), `${sum} is public`);
  assert.match(ratesText(c), /₹37,000.*₹500/); for (const bad of [undefined, '', '1,2,3', '1,2,3,4,5,6,x', '1,2,3,4,5,6,0']) assert.equal(readTariff(bad), null); assert.equal(ratesPage({ ...c, adPrices: { ...c.adPrices, gold: 0 } }), '');
});
test('a main banner shows only on its days, labelled, and a faulty one is left out', () => {
  const folder = new URL('../static/ads/', import.meta.url).pathname, b = { name: 'A <B>', image: 'tea.webp', url: 'https://shop.example/', from: '2027-01-01', to: '2027-01-31' };
  const on = (x, day = '2027-01-10') => bannersOn({ top: x }, day, folder, () => {});
  assert.ok(on(b).top && on(b, '2027-01-31').top && !on(b, '2027-02-01').top && !on(b, '2026-12-31').top);
  assert.equal(on([{ ...b, to: '2027-01-05' }, { ...b, name: 'Next', from: '2027-01-06' }]).top.name, 'Next');
  for (const bad of [{ image: 'none.webp' }, { image: '../logo.png' }, { url: 'javascript:alert(1)' }, { name: '' }, { to: '' }]) assert.deepEqual(on({ ...b, ...bad }), {}, JSON.stringify(bad));
  assert.match(banner(on(b), 'top'), /പരസ്യം.*rel="sponsored noopener".*A &lt;B&gt;/); for (const id of Object.keys(BANNERS)) assert.equal(banner({}, id), '');
});

const SITE = 'https://southexpressnews.com', later = [];
const visit = async (DB, day, ip = '1.1.1.1', agent = 'Mozilla/5.0') => { const r = await (await play(new Request(`${SITE}/api/play/visitors`, { method: 'POST', headers: { origin: SITE, 'content-type': 'application/json', 'user-agent': agent, 'cf-connecting-ip': ip }, body: '{}' }), { DB }, { now: Date.parse(`${day}T10:00:00Z`), later: (p) => later.push(p) })).json(); await Promise.all(later.splice(0)); return r.ok; };
test('visitors: robots, repeats and early days are not counted', async () => {
  const DB = memoryDb();
  assert.equal(await visit(DB, '2026-12-29'), false); assert.equal(await visit(DB, '2026-12-30', '1.1.1.1', 'Googlebot/2.1'), false);
  for (let i = 0; i < LIMITS.address; i++) assert.equal(await visit(DB, '2026-12-30'), true);
  assert.equal(await visit(DB, '2026-12-30'), false); assert.equal(await visit(DB, '2026-12-30', '2.2.2.2'), true);
  assert.equal((await DB.prepare('SELECT n FROM visits').first()).n, LIMITS.address + 1);
  await visit(DB, '2026-12-31');
  assert.equal((await DB.prepare("SELECT COUNT(*) AS n FROM salts WHERE day = '2026-12-30'").first()).n, 0);
  assert.equal((await DB.prepare("SELECT COUNT(*) AS n FROM limits WHERE day = '2026-12-30'").first()).n, 0);
});
test('visitor numbers are for editors only, with today and empty days', async () => {
  const DB = memoryDb(), now = Date.parse('2027-01-02T10:00:00Z');
  for (const [day, ip] of [['2026-12-30', '1'], ['2026-12-30', '2'], ['2027-01-01', '1'], ['2027-01-02', '1']]) await visit(DB, day, ip);
  await play(new Request(`${SITE}/api/play/visitors`, { method: 'POST', headers: { origin: SITE, 'content-type': 'application/json', 'user-agent': 'Mozilla/5.0 Instagram', 'cf-connecting-ip': '3' }, body: '{"from":"instagram"}' }), { DB }, { now });
  const ask = (cookie) => play(new Request(`${SITE}/api/play/visitors`, { headers: cookie ? { cookie } : {} }), { DB }, { now });
  assert.equal((await ask()).status, 404);
  const key = 'a'.repeat(48), id = Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key))).toString('hex');
  await DB.prepare("INSERT INTO players (id, sub, nick, joined) VALUES ('p', 's', 'Boss', '2026-12-30')").run(); await DB.prepare('INSERT INTO sessions (id, player, until) VALUES (?, ?, ?)').bind(id, 'p', now + 1e6).run();
  assert.equal((await ask(`__Host-play=${key}`)).status, 404);
  await DB.prepare("INSERT INTO editors (player) VALUES ('p')").run();
  const r = await ask(`__Host-play=${key}`); assert.match(r.headers.get('cache-control'), /no-store/);
  assert.deepEqual(await r.json(), { since: '2026-12-30', total: 5, days: [['2027-01-02', 2], ['2027-01-01', 1], ['2026-12-31', 0], ['2026-12-30', 2]], insta: { total: 1, today: 1, month: 1 } });
  assert.ok(!adsPage({ email: 'a@b.c' }).includes('class="reach"'));
});
