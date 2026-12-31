import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { memoryDb } from '../scripts/lib/memory-db.mjs';
import { play } from '../play/server.mjs';
import { addDays } from '../play/day.mjs';
import { namesOf, placeOf } from '../play/places.mjs';
import { CLOSE, EACH, FROM, RIGHT, WORDS, pointsOf, scoreOf, wordsOf } from '../static/dialect-words.js';
import { LAND } from '../static/kerala.js';
import { THINGS, spotOf, thingOf } from '../static/hunt-things.js';
const places = JSON.parse(readFileSync('content/places.json')), config = JSON.parse(readFileSync('config.json'));
const DAY = '2027-01-05', at = (hour, day = DAY) => Date.parse(`${day}T${hour}:00+05:30`), SITE = 'https://southexpressnews.com';
function reader(DB) {
  let jar = '';
  return async (now, path, body) => {
    const r = await play(new Request(`${SITE}/api/play/${path}`, { method: body ? 'POST' : 'GET', headers: { cookie: jar, ...(body ? { origin: SITE, 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), { DB }, { clientId: 'x', facts: { places }, districts: ['kollam'], now });
    for (const c of r.headers.getSetCookie()) jar = c.split(';')[0];
    return r.json();
  };
}
test('dialect words: each has a source, true districts, and none returns before all were shown', () => {
  const ids = config.districts.map((d) => d.id).sort(); assert.deepEqual(Object.keys(LAND).sort(), ids);
  for (const [id, l] of Object.entries(LAND)) for (const n of l.near) assert.ok(LAND[n].near.includes(id), `${id} ${n}`);
  for (const w of WORDS) { assert.ok(FROM[w.from]?.[1].startsWith('http'), w.word); assert.ok(w.at.length && w.at.every((d) => LAND[d]), w.word); assert.ok(w.means && w.say); }
  assert.equal(new Set(WORDS.map((w) => w.word)).size, WORDS.length);
  const seen = new Set(), days = Math.floor(WORDS.length / EACH);
  for (let i = 0; i < days; i++) for (const w of wordsOf(addDays(DAY, i))) { assert.ok(!seen.has(w.word)); seen.add(w.word); }
  assert.equal(seen.size, days * EACH);
});
test('dialect points: right, next door, far away, nonsense', () => {
  const w = WORDS.find((x) => x.word === 'ഗഡി');
  assert.equal(pointsOf(w, 'thrissur'), RIGHT); assert.equal(pointsOf(w, 'ernakulam'), CLOSE); assert.equal(pointsOf(w, 'kasaragod'), 0);
  assert.equal(scoreOf(DAY, wordsOf(DAY).map((x) => x.at[0])), EACH * RIGHT);
  for (const bad of [null, [], ['kollam'], ['kollam', 'kollam', 'toString'], ['kollam', 'kollam', 1]]) assert.equal(scoreOf(DAY, bad), null);
});
test('places: files, free licences, six names, and no repeat before the end of the list', () => {
  for (const p of places) {
    for (const x of ['-a', '-b', '']) assert.ok(existsSync(`static/places/${p.file}${x}.jpg`), p.id);
    assert.match(p.license, /^(CC0|CC BY(-SA)? \d|Public domain)/i); assert.ok(p.credit && p.page.startsWith('https://commons.wikimedia.org/') && LAND[p.district] && p.kind, p.id);
    assert.ok(!p.file.includes(p.id)); assert.ok(p.license === 'Public domain' || p.licenseUrl, p.id);
  }
  const seen = new Set();
  for (let i = 0; i < places.length; i++) { const d = addDays(DAY, i), p = placeOf(d, places), n = namesOf(d, places); seen.add(p.id); assert.equal(new Set(n.map((x) => x.id)).size, 6); assert.ok(n.includes(p)); }
  assert.equal(seen.size, places.length);
});
test('name the place: the answer stays secret until 8 in the evening, then the points arrive once', async () => {
  const DB = memoryDb(), a = reader(DB), b = reader(DB), c = reader(DB), right = placeOf(DAY, places), get = async (r, t) => (await r(t, 'guess')).asks.find((x) => x.kind === 'place');
  const x = await get(a, at('09:00')); assert.equal(x.open, true); assert.equal(x.points, 30); assert.equal(x.answer, undefined);
  const { last, picks, names, ...rest } = x; for (const s of [right.title, right.page, `"${right.id}"`]) assert.ok(!JSON.stringify(rest).includes(s), s);
  const wrong = picks.find((p) => p !== right.id);
  assert.equal((await a(at('09:00'), 'guess', { q: x.q, pick: right.id })).pick, right.id);
  assert.equal((await b(at('15:00'), 'guess', { q: x.q, pick: right.id })).pick, right.id);
  assert.equal((await c(at('10:00'), 'guess', { q: x.q, pick: wrong })).pick, wrong);
  assert.equal((await c(at('10:00'), 'guess', { q: x.q, pick: 'taj' })).error, 'answer');
  assert.equal((await get(a, at('15:00'))).points, 15);
  assert.equal((await c(at('20:01'), 'guess', { q: x.q, pick: right.id })).error, 'closed');
  const y = await get(a, at('20:01')); assert.equal(y.answer.id, right.id); assert.deepEqual(y.done, { n: 3, good: 2 });
  await get(a, at('20:05'));
  assert.equal((await a(at('20:06'), 'me')).points.all, 30); assert.equal((await b(at('20:06'), 'me')).points.all, 15); assert.equal((await c(at('20:06'), 'me')).points.all, 0);
  assert.equal((await get(a, at('08:00', '2027-01-06'))).last.id, right.id);
  assert.deepEqual((await a(at('20:06'), 'guess')).past, []);
});
test('dialect and hidden object: once a day, first answer counts, only today', async () => {
  const r = reader(memoryDb()), t = at('09:00'), good = wordsOf(DAY).map((x) => x.at[0]);
  assert.equal((await r(t, 'dialect', { day: DAY, picks: good })).points, 30);
  assert.equal((await r(t, 'dialect', { day: DAY, picks: ['kollam', 'kollam', 'kollam'] })).points, 30);
  assert.equal((await r(t, 'hidden', { day: DAY, hint: true })).points, 10); assert.equal((await r(t, 'hidden', { day: DAY })).points, 10);
  assert.equal((await r(t, 'hidden', { day: '2027-01-04' })).error, 'day'); assert.equal((await r(t, 'dialect', { day: DAY, picks: ['x'] })).error, 'answer');
  assert.equal((await r(t, 'me')).points.all, 40);
});
test('the hidden object changes every day and keeps its place when another box is missing', () => {
  assert.notEqual(thingOf(DAY), thingOf(addDays(DAY, 1))); assert.ok(THINGS.every((x) => x.length === 3));
  const ids = ['a', 'b', 'c', 'd', 'e'], s = spotOf(DAY, ids); assert.equal(spotOf(DAY, ids.filter((x) => x === s || x !== ids.find((y) => y !== s))), s);
});
