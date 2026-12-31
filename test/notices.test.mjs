import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkNotice, reach } from '../play/notices.mjs';
import { noticeLink } from '../play/notice-link.mjs';
import { LIMITS, play } from '../play/server.mjs';
import { KINDS, years } from '../static/notice-kinds.js';
import { noticesOn } from '../scripts/lib/ads.mjs';
import { noticesPage } from '../scripts/lib/notices.mjs';
import { memoryDb } from '../scripts/lib/memory-db.mjs';
import { loadConfig } from '../scripts/lib/store.mjs';
const SITE = 'https://southexpressnews.com', PRICES = { birthday: 200, wedding: 500, obituary: 300, memory: 300, small: 100 }, D = ['kollam'], T = '2027-01-10';
const at = (day) => Date.parse(`${day}T10:00:00Z`);
const part = (mark, bytes) => Buffer.concat([Buffer.from([0xff, mark, (bytes.length + 2) >> 8, (bytes.length + 2) & 255]), Buffer.from(bytes)]);
const PHOTO = Buffer.concat([Buffer.from([0xff, 0xd8]), part(0xe1, 'Exif GPS'), part(0xc0, [8, 1, 144, 1, 144, 1, 1, 17, 0]), part(0xda, [1, 1, 0, 0, 63, 0]), Buffer.from([1, 2, 3, 0xff, 0xd9])]).toString('base64');
const death = { kind: 'obituary', name: 'രാമൻ', age: '81', place: 'കൊല്ലം', date: '2027-01-09', rites: '11-01-2027 രാവിലെ 10-ന്', sender: 'അനു', phone: '98470 00000', agreed: true, utr: '1234 5678 9012', photo: PHOTO };
const born = { kind: 'birthday', name: 'അമ്മു', from: '2027-01-12', by: 'അച്ഛൻ', sender: 'അനു', phone: '9847000000', agreed: true, utr: '222222222222' };
const job = { kind: 'job', title: 'ഡ്രൈവർ', firm: 'Achu Travels', price: '₹18,000 – 20,000', place: 'ചാത്തന്നൂർ', district: 'kollam', weeks: 2, phone: '9847000001', agreed: true, utr: '333333333333' };
const check = (b, ...more) => checkNotice(b, PRICES, D, T, ...more);
async function site() {
  const DB = memoryDb();
  const raw = (path, body, { day = T, ed, ip = '1.1.1.1' } = {}) => play(new Request(`${SITE}/api/play/${path}`, { method: body ? 'POST' : 'GET', headers: { 'cf-connecting-ip': ip, cookie: ed ? `__Host-play=${'ab'.repeat(24)}` : '', ...(body ? { origin: SITE, 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), { DB }, { noticePrices: PRICES, prices: { tea: 1000, cricket: 500, gold: 500 }, districts: D, now: at(day) });
  const go = async (...a) => { const r = await raw(...a); return { code: r.status, ...await r.json() }; };
  await go('notices');
  await DB.prepare("INSERT INTO players (id, sub, joined) VALUES ('ed', 's', '2027-01-01')").run(); await DB.prepare("INSERT INTO editors (player) VALUES ('ed')").run();
  await DB.prepare('INSERT INTO sessions (id, player, until) VALUES (?, ?, ?)').bind(Buffer.from(await crypto.subtle.digest('SHA-256', Buffer.from('ab'.repeat(24)))).toString('hex'), 'ed', at('2029-01-01')).run();
  return { DB, raw, go };
}
test('a notice is checked, and its price comes from the server', () => {
  const n = check({ ...death, amount: 1 }); assert.deepEqual([n.amount, n.from, n.to, n.info.age, n.photo.w], [300, T, '2027-01-16', 81, 400]); assert.doesNotMatch(atob(n.photo.data), /GPS/);
  assert.deepEqual([check(job).amount, check(job).to, check(born).from], [200, '2027-01-23', '2027-01-12']);
  for (const [b, e] of [[{ kind: 'toString' }, 'kind'], [{ name: '' }, 'name'], [{ age: '' }, 'age'], [{ age: 200 }, 'age'], [{ date: '2027-01-11' }, 'date'], [{ date: '2026-01-09' }, 'date'], [{ sender: '' }, 'sender'], [{ phone: '123' }, 'phone'], [{ agreed: 1 }, 'agree'], [{ utr: '' }, 'utr'], [{ photo: 'x' }, 'photo'], [{ words: 'വിളിക്കൂ 98470 00000' }, 'letters'], [{ words: 'x.com' }, 'letters'], [{ words: '<b>' }, 'letters'], [{ words: 'fuck' }, 'no'], [{ words: 'അ'.repeat(241) }, 'long']]) assert.equal(check({ ...death, ...b }).error, e, JSON.stringify(b).slice(0, 60));
  assert.equal(check({ ...born, from: '2027-01-09' }).error, 'from'); assert.equal(check({ ...job, weeks: 3 }).error, 'weeks'); assert.equal(check({ ...job, photo: PHOTO }).photo.w, 400); // a job can bring its poster
  assert.equal(checkNotice(born, null, D, T).error, 'kind'); assert.equal(check({ ...born, utr: '' }, true).utr, '');
  assert.ok(!reach('1500-2000 sqft, 04-01-2027, ₹45,00,000')); assert.ok(reach('0471-2345678'));
});
test('jobs abroad are not taken', () => {
  assert.equal(check({ ...job, district: 'abroad' }).error, 'district');
});
test('nothing shows before the editor allows it, and private details stay private', async () => {
  const s = await site(), { id } = await s.go('notice', death), pic = async (o) => (await s.raw(`noticepic?id=${id}`, null, o)).status, link = async () => (await noticeLink(s.DB, new URL(`${SITE}/n/${id}`), at(T))).text();
  assert.deepEqual([(await s.go('notices')).family, (await s.go('ads')).waiting, (await s.go(`notice?id=${id}`)).state, await pic(), await pic({ ed: 1 })], [[], 1, 'waiting', 404, 200]); assert.doesNotMatch(await link(), /രാമൻ/);
  assert.equal((await s.go('desk', { notice: id, act: 'show' })).code, 404); assert.equal((await s.go('wish', { id })).code, 409);
  assert.equal((await s.go('desk', null, { ed: 1 })).notices[0].sender, 'അനു'); assert.ok((await s.go('desk', { notice: id, act: 'show' }, { ed: 1 })).ok);
  const all = await s.go('notices'); assert.equal(all.family[0].name, 'രാമൻ'); assert.doesNotMatch(JSON.stringify([all, await s.go(`notice?id=${id}`)]), /9847|123456789012|അനു/); assert.equal(await pic(), 200); assert.match(await link(), /രാമൻ/);
  assert.equal((await s.go('wish', { id })).votes, 1);
  // Out of the paper after a week, at its own address for a year.
  assert.equal((await s.go('notices', null, { day: '2027-01-17' })).family.length, 0); assert.equal((await s.go(`notice?id=${id}`, null, { day: '2027-12-01' })).state, 'open'); assert.equal((await s.go(`notice?id=${id}`, null, { day: '2028-02-01' })).code, 404);
  await s.go('desk', { notice: id, act: 'refuse' }, { ed: 1 }); assert.equal(await pic(), 404); assert.equal((await s.go('notices')).family.length, 0);
  const row = await s.DB.prepare('SELECT info, data, utr FROM notices').first(); assert.deepEqual([row.info, row.data, row.utr], ['{}', '', '123456789012']);
});
test('a late yes keeps the paid days, and a classified shows its phone number', async () => {
  const s = await site(), a = await s.go('notice', job), b = await s.go('notice', born);
  assert.deepEqual([(await s.go('desk', { notice: a.id, act: 'show' }, { ed: 1, day: '2027-01-14' })).to, (await s.go('desk', { notice: b.id, act: 'show' }, { ed: 1 })).from], ['2027-01-27', '2027-01-12']);
  assert.equal((await s.go('notices', null, { day: '2027-01-14' })).small[0].phone, '9847000001'); assert.equal((await s.go(`notice?id=${b.id}`)).state, 'soon'); assert.equal((await s.go('wish', { id: a.id }, { day: '2027-01-14' })).code, 409);
});
test('one payment works once, and one address cannot fill the list', async () => {
  const s = await site(); assert.ok((await s.go('notice', born)).ok); assert.equal((await s.go('notice', { ...death, utr: born.utr })).error, 'used');
  const ad = { spot: 'tea', weeks: 1, from: '2027-01-15', name: 'Achu', url: 'achu.example', phone: '9847000000', utr: born.utr };
  assert.equal((await s.go('book', ad)).error, 'used'); assert.ok((await s.go('book', { ...ad, utr: '555555555555' })).ok); assert.equal((await s.go('notice', { ...born, utr: '555555555555' })).error, 'used');
  let n = 1; for (let i = 0; i < LIMITS.noticesEach + 1; i++) if ((await s.go('notice', { ...born, utr: `90000000000${i}` })).ok) n++;
  assert.equal(n, LIMITS.noticesEach); assert.equal((await s.go('notice', { ...born, utr: '' }, { ip: '2.2.2.2' })).error, 'utr');
  for (let i = 0; i < 2; i++) assert.ok((await s.go('notice', { ...born, utr: '' }, { ed: 1 })).ok);
});
test('the pages show every price and have a QR code for every sum', () => {
  const c = loadConfig(); assert.ok(noticesOn(c)); assert.ok(!noticesOn({ ...c, noticePrices: { ...c.noticePrices, small: 0 } }));
  for (const page of ['family', 'small']) { const html = noticesPage(c, page); for (const [id, k] of Object.entries(KINDS)) if (k.page === page) for (const w of page === 'small' ? [1, 2, 4] : [1]) assert.ok(html.includes(`data-code="${(page === 'small' ? c.noticePrices.small : c.noticePrices[id]) * w}"`)); }
  assert.deepEqual([years('2026-01-12', '2027-01-12'), years('2026-01-12', '2027-01-11')], [1, 0]);
});
test('the paper\'s own job poster is on the classifieds page only, and goes away with its line', () => {
  const c = loadConfig(), h = { image: 'x', title: 'T', words: 'W', subject: 'S' }, html = noticesPage({ ...c, housePoster: h }, 'small');
  assert.match(html, /\/house\/x-big\.jpg/); assert.ok(html.includes(`mailto:${c.email}`)); assert.doesNotMatch(noticesPage({ ...c, housePoster: h }, 'family'), /nt-house/); assert.doesNotMatch(noticesPage({ ...c, housePoster: undefined }, 'small'), /nt-house/);
});
