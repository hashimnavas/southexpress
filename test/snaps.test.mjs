import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkSnap, cleanJpeg } from '../play/snaps.mjs';
import { LIMITS, play } from '../play/server.mjs';
import { memoryDb } from '../scripts/lib/memory-db.mjs';
const SITE = 'https://southexpressnews.com', T0 = Date.parse('2027-01-01T10:00:00Z'), DAY = 864e5;
const part = (mark, bytes) => Buffer.concat([Buffer.from([0xff, mark, (bytes.length + 2) >> 8, (bytes.length + 2) & 255]), Buffer.from(bytes)]);
const jpeg = (w = 1280, h = 720) => Buffer.concat([Buffer.from([0xff, 0xd8]), part(0xe0, 'JFIF\0'), part(0xe1, 'Exif\0\0GPS 8.5N 76.9E'), part(0xfe, 'my phone'), part(0xc0, [8, h >> 8, h & 255, w >> 8, w & 255, 1, 1, 17, 0]), part(0xda, [1, 1, 0, 0, 63, 0]), Buffer.from([1, 2, 3, 0xff, 0xd9])]).toString('base64');
const snap = { photo: jpeg(), by: 'ആശ', place: 'വർക്കല', text: 'വൈകുന്നേരത്തെ കടൽ', mine: true, agreed: true };
async function site() {
  const DB = memoryDb();
  const raw = (path, body, who, now = T0) => play(new Request(`${SITE}/api/play/${path}`, { method: body ? 'POST' : 'GET', headers: { cookie: who ? `__Host-play=${who.repeat(48)}` : '', ...(body ? { origin: SITE, 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), { DB }, { now });
  const go = async (...a) => { const r = await raw(...a); return { code: r.status, ...await r.json() }; };
  await go('photoday');
  for (const c of ['a', 'b', 'e']) {
    await DB.prepare("INSERT INTO players (id, sub, joined) VALUES (?1, ?1, '2027-01-01')").bind(c).run();
    await DB.prepare('INSERT INTO sessions (id, player, until) VALUES (?, ?, ?)').bind(Buffer.from(await crypto.subtle.digest('SHA-256', Buffer.from(c.repeat(48)))).toString('hex'), c, T0 * 2).run();
  }
  await DB.prepare("INSERT INTO editors (player) VALUES ('e')").run();
  return { DB, raw, go };
}
test('hidden details leave the file, and only a real JPEG passes', () => {
  const c = cleanJpeg(jpeg()), b = Buffer.from(c.data, 'base64');
  assert.deepEqual([c.w, c.h], [1280, 720]); assert.doesNotMatch(b.toString('latin1'), /GPS|phone|Exif/); assert.match(b.toString('latin1'), /JFIF/); assert.deepEqual([...b.subarray(-2)], [0xff, 0xd9]);
  for (const x of [undefined, 5, 'PHN2Zz4=', '/9j/AAAA', jpeg(20, 20), jpeg(5000, 900), jpeg().slice(0, 60)]) assert.equal(cleanJpeg(x), null);
});
test('a photo is checked', () => {
  assert.equal(checkSnap(snap).error, undefined); assert.equal(checkSnap({ ...snap, text: undefined }).error, undefined);
  for (const [b, e] of [[{ mine: false }, 'agree'], [{ agreed: 1 }, 'agree'], [{ by: 'x' }, 'by'], [{ by: null }, 'by'], [{ place: '' }, 'place'], [{ text: 'അ'.repeat(121) }, 'long'], [{ text: 'call 98097 03888' }, 'letters'], [{ by: '<b>Asha' }, 'letters'], [{ by: 'fuck' }, 'no'], [{ photo: 'x' }, 'photo']]) assert.equal(checkSnap({ ...snap, ...b }).error, e, JSON.stringify(b).slice(0, 60));
});
test('nothing shows before an editor allows it, then one a day', async () => {
  const s = await site();
  assert.equal((await s.go('snap', snap)).code, 401);
  assert.ok((await s.go('snap', snap, 'a')).ok); assert.ok((await s.go('snap', { ...snap, by: 'Binu' }, 'b', T0 + 1)).ok);
  const [one, two] = (await s.go('desk', null, 'e')).photos; assert.equal((await s.go('me', null, 'e')).waiting, 2);
  assert.equal((await s.go('photoday')).photo, null);
  const see = async (id, who, now) => (await s.raw(`pic?id=${id}`, null, who, now)).status;
  assert.deepEqual([await see(one.id), await see(one.id, 'b'), await see(one.id, 'a'), await see(one.id, 'e')], [404, 404, 200, 200]);
  assert.equal((await s.go('desk', { photo: one.id, act: 'show' }, 'a')).code, 404);
  for (const p of [one, two]) assert.ok((await s.go('desk', { photo: p.id, act: 'show' }, 'e')).ok);
  assert.equal((await s.go('photoday')).photo.by, 'ആശ'); assert.deepEqual([await see(one.id), await see(two.id)], [200, 404]);
  assert.equal((await s.raw(`pic?id=${two.id}`, null, 'b')).headers.get('cache-control'), 'no-store');
  const next = (await s.go('photoday', null, '', T0 + DAY)).photo; assert.deepEqual([next.by, next.day, next.player], ['Binu', '2027-01-02', undefined]);
  assert.equal((await s.go('photoday', null, '', T0 + 7 * DAY)).photo.by, 'Binu'); assert.equal((await s.go('photoday', null, '', T0 + 8 * DAY)).photo, null);
});
test('a photo can be refused, taken back, and goes with the account', async () => {
  const s = await site(), left = async () => (await s.DB.prepare("SELECT COUNT(*) AS n FROM reader_photos WHERE data <> ''").first()).n;
  for (let i = 0; i < LIMITS.photosEach; i++) assert.ok((await s.go('snap', snap, 'a', T0 + i)).ok);
  assert.equal((await s.go('snap', snap, 'a')).error, 'tries');
  const [x, y] = (await s.go('desk', null, 'e')).photos;
  await s.go('desk', { photo: x.id, act: 'refuse' }, 'e'); assert.equal(await left(), 2); assert.equal((await s.raw(`pic?id=${x.id}`, null, 'a')).status, 404);
  assert.equal((await s.go('unsnap', { id: y.id }, 'b')).code, 404); await s.go('desk', { photo: y.id, act: 'show' }, 'e');
  assert.ok((await s.go('unsnap', { id: y.id }, 'a')).ok); assert.equal((await s.go('photoday')).photo, null); assert.equal(await left(), 1);
  assert.equal((await s.go('snap', null, 'a')).list.length, 2); await s.go('delete', {}, 'a'); assert.equal(await left(), 0);
});
