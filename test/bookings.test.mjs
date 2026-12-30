import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkBooking, linkOf } from '../play/bookings.mjs';
import { qr } from '../scripts/lib/qr.mjs';
import { adsPage, sponsorsOn } from '../scripts/lib/ads.mjs';
import { memoryDb } from '../scripts/lib/memory-db.mjs';
import { loadConfig } from '../scripts/lib/store.mjs';
import { LIMITS, play } from '../play/server.mjs';
const SITE = 'https://southexpressnews.com', prices = { tea: 1000, cricket: 500, gold: 500 };
const ad = { spot: 'tea', weeks: 2, from: '2027-01-05', name: 'Achu Bakery', url: 'achu.example/shop', phone: '98470 00000', utr: '1234 5678 9012' };
const at = (day) => Date.parse(`${day}T10:00:00Z`);
function site(facts = {}, p = prices) {
  const DB = memoryDb();
  const go = async (day, path, body, { ip = '1.1.1.1', cookie = '', origin = SITE } = {}) => { const r = await play(new Request(`${SITE}/api/play/${path}`, { method: body ? 'POST' : 'GET', headers: { cookie, 'cf-connecting-ip': ip, ...(body ? { origin, 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), { DB }, { facts, prices: p, now: at(day) }); return { status: r.status, ...await r.json() }; };
  // An editor who has signed in: the session is written straight into the database.
  const editor = async () => {
    await go('2027-01-01', 'ads');
    const t = 'ab'.repeat(24), id = Buffer.from(await crypto.subtle.digest('SHA-256', Buffer.from(t))).toString('hex');
    await DB.prepare("INSERT INTO players (id, sub, nick, joined) VALUES ('ed', 's', 'Ed', '2027-01-01')").run();
    await DB.prepare('INSERT INTO sessions (id, player, until) VALUES (?, ?, ?)').bind(id, 'ed', at('2028-01-01')).run(); await DB.prepare("INSERT INTO editors (player) VALUES ('ed')").run();
    return (day, body) => go(day, 'desk', body, { cookie: `__Host-play=${t}` });
  };
  return { DB, go, editor };
}
test('a booking is checked, and its price comes from the server', () => {
  const b = checkBooking({ ...ad, amount: 1 }, prices, '2027-01-01');
  assert.deepEqual(b, { spot: 'tea', name: 'Achu Bakery', url: 'https://achu.example/shop', phone: '9847000000', utr: '123456789012', from: '2027-01-05', to: '2027-01-18', amount: 2000 });
  for (const [bad, error] of [[{ spot: 'toString' }, 'spot'], [{ weeks: 3 }, 'weeks'], [{ weeks: '1' }, 'weeks'], [{ name: 'x' }, 'name'], [{ name: 'x'.repeat(25) }, 'name'], [{ name: 5 }, 'name'], [{ url: 'javascript:alert(1)' }, 'url'], [{ url: 'shop' }, 'url'], [{ phone: '123' }, 'phone'], [{ utr: '12345' }, 'utr'], [{ from: '2027-01-01' }, 'from'], [{ from: '2027-02-31' }, 'from'], [{ from: '2027-13-01' }, 'from'], [{ from: '2027-06-01' }, 'from']]) assert.equal(checkBooking({ ...ad, ...bad }, prices, '2027-01-01').error, error, JSON.stringify(bad));
  assert.equal(checkBooking(ad, { tea: 0 }, '2027-01-01').error, 'spot'); assert.equal(checkBooking(ad, null, '2027-01-01').error, 'spot');
  assert.equal(linkOf('98470 00000'), 'https://wa.me/919847000000'); assert.equal(linkOf('+971 50 000 0000'), 'https://wa.me/971500000000'); assert.equal(linkOf('https://a@b.example'), null);
});
test('nothing shows before the editor allows it, and private details stay private', async () => {
  const s = site(), desk = await s.editor();
  assert.equal((await s.go('2027-01-01', 'book', ad)).amount, 2000);
  let open = await s.go('2027-01-01', 'ads'); assert.deepEqual([open.list, open.waiting], [[], 1]);
  assert.equal((await s.go('2027-01-01', 'desk')).status, 404); assert.equal((await s.go('2027-01-01', 'desk', { ad: 'x', act: 'show' })).status, 404);
  const [b] = (await desk('2027-01-01')).ads; assert.equal(b.utr, '123456789012');
  assert.ok((await desk('2027-01-01', { ad: b.id, act: 'show' })).ok);
  open = await s.go('2027-01-02', 'ads'); assert.deepEqual([open.list.length, open.waiting], [1, 0]);
  assert.doesNotMatch(JSON.stringify(open), /9847|123456789012|2000/);
  const on = (day) => sponsorsOn({}, day, () => {}, open.list).tea?.name;
  assert.deepEqual(['2027-01-04', '2027-01-05', '2027-01-18', '2027-01-19'].map(on), [undefined, 'Achu Bakery', 'Achu Bakery', undefined]);
  await desk('2027-01-02', { ad: b.id, act: 'refuse' }); assert.deepEqual((await s.go('2027-01-02', 'ads')).list, []);
});
test('the same days, or the same payment, cannot be booked twice', async () => {
  const s = site({ sponsors: { gold: { name: 'x', url: 'https://x.example', from: '2027-01-01', to: '2027-01-31' }, cricket: null } });
  assert.equal((await s.go('2027-01-01', 'book', ad, { origin: 'https://evil.example' })).status, 403);
  assert.ok((await s.go('2027-01-01', 'book', ad)).ok);
  assert.equal((await s.go('2027-01-01', 'book', { ...ad, from: '2027-01-18', utr: '222222222222' })).error, 'taken');
  assert.equal((await s.go('2027-01-01', 'book', { ...ad, from: '2027-01-19' })).error, 'used');
  assert.equal((await s.go('2027-01-01', 'book', { ...ad, spot: 'gold', utr: '222222222222' })).error, 'taken');
  assert.ok((await s.go('2027-01-01', 'book', { ...ad, spot: 'cricket', utr: '222222222222' })).ok);
  // Two at the same moment: only one is saved.
  const two = await Promise.all(['3', '4'].map((n) => s.go('2027-01-01', 'book', { ...ad, from: '2027-02-01', utr: n.repeat(12) }, { ip: `2.2.2.${n}` })));
  assert.deepEqual(two.map((r) => !!r.ok).sort(), [false, true]);
});
test('an unchecked booking lets go of its days, and a late yes keeps the paid days', async () => {
  const s = site(), desk = await s.editor();
  await s.go('2027-01-01', 'book', ad);
  assert.ok((await s.go('2027-01-04', 'book', { ...ad, from: '2027-01-08', weeks: 1, utr: '222222222222' })).ok);
  const [old, young] = (await desk('2027-01-06')).ads;
  assert.deepEqual([(await desk('2027-01-06', { ad: old.id, act: 'show' })).from, (await desk('2027-01-06', { ad: young.id, act: 'show' })).error], ['2027-01-07', 'taken']);
  assert.equal((await s.go('2027-01-06', 'ads')).list[0].to, '2027-01-20');
});
test('one address cannot fill the list, and no price means no booking', async () => {
  const s = site(); let n = 0;
  for (let i = 0; i < LIMITS.bookingsEach + 2; i++) if ((await s.go('2027-01-01', 'book', { ...ad, spot: ['tea', 'cricket', 'gold'][i % 3], weeks: 1, from: `2027-01-${10 + 7 * Math.floor(i / 3)}`, utr: String(i).repeat(12) })).ok) n++;
  assert.equal(n, LIMITS.bookingsEach);
  assert.equal((await site({}, null).go('2027-01-01', 'book', ad)).error, 'spot');
});
test('the form shows the real prices, and only when they are set', () => {
  const c = loadConfig(), page = adsPage(c);
  for (const n of Object.values(c.adPrices)) assert.ok(page.includes(`₹${n.toLocaleString('en-IN')}`));
  assert.ok(page.includes(c.adsPay)); assert.ok(!adsPage({ ...c, adPrices: { tea: 0 } }).includes('class="book"'));
});
test('there is a QR code for every sum', () => {
  const c = loadConfig(), page = adsPage(c), codes = new Set([...page.matchAll(/data-code="(\d+)"/g)].map((x) => Number(x[1])));
  for (const p of Object.values(c.adPrices)) for (const w of [1, 2, 4]) assert.ok(codes.has(p * w));
  assert.ok(!page.includes(c.adsUpi)); // the owner's name is in the UPI ID, so it isn't printed
  assert.ok(!adsPage({ ...c, adsUpi: '' }).includes('data-code')); assert.equal(qr('upi://pay').length, 41); assert.throws(() => qr('x'.repeat(107)));
});
