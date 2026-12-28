import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memoryDb } from '../scripts/lib/memory-db.mjs';
import { addDays, istDay, solutions, solved, sudokuOf, weekStart, wordsOf } from '../play/day.mjs';
import { WORDS } from '../play/words.mjs';
import { checkName } from '../play/names.mjs';
import { play, sudokuPoints } from '../play/server.mjs';
const SITE = 'https://southexpressnews.com', ID = 'test.apps.googleusercontent.com', T = Date.parse('2026-12-28T10:00:00Z');
const quiz = { day: '2026-12-28', questions: [0, 1, 2, 3, 0].map((answer) => ({ q: 'q', options: ['a', 'b', 'c', 'd'], answer })) };
const b64 = (x) => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');
const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jwk = { ...await crypto.subtle.exportKey('jwk', pair.publicKey), kid: 'k1' };
const get = async () => Response.json({ keys: [jwk] });
async function token(claims, head = { alg: 'RS256', kid: 'k1' }) {
  const text = `${b64(head)}.${b64(claims)}`;
  return `${text}.${Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, Buffer.from(text))).toString('base64url')}`;
}
// A browser with its own cookies.
function browser(DB, clock = { now: T }) {
  const jar = new Map();
  const go = async (path, body, headers = {}) => {
    const r = await play(new Request(`${SITE}/api/play/${path}`, { method: body ? 'POST' : 'GET', headers: { cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; '), ...(body ? { origin: SITE, 'content-type': 'application/json' } : {}), ...headers }, ...(body ? { body: JSON.stringify(body) } : {}) }), { DB }, { quiz, clientId: ID, now: clock.now, get });
    for (const c of r.headers.getSetCookie()) { assert.match(c, /^__Host-\w+=\w*; Path=\/; HttpOnly; Secure; SameSite=Lax/); const [k, v] = c.split(';')[0].split('='); if (v) jar.set(k, v); else jar.delete(k); }
    return r;
  };
  const say = async (...a) => (await go(...a)).json();
  const nonce = async () => new URL((await go('login')).headers.get('location')).searchParams.get('nonce');
  const claims = async (sub, more = {}) => ({ iss: 'https://accounts.google.com', aud: ID, sub, nonce: await nonce(), iat: clock.now / 1000, exp: clock.now / 1000 + 3600, ...more });
  const login = async (sub, nick) => { const r = await say('login', { token: await token(await claims(sub)) }); if (nick) assert.equal((await say('nick', { nick })).nick, nick); return r; };
  return { go, say, claims, login, jar };
}
const quizAll = async (b, right) => { let r; for (let i = 0; i < 5; i++) r = await b.say('quiz', { day: quiz.day, i, choice: i < right ? quiz.questions[i].answer : (quiz.questions[i].answer + 1) % 4 }); return r; };
const orderOf = (w) => { const used = new Set(); return w.parts.map((p) => { const k = w.tiles.findIndex((t, j) => t === p && !used.has(j)); used.add(k); return k; }); };

test('days and weeks follow India', () => {
  assert.equal(istDay(Date.parse('2026-12-28T18:29:00Z')), '2026-12-28');
  assert.equal(istDay(Date.parse('2026-12-28T18:31:00Z')), '2026-12-29');
  assert.equal(weekStart('2026-12-28'), '2026-12-28'); assert.equal(weekStart('2027-01-03'), '2026-12-28');
});
test('every day has a fair sudoku and five mixed words', () => {
  assert.equal(new Set(WORDS.map((w) => w.parts.join(''))).size, WORDS.length);
  assert.ok(WORDS.every((w) => w.parts.length > 2 && w.clue && !w.clue.includes(w.parts.join(''))));
  for (let i = 0; i < 60; i++) {
    const day = addDays('2026-12-28', i), { grid, answer } = sudokuOf(day), five = wordsOf(day);
    assert.equal(solutions(grid), 1); assert.ok(solved(day, answer));
    assert.equal(new Set(five.map((w) => w.clue)).size, 5);
    for (const w of five) { assert.notEqual(w.tiles.join(''), w.parts.join('')); assert.deepEqual([...w.tiles].sort(), [...w.parts].sort()); }
  }
  const wrong = [...sudokuOf('2026-12-28').answer]; [wrong[0], wrong[1]] = [wrong[1], wrong[0]];
  assert.ok(!solved('2026-12-28', wrong));
});
test('nicknames are short, readable and decent', () => {
  for (const n of ['രമ', 'Kochi Boy', 'സച്ചിൻ 10', 'Dubai_7']) assert.equal(checkName(n).nick, n);
  for (const n of ['', 'a', 'x'.repeat(17), '<b>hi', '0501234567', 'South Express', 'f u c k', 'мир', 5, '12']) assert.ok(checkName(n).error, String(n));
});
test('a guest plays, signs in and keeps the score', async () => {
  const DB = memoryDb(), b = browser(DB);
  const r = await quizAll(b, 4);
  assert.deepEqual([r.points, r.member], [40, false]);
  assert.deepEqual((await b.say('board')).day, []);
  await b.login('1000001', 'രമ');
  const me = await b.say('me');
  assert.deepEqual([me.member, me.nick, me.points, me.place], [true, 'രമ', { day: 40, week: 40, all: 40 }, { day: 1, week: 1, all: 1 }]);
  assert.deepEqual(await b.say('board'), { day: [{ nick: 'രമ', points: 40 }], week: [{ nick: 'രമ', points: 40 }], all: [{ nick: 'രമ', points: 40 }] });
});
test('a question counts once, and a second device cannot play again', async () => {
  const DB = memoryDb(), a = browser(DB); await a.login('1000001', 'one');
  await quizAll(a, 3);
  const again = await a.go('quiz', { day: quiz.day, i: 0, choice: 0 });
  assert.equal(again.status, 409); assert.equal((await again.json()).given.length, 5);
  const b = browser(DB); await quizAll(b, 5); await b.login('1000001');
  assert.equal((await b.say('me')).points.day, 30);
  assert.equal((await DB.prepare('SELECT COUNT(*) AS n FROM players').first()).n, 1);
});
test('words and sudoku are scored on the server', async () => {
  const DB = memoryDb(), clock = { now: T }, b = browser(DB, clock); await b.login('1000002', 'two');
  const day = '2026-12-28', five = wordsOf(day), w = await b.say('words');
  assert.ok(!('word' in w.words[0]));
  const good = orderOf(five[0]), bad = five[0].tiles.map((_, i) => i);
  assert.equal((await b.say('words', { day, i: 0, order: bad })).points, 0);
  assert.equal((await b.say('words', { day, i: 0, order: good })).points, 8);
  assert.equal((await b.go('words', { day, i: 0, order: good })).status, 409);
  assert.equal((await b.say('words', { day, i: 1, skip: true })).words[1].word, five[1].parts.join(''));
  assert.equal((await b.go('words', { day, i: 2, order: [0, 0, 1] })).status, 400);
  const s = await b.say('sudoku', {}); assert.ok(s.grid && !s.done);
  assert.equal((await b.say('sudoku', { day, cells: Array(36).fill(1) })).ok, false);
  clock.now += 9e4;
  const end = await b.say('sudoku', { day, cells: sudokuOf(day).answer });
  assert.deepEqual([end.done, end.points], [true, 45]);
  assert.equal((await b.say('me')).points.all, 53);
  assert.equal(sudokuPoints(36e5, 9), 20);
});
test('points roll over days and weeks', async () => {
  const DB = memoryDb(), clock = { now: T }, b = browser(DB, clock); await b.login('1000003', 'three');
  const word = async () => { const day = istDay(clock.now); await b.say('words', { day, i: 0, order: orderOf(wordsOf(day)[0]) }); };
  await word(); clock.now += 864e5; await word();
  assert.deepEqual((await b.say('me')).points, { day: 10, week: 20, all: 20 });
  clock.now += 6 * 864e5; assert.deepEqual((await b.say('me')).points, { day: 0, week: 0, all: 20 });
  await word(); assert.deepEqual((await b.say('me')).points, { day: 10, week: 10, all: 30 });
});
test('only a genuine Google note signs in', async () => {
  const b = browser(memoryDb()), late = T / 1000 - 10;
  for (const more of [{ aud: 'other' }, { iss: 'https://evil.example' }, { exp: late }, { nonce: 'x' }]) assert.equal((await b.go('login', { token: await token(await b.claims('1000004', more)) })).status, 401);
  assert.equal((await b.go('login', { token: await token(await b.claims('1000004'), { alg: 'none', kid: 'k1' }) })).status, 401);
  const t = await token(await b.claims('1000004')); assert.equal((await b.go('login', { token: `${t.slice(0, -8)}AAAAAAAA` })).status, 401);
  assert.equal((await b.go('login', { token: t })).status, 200);
  assert.equal((await b.go('login', { token: t })).status, 401); // the nonce is used up
});
test('other sites cannot write, and taken names are refused', async () => {
  const DB = memoryDb(), a = browser(DB), b = browser(DB);
  assert.equal((await a.go('quiz', { day: quiz.day, i: 0, choice: 0 }, { origin: 'https://evil.example' })).status, 403);
  await a.login('1000005', 'Kochi Boy'); await b.login('1000006');
  assert.equal((await b.say('nick', { nick: 'kochi-boy' })).error, 'taken');
  assert.equal((await browser(DB).go('nick', { nick: 'someone' })).status, 401);
});
test('deleting an account leaves nothing', async () => {
  const DB = memoryDb(), b = browser(DB); await b.login('1000007', 'gone'); await quizAll(b, 5); await b.say('delete', {});
  for (const t of ['players', 'plays', 'sessions']) assert.equal((await DB.prepare(`SELECT COUNT(*) AS n FROM ${t}`).first()).n, 0);
  assert.equal((await b.say('me')).member, false);
});
test('the quiz works without a database, and an old quiz is only for fun', async () => {
  assert.deepEqual(await browser(undefined).say('quiz', { day: quiz.day, i: 1, choice: 0 }), { right: 1, fun: true });
  assert.deepEqual(await browser(memoryDb(), { now: T + 864e5 }).say('quiz', { day: quiz.day, i: 0, choice: 0 }), { right: 0, fun: true });
  assert.equal((await browser(undefined).go('me')).status, 503);
});
