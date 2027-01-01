import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { ITEMS, SAY } from '../static/grade1/items.js';
import { LAST, LEVELS, exam, writing, finish, fresh, merge, paper, starsOf, testOf } from '../static/grade1/rules.js';
import { gate, WRONG } from '../play/grade1.mjs';
import { play } from '../play/server.mjs';
import { memoryDb } from '../scripts/lib/memory-db.mjs';
const SITE = 'https://southexpressnews.com', T0 = Date.now(), at = (f) => new URL(`../static/grade1/${f}`, import.meta.url);
test('every word has its sound and picture, and every level its sticker', () => {
  for (const x of Object.values(ITEMS)) { assert.ok(existsSync(at(`s/${x.id}.mp3`)), x.id); if (x.pic) assert.ok(existsSync(at(`p/${x.pic}.svg`)), x.pic); if (x.first) assert.equal(x.t.replace(/^أ/, 'ا').indexOf(ITEMS[x.first].t), 0, x.id); }
  for (const k of Object.keys(SAY)) assert.ok(existsSync(at(`s/say-${k}.mp3`)), k);
  for (const l of LEVELS) { assert.ok(existsSync(at(`p/s${l.n}.svg`))); for (const i of l.items) assert.ok(ITEMS[i], i); }
  assert.equal(LEVELS.length, LAST);
});
test('a question has one right answer and no look-alikes; older things come back in tests', () => {
  for (const l of LEVELS) for (let k = 0; k < 20; k++) {
    const t = testOf(l.n), qs = paper(l.n, t); assert.equal(qs.length, t.ask);
    for (const q of qs) { assert.ok(q.options.length >= (ITEMS[q.id].set === 'this' ? 2 : 3)); for (const i of q.say) assert.ok(existsSync(at(`s/${i}.mp3`)), i); assert.equal(q.options.filter((o) => o === q.id).length, 1); const looks = q.options.map((o) => (ITEMS[o].kind === 'letter' ? ITEMS[o].t : ITEMS[o].pic)); assert.equal(new Set(looks).size, looks.length); assert.equal(new Set(q.options.map((o) => ITEMS[o].l + ITEMS[o].kind)).size, 1); }
    if (t.old) assert.equal(qs.filter((q) => !l.items.includes(q.id)).length, Math.min(t.old, new Set(LEVELS.slice(0, l.n - 1).flatMap((x) => x.items).filter((i) => !l.items.includes(i))).size));
  }
});
test('every level has something to write, and tests on letters end with writing', () => {
  for (const l of LEVELS) { assert.ok(writing(l.n).length >= 2, l.title); const qs = exam(l.n), letters = l.items.some((i) => ITEMS[i].kind === 'letter'); assert.equal(qs.length, testOf(l.n).ask); assert.equal(qs.filter((q) => q.write).length, letters ? 2 : 0); }
});
test('8 of 10 opens the next level; less keeps him where he is', () => {
  let p = fresh(); p = finish(p, 1, 7); assert.equal(p.level, 1); assert.equal(p.fails[1], 1);
  p = finish(p, 1, 8); assert.equal(p.level, 2); assert.equal(p.stars[1], 1);
  p = finish(p, 1, 10); assert.equal(p.level, 2); assert.equal(p.stars[1], 3); // playing an old level again opens nothing
  p = finish(p, 2, 0); assert.equal(p.level, 2); assert.equal(starsOf(10, 11), 0); assert.equal(starsOf(10, 12), 1);
});
test('two tablets never lose progress, and "Go to level" wins', () => {
  const a = { ...fresh(4), stars: { 1: 3, 2: 1, 3: 1 }, days: { '2027-01-02': 9 } }, b = { ...fresh(3), stars: { 1: 1, 2: 2 }, days: { '2027-01-02': 4 } };
  const m = merge(a, b); assert.equal(m.level, 4); assert.deepEqual(m.stars, { 1: 3, 2: 2, 3: 1 }); assert.equal(m.days['2027-01-02'], 9);
  assert.equal(merge(a, fresh(1, 1)).level, 1); assert.equal(merge({ level: 1e9, weak: { nothing: 3 }, stars: 'x' }, {}).level, LAST + 1);
});
function site() {
  const DB = memoryDb();
  const go = async (body, { cookie = '', ip = '1.1.1.1', now = T0 } = {}) => { const r = await play(new Request(`${SITE}/api/play/grade1`, { method: body ? 'POST' : 'GET', headers: { cookie, 'cf-connecting-ip': ip, ...(body ? { origin: SITE, 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), { DB }, { now }); return { code: r.status, cookie: r.headers.get('set-cookie')?.split(';')[0], ...await r.json() }; };
  const editor = async () => { const t = 'ab'.repeat(24), id = Buffer.from(await crypto.subtle.digest('SHA-256', Buffer.from(t))).toString('hex'); await go(); await DB.prepare("INSERT INTO players (id, sub, nick, joined) VALUES ('ed', 's', 'Ed', '2027-01-01')").run(); await DB.prepare('INSERT INTO sessions (id, player, until) VALUES (?, ?, ?)').bind(id, 'ed', T0 * 2).run(); await DB.prepare("INSERT INTO editors (player) VALUES ('ed')").run(); return `__Host-play=${t}`; };
  return { DB, go, editor };
}
test('only the editor makes the code; it opens a tablet, and a new one closes them all', async () => {
  const s = site(), ed = await s.editor();
  assert.equal((await s.go({ do: 'open', code: '204817' })).error, 'unset'); assert.equal((await s.go({ do: 'code', code: '204817' })).code, 404); assert.equal((await s.go({ do: 'code', code: '111111' }, { cookie: ed })).error, 'easy');
  assert.ok((await s.go({ do: 'code', code: '204817' }, { cookie: ed })).open);
  assert.equal((await s.go({ do: 'open', code: '204818' })).code, 403); assert.equal((await s.go({ do: 'save', progress: fresh(9) })).code, 403);
  const { cookie } = await s.go({ do: 'open', code: '204817' }); assert.match(cookie, /^__Host-grade1=[0-9a-f]{48}$/);
  assert.equal((await s.go({ do: 'save', progress: fresh(9) }, { cookie })).progress.level, 9); assert.equal((await s.go(null, { cookie })).progress.level, 9); assert.equal((await s.go()).progress, undefined);
  assert.equal((await s.go({ do: 'check', code: '204816' }, { cookie })).code, 403); assert.equal((await s.go({ do: 'check', code: '204817' }, { cookie })).code, 200); assert.equal((await s.go({ do: 'check', code: '204817' })).code, 403);
  await s.go({ do: 'code', code: '930271' }, { cookie: ed }); assert.equal((await s.go(null, { cookie })).open, false);
});
test('the code cannot be guessed by trying', async () => {
  const s = site(), ed = await s.editor(); await s.go({ do: 'code', code: '204817' }, { cookie: ed });
  for (let i = 0; i < WRONG.each; i++) assert.equal((await s.go({ do: 'open', code: '000001' })).code, 403);
  assert.equal((await s.go({ do: 'open', code: '204817' })).error, 'wait'); assert.ok((await s.go({ do: 'open', code: '204817' }, { ip: '2.2.2.2' })).open);
  let n = 0; for (let i = 0; i < 99; i++) if ((await s.go({ do: 'open', code: '000001' }, { ip: `3.3.3.${i}` })).code === 403) n++;
  assert.equal(n, WRONG.all - WRONG.each); assert.ok((await s.go({ do: 'open', code: '204817' }, { now: T0 + 864e5 })).open);
});
test('a closed tablet gets only the lock', async () => {
  const s = site(), ed = await s.editor(), { cookie } = await s.go({ do: 'code', code: '204817' }, { cookie: ed }), file = async (u) => new Response(u.pathname), ask = (path, c = '') => gate(new Request(SITE + path, { headers: { cookie: c } }), s.DB, file);
  assert.equal(await (await ask('/grade1/')).text(), '/grade1/lock/'); for (const p of ['app.js', 'items.js', 's/amma.mp3', 'p/cat.svg', 'sw.js', 'index.html']) assert.equal((await ask(`/grade1/${p}`)).status, 404, p);
  assert.equal((await ask('/grade1/lock.js')).status, 200); const r = await ask('/grade1/', cookie); assert.equal(await r.text(), '/grade1/'); assert.equal(r.headers.get('x-open'), '1'); assert.match(r.headers.get('x-robots-tag'), /noindex/); assert.equal((await ask('/grade1/s/amma.mp3', cookie)).status, 200);
});
