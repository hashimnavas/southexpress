import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adsPage, lineAd, sponsorsOn, teaAd } from '../scripts/lib/ads.mjs';
import { memoryDb } from '../scripts/lib/memory-db.mjs';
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
  for (const html of [teaAd(ok), lineAd(ok)]) { assert.match(html, /പരസ്യം/); assert.match(html, /rel="sponsored noopener"/); assert.ok(html.includes('A &amp; B &lt;Shop&gt;')); }
  assert.equal(teaAd(undefined), ''); assert.match(lineAd(undefined), /href="\/advertise\/"/);
});
test('WhatsApp appears only when a number is given', () => {
  assert.ok(!adsPage({ email: 'a@b.c', adsWhatsapp: '' }).includes('wa.me')); assert.ok(adsPage({ email: 'a@b.c', adsWhatsapp: '+971 50 000 0000' }).includes('wa.me/971500000000?'));
});

const SITE = 'https://southexpressnews.com', later = [];
const visit = async (DB, day, ip = '1.1.1.1', agent = 'Mozilla/5.0') => { const r = await (await play(new Request(`${SITE}/api/play/visitors`, { method: 'POST', headers: { origin: SITE, 'content-type': 'application/json', 'user-agent': agent, 'cf-connecting-ip': ip }, body: '{}' }), { DB }, { now: Date.parse(`${day}T10:00:00Z`), later: (p) => later.push(p) })).json(); await Promise.all(later.splice(0)); return r.ok; };
const numbers = async (DB, day) => (await play(new Request(`${SITE}/api/play/visitors`), { DB }, { now: Date.parse(`${day}T10:00:00Z`) })).json();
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
test('visitor numbers appear after seven full days, without today', async () => {
  const DB = memoryDb();
  assert.deepEqual(await numbers(DB, '2026-12-30'), { since: null });
  for (let d = 0; d < 8; d++) for (let i = 0; i <= d; i++) await visit(DB, new Date(Date.parse('2026-12-30') + d * 864e5).toISOString().slice(0, 10), `9.9.9.${i}`);
  assert.deepEqual(await numbers(DB, '2027-01-05'), { since: '2026-12-30' });
  assert.deepEqual(await numbers(DB, '2027-01-06'), { week: 4, month: 28 });
});
