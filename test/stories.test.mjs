import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkStory } from '../play/stories.mjs';
import { play } from '../play/server.mjs';
import { memoryDb } from '../scripts/lib/memory-db.mjs';
import { asPosts, merge, own } from '../scripts/lib/own.mjs';
const SITE = 'https://southexpressnews.com', T0 = Date.parse('2027-01-01T10:00:00Z');
const story = { act: 'publish', title: 'നെയ്യാറിൽ പുതിയ പാലം തുറന്നു', body: `${'നാട്ടുകാരുടെ ഏറെ നാളത്തെ ആവശ്യമായിരുന്നു പാലം. '.repeat(3)}\n\nരണ്ടാം ഖണ്ഡിക.`, section: 'districts', district: 'thiruvananthapuram' };
const photo = { data: '/9j/4AAQSkZJRg==', w: 1280, h: 720 };
async function site() {
  const DB = memoryDb(), t = 'ab'.repeat(24);
  const raw = (path, body, { cookie = '', now = T0, origin = SITE } = {}) => play(new Request(`${SITE}/api/play/${path}`, { method: body ? 'POST' : 'GET', headers: { cookie, ...(body ? { origin, 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), { DB }, { sections: ['kerala', 'districts'], districts: ['thiruvananthapuram'], now });
  const go = async (...a) => { const r = await raw(...a); return { code: r.status, ...await r.json() }; };
  await go('stories');
  const id = Buffer.from(await crypto.subtle.digest('SHA-256', Buffer.from(t))).toString('hex');
  await DB.prepare("INSERT INTO players (id, sub, nick, joined) VALUES ('ed', 's', 'Ed', '2027-01-01')").run();
  await DB.prepare('INSERT INTO sessions (id, player, until) VALUES (?, ?, ?)').bind(id, 'ed', T0 * 2).run();
  const cookie = `__Host-play=${t}`;
  return { DB, raw, go, cookie, ed: (body, now = T0) => go('write', body, { cookie, now }), promote: () => DB.prepare("INSERT INTO editors (player) VALUES ('ed')").run() };
}
test('only an editor can write, from our own page', async () => {
  const s = await site();
  assert.equal((await s.go('write', story)).code, 404); assert.equal((await s.ed(story)).code, 404); assert.equal((await s.ed()).code, 404);
  await s.promote();
  assert.ok((await s.ed(story)).ok); assert.equal((await s.go('write', story, { cookie: s.cookie, origin: 'https://evil.example' })).code, 403);
});
test('a draft stays private; publishing, changing and removing reach the site', async () => {
  const s = await site(); await s.promote();
  const { id } = await s.ed({ ...story, act: 'draft', photo });
  assert.deepEqual((await s.go('stories')).list, []); assert.equal((await s.go(`photo?id=${id}`)).code, 404);
  assert.equal((await s.raw(`photo?id=${id}`, null, { cookie: s.cookie })).status, 200);
  await s.ed({ ...story, id }, T0 + 1000);
  let open = await s.go('stories');
  assert.deepEqual([open.list.length, open.list[0].at, open.list[0].photo.w, open.gone], [1, T0 + 1000, 1280, []]);
  const p = await s.raw(`photo?id=${id}`); assert.equal(p.headers.get('content-type'), 'image/jpeg'); assert.equal((await p.arrayBuffer()).byteLength, 10);
  assert.equal((await s.ed({ ...story, id, act: 'draft' })).error, 'live');
  await s.ed({ ...story, id, title: 'പുതിയ തലക്കെട്ട് ഇതാണ്', photo: null }, T0 + 5000);
  open = await s.go('stories'); assert.deepEqual([open.list[0].at, open.changed, open.list[0].photo], [T0 + 1000, T0 + 5000, null]);
  await s.ed({ id, act: 'remove' }, T0 + 9000);
  open = await s.go('stories'); assert.deepEqual([open.list, open.gone, open.changed], [[], [id], T0 + 9000]);
  const d = await s.ed({ ...story, act: 'draft' }); await s.ed({ id: d.id, act: 'remove' }); assert.equal((await s.ed()).list.length, 1);
  assert.equal((await s.ed({ ...story, id: 'x' })).code, 404);
});
test('a story is checked', () => {
  const at = (b, publish = true) => checkStory({ ...story, ...b }, ['kerala', 'districts'], ['thiruvananthapuram'], publish).error;
  assert.equal(at({}), undefined); assert.equal(checkStory(story, ['districts'], ['thiruvananthapuram'], true).body.split('\n').length, 2);
  for (const [b, e] of [[{ title: 'x' }, 'title'], [{ title: 5 }, 'title'], [{ body: 'x' }, 'body'], [{ section: 'x' }, 'section'], [{ district: '' }, 'district'], [{ photo: { ...photo, data: 'PHN2Zz4=' } }, 'photo'], [{ photo: { ...photo, w: 1.5 } }, 'photo'], [{ by: 'x'.repeat(41) }, 'by']]) assert.equal(at(b), e, JSON.stringify(b));
  assert.equal(at({ title: '', body: 'x' }, false), undefined);
});
test('an empty answer keeps the stories, and a lost photo does not stop one', async () => {
  const one = { id: '20270101-0a1b2c3d', title: 'T', body: 'A\nB', section: 'kerala', top: 0, at: T0, edited: T0 + 5, photo: { v: 7, w: 10, h: 5, by: 'Asha' } }, dir = mkdtempSync(join(tmpdir(), 'own-'));
  const old = { changed: 5, list: [one], gone: [] };
  assert.equal(merge(old, { changed: 0, list: [], gone: [] }).list.length, 1);
  assert.deepEqual(merge(old, { changed: 9, list: [], gone: [one.id] }), { changed: 9, list: [], gone: [one.id] });
  assert.throws(() => merge(old, { error: 'rest' }));
  assert.equal(merge(old, { list: [{ ...one, id: '../../x' }], gone: [] }).list.length, 1);
  await own(async () => old, async () => { throw new Error('x'); }, null, dir); assert.equal(asPosts(old, dir)[0].image, undefined);
  await own(async () => old, async () => Buffer.from('x'), null, dir);
  const [p] = asPosts(old, dir); assert.deepEqual([p.image, p.body, p.photoBy, p.own], [`/photos/own-${one.id}-7.jpg`, ['A', 'B'], 'Asha', true]);
  await own(async () => ({ list: [], gone: [one.id] }), null, old, dir); assert.deepEqual(readdirSync(dir), []);
});
