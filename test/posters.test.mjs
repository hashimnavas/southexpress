import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { banner, bannersOn } from '../scripts/lib/banners.mjs';
import { posters } from '../scripts/lib/posters.mjs';
import { memoryDb } from '../scripts/lib/memory-db.mjs';
import { play } from '../play/server.mjs';
import { clashes, monthFrom, takenTill } from '../static/free.js';
const SITE = 'https://southexpressnews.com', T0 = Date.parse('2027-01-10T10:00:00Z'), DAY = 864e5;
// The smallest thing that has a JPEG's size in it.
const jpeg = (w, h) => Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0, 11, 8, h >> 8, h & 255, w >> 8, w & 255, 1, 1, 0x11, 0, 0xff, 0xda, 0, 8, 1, 1, 0, 0, 63, 0, 1, 0xff, 0xd9]).toString('base64');
const ad = { act: 'save', spot: 'top', name: 'Shop', url: 'shop.example', from: '2027-01-10', to: '2027-01-31', photo: jpeg(1200, 240) };
async function site(banners = {}) {
  const DB = memoryDb(), t = 'ab'.repeat(24), cookie = `__Host-play=${t}`;
  const raw = (path, body, { as = '', now = T0 } = {}) => play(new Request(`${SITE}/api/play/${path}`, { method: body ? 'POST' : 'GET', headers: { cookie: as, ...(body ? { origin: SITE, 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), { DB }, { facts: { banners }, now });
  const go = async (...a) => { const r = await raw(...a); return { code: r.status, ...await r.json() }; };
  await go('posters');
  await DB.prepare("INSERT INTO players (id, sub, nick, joined) VALUES ('ed', 's', 'Ed', '2027-01-01')").run();
  await DB.prepare('INSERT INTO sessions (id, player, until) VALUES (?, ?, ?)').bind(Buffer.from(await crypto.subtle.digest('SHA-256', Buffer.from(t))).toString('hex'), 'ed', T0 * 2).run();
  return { raw, go, cookie, ed: (body, now = T0) => go('sell', body, { as: cookie, now }), promote: () => DB.prepare("INSERT INTO editors (player) VALUES ('ed')").run() };
}
test('taken days, also of ads that follow each other, and a month', () => {
  const list = [{ from: '2027-02-01', to: '2027-02-10' }, { from: '2027-01-05', to: '2027-01-31' }];
  assert.equal(takenTill(list, '2027-01-10'), '2027-02-10'); assert.equal(takenTill(list, '2027-02-11'), null); assert.equal(takenTill(list, '2027-01-04'), null);
  assert.equal(clashes(list, '2027-01-31', '2027-02-01').length, 2); assert.equal(clashes(list, '2027-02-11', '2027-03-01').length, 0);
  assert.deepEqual(['2027-01-15', '2027-01-01', '2027-01-31', '2027-12-10'].map(monthFrom), ['2027-02-14', '2027-01-31', '2027-02-28', '2028-01-09']);
});
test('only an editor can open or fill the page', async () => {
  const s = await site();
  for (const as of ['', s.cookie]) for (const body of [undefined, ad]) assert.equal((await s.go('sell', body, { as })).code, 404);
  await s.promote(); assert.ok((await s.ed(ad)).ok); assert.equal((await s.ed()).list.length, 1);
});
test('a taken place says till when, and faulty ads are refused', async () => {
  const s = await site({ foot: { name: 'Old', from: '2027-01-01', to: '2027-01-20' } }); await s.promote();
  const { id } = await s.ed(ad); await s.ed({ ...ad, from: '2027-02-01', to: '2027-02-10' });
  assert.deepEqual(await s.ed({ ...ad, from: '2027-01-31', to: '2027-02-28' }), { code: 409, error: 'taken', from: '2027-01-10', till: '2027-02-10' });
  assert.equal((await s.ed({ ...ad, spot: 'foot', photo: jpeg(1200, 200) })).till, '2027-01-20');
  assert.ok((await s.ed({ ...ad, spot: 'front', photo: jpeg(1200, 400) })).ok);
  const free = { ...ad, from: '2027-03-01', to: '2027-03-31' };
  for (const [bad, error] of [[{ spot: 'toString' }, 'spot'], [{ name: ' ' }, 'name'], [{ url: 'javascript:alert(1)' }, 'url'], [{ from: '2027-01-09' }, 'from'], [{ from: '2027-02-30' }, 'from'], [{ to: '2027-02-28' }, 'to'], [{ to: '2030-01-01' }, 'to'], [{ photo: undefined }, 'photo'], [{ photo: jpeg(1200, 400) }, 'photo'], [{ photo: 'PHN2Zz4=' }, 'photo']]) assert.equal((await s.ed({ ...free, ...bad })).error, error, JSON.stringify(bad));
  // Story and side take portrait posters, in their own shape.
  for (const spot of ['story', 'side']) for (const [w, h, ok] of [[1200, 1697, true], [1200, 240, true], [600, 1800, true], [500, 1800, false], [1200, 1900, false]]) { const r = await s.ed({ ...free, spot, photo: jpeg(w, h) }); assert.equal(!!r.ok, ok, `${spot} ${w}x${h}`); if (r.ok) await s.ed({ act: 'remove', id: r.id }); }
  // A running ad can be made longer or shorter, keeps its picture, and doesn't stand in its own way.
  assert.ok((await s.ed({ ...ad, id, to: '2027-01-25', photo: undefined }, T0 + 5 * DAY)).ok);
  assert.equal((await s.ed({ ...ad, id, to: '2027-02-05', photo: undefined })).error, 'taken');
  assert.ok((await s.ed({ act: 'remove', id })).ok); assert.equal((await s.ed({ act: 'remove', id })).code, 404);
});
test('an ad shows on its days only, and one to come stays private', async () => {
  const s = await site(); await s.promote();
  const { id } = await s.ed({ ...ad, from: '2027-01-12', to: '2027-01-13' });
  const at = (d) => ({ now: Date.parse(`${d}T12:00:00+05:30`) });
  assert.deepEqual((await s.go('posters')).list, []); assert.equal((await s.raw(`poster?id=${id}`)).status, 404); assert.equal((await s.raw(`poster?id=${id}`, null, { as: s.cookie })).status, 200);
  const dir = mkdtempSync(join(tmpdir(), 'posters-')), fetchAt = (d) => posters(() => s.go('posters', null, at(d)), async (x) => Buffer.from(await (await s.raw(`poster?id=${x}`, null, at(d))).arrayBuffer()), dir);
  const day = await fetchAt('2027-01-12'), on = (d) => bannersOn({ top: null }, d, dir, () => {}, day).top;
  assert.equal(day.stamp, (await s.go('posters', null, at('2027-01-13'))).stamp); assert.equal(on('2027-01-13').url, 'https://shop.example/'); assert.equal(on('2027-01-14'), undefined); assert.equal(readdirSync(dir).length, 1);
  await assert.rejects(posters(async () => ({ error: 'rest' }), null, dir)); assert.equal(readdirSync(dir).length, 1);
  assert.deepEqual(await fetchAt('2027-01-14'), { stamp: '', list: [] }); assert.equal(readdirSync(dir).length, 0);
  const story = await s.ed({ ...ad, spot: 'story', photo: jpeg(1200, 1697) });
  const tall = await fetchAt('2027-01-10'); assert.match(banner(bannersOn({}, '2027-01-10', dir, () => {}, tall), 'story'), /width="1200" height="1697"/); await s.ed({ act: 'remove', id: story.id });
  const failed = await posters(() => s.go('posters', null, at('2027-01-12')), async () => { throw new Error('HTTP 503'); }, dir); assert.equal(failed.stamp, '');
});
