// Players, scores and leaderboards. Every point is worked out here, never in the browser.
import { addDays, istDay, solved, sudokuOf, weekStart, wordsOf } from './day.mjs';
import { checkToken, signInUrl } from './google.mjs';
import { checkName } from './names.mjs';

export const SCHEMA = [
  // sub: a fingerprint of the Google account number; empty for a guest. base: points from days before `day`.
  `CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, sub TEXT UNIQUE, nick TEXT, nick_key TEXT UNIQUE, joined TEXT NOT NULL, base INTEGER NOT NULL DEFAULT 0, day TEXT NOT NULL DEFAULT '', day_points INTEGER NOT NULL DEFAULT 0, week TEXT NOT NULL DEFAULT '', week_points INTEGER NOT NULL DEFAULT 0, total INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS by_day ON players (day, day_points DESC, at) WHERE nick IS NOT NULL`,
  `CREATE INDEX IF NOT EXISTS by_week ON players (week, week_points DESC, at) WHERE nick IS NOT NULL`,
  `CREATE INDEX IF NOT EXISTS by_total ON players (total DESC, at) WHERE nick IS NOT NULL`,
  `CREATE TABLE IF NOT EXISTS plays (player TEXT NOT NULL, day TEXT NOT NULL, game TEXT NOT NULL, state TEXT NOT NULL, points INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (player, day, game)) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, player TEXT NOT NULL, until INTEGER NOT NULL) WITHOUT ROWID`,
  `CREATE INDEX IF NOT EXISTS by_player ON sessions (player)`,
  `CREATE INDEX IF NOT EXISTS by_end ON sessions (until)`,
  `CREATE INDEX IF NOT EXISTS guests ON players (joined) WHERE sub IS NULL`,
];
const ready = new WeakSet();
const MEMBER = 90 * 864e5, GUEST = 2 * 864e5;
export const LIMITS = { quiz: 50, words: 50, sudoku: 50 };

const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const random = () => hex(crypto.getRandomValues(new Uint8Array(24)));
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const reply = (body, status = 200, headers = {}) => Response.json(body, { status, headers: { 'cache-control': 'no-store', ...headers } });
const cookies = (q) => Object.fromEntries((q.headers.get('cookie') || '').split(/;\s*/).filter(Boolean).map((c) => { const i = c.indexOf('='); return [c.slice(0, i), c.slice(i + 1)]; }));
const cookie = (name, value, age) => `__Host-${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${Math.floor(age / 1000)}`;

export const wordPoints = (wrong) => Math.max(4, 10 - 2 * wrong);
export const sudokuPoints = (ms, wrong) => Math.max(20, 50 - Math.max(0, Math.ceil((ms - 12e4) / 3e4)) * 2 - wrong * 5);

export async function play(request, env, { quiz, clientId, now = Date.now(), get = fetch, later = () => {} }) {
  const url = new URL(request.url), what = url.pathname.replace(/^\/api\/play\/?/, '').replace(/\/$/, ''), post = request.method === 'POST';
  const db = env.DB, today = istDay(now), week = weekStart(today);
  if (!post && request.method !== 'GET') return reply({ error: 'method' }, 405);
  let body = {};
  if (post) {
    // Only our own pages may write.
    if (request.headers.get('origin') !== url.origin || !/^application\/json/.test(request.headers.get('content-type') || '')) return reply({ error: 'origin' }, 403);
    const text = await request.text();
    if (text.length > 6000) return reply({ error: 'size' }, 413);
    try { body = JSON.parse(text); } catch { return reply({ error: 'json' }, 400); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return reply({ error: 'json' }, 400);
  }

  // The tables are made once, on the very first request.
  const setup = async () => {
    if (ready.has(db)) return;
    try { await db.prepare('SELECT 1 FROM sessions LIMIT 1').first(); } catch (e) { if (!/no such table/i.test(e.message)) throw e; await db.batch(SCHEMA.map((s) => db.prepare(s))); }
    ready.add(db);
  };
  const jar = cookies(request);
  const who = async () => {
    const t = jar['__Host-play'];
    if (!/^[0-9a-f]{48}$/.test(t || '')) return null;
    return db.prepare('SELECT p.*, s.id AS session FROM sessions s JOIN players p ON p.id = s.player WHERE s.id = ? AND s.until > ?').bind(await sha(t), now).first();
  };
  const open = async (player, age) => {
    const t = random();
    await db.prepare('INSERT INTO sessions (id, player, until) VALUES (?, ?, ?)').bind(await sha(t), player, now + age).run();
    return cookie('play', t, age);
  };
  // Old guests, sessions and answers go away by themselves; points stay in the player's total.
  const tidy = async () => {
    if (crypto.getRandomValues(new Uint8Array(1))[0] > 5) return;
    await db.batch([
      db.prepare('DELETE FROM sessions WHERE until < ?').bind(now),
      db.prepare('DELETE FROM plays WHERE player IN (SELECT id FROM players WHERE sub IS NULL AND joined < ?)').bind(addDays(today, -2)),
      db.prepare('DELETE FROM players WHERE sub IS NULL AND joined < ?').bind(addDays(today, -2)),
    ]);
  };
  // A guest gets a row on the first move, so that signing in afterwards keeps the score.
  const someone = async (extra) => {
    const p = await who();
    if (p) return p;
    const id = random();
    await db.prepare('INSERT INTO players (id, joined) VALUES (?, ?)').bind(id, today).run();
    extra['set-cookie'] = await open(id, GUEST);
    later(tidy());
    return { id, sub: null, nick: null };
  };
  // Adds up again from the answers, so a repeated request can never count twice.
  const addUp = (id) => db.prepare(`UPDATE players SET
      base = base + CASE WHEN day = ?2 THEN 0 ELSE day_points END,
      total = base + CASE WHEN day = ?2 THEN 0 ELSE day_points END + (SELECT COALESCE(SUM(points), 0) FROM plays WHERE player = ?1 AND day = ?2),
      day = ?2, day_points = (SELECT COALESCE(SUM(points), 0) FROM plays WHERE player = ?1 AND day = ?2),
      week = ?3, week_points = (SELECT COALESCE(SUM(points), 0) FROM plays WHERE player = ?1 AND day >= ?3),
      at = ?4 WHERE id = ?1`).bind(id, today, week, now);
  const load = async (id, game) => { const r = await db.prepare('SELECT state, points FROM plays WHERE player = ? AND day = ? AND game = ?').bind(id, today, game).first(); return r ? { raw: r.state, state: JSON.parse(r.state), points: r.points } : null; };
  // Saves only if nothing else was saved in between. Returns false when it was.
  const save = async (id, game, old, state, points) => {
    const s = JSON.stringify(state);
    const write = old ? db.prepare('UPDATE plays SET state = ?, points = ? WHERE player = ? AND day = ? AND game = ? AND state = ?').bind(s, points, id, today, game, old.raw)
      : db.prepare('INSERT OR IGNORE INTO plays (state, points, player, day, game) VALUES (?, ?, ?, ?, ?)').bind(s, points, id, today, game);
    const list = [write];
    // Points stay in the player's total, so answers older than two weeks can go.
    if (points !== (old?.points || 0)) list.push(addUp(id), db.prepare('DELETE FROM plays WHERE player = ? AND day < ?').bind(id, addDays(today, -14)));
    return (await db.batch(list))[0].meta.changes === 1;
  };
  const wordView = (state) => wordsOf(today).map((w, i) => { const [wrong = 0, end = 0] = state?.[i] || []; return { clue: w.clue, tiles: w.tiles, wrong, end, ...(end ? { word: w.parts.join('') } : {}) }; });
  const sudokuView = (s, points) => (s ? { grid: sudokuOf(today).grid, ms: (s.end || now) - s.start, wrong: s.wrong, done: !!s.end, points } : { grid: null });

  if (what === 'quiz' && post) {
    const { i, choice, day } = body, list = quiz?.questions || [];
    if (!quiz || day !== quiz.day) return reply({ error: 'day' }, 409);
    if (!Number.isInteger(i) || !list[i] || !Number.isInteger(choice) || choice < 0 || choice > 3) return reply({ error: 'answer' }, 400);
    // Yesterday's quiz, before the new one is out, is only for fun.
    if (!db || quiz.day !== today) return reply({ right: list[i].answer, fun: true });
    await setup();
    const extra = {}, p = await someone(extra), old = await load(p.id, 'quiz'), given = old?.state || [];
    const before = () => given.map((c, k) => ({ choice: c, right: list[k].answer }));
    if (i !== given.length) return reply({ error: 'order', given: before() }, 409, extra);
    const state = [...given, choice], points = state.filter((c, k) => c === list[k].answer).length * 10;
    if (!await save(p.id, 'quiz', old, state, points)) return reply({ error: 'again' }, 409, extra);
    return reply({ right: list[i].answer, points, member: !!p.sub }, 200, extra);
  }

  if (!db) return reply({ error: 'off' }, 503);

  if (what === 'board' && !post) {
    await setup();
    const top = (where, points, ...v) => db.prepare(`SELECT nick, ${points} AS points FROM players WHERE nick IS NOT NULL AND ${where} ${points} > 0 ORDER BY ${points} DESC, at LIMIT 10`).bind(...v);
    const [d, w, a] = await db.batch([top('day = ? AND', 'day_points', today), top('week = ? AND', 'week_points', week), top('', 'total')]);
    return reply({ day: d.results, week: w.results, all: a.results }, 200, { 'cache-control': 'public, max-age=60' });
  }
  if (what === 'login' && !post) {
    if (!clientId) return reply({ error: 'off' }, 503);
    const nonce = random();
    return new Response(null, { status: 302, headers: { location: signInUrl(clientId, `${url.origin}/play/`, nonce), 'set-cookie': cookie('nonce', nonce, 6e5), 'cache-control': 'no-store' } });
  }
  await setup();

  if (what === 'login') {
    const number = await checkToken(body.token, { clientId, nonce: jar['__Host-nonce'], now, get });
    if (!number) return reply({ error: 'google' }, 401);
    const sub = await sha(`southexpress:${number}`), guest = await who();
    let p = await db.prepare('SELECT id, nick FROM players WHERE sub = ?').bind(sub).first();
    if (!p && guest && !guest.sub) {
      await db.prepare('UPDATE players SET sub = ? WHERE id = ? AND sub IS NULL').bind(sub, guest.id).run();
      p = { id: guest.id, nick: null };
    } else if (!p) {
      p = { id: random(), nick: null };
      await db.prepare('INSERT INTO players (id, sub, joined) VALUES (?, ?, ?)').bind(p.id, sub, today).run();
    } else if (guest && !guest.sub) {
      // The games this account has already played today stay as they are.
      await db.batch([
        db.prepare('UPDATE OR IGNORE plays SET player = ? WHERE player = ? AND day = ?').bind(p.id, guest.id, today),
        db.prepare('DELETE FROM plays WHERE player = ?').bind(guest.id),
        db.prepare('DELETE FROM players WHERE id = ? AND sub IS NULL').bind(guest.id),
        addUp(p.id),
      ]);
    }
    if (guest) await db.prepare('DELETE FROM sessions WHERE id = ? OR player = (SELECT id FROM players WHERE id = ? AND sub IS NULL)').bind(guest.session, guest.id).run();
    const r = reply({ nick: p.nick });
    r.headers.append('set-cookie', await open(p.id, MEMBER));
    r.headers.append('set-cookie', cookie('nonce', '', 0));
    later(tidy());
    return r;
  }

  if (what === 'me' && !post) {
    const p = await who();
    if (!p) return reply({ member: false, games: {}, sudoku: sudokuView(null) });
    const plays = (await db.prepare('SELECT game, state, points FROM plays WHERE player = ? AND day = ?').bind(p.id, today).all()).results;
    const of = (g) => plays.find((x) => x.game === g), state = (g) => { const x = of(g); return x && JSON.parse(x.state); };
    const points = { day: p.day === today ? p.day_points : 0, week: p.week === week ? p.week_points : 0, all: p.total };
    const place = {};
    if (p.sub && p.nick) {
      const over = (where, col, n, ...v) => db.prepare(`SELECT COUNT(*) AS n FROM players WHERE nick IS NOT NULL AND ${where} (${col} > ? OR (${col} = ? AND at < ?))`).bind(...v, n, n, p.at);
      const r = await db.batch([over('day = ? AND', 'day_points', points.day, today), over('week = ? AND', 'week_points', points.week, week), over('', 'total', points.all)]);
      ['day', 'week', 'all'].forEach((k, i) => { if (points[k]) place[k] = r[i].results[0].n + 1; });
    }
    const q = quiz?.day === today && state('quiz');
    return reply({ member: !!p.sub, nick: p.nick, points, place, games: Object.fromEntries(plays.map((x) => [x.game, x.points])), quiz: q ? q.length : 0, words: state('words') ? wordView(state('words')) : null, sudoku: sudokuView(state('sudoku'), of('sudoku')?.points) });
  }
  if (what === 'words' && !post) { const p = await who(); return reply({ day: today, words: wordView(p && (await load(p.id, 'words'))?.state) }); }
  if (!post) return reply({ error: 'unknown' }, 404);

  if (what === 'words') {
    const { i, order, skip, day } = body, w = wordsOf(today)[i];
    if (day !== today) return reply({ error: 'day' }, 409);
    if (!Number.isInteger(i) || !w || (!skip && (!Array.isArray(order) || order.length !== w.tiles.length || new Set(order).size !== order.length || !order.every((k) => Number.isInteger(k) && k >= 0 && k < order.length)))) return reply({ error: 'answer' }, 400);
    const extra = {}, p = await someone(extra), old = await load(p.id, 'words'), state = old ? old.state.map((x) => [...x]) : [];
    while (state.length < 5) state.push([0, 0]);
    if (state[i][1]) return reply({ error: 'done', words: wordView(state) }, 409, extra);
    if (skip) state[i][1] = 2;
    else if (order.map((k) => w.tiles[k]).join('') === w.parts.join('')) state[i][1] = 1;
    else state[i][0]++;
    const points = state.reduce((n, [wrong, end]) => n + (end === 1 ? wordPoints(wrong) : 0), 0);
    if (!await save(p.id, 'words', old, state, points)) return reply({ error: 'again' }, 409, extra);
    return reply({ words: wordView(state), points, member: !!p.sub }, 200, extra);
  }
  if (what === 'sudoku') {
    const extra = {}, p = await someone(extra), old = await load(p.id, 'sudoku');
    if (!old) {
      if (body.cells) return reply({ error: 'day' }, 409, extra);
      const state = { start: now, wrong: 0 };
      await save(p.id, 'sudoku', null, state, 0);
      return reply({ day: today, ...sudokuView(state, 0) }, 200, extra);
    }
    if (!body.cells || old.state.end) return reply({ day: today, ...sudokuView(old.state, old.points) });
    if (body.day !== today) return reply({ error: 'day' }, 409);
    const ok = solved(today, body.cells), state = ok ? { ...old.state, end: now } : { ...old.state, wrong: old.state.wrong + 1 };
    const points = ok ? sudokuPoints(now - state.start, state.wrong) : 0;
    if (!await save(p.id, 'sudoku', old, state, points)) return reply({ error: 'again' }, 409);
    return reply({ ok, day: today, ...sudokuView(state, points), member: !!p.sub });
  }

  const p = await who();
  if (!p?.sub) return reply({ error: 'signin' }, 401);
  if (what === 'nick') {
    const n = checkName(body.nick);
    if (n.error) return reply({ error: n.error }, 400);
    try { await db.prepare('UPDATE players SET nick = ?, nick_key = ? WHERE id = ?').bind(n.nick, n.key, p.id).run(); } catch (e) { if (/UNIQUE/i.test(e.message)) return reply({ error: 'taken' }, 409); throw e; }
    return reply({ nick: n.nick });
  }
  if (what === 'logout') {
    await db.prepare('DELETE FROM sessions WHERE id = ?').bind(p.session).run();
    return reply({ ok: true }, 200, { 'set-cookie': cookie('play', '', 0) });
  }
  if (what === 'delete') {
    await db.batch([db.prepare('DELETE FROM plays WHERE player = ?').bind(p.id), db.prepare('DELETE FROM sessions WHERE player = ?').bind(p.id), db.prepare('DELETE FROM players WHERE id = ?').bind(p.id)]);
    return reply({ ok: true }, 200, { 'set-cookie': cookie('play', '', 0) });
  }
  return reply({ error: 'unknown' }, 404);
}
