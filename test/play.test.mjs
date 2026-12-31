import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memoryDb } from '../scripts/lib/memory-db.mjs';
import { addDays, istDay, weekStart } from '../play/day.mjs';
import { TABLES, copy } from '../play/backup.mjs';
import { autoNew, autoReplay, autoStep, ballOf, cricketReplay, gapAt, gearOf, gone } from '../static/arcade/rules.js';
import { goldDay } from '../play/predict.mjs';
import { checkReport } from '../play/report.mjs';
import { market as readMarket } from '../scripts/lib/market.mjs';
import { winner } from '../scripts/lib/cricket.mjs';
import { checkName } from '../play/names.mjs';
import { card } from '../play/card.mjs';
import { LIMITS, SCHEMA, play } from '../play/server.mjs';
const SITE = 'https://southexpressnews.com', ID = 'test.apps.googleusercontent.com', T = Date.parse('2026-12-28T10:00:00Z');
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
    const r = await play(new Request(`${SITE}/api/play/${path}`, { method: body ? 'POST' : 'GET', headers: { cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; '), ...(body ? { origin: SITE, 'content-type': 'application/json' } : {}), ...headers }, ...(body ? { body: JSON.stringify(body) } : {}) }), { DB }, { clientId: ID, facts: clock.facts, districts: ['kollam'], now: clock.now, get });
    for (const c of r.headers.getSetCookie()) { assert.match(c, /^__Host-\w+=\w*; Path=\/; HttpOnly; Secure; SameSite=Lax/); const [k, v] = c.split(';')[0].split('='); if (v) jar.set(k, v); else jar.delete(k); }
    return r;
  };
  const say = async (...a) => (await go(...a)).json();
  const nonce = async () => new URL((await go('login')).headers.get('location')).searchParams.get('nonce');
  const claims = async (sub, more = {}) => ({ iss: 'https://accounts.google.com', aud: ID, sub, nonce: await nonce(), iat: clock.now / 1000, exp: clock.now / 1000 + 3600, ...more });
  const login = async (sub, nick) => { const r = await say('login', { token: await token(await claims(sub)) }); if (nick) assert.equal((await say('nick', { nick })).nick, nick); return r; };
  return { go, say, claims, login, jar, clock };
}
// Cricket: `n` sixes, then bowled. The road: always the nearest open lane, until `rows` rows are done.
const sixes = (seed, n) => { const m = Array(n).fill(0); let i = n; while (ballOf(seed, i).safe) { m.push(null); i++; } return [...m, null]; };
// Three points for every six.
const bat = async (b, n) => { const { seed } = await b.say('cricket', {}); b.clock.now += 9e4; return b.say('cricket', { seed, moves: sixes(seed, n) }); };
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
    const g = drive(seed, 100), r = autoReplay(seed, g.moves);
    assert.ok(g.score >= 900, `seed ${seed}`); assert.deepEqual(r, { score: g.score, steps: g.t });
  }
  for (const bad of [null, [1.5], [-1], [8, 8], ['a'], [9e9]]) assert.equal(autoReplay(3, bad), null);
});
test('a cricket game ends with its first wicket', () => {
  assert.equal(cricketReplay(5, sixes(5, 7)).score, 42);
  for (const bad of [[], [0, 0], [null, null, 0], [500], ['0'], 'x']) assert.equal(cricketReplay(5, bad), null);
});
test('five overs: every ball is different, each bowler bowls once, and thirty sixes end the innings', () => {
  for (let seed = 1; seed < 40; seed++) {
    const all = Array.from({ length: 30 }, (_, i) => ballOf(seed, i));
    assert.equal(new Set(all.map((b) => b.name)).size, 30); assert.deepEqual([...new Set(all.map((b) => b.by.id))].sort(), ['fast', 'left', 'leg', 'medium', 'off']);
  }
  assert.equal(cricketReplay(5, Array(30).fill(0)).score, 180); assert.equal(cricketReplay(5, Array(31).fill(0)), null); assert.equal(cricketReplay(5, Array(29).fill(0)), null);
});
test('the road gets harder after a minute, gear by gear', () => {
  assert.deepEqual([0, 1200, 2400, 3599, 3600, 4500, 99999].map(gearOf), [1, 2, 3, 3, 4, 5, 9]);
  for (let t = 0; t < 12000; t += 60) { assert.ok(gapAt(t + 60) <= gapAt(t)); assert.ok(gone(t + 60) > gone(t)); }
  assert.ok(gapAt(3600) >= 44 && gapAt(9600) <= 10);
});
test('nicknames are short, readable and decent', () => {
  for (const n of ['രമ', 'Kochi Boy', 'സച്ചിൻ 10', 'Dubai_7']) assert.equal(checkName(n).nick, n);
  for (const n of ['', 'a', 'x'.repeat(17), '<b>hi', '0501234567', 'South Express', 'f u c k', 'мир', 5, '12']) assert.ok(checkName(n).error, String(n));
});
test('a guest plays, signs in and keeps the score', async () => {
  const DB = memoryDb(), b = browser(DB);
  const r = await bat(b, 8);
  assert.deepEqual([r.points, r.member], [24, false]);
  assert.deepEqual((await b.say('board')).day, []);
  await b.login('1000001', 'രമ');
  const me = await b.say('me');
  assert.deepEqual([me.member, me.nick, me.points, me.place], [true, 'രമ', { day: 24, week: 24, all: 24 }, { day: 1, week: 1, all: 1 }]);
  assert.deepEqual(await b.say('board'), { day: [{ nick: 'രമ', points: 24 }], week: [{ nick: 'രമ', points: 24 }], all: [{ nick: 'രമ', points: 24 }] });
});
test('a guest who signs in to an old account does not add a second game', async () => {
  const DB = memoryDb(), a = browser(DB); await a.login('1000001', 'one'); await bat(a, 5);
  const b = browser(DB); await bat(b, 9); await b.login('1000001');
  assert.equal((await b.say('me')).points.day, 15);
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
  assert.equal((await b.say('auto', { seed: road.seed, moves: g.moves })).points, Math.min(50, Math.floor(g.score / 40)));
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
  assert.equal((await a.go('cricket', {}, { origin: 'https://evil.example' })).status, 403);
  await a.login('1000005', 'Kochi Boy'); await b.login('1000006');
  assert.equal((await b.say('nick', { nick: 'kochi-boy' })).error, 'taken');
  assert.equal((await browser(DB).go('nick', { nick: 'someone' })).status, 401);
});
test('deleting an account leaves nothing', async () => {
  const DB = memoryDb(), b = browser(DB, { now: T }); await b.login('1000007', 'gone'); await bat(b, 5);
  b.clock.facts = { cricket: { next: [match] }, market }; await b.say('guess', { q: Q, pick: 'IND' }); await b.say('report', report);
  await b.say('delete', {});
  for (const t of ['players', 'plays', 'sessions', 'guesses', 'reports', 'voices']) assert.equal((await DB.prepare(`SELECT COUNT(*) AS n FROM ${t}${t === 'players' ? ' WHERE sub IS NOT NULL' : t === 'sessions' ? " WHERE player IN (SELECT id FROM players WHERE sub IS NOT NULL)" : ''}`).first()).n, 0, t);
  assert.equal((await b.say('me')).member, false);
});
test('without a database the games are off', async () => { assert.equal((await browser(undefined).go('me')).status, 503); });

const day = '2026-12-28', match = { type: 'ODI', no: 1, women: false, teams: [{ code: 'IND' }, { code: 'ZIM' }], day: '2026-12-29', at: '2026-12-29T08:30:00.000Z', venue: 'Kolkata', source: 'https://en.wikipedia.org/wiki/Tour' };
const market = { gold: 3600, silver: 42, fx: { INR: 93 } }, Q = 'cricket:Tour:ODI:1';
test('cricket guesses close at the start and are settled once, for everybody', async () => {
  const DB = memoryDb(), clock = { now: T, facts: { cricket: { next: [match] }, market } }, a = browser(DB, clock), b = browser(DB, clock), guest = browser(DB, clock);
  await a.login('1000010', 'രമ'); await b.login('1000011', 'ബാബു');
  assert.equal((await a.say('guess', { q: Q, pick: 'ZIM' })).pick, 'ZIM'); assert.equal((await a.say('guess', { q: Q, pick: 'IND' })).pick, 'IND');
  await b.say('guess', { q: Q, pick: 'ZIM' }); assert.equal((await guest.say('guess', { q: Q, pick: 'IND' })).member, false);
  for (const pick of ['AUS', 'draw', 1, null]) assert.equal((await a.go('guess', { q: Q, pick })).status, 400);
  assert.deepEqual((await a.say('guess')).asks[0].votes, { IND: 2, ZIM: 1 });
  clock.now = Date.parse(match.at); assert.equal((await b.go('guess', { q: Q, pick: 'IND' })).status, 409);
  clock.now += 864e5; clock.facts = { cricket: { next: [], results: [{ ...match, winner: 'IND' }] }, market };
  const [r] = await Promise.all([a.say('guess'), b.say('guess')]); await a.say('guess');
  assert.deepEqual([r.past[0].answer, r.past[0].n, r.past[0].good], ['IND', 3, 2]);
  assert.deepEqual((await a.say('me')).points, { day: 25, week: 25, all: 25 }); assert.equal((await b.say('me')).points.all, 0);
  assert.deepEqual((await b.say('me')).guesses, [{ q: Q, pick: 'ZIM', points: 0 }]);
  clock.now += 864e5; await a.say('guess'); assert.equal((await a.say('me')).points.all, 25);
  await guest.login('1000012', 'new'); assert.equal((await guest.say('me')).points.all, 25); // the guest keeps the points
});
test('gold guesses: nearer is better, Sunday is skipped, a missing price gives nothing', async () => {
  assert.deepEqual(['2026-12-28', '2027-01-02', '2027-01-03'].map(goldDay), ['2026-12-29', '2027-01-04', '2027-01-04']);
  const DB = memoryDb(), clock = { now: T, facts: { market } }, all = [];
  const { asks: [g] } = await browser(DB, clock).say('guess'); assert.equal(g.q, 'gold:2026-12-29'); assert.ok(g.low < g.price && g.price < g.high);
  for (const [i, d] of [0, 200, 600, 900].entries()) { const x = browser(DB, clock); await x.login(`100002${i}`, `gold ${i}`); assert.ok((await x.say('guess', { q: g.q, pick: g.price + d })).pick); all.push(x); }
  for (const pick of [g.price + 5, g.high + 10, g.low - 10, String(g.price)]) assert.equal((await all[0].go('guess', { q: g.q, pick })).status, 400);
  clock.now += 864e5; assert.deepEqual((await all[0].say('guess')).past, []); // not known yet
  clock.facts = { market: { ...market, noon: [{ day: '2026-12-29', pavan: g.price + 40 }] } };
  const { past } = await all[0].say('guess'); assert.deepEqual([past[0].best, past[0].good], [{ nick: 'gold 0', pick: g.price }, 3]);
  assert.deepEqual(await Promise.all(all.map(async (x) => (await x.say('me')).points.day)), [50, 30, 15, 0]);
  await all[0].say('guess', { q: 'gold:2026-12-30', pick: g.price }); clock.now += 5 * 864e5; await all[0].say('guess');
  assert.equal((await all[0].say('me')).guesses.at(-1).points, 0);
});
test('the first price after noon in India is kept, and winners are read from the results', async () => {
  const get = (at) => async (u) => { if (u.includes('xaus')) return { price_as_of: at, spot_usd_oz: 3600, silver_usd_oz: 42, fx_rates: { INR: 93, AED: 3.67, SAR: 3.75, QAR: 3.64, KWD: 0.31, OMR: 0.38, BHD: 0.376 } }; throw new Error('none'); };
  const early = await readMarket(get('2026-12-29T06:29:00Z'), null, new Date('2026-12-29T06:30:00Z')); assert.deepEqual(early.noon, []);
  const noon = await readMarket(get('2026-12-29T06:31:00Z'), early, new Date('2026-12-29T06:32:00Z')); assert.equal(noon.noon[0].day, '2026-12-29');
  assert.deepEqual((await readMarket(get('2026-12-29T09:00:00Z'), noon, new Date('2026-12-29T09:01:00Z'))).noon, noon.noon);
  for (const [result, w] of [['India won by 6 wickets', 'IND'], ['India Women won by 20 runs', 'IND'], ['Zimbabwe won by 3 runs (DLS)', 'other'], ['Match tied (India won the Super Over)', 'IND'], ['Match tied', 'void'], ['Match drawn', 'draw'], ['No result', 'void'], ['Match abandoned without a ball being bowled', 'void'], ['to be updated', null]]) assert.equal(winner({ result }), w, result);
});
const report = { district: 'kollam', kind: 'road', place: 'ചവറ', text: 'പാലത്തിനടുത്ത് റോഡിൽ വലിയ കുഴിയുണ്ട്.' };
test('a local problem shows only after an editor allows it', async () => {
  const DB = memoryDb(), clock = { now: T }, a = browser(DB, clock), ed = browser(DB, clock), guest = browser(DB, clock);
  assert.equal((await guest.go('report', report)).status, 401);
  await a.login('1000030', 'writer'); await ed.login('1000031', 'editor');
  assert.ok((await a.say('report', report)).ok); assert.deepEqual((await guest.say('reports')).list, []);
  for (const x of [a, ed, guest]) { assert.equal((await x.go('desk')).status, 404); assert.equal((await x.go('desk', { id: 'x', act: 'show' })).status, 404); }
  await DB.prepare("INSERT INTO editors (player) SELECT id FROM players WHERE nick = 'editor'").run();
  assert.equal((await ed.say('me')).waiting, 1); assert.equal((await a.say('me')).waiting, undefined);
  const [c] = (await ed.say('desk')).list; assert.equal((await guest.go('too', { id: c.id })).status, 409); // still hidden
  assert.equal((await a.go('desk', { id: c.id, act: 'show' })).status, 404); assert.ok((await ed.say('desk', { id: c.id, act: 'show' })).ok);
  const [s] = (await guest.say('reports')).list; assert.equal(s.text, report.text); assert.ok(!JSON.stringify(s).includes('writer') && !('player' in s));
  assert.equal((await guest.say('too', { id: c.id })).votes, 1); assert.equal((await guest.say('too', { id: c.id })).votes, 1); assert.equal((await a.go('too', { id: c.id })).status, 409);
  await ed.say('desk', { id: c.id, act: 'solved' }); assert.equal((await guest.say('reports')).list[0].solved, 1);
  await ed.say('desk', { id: c.id, act: 'refuse' }); assert.deepEqual((await guest.say('reports')).list, []);
  assert.ok((await a.say('report', report)).ok); assert.ok((await a.say('report', report)).ok); assert.equal((await a.go('report', report)).status, 429);
});
test('reports are Malayalam, decent and without phone numbers', () => {
  const ok = (more) => checkReport({ ...report, ...more }, ['kollam']);
  assert.deepEqual(ok({}), report); assert.ok(!ok({ text: 'NH 66-ൽ 3 ദിവസമായി വെള്ളം കെട്ടിക്കിടക്കുന്നു' }).error);
  for (const more of [{ district: 'x' }, { kind: 'x' }, { place: '' }, { text: 'റോഡ്' }, { text: 'only english words here' }, { text: 'റോഡ് മോശം, വിളിക്കൂ 98470 12345' }, { text: 'ഇവിടെ നോക്കൂ www.x.com' }, { text: '<b>റോഡ് മോശമാണ് ഇവിടെ</b>' }, { text: 'ക'.repeat(201) }, { text: 'റോഡ് നന്നാക്കാത്ത മൈരൻ' }, { text: 5 }]) assert.ok(ok(more).error, JSON.stringify(more));
});
test('the shirt number counts the letters of the nickname', async () => {
  const { readFileSync } = await import('node:fs'), src = readFileSync(new URL('../static/arcade/cricket.js', import.meta.url), 'utf8');
  const shirt = new Function(`${src.match(/export (function shirt\([\s\S]*?\n})/)[1]} return shirt;`)(); // the file itself needs a browser
  assert.deepEqual([['Achu UAE', 7], ['Dubai_7', 5], ['രമ', 2], ['ബാബു', 2], ['സച്ചിൻ 10', 3], [null, 6]].map(([n]) => shirt(n).number), [7, 5, 2, 2, 3, 6]);
});
test('robots meet a daily limit, and signed-in readers can still play', async () => {
  const DB = memoryDb(), a = browser(DB), b = browser(DB), c = browser(DB);
  assert.ok((await a.say('cricket', {})).seed);
  await DB.prepare('UPDATE limits SET n = ? WHERE who = ?').bind(LIMITS.newGuests, 'new guests').run();
  const r = await b.go('cricket', {});
  assert.equal(r.status, 429); assert.equal((await r.json()).error, 'rest');
  assert.ok((await a.say('cricket', {})).seed);
  await DB.prepare('UPDATE limits SET n = ? WHERE who = ?').bind(LIMITS.guests, 'guests').run();
  assert.equal((await a.say('cricket', {})).error, 'rest');
  await c.login('1234567', 'Reader');
  assert.ok((await c.say('cricket', {})).seed);
  a.clock.now += 864e5;
  assert.ok((await a.say('cricket', {})).seed);
});
test('the weekly copy holds every row, once a week, for five weeks', async () => {
  const DB = memoryDb(), store = memoryDb(), a = browser(DB);
  await a.login('7654321', 'Reader'); await bat(a, 10);
  for (const [name, columns] of Object.entries(TABLES)) {
    const have = (await DB.prepare(`SELECT name FROM pragma_table_info('${name}')`).all()).results.map((x) => x.name).filter((x) => !['posters', 'notices'].includes(name) || x !== 'data'); // banner pictures are too big for the copy
    assert.deepEqual(columns, have, name);
  }
  for (let i = 0; i < 2100; i++) await DB.prepare('INSERT INTO voices (report, voter) VALUES (?, ?)').bind('r', `v${i}`).run();
  assert.equal(await copy(DB, store, '2026-12-28', T), true);
  assert.equal(await copy(DB, store, '2026-12-29', T + 864e5), false);
  const rows = (await store.prepare("SELECT name, rows FROM copies WHERE name = 'voices' ORDER BY part").all()).results.flatMap((x) => JSON.parse(x.rows));
  assert.equal(new Set(rows.map((x) => x[1])).size, 2100);
  const p = JSON.parse((await store.prepare("SELECT rows FROM copies WHERE name = 'players'").first()).rows);
  assert.equal(p[0][TABLES.players.indexOf('nick')], 'Reader');
  for (let w = 1; w < 7; w++) assert.equal(await copy(DB, store, addDays('2026-12-28', w * 7), T + w * 7 * 864e5), true);
  assert.equal((await store.prepare("SELECT COUNT(*) AS n FROM copies WHERE name = 'done'").first()).n, 5);
  assert.equal(await copy(DB, undefined, '2026-12-28', T), false);
});
test('a challenge: the same balls for a friend, and the best try is kept', async () => {
  const DB = memoryDb(), clock = { now: T }, a = browser(DB, clock), b = browser(DB, clock); await a.login('2000001', 'Achu');
  const { seed } = await a.say('cricket', {}); clock.now += 9e4;
  const end = await a.say('cricket', { seed, moves: sixes(seed, 3) });
  assert.equal((await b.go(`challenge?id=${end.dare}`)).status, 404); // not sent yet
  assert.equal((await b.go('challenge', { game: 'cricket', id: end.dare })).status, 400);
  assert.equal((await a.go('challenge', { game: 'cricket', id: '0123456789ab' })).status, 409);
  for (let i = 0; i < 2; i++) assert.equal((await a.say('challenge', { game: 'cricket', id: end.dare })).ok, true);
  const c = end.dare, see = await b.say(`challenge?id=${c}`);
  assert.deepEqual(see, { id: c, game: 'cricket', score: 18, nick: 'Achu', mine: false, tries: [] });
  assert.equal((await b.go('auto', { c })).status, 404);
  assert.equal((await b.go('cricket', { c: 'x' })).status, 404);
  assert.equal((await b.say('cricket', { c })).seed, seed);
  assert.equal((await b.go('cricket', { c, seed, moves: sixes(seed, 4) })).status, 400); // too soon
  for (const n of [4, 1]) { clock.now += 9e4; const r = await b.say('cricket', { c, seed, moves: sixes(seed, n) }); assert.deepEqual([r.beat, r.score, r.points, r.seed], [18, n * 6, 0, seed]); }
  assert.deepEqual((await a.say(`challenge?id=${c}`)).tries, [{ nick: null, score: 24 }]);
  const me = await b.say('me'); assert.equal(me.points.day, 0); assert.deepEqual(me.games, {});
  await b.login('2000002', 'Binu'); // a guest's try goes along
  assert.deepEqual((await a.say('me')).challenges, [{ id: c, game: 'cricket', score: 18, theirs: 24, nick: 'Binu' }]);
  const page = await (await card(DB, new URL(`${SITE}/c/${c}`))).text(); assert.match(page, /Achu: [^"]*18/); assert.ok(page.includes(`/play/?c=${c}`));
  assert.doesNotMatch(await (await card(DB, new URL(`${SITE}/c/%22%3E%3Cscript%3E`))).text(), /<script/);
  await a.say('delete', {}); assert.equal((await b.go(`challenge?id=${c}`)).status, 404);
  assert.equal((await DB.prepare('SELECT COUNT(*) AS n FROM tries').first()).n, 0);
});
test('a database that lacks one table gets it', async () => {
  for (const [, t] of SCHEMA.map((x) => x.match(/^CREATE TABLE IF NOT EXISTS (\w+)/)).filter(Boolean)) {
    const DB = memoryDb(); for (const x of SCHEMA) if (!new RegExp(`(EXISTS|ON) ${t} `).test(x)) await DB.prepare(x).run();
    await browser(DB, { now: T }).go('board'); await DB.prepare(`SELECT 1 FROM ${t}`).first();
  }
});
test('district against district, also on a database from before', async () => {
  const DB = memoryDb(), clock = { now: T }, a = browser(DB, clock);
  for (const s of SCHEMA.filter((x) => !/district, week|challenges|tries|visits|salts|bookings|stories|story_photos|reader_photos|posters|notices|wishes|chais/.test(x))) await DB.prepare(s.replace(', district TEXT)', ')')).run();
  await a.go('board'); assert.equal((await a.go('home', { district: 'kollam' })).status, 401);
  await a.login('2000003'); assert.equal((await a.go('home', { district: 'kollam' })).status, 403);
  await a.say('nick', { nick: 'Chandu' }); assert.equal((await a.go('home', { district: 'mars' })).status, 400);
  assert.equal((await a.say('home', { district: 'kollam' })).ok, true); await bat(a, 5);
  assert.equal((await a.say('me')).district, 'kollam');
  assert.deepEqual((await a.say('districts')).list, [{ id: 'kollam', points: 15, players: 1 }]);
  clock.now += 7 * 864e5; assert.deepEqual((await a.say('districts')).list, [{ id: 'kollam', points: 0, players: 0 }]);
});
