import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkChai } from '../play/chai.mjs';
import { LIMITS, play } from '../play/server.mjs';
import { chaiOn, chaiPage } from '../scripts/lib/chai.mjs';
import { memoryDb } from '../scripts/lib/memory-db.mjs';
import { loadConfig } from '../scripts/lib/store.mjs';
const SITE = 'https://southexpressnews.com', T = '2027-01-10', at = (day) => Date.parse(`${day}T10:00:00Z`);
const tea = { cups: 2, name: 'അനു, കൊല്ലം', utr: '1234 5678 9012' };
async function site() {
  const DB = memoryDb();
  const go = async (path, body, { day = T, ed, ip = '1.1.1.1' } = {}) => { const r = await play(new Request(`${SITE}/api/play/${path}`, { method: body ? 'POST' : 'GET', headers: { 'cf-connecting-ip': ip, cookie: ed ? `__Host-play=${'ab'.repeat(24)}` : '', ...(body ? { origin: SITE, 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), { DB }, { chaiPrice: 20, prices: { tea: 1000, cricket: 500, gold: 500 }, now: at(day) }); return { code: r.status, ...await r.json() }; };
  await go('chai');
  await DB.prepare("INSERT INTO players (id, sub, joined) VALUES ('ed', 's', '2027-01-01')").run(); await DB.prepare("INSERT INTO editors (player) VALUES ('ed')").run();
  await DB.prepare('INSERT INTO sessions (id, player, until) VALUES (?, ?, ?)').bind(Buffer.from(await crypto.subtle.digest('SHA-256', Buffer.from('ab'.repeat(24)))).toString('hex'), 'ed', at('2029-01-01')).run();
  return { DB, go };
}
test('a name is checked, and the sum comes from the server', () => {
  assert.deepEqual(checkChai({ ...tea, amount: 1 }, 20), { cups: 2, name: 'അനു, കൊല്ലം', utr: '123456789012', amount: 40 });
  for (const [b, e] of [[{ cups: 3 }, 'cups'], [{ cups: '1' }, 'cups'], [{ name: 'അ' }, 'name'], [{ name: 'അ'.repeat(25) }, 'long'], [{ name: '<b>x</b>' }, 'letters'], [{ name: 'shop.com' }, 'letters'], [{ name: 'Anu 98470 00000' }, 'letters'], [{ name: '....' }, 'letters'], [{ name: 'fuck' }, 'no'], [{ utr: '123' }, 'utr']]) assert.equal(checkChai({ ...tea, ...b }, 20).error, e, JSON.stringify(b));
  assert.deepEqual(checkChai({ cups: 1, name: ' ', utr: '' }, 20), { cups: 1, name: '', utr: '', amount: 20 });
  assert.equal(checkChai(tea, 0).error, 'cups'); assert.equal(checkChai({ ...tea, utr: '' }, 20).utr, '');
});
test('a name shows only after the yes, without the payment number, and leaves when removed or after a year', async () => {
  const s = await site(); assert.ok((await s.go('chai', tea)).ok);
  assert.deepEqual([(await s.go('chai')).list, (await s.go('ads')).waiting], [[], 1]);
  const [x] = (await s.go('desk', null, { ed: 1 })).chais; assert.deepEqual([x.amount, x.utr], [40, '123456789012']);
  assert.equal((await s.go('desk', { chai: x.id, act: 'show' })).code, 404); assert.equal((await s.go('desk', { chai: x.id, act: 'solved' }, { ed: 1 })).code, 400);
  assert.ok((await s.go('desk', { chai: x.id, act: 'show' }, { ed: 1 })).ok);
  assert.deepEqual((await s.go('chai')).list, [{ name: tea.name, cups: 2 }]); assert.equal((await s.go('chai', null, { day: '2028-02-01' })).list.length, 0);
  assert.ok((await s.go('desk', { chai: x.id, act: 'refuse' }, { ed: 1 })).ok); assert.equal((await s.go('chai')).list.length, 0);
  assert.equal((await s.DB.prepare('SELECT name FROM chais').first()).name, '');
});
test('one payment works once, and one address cannot fill the list', async () => {
  const s = await site(); assert.ok((await s.go('chai', tea)).ok); assert.equal((await s.go('chai', tea)).error, 'used');
  const ad = { spot: 'tea', weeks: 1, from: '2027-01-15', name: 'Achu', url: 'achu.example', phone: '9847000000', utr: tea.utr };
  assert.equal((await s.go('book', ad)).error, 'used'); assert.ok((await s.go('book', { ...ad, utr: '555555555555' })).ok); assert.equal((await s.go('chai', { ...tea, utr: '555555555555' })).error, 'used');
  let n = 1; for (let i = 0; i < LIMITS.chaisEach + 1; i++) if ((await s.go('chai', { ...tea, utr: `90000000000${i}` })).ok) n++;
  assert.equal(n, LIMITS.chaisEach); for (const o of [{ ip: '2.2.2.2' }, { ip: '2.2.2.2' }, { ed: 1 }]) assert.ok((await s.go('chai', { ...tea, utr: '' }, o)).ok);
  assert.deepEqual((await s.go('desk', null, { ed: 1 })).chais.map((x) => x.utr.slice(0, 4)).filter((x) => /[a-z]/.test(x)).sort(), ['hand', 'none', 'none']);
});
test('the page has a QR code for every sum and disappears without a price', () => {
  const c = loadConfig(), html = chaiPage(c); assert.ok(chaiOn(c)); assert.ok(!chaiOn({ ...c, chaiPrice: 0 }));
  for (const n of [1, 2, 5]) assert.ok(html.includes(`data-code="${c.chaiPrice * n}"`));
});
