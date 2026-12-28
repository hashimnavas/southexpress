import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memoryDb } from '../scripts/lib/memory-db.mjs';
import { istDay, weekStart } from '../play/day.mjs';
import { autoNew, autoReplay, autoStep, ballOf, cricketReplay } from '../static/arcade/rules.js';
import { checkName } from '../play/names.mjs';
import { play } from '../play/server.mjs';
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
// Cricket: `n` sixes, then bowled. The road: always the nearest open lane, until `rows` rows are done.
const sixes = (seed, n) => { const m = Array(n).fill(0); let i = n; while (ballOf(seed, i).wide) { m.push(null); i++; } return [...m, null]; };
function drive(seed, rows) {
  const s = autoNew(seed), m = [];
  while (!s.over) {
    const w = s.road(s.row); let d = 0;
    if (s.row < rows && s.x === s.to) d = Math.sign([0, 1, 2].filter((l) => !w.lanes[l]).sort((a, b) => Math.abs(a - s.to) - Math.abs(b - s.to))[0] - s.to);
    if (d) m.push(s.t * 2 + (d > 0)); autoStep(s, d);
  }
  return { moves: m, score: s.score, t: s.t };
}

test('days and weeks follow India', () => {
  assert.equal(istDay(Date.parse('2026-12-28T18:29:00Z')), '2026-12-28');
  assert.equal(istDay(Date.parse('2026-12-28T18:31:00Z')), '2026-12-29');
  assert.equal(weekStart('2026-12-28'), '2026-12-28'); assert.equal(weekStart('2027-01-03'), '2026-12-28');
});
test('the road always has a way through, and a replay gives the same score', () => {
  for (let seed = 1; seed < 25; seed++) {
    const g = drive(seed, 90), r = autoReplay(seed, g.moves);
    assert.ok(g.score >= 900, `seed ${seed}`); assert.deepEqual(r, { score: g.score, steps: g.t });
  }
  for (const bad of [null, [1.5], [-1], [8, 8], ['a'], [9e9]]) assert.equal(autoReplay(3, bad), null);
});
test('a cricket game ends with its first wicket', () => {
  assert.equal(cricketReplay(5, sixes(5, 7)).score, 42);
  for (const bad of [[], [0, 0], [null, null, 0], [500], ['0'], 'x']) assert.equal(cricketReplay(5, bad), null);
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
test('the games are played again on the server, and the best one counts', async () => {
  const DB = memoryDb(), clock = { now: T }, b = browser(DB, clock); await b.login('1000002', 'two');
  const { seed } = await b.say('cricket', {}), moves = sixes(seed, 7);
  assert.equal((await b.go('cricket', { seed, moves })).status, 400); // too soon
  clock.now += 6e4;
  assert.equal((await b.go('cricket', { seed: seed + 1, moves })).status, 409);
  assert.equal((await b.go('cricket', { seed, moves: [0, 0] })).status, 400);
  const one = await b.say('cricket', { seed, moves });
  assert.deepEqual([one.score, one.points, one.more], [42, 21, true]);
  assert.equal((await b.go('cricket', { seed, moves })).status, 409); // a game counts once
  clock.now += 6e4;
  const two = await b.say('cricket', { seed: one.seed, moves: sixes(one.seed, 1) });
  assert.deepEqual([two.score, two.best, two.points, two.more], [6, 42, 21, false]);
  const road = await b.say('auto', {}), g = drive(road.seed, 90); clock.now += 3e5;
  assert.equal((await b.say('auto', { seed: road.seed, moves: g.moves })).points, Math.min(50, Math.floor(g.score / 20)));
  const me = await b.say('me'); assert.equal(me.points.all, me.games.cricket + me.games.auto); assert.equal(me.games.cricket, 21);
});
test('points roll over days and weeks', async () => {
  const DB = memoryDb(), clock = { now: T }, b = browser(DB, clock); await b.login('1000003', 'three');
  const game = async () => { const { seed } = await b.say('cricket', {}); clock.now += 6e4; await b.say('cricket', { seed, moves: sixes(seed, 4) }); };
  await game(); clock.now += 864e5; await game();
  assert.deepEqual((await b.say('me')).points, { day: 12, week: 24, all: 24 });
  clock.now += 6 * 864e5; assert.deepEqual((await b.say('me')).points, { day: 0, week: 0, all: 24 });
  await game(); assert.deepEqual((await b.say('me')).points, { day: 12, week: 12, all: 36 });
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
