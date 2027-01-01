// Players, scores and leaderboards. Every point is worked out here, never in the browser.
import { autoReplay, cricketReplay } from '../static/arcade/rules.js';
import { addDays, istDay, weekStart } from './day.mjs';
import { checkToken, signInUrl } from './google.mjs';
import { checkName } from './names.mjs';
import { answerOf, fits, pointsSql, questions } from './predict.mjs';
import { HOLD, checkBooking, overlap } from './bookings.mjs';
import { checkReport } from './report.mjs';
import { checkStory } from './stories.mjs';
import { BANNERS, KEEP_ENDED, checkPoster, stampOf } from './posters.mjs';
import { clashes, takenTill } from '../static/free.js';
import { KEEP_PHOTOS, checkSnap } from './snaps.mjs';
import { copy } from './backup.mjs';
import { scoreOf } from '../static/dialect-words.js';
import { FOUND, HINTED } from '../static/hunt-things.js';
import { checkNotice, daysFor, findNotice, isOpen, lastDay, open as openNotice } from './notices.mjs';
import { KEEP_CHAI, checkChai } from './chai.mjs';
import { KINDS as NOTICES } from '../static/notice-kinds.js';
import { GRADE1, grade1 } from './grade1.mjs';

export const SCHEMA = [
  // sub: a fingerprint of the Google account number; empty for a guest. base: points from days before `day`.
  `CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, sub TEXT UNIQUE, nick TEXT, nick_key TEXT UNIQUE, joined TEXT NOT NULL, base INTEGER NOT NULL DEFAULT 0, day TEXT NOT NULL DEFAULT '', day_points INTEGER NOT NULL DEFAULT 0, week TEXT NOT NULL DEFAULT '', week_points INTEGER NOT NULL DEFAULT 0, total INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL DEFAULT 0, district TEXT)`,
  `CREATE INDEX IF NOT EXISTS by_day ON players (day, day_points DESC, at) WHERE nick IS NOT NULL`,
  `CREATE INDEX IF NOT EXISTS by_week ON players (week, week_points DESC, at) WHERE nick IS NOT NULL`,
  `CREATE INDEX IF NOT EXISTS by_total ON players (total DESC, at) WHERE nick IS NOT NULL`,
  `CREATE TABLE IF NOT EXISTS plays (player TEXT NOT NULL, day TEXT NOT NULL, game TEXT NOT NULL, state TEXT NOT NULL, points INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (player, day, game)) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, player TEXT NOT NULL, until INTEGER NOT NULL) WITHOUT ROWID`,
  `CREATE INDEX IF NOT EXISTS by_player ON sessions (player)`,
  `CREATE INDEX IF NOT EXISTS by_end ON sessions (until)`,
  `CREATE INDEX IF NOT EXISTS guests ON players (joined) WHERE sub IS NULL`,
  // The caption contest ended on 29 December 2026. Its rows leave by themselves after two weeks; these two tables can go after 12 January 2027.
  `CREATE TABLE IF NOT EXISTS captions (id TEXT PRIMARY KEY, day TEXT NOT NULL, player TEXT NOT NULL, text TEXT NOT NULL, status INTEGER NOT NULL DEFAULT 0, votes INTEGER NOT NULL DEFAULT 0, tries INTEGER NOT NULL DEFAULT 1, at INTEGER NOT NULL, UNIQUE (day, player)) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS hearts (caption TEXT NOT NULL, voter TEXT NOT NULL, kind TEXT NOT NULL, day TEXT NOT NULL, PRIMARY KEY (caption, kind, voter)) WITHOUT ROWID`,
  // pick: a team, 'draw' or a price in rupees. points: empty until the answer is known.
  `CREATE TABLE IF NOT EXISTS guesses (player TEXT NOT NULL, q TEXT NOT NULL, pick NOT NULL, day TEXT NOT NULL, at INTEGER NOT NULL, points INTEGER, PRIMARY KEY (player, q)) WITHOUT ROWID`,
  `CREATE INDEX IF NOT EXISTS guesses_of ON guesses (q, pick)`,
  `CREATE TABLE IF NOT EXISTS answers (q TEXT PRIMARY KEY, answer NOT NULL, about TEXT NOT NULL, day TEXT NOT NULL, at INTEGER NOT NULL) WITHOUT ROWID`,
  // status 0: waits for an editor, 1: shown, 2: refused, 3: shown as solved.
  `CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY, day TEXT NOT NULL, player TEXT NOT NULL, district TEXT NOT NULL, kind TEXT NOT NULL, place TEXT NOT NULL, text TEXT NOT NULL, status INTEGER NOT NULL DEFAULT 0, votes INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL) WITHOUT ROWID`,
  `CREATE INDEX IF NOT EXISTS reports_shown ON reports (status, at)`,
  `CREATE INDEX IF NOT EXISTS reports_by ON reports (player)`,
  // Players who may allow or refuse reports. Added by hand in the database Console.
  `CREATE TABLE IF NOT EXISTS editors (player TEXT PRIMARY KEY) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS voices (report TEXT NOT NULL, voter TEXT NOT NULL, PRIMARY KEY (report, voter)) WITHOUT ROWID`,
  `CREATE INDEX IF NOT EXISTS voices_of ON voices (voter)`,
  // A challenge: the same balls or the same road for a friend, and the score to beat. tries: each friend's best.
  `CREATE TABLE IF NOT EXISTS challenges (id TEXT PRIMARY KEY, day TEXT NOT NULL, player TEXT NOT NULL, game TEXT NOT NULL, seed INTEGER NOT NULL, score INTEGER NOT NULL, at INTEGER NOT NULL) WITHOUT ROWID`,
  `CREATE INDEX IF NOT EXISTS challenges_by ON challenges (player, at)`,
  `CREATE TABLE IF NOT EXISTS tries (challenge TEXT NOT NULL, player TEXT NOT NULL, score INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (challenge, player)) WITHOUT ROWID`,
  `CREATE INDEX IF NOT EXISTS tries_by ON tries (player)`,
  `CREATE INDEX IF NOT EXISTS by_home ON players (district, week, week_points DESC) WHERE district IS NOT NULL AND nick IS NOT NULL`,
  // How many times something was saved today, for the daily limits below.
  `CREATE TABLE IF NOT EXISTS limits (day TEXT NOT NULL, who TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, who)) WITHOUT ROWID`,
  // Visitors a day. The salt hides today's addresses in `limits`; both go the next day.
  `CREATE TABLE IF NOT EXISTS visits (day TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0) WITHOUT ROWID`,
  // Those of them who came from Instagram.
  `CREATE TABLE IF NOT EXISTS insta_visits (day TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0) WITHOUT ROWID`,
  // Ads booked by shops. status 0: waits for an editor, 1: allowed, 2: refused.
  `CREATE TABLE IF NOT EXISTS bookings (id TEXT PRIMARY KEY, day TEXT NOT NULL, spot TEXT NOT NULL, name TEXT NOT NULL, url TEXT NOT NULL, phone TEXT NOT NULL, utr TEXT NOT NULL, amount INTEGER NOT NULL, start TEXT NOT NULL, stop TEXT NOT NULL, status INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL) WITHOUT ROWID`,
  // The editor's own stories (play/stories.mjs). at: first published, empty for a draft. photo: a number that changes with the photo, 0 for none.
  `CREATE TABLE IF NOT EXISTS stories (id TEXT PRIMARY KEY, status INTEGER NOT NULL DEFAULT 0, title TEXT NOT NULL, body TEXT NOT NULL, section TEXT NOT NULL, district TEXT, top INTEGER NOT NULL DEFAULT 0, writer TEXT NOT NULL DEFAULT '', photo INTEGER NOT NULL DEFAULT 0, w INTEGER, h INTEGER, photo_by TEXT NOT NULL DEFAULT '', at INTEGER, edited INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS story_photos (story TEXT PRIMARY KEY, data TEXT NOT NULL)`,
  // Readers' photos (play/snaps.mjs). status 0: waits for an editor, 1: allowed, 2: refused, its picture is gone. shown: its day on the front page.
  `CREATE TABLE IF NOT EXISTS reader_photos (id TEXT PRIMARY KEY, day TEXT NOT NULL, player TEXT NOT NULL, by TEXT NOT NULL, place TEXT NOT NULL, text TEXT NOT NULL, w INTEGER NOT NULL, h INTEGER NOT NULL, status INTEGER NOT NULL DEFAULT 0, shown TEXT, at INTEGER NOT NULL, data TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS reader_photos_shown ON reader_photos (status, shown)`,
  `CREATE INDEX IF NOT EXISTS reader_photos_by ON reader_photos (player)`,
  // The main banners, put up by the editor on /sell/ (play/posters.mjs). v: a number that changes with every change.
  `CREATE TABLE IF NOT EXISTS posters (id TEXT PRIMARY KEY, spot TEXT NOT NULL, name TEXT NOT NULL, url TEXT NOT NULL, start TEXT NOT NULL, stop TEXT NOT NULL, v INTEGER NOT NULL, data TEXT NOT NULL DEFAULT '')`,
  `CREATE INDEX IF NOT EXISTS posters_by ON posters (stop)`,
  // Paid family notices and classifieds (play/notices.mjs). info: what the card says. utr: 'hand' and the id when an editor put it in. status 0: waits, 1: allowed, 2: refused, its words and picture are gone.
  `CREATE TABLE IF NOT EXISTS notices (id TEXT PRIMARY KEY, day TEXT NOT NULL, page TEXT NOT NULL, kind TEXT NOT NULL, info TEXT NOT NULL, phone TEXT NOT NULL, sender TEXT NOT NULL, utr TEXT NOT NULL, amount INTEGER NOT NULL, weeks INTEGER NOT NULL, start TEXT NOT NULL, stop TEXT NOT NULL, status INTEGER NOT NULL DEFAULT 0, votes INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, w INTEGER NOT NULL DEFAULT 0, h INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL DEFAULT '')`,
  `CREATE INDEX IF NOT EXISTS notices_shown ON notices (status, page, stop)`,
  `CREATE INDEX IF NOT EXISTS notices_paid ON notices (utr)`,
  `CREATE TABLE IF NOT EXISTS wishes (notice TEXT NOT NULL, voter TEXT NOT NULL, PRIMARY KEY (notice, voter)) WITHOUT ROWID`,
  // Readers who bought us a chai and want to be thanked by name (play/chai.mjs). utr: 'none' or 'hand' and the id when a reader or an editor left it empty. status: as in `notices`; a refused one loses its name.
  `CREATE TABLE IF NOT EXISTS chais (id TEXT PRIMARY KEY, day TEXT NOT NULL, name TEXT NOT NULL, utr TEXT NOT NULL, cups INTEGER NOT NULL, amount INTEGER NOT NULL, status INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS chais_shown ON chais (status, at)`,
  `CREATE INDEX IF NOT EXISTS chais_paid ON chais (utr)`,
  `CREATE TABLE IF NOT EXISTS salts (day TEXT PRIMARY KEY, salt TEXT NOT NULL) WITHOUT ROWID`,
  ...GRADE1,
];
const PROBE = `SELECT ${SCHEMA.map((s) => s.match(/^CREATE TABLE IF NOT EXISTS (\w+)/)?.[1]).filter(Boolean).map((t) => `EXISTS (SELECT 1 FROM ${t})`).join(' + ')} AS n`;
// Daily limits, so that a robot can't use up the free database (100,000 written rows a day) for everybody.
// Guests share theirs; when it is used up, readers who have signed in can still play.
export const LIMITS = { newGuests: 2500, guests: 8000, member: 400, logins: 40, visitors: 20000, address: 20, bookings: 40, bookingsEach: 4, photosEach: 3, photosWaiting: 60, notices: 60, noticesEach: 5, chais: 60, chaisEach: 5 };
// Counting visitors begins on this day, announced on the privacy page.
const COUNT_FROM = '2026-12-30';
// Columns that came later. On a new database the tables above already have them.
const LATER = ['ALTER TABLE players ADD COLUMN district TEXT'];
const CHALLENGE = /^[0-9a-f]{12}$/, KEEP = 14; // a challenge stays for two weeks
const TOP = 10; // a district's score is that of its ten best players, so that a small district can win too
export const findChallenge = async (db, id) => (CHALLENGE.test(id || '') ? db.prepare('SELECT c.*, p.nick FROM challenges c LEFT JOIN players p ON p.id = c.player WHERE c.id = ?').bind(id).first() : null);
const ready = new WeakSet();
const MEMBER = 90 * 864e5, GUEST = 8 * 864e5;

const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const random = () => hex(crypto.getRandomValues(new Uint8Array(24)));
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const reply = (body, status = 200, headers = {}) => Response.json(body, { status, headers: { 'cache-control': 'no-store', ...headers } });
const cookies = (q) => Object.fromEntries((q.headers.get('cookie') || '').split(/;\s*/).filter(Boolean).map((c) => { const i = c.indexOf('='); return [c.slice(0, i), c.slice(i + 1)]; }));
const cookie = (name, value, age) => `__Host-${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${Math.floor(age / 1000)}`;

// The best game of the day counts, up to 50 points: 100 runs, or 2000 on the road.
export const ARCADE = { cricket: { replay: cricketReplay, points: (n) => Math.min(50, Math.floor(n / 2)) }, auto: { replay: autoReplay, points: (n) => Math.min(50, Math.floor(n / 40)) } };
const seedOf = () => crypto.getRandomValues(new Uint32Array(1))[0] >>> 2;

export async function play(request, env, { clientId, facts = {}, districts = [], sections = [], prices = null, noticePrices = null, chaiPrice = 0, now = Date.now(), get = fetch, later = () => {} }) {
  const url = new URL(request.url), what = url.pathname.replace(/^\/api\/play\/?/, '').replace(/\/$/, ''), post = request.method === 'POST';
  const db = env.DB, today = istDay(now), week = weekStart(today);
  if (!post && request.method !== 'GET') return reply({ error: 'method' }, 405);
  let body = {};
  if (post) {
    // Only our own pages may write.
    if (request.headers.get('origin') !== url.origin || !/^application\/json/.test(request.headers.get('content-type') || '')) return reply({ error: 'origin' }, 403);
    const text = await request.text();
    // Only what comes with a picture may be longer.
    if (text.length > (['write', 'snap', 'sell', 'notice'].includes(what) ? 1000000 : 30000)) return reply({ error: 'size' }, 413);
    try { body = JSON.parse(text); } catch { return reply({ error: 'json' }, 400); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return reply({ error: 'json' }, 400);
  }

  // The tables are made once, on the very first request.
  const setup = async () => {
    if (ready.has(db)) return;
    // Asks for every table, so that a new one in SCHEMA is also made in a database that has all the others.
    try { await db.prepare(PROBE).first(); } catch (e) {
      if (!/no such table/i.test(e.message)) throw e;
      for (const s of LATER) try { await db.prepare(s).run(); } catch (x) { if (!/no such table|duplicate column/i.test(x.message)) throw x; }
      await db.batch(SCHEMA.map((s) => db.prepare(s)));
    }
    ready.add(db);
    later(copy(db, env.BACKUP, today, now));
  };
  const jar = cookies(request);
  const who = async () => {
    const t = jar['__Host-play'];
    if (!/^[0-9a-f]{48}$/.test(t || '')) return null;
    return db.prepare('SELECT p.*, s.id AS session, e.player AS editor FROM sessions s JOIN players p ON p.id = s.player LEFT JOIN editors e ON e.player = p.id WHERE s.id = ? AND s.until > ?').bind(await sha(t), now).first();
  };
  const open = async (player, age) => {
    const t = random();
    await db.prepare('INSERT INTO sessions (id, player, until) VALUES (?, ?, ?)').bind(await sha(t), player, now + age).run();
    return cookie('play', t, age);
  };
  // Counts one more, and says no once today's limit is reached. A refusal writes nothing.
  const take = async (who, most) => (await db.prepare('INSERT INTO limits (day, who, n) VALUES (?1, ?2, 1) ON CONFLICT (day, who) DO UPDATE SET n = n + 1 WHERE n < ?3').bind(today, who, most).run()).meta.changes === 1;
  // A code for the reader's address that changes every day, so that one address can't use up a limit for everybody.
  const address = async () => {
    const fresh = await db.prepare('INSERT OR IGNORE INTO salts (day, salt) VALUES (?, ?)').bind(today, random()).run();
    if (fresh.meta.changes) later(db.batch([db.prepare('DELETE FROM limits WHERE day < ?').bind(today), db.prepare('DELETE FROM salts WHERE day < ?').bind(today)]));
    const { salt } = await db.prepare('SELECT salt FROM salts WHERE day = ?').bind(today).first();
    return (await sha(`${salt}${request.headers.get('cf-connecting-ip') || ''}`)).slice(0, 24);
  };
  // Days that are gone in a place: allowed ads, those put in by hand, and new bookings for a few days.
  const taken = async (but = '') => [
    ...Object.entries(facts.sponsors || {}).filter(([, a]) => a?.from && a?.to).map(([spot, a]) => ({ spot, from: a.from, to: a.to, sure: 1 })),
    ...(await db.prepare('SELECT spot, start AS "from", stop AS "to", status AS sure FROM bookings WHERE id <> ? AND stop >= ? AND (status = 1 OR (status = 0 AND day > ?))').bind(but, today, addDays(today, -HOLD)).all()).results,
  ];
  const rest = () => reply({ error: 'rest' }, 429);
  // Old guests, sessions and answers go away by themselves; points stay in the player's total.
  const tidy = async () => {
    if (crypto.getRandomValues(new Uint8Array(1))[0] > 5) return;
    await db.batch([
      db.prepare('DELETE FROM sessions WHERE until < ?').bind(now),
      db.prepare('DELETE FROM limits WHERE day < ?').bind(today),
      db.prepare('DELETE FROM hearts WHERE day < ?').bind(addDays(today, -14)),
      db.prepare('DELETE FROM captions WHERE day < ?').bind(addDays(today, -14)),
      // Guesses go no later than their answers, so that nothing is ever settled twice.
      db.prepare('DELETE FROM guesses WHERE day < ? OR player IN (SELECT id FROM players WHERE sub IS NULL AND joined < ?)').bind(addDays(today, -60), addDays(today, -8)),
      db.prepare('DELETE FROM answers WHERE day < ?').bind(addDays(today, -60)),
      db.prepare('DELETE FROM reports WHERE day < ? OR (status = 2 AND day < ?)').bind(addDays(today, -60), addDays(today, -14)),
      db.prepare('DELETE FROM reader_photos WHERE COALESCE(shown, day) < ?').bind(addDays(today, -KEEP_PHOTOS)),
      db.prepare('DELETE FROM posters WHERE stop < ?').bind(addDays(today, -KEEP_ENDED)),
      db.prepare('DELETE FROM bookings WHERE stop < ?').bind(addDays(today, -180)),
      ...Object.entries(NOTICES).map(([kind, k]) => (k.page === 'small' ? db.prepare('DELETE FROM notices WHERE kind = ? AND stop < ?').bind(kind, addDays(today, -90)) : db.prepare('DELETE FROM notices WHERE kind = ? AND start < ?').bind(kind, addDays(today, -k.keep)))),
      db.prepare('DELETE FROM wishes WHERE notice NOT IN (SELECT id FROM notices)'),
      db.prepare('DELETE FROM chais WHERE day < ?').bind(addDays(today, -KEEP_CHAI)),
      db.prepare('DELETE FROM challenges WHERE day < ?').bind(addDays(today, -KEEP)),
      db.prepare('DELETE FROM tries WHERE challenge NOT IN (SELECT id FROM challenges)'),
      db.prepare('DELETE FROM voices WHERE report NOT IN (SELECT id FROM reports)'),
      db.prepare('DELETE FROM plays WHERE player IN (SELECT id FROM players WHERE sub IS NULL AND joined < ?)').bind(addDays(today, -8)),
      db.prepare('DELETE FROM players WHERE sub IS NULL AND joined < ?').bind(addDays(today, -8)),
    ]);
  };
  // A guest gets a row on the first move, so that signing in within eight days keeps the score.
  // Nobody (null) when today's limit is reached.
  const someone = async (extra) => {
    const p = await who();
    if (!(p?.sub ? await take(p.id, LIMITS.member) : await take('guests', LIMITS.guests))) return null;
    if (p) return p;
    if (!await take('new guests', LIMITS.newGuests)) return null;
    const id = random();
    await db.prepare('INSERT INTO players (id, joined) VALUES (?, ?)').bind(id, today).run();
    extra['set-cookie'] = await open(id, GUEST);
    later(tidy());
    return { id, sub: null, nick: null };
  };
  // Adds up again from the answers, so a repeated request can never count twice.
  const sums = `base = base + CASE WHEN day = ?1 THEN 0 ELSE day_points END,
      total = base + CASE WHEN day = ?1 THEN 0 ELSE day_points END + (SELECT COALESCE(SUM(points), 0) FROM plays WHERE player = players.id AND day = ?1),
      day = ?1, day_points = (SELECT COALESCE(SUM(points), 0) FROM plays WHERE player = players.id AND day = ?1),
      week = ?2, week_points = (SELECT COALESCE(SUM(points), 0) FROM plays WHERE player = players.id AND day >= ?2),
      at = ?3`;
  const addUp = (id) => db.prepare(`UPDATE players SET ${sums} WHERE id = ?4`).bind(today, week, now, id);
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

  // Gives everybody's points for the questions whose answer has arrived. Writing the answer comes first:
  // if another request has just done it, that fails and the whole batch is dropped, so points can never come twice.
  const settle = async () => {
    const waiting = (await db.prepare('SELECT DISTINCT q FROM guesses WHERE q NOT IN (SELECT q FROM answers)').all()).results;
    for (const { q } of waiting) {
      const a = answerOf(q, facts, now);
      if (!a) continue;
      try {
        await db.batch([
          db.prepare('INSERT INTO answers (q, answer, about, day, at) VALUES (?, ?, ?, ?, ?)').bind(q, a.answer, JSON.stringify(a.about), today, now),
          db.prepare(`UPDATE guesses SET points = ${pointsSql(q)} WHERE q = ?1`).bind(q, a.answer),
          db.prepare("INSERT OR IGNORE INTO plays (player, day, game, state, points) SELECT player, ?1, 'guess:' || q, '1', points FROM guesses WHERE q = ?2 AND points > 0").bind(today, q),
          db.prepare(`UPDATE players SET ${sums} WHERE id IN (SELECT player FROM guesses WHERE q = ?4 AND points > 0)`).bind(today, week, now, q),
        ]);
      } catch (e) { if (!/UNIQUE/i.test(e.message)) throw e; }
    }
  };

  if (!db) return reply({ error: 'off' }, 503);

  if (what === 'board' && !post) {
    await setup();
    const top = (where, points, ...v) => db.prepare(`SELECT nick, ${points} AS points FROM players WHERE nick IS NOT NULL AND ${where} ${points} > 0 ORDER BY ${points} DESC, at LIMIT 10`).bind(...v);
    const [d, w, a] = await db.batch([top('day = ? AND', 'day_points', today), top('week = ? AND', 'week_points', week), top('', 'total')]);
    return reply({ day: d.results, week: w.results, all: a.results }, 200, { 'cache-control': 'public, max-age=60' });
  }
  // District against district: this week's points of each district's best players.
  if (what === 'districts' && !post) {
    await setup();
    const r = await db.batch(districts.map((d) => db.prepare(`SELECT COALESCE(SUM(p), 0) AS points, COUNT(*) AS players FROM (SELECT week_points AS p FROM players WHERE district = ? AND week = ? AND nick IS NOT NULL AND week_points > 0 ORDER BY week_points DESC LIMIT ${TOP})`).bind(d, week)));
    const list = districts.map((id, i) => ({ id, ...r[i].results[0] })).sort((a, b) => b.points - a.points);
    return reply({ list }, 200, { 'cache-control': 'public, max-age=120' });
  }
  if (what === 'challenge' && !post) {
    await setup();
    const c = await findChallenge(db, url.searchParams.get('id'));
    if (!c) return reply({ error: 'gone' }, 404);
    const p = await who();
    const top = await db.prepare('SELECT p.nick, t.score FROM tries t LEFT JOIN players p ON p.id = t.player WHERE t.challenge = ? ORDER BY t.score DESC, t.at LIMIT 10').bind(c.id).all();
    return reply({ id: c.id, game: c.game, score: c.score, nick: c.nick, mine: p?.id === c.player, tries: top.results });
  }
  if (what === 'guess' && !post) {
    await setup(); await settle();
    const [counts, done] = await db.batch([
      db.prepare("SELECT q, CASE WHEN q LIKE 'gold:%' THEN 'all' ELSE pick END AS pick, COUNT(*) AS n FROM guesses WHERE q NOT IN (SELECT q FROM answers) GROUP BY 1, 2"),
      db.prepare("SELECT a.q, a.answer, a.about, (SELECT COUNT(*) FROM guesses g WHERE g.q = a.q) AS n, (SELECT COUNT(*) FROM guesses g WHERE g.q = a.q AND g.points > 0) AS good FROM answers a WHERE a.answer <> 'void' AND a.q NOT LIKE 'place:%' ORDER BY a.at DESC LIMIT 3"),
    ]);
    const votes = {};
    for (const c of counts.results) (votes[c.q] ||= {})[c.pick] = c.n;
    const past = [];
    for (const d of done.results) {
      const best = d.q.startsWith('gold:') ? await db.prepare('SELECT p.nick, g.pick FROM guesses g JOIN players p ON p.id = g.player WHERE g.q = ? AND g.points > 0 AND p.nick IS NOT NULL ORDER BY ABS(g.pick - ?), g.at LIMIT 1').bind(d.q, d.answer).first() : null;
      past.push({ ...d, about: JSON.parse(d.about), best });
    }
    const asks = questions(facts, now).map((x) => ({ ...x, votes: votes[x.q] || {} })), shown = asks.find((x) => x.kind === 'place' && x.answer);
    if (shown) shown.done = await db.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(points > 0), 0) AS good FROM guesses WHERE q = ?').bind(shown.q).first();
    return reply({ asks, past }, 200, { 'cache-control': 'public, max-age=30' });
  }
  if (what === 'reports' && !post) {
    await setup();
    const list = await db.prepare('SELECT id, day, district, kind, place, text, votes, status = 3 AS solved FROM reports WHERE status IN (1, 3) AND day >= ? ORDER BY status, votes DESC, at DESC LIMIT 200').bind(addDays(today, -60)).all();
    return reply({ list: list.results }, 200, { 'cache-control': 'public, max-age=30' });
  }
  // Ads: `list` is what the next build prints, `taken` the days that can't be booked. No phone or payment numbers here.
  if (what === 'ads' && !post) {
    await setup();
    const list = await db.prepare('SELECT spot, name, url, start AS "from", stop AS "to" FROM bookings WHERE status = 1 AND stop >= ? ORDER BY start').bind(today).all();
    const n = await db.prepare('SELECT (SELECT COUNT(*) FROM bookings WHERE status = 0) + (SELECT COUNT(*) FROM notices WHERE status = 0) + (SELECT COUNT(*) FROM chais WHERE status = 0) AS n').first();
    return reply({ today, list: list.results, taken: (await taken()).map(({ spot, from, to }) => ({ spot, from, to })), waiting: n.n }); // never kept: a shop must see today's free days before it pays
  }
  // The main banners of today for the next build. Those still to come stay private.
  if (what === 'posters' && !post) {
    await setup();
    const list = (await db.prepare('SELECT id, spot, name, url, start AS "from", stop AS "to", v FROM posters WHERE start <= ?1 AND stop >= ?1 ORDER BY id').bind(today).all()).results;
    return reply({ stamp: stampOf(list), list });
  }
  if (what === 'poster' && !post) {
    await setup();
    const s = await db.prepare('SELECT start, stop, data FROM posters WHERE id = ?').bind(url.searchParams.get('id') || '').first();
    if (!s || (!(s.start <= today && today <= s.stop) && !(await who())?.editor)) return reply({ error: 'gone' }, 404);
    return new Response(Uint8Array.from(atob(s.data), (c) => c.charCodeAt(0)), { headers: { 'content-type': 'image/jpeg', 'x-content-type-options': 'nosniff', 'cache-control': 'no-store' } });
  }
  // The editor's published stories for the next build, and those taken off again. Drafts never show here.
  if (what === 'stories' && !post) {
    await setup();
    const all = (await db.prepare('SELECT * FROM stories WHERE at IS NOT NULL ORDER BY at DESC').all()).results;
    return reply({ changed: Math.max(0, ...all.map((s) => s.edited)), gone: all.filter((s) => s.status === 2).map((s) => s.id),
      list: all.filter((s) => s.status === 1).map((s) => ({ id: s.id, title: s.title, body: s.body, section: s.section, district: s.district, top: s.top, by: s.writer, at: s.at, edited: s.edited, photo: s.photo ? { v: s.photo, w: s.w, h: s.h, by: s.photo_by } : null })) });
  }
  if (what === 'photo' && !post) {
    await setup();
    const s = await db.prepare('SELECT s.status, p.data FROM stories s JOIN story_photos p ON p.story = s.id WHERE s.id = ?').bind(url.searchParams.get('id') || '').first();
    if (!s || (s.status !== 1 && !(await who())?.editor)) return reply({ error: 'gone' }, 404);
    return new Response(Uint8Array.from(atob(s.data), (c) => c.charCodeAt(0)), { headers: { 'content-type': 'image/jpeg', 'x-content-type-options': 'nosniff', 'cache-control': 'no-store' } });
  }
  // The reader's photo of the day: today's, or else the last one of the past week.
  if (what === 'photoday' && !post) {
    await setup();
    const photo = await db.prepare('SELECT id, by, place, text, w, h, shown AS day FROM reader_photos WHERE status = 1 AND shown <= ? AND shown > ? ORDER BY shown DESC, at DESC LIMIT 1').bind(today, addDays(today, -7)).first();
    return reply({ photo }, 200, { 'cache-control': 'public, max-age=60' });
  }
  // The picture itself. Before its day only its sender and an editor can open it.
  if (what === 'pic' && !post) {
    await setup();
    const s = await db.prepare('SELECT status, shown, player, data FROM reader_photos WHERE id = ? AND status <> 2').bind(url.searchParams.get('id') || '').first();
    const open = s?.status === 1 && s.shown <= today, p = s && !open ? await who() : null;
    if (!s || !(open || p?.editor || p?.id === s.player)) return reply({ error: 'gone' }, 404);
    return new Response(Uint8Array.from(atob(s.data), (c) => c.charCodeAt(0)), { headers: { 'content-type': 'image/jpeg', 'x-content-type-options': 'nosniff', 'cache-control': open ? 'public, max-age=600' : 'no-store' } });
  }
  // Family notices and classifieds of today.
  if (what === 'notices' && !post) {
    await setup();
    const list = (page, most) => db.prepare('SELECT id, kind, info, phone, start, stop, votes, w, h FROM notices WHERE status = 1 AND page = ?1 AND start <= ?2 AND stop >= ?2 ORDER BY start DESC, at DESC LIMIT ?3').bind(page, today, most);
    const [family, small] = await db.batch([list('family', 100), list('small', 300)]);
    return reply({ family: family.results.map(openNotice), small: small.results.map(openNotice) }, 200, { 'cache-control': 'public, max-age=60' });
  }
  // The thank-you list: names an editor has allowed, never a payment number.
  if (what === 'chai' && !post) {
    await setup();
    const list = await db.prepare('SELECT name, cups FROM chais WHERE status = 1 AND day >= ? ORDER BY at DESC LIMIT 200').bind(addDays(today, -KEEP_CHAI)).all();
    return reply({ list: list.results }, 200, { 'cache-control': 'public, max-age=60' });
  }
  // One notice at its own address. The sender has the address from the start, so it also says how far things are.
  if (what === 'notice' && !post) {
    await setup();
    const n = await findNotice(db, url.searchParams.get('id'));
    if (isOpen(n, today)) return reply({ state: 'open', notice: openNotice(n) });
    if (!n || (n.status === 1 && today > lastDay(n))) return reply({ error: 'gone' }, 404);
    return reply({ state: ['waiting', 'soon', 'refused'][n.status], ...(n.status === 1 ? { from: n.start } : {}) });
  }
  if (what === 'noticepic' && !post) {
    await setup();
    const n = await findNotice(db, url.searchParams.get('id')), seen = isOpen(n, today);
    if (!n?.w || !(seen || (await who())?.editor)) return reply({ error: 'gone' }, 404);
    const { data } = await db.prepare('SELECT data FROM notices WHERE id = ?').bind(n.id).first();
    return new Response(Uint8Array.from(atob(data), (c) => c.charCodeAt(0)), { headers: { 'content-type': 'image/jpeg', 'x-content-type-options': 'nosniff', 'cache-control': seen ? 'public, max-age=600' : 'no-store' } });
  }
  if (what === 'login' && !post) {
    if (!clientId) return reply({ error: 'off' }, 503);
    const nonce = random();
    return new Response(null, { status: 302, headers: { location: signInUrl(clientId, `${url.origin}/play/`, nonce), 'set-cookie': cookie('nonce', nonce, 6e5), 'cache-control': 'no-store' } });
  }
  await setup();

  // One more visitor today. An address may count up to 20 times, because many phones share one.
  if (what === 'visitors' && post) {
    if (today < COUNT_FROM || /bot|crawl|spider|headless|lighthouse/i.test(request.headers.get('user-agent') || 'bot')) return reply({ ok: false });
    const v = await db.prepare('SELECT n FROM visits WHERE day = ?').bind(today).first();
    if (v?.n >= LIMITS.visitors || !await take(`at:${await address()}`, LIMITS.address)) return reply({ ok: false });
    await db.prepare('INSERT INTO visits (day, n) VALUES (?, 1) ON CONFLICT (day) DO UPDATE SET n = n + 1').bind(today).run();
    if (body.from === 'instagram') await db.prepare('INSERT INTO insta_visits (day, n) VALUES (?, 1) ON CONFLICT (day) DO UPDATE SET n = n + 1').bind(today).run();
    return reply({ ok: true });
  }

  // One payment is good for one thing only: an ad, a notice, a classified or a chai.
  const paidWith = (utr) => db.prepare('SELECT 1 FROM bookings WHERE utr = ?1 AND status <> 2 UNION ALL SELECT 1 FROM notices WHERE utr = ?1 AND status <> 2 UNION ALL SELECT 1 FROM chais WHERE utr = ?1 AND status <> 2').bind(utr).first();
  if (what === 'notice') {
    const editor = !!(await who())?.editor, b = checkNotice(body, noticePrices, districts, today, editor);
    if (b.error) return reply({ error: b.error, field: b.field }, 400);
    if (b.utr && await paidWith(b.utr)) return reply({ error: 'used' }, 409);
    if (!editor && (!await take(`nt:${await address()}`, LIMITS.noticesEach) || !await take('notices', LIMITS.notices))) return rest();
    const id = random().slice(0, 12);
    // Looks once more while saving, in case the same payment number has just been used.
    const r = await db.prepare(`INSERT INTO notices (id, day, page, kind, info, phone, sender, utr, amount, weeks, start, stop, at, w, h, data) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16
      WHERE NOT EXISTS (SELECT 1 FROM notices WHERE utr = ?8 AND status <> 2) AND NOT EXISTS (SELECT 1 FROM bookings WHERE utr = ?8 AND status <> 2)`)
      .bind(id, today, b.page, b.kind, JSON.stringify(b.info), b.phone, b.sender, b.utr || `hand${id}`, b.amount, b.weeks, b.from, b.to, now, b.photo?.w || 0, b.photo?.h || 0, b.photo?.data || '').run();
    return r.meta.changes ? reply({ ok: true, id, amount: b.amount }) : reply({ error: 'used' }, 409);
  }
  if (what === 'chai') {
    const editor = !!(await who())?.editor, b = checkChai(body, chaiPrice);
    if (b.error) return reply({ error: b.error }, 400);
    if (b.utr && await paidWith(b.utr)) return reply({ error: 'used' }, 409);
    if (!editor && (!await take(`ch:${await address()}`, LIMITS.chaisEach) || !await take('chais', LIMITS.chais))) return rest();
    const id = random().slice(0, 12);
    // Looks once more while saving, in case the button was pressed twice.
    const r = await db.prepare('INSERT INTO chais (id, day, name, utr, cups, amount, at) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7 WHERE NOT EXISTS (SELECT 1 FROM chais WHERE utr = ?4 AND status <> 2)').bind(id, today, b.name, b.utr || `${editor ? 'hand' : 'none'}${id}`, b.cups, b.amount, now).run();
    return r.meta.changes ? reply({ ok: true }) : reply({ error: 'used' }, 409);
  }
  if (what === 'book') {
    const b = checkBooking(body, prices, today);
    if (b.error) return reply({ error: b.error }, 400);
    if ((await taken()).some((x) => x.spot === b.spot && overlap(x, b.from, b.to))) return reply({ error: 'taken' }, 409);
    if (await paidWith(b.utr)) return reply({ error: 'used' }, 409);
    if (!await take(`ad:${await address()}`, LIMITS.bookingsEach) || !await take('ads', LIMITS.bookings)) return rest();
    const id = random().slice(0, 12);
    // Looks once more while saving, in case somebody else has just booked the same days.
    const r = await db.prepare(`INSERT INTO bookings (id, day, spot, name, url, phone, utr, amount, start, stop, at) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11
      WHERE NOT EXISTS (SELECT 1 FROM bookings WHERE (utr = ?7 AND status <> 2) OR EXISTS (SELECT 1 FROM notices WHERE utr = ?7 AND status <> 2) OR (spot = ?3 AND start <= ?10 AND stop >= ?9 AND (status = 1 OR (status = 0 AND day > ?12))))`)
      .bind(id, today, b.spot, b.name, b.url, b.phone, b.utr, b.amount, b.from, b.to, now, addDays(today, -HOLD)).run();
    return r.meta.changes ? reply({ ok: true, from: b.from, to: b.to, amount: b.amount }) : reply({ error: 'taken' }, 409);
  }

  if (what === 'login') {
    const number = await checkToken(body.token, { clientId, nonce: jar['__Host-nonce'], now, get });
    if (!number) return reply({ error: 'google' }, 401);
    const sub = await sha(`southexpress:${number}`), guest = await who();
    if (!await take(`in:${sub}`, LIMITS.logins)) return rest();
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
        db.prepare('UPDATE OR IGNORE guesses SET player = ? WHERE player = ?').bind(p.id, guest.id),
        db.prepare('DELETE FROM guesses WHERE player = ?').bind(guest.id),
        db.prepare('UPDATE OR IGNORE voices SET voter = ? WHERE voter = ?').bind(p.id, guest.id),
        db.prepare('UPDATE challenges SET player = ? WHERE player = ?').bind(p.id, guest.id),
        db.prepare('UPDATE OR IGNORE tries SET player = ? WHERE player = ?').bind(p.id, guest.id),
        db.prepare('DELETE FROM tries WHERE player = ?').bind(guest.id),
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
    if (!p) return reply({ member: false, games: {} });
    const plays = (await db.prepare('SELECT game, state, points FROM plays WHERE player = ? AND day = ?').bind(p.id, today).all()).results;
    const points = { day: p.day === today ? p.day_points : 0, week: p.week === week ? p.week_points : 0, all: p.total };
    const place = {};
    if (p.sub && p.nick) {
      const over = (where, col, n, ...v) => db.prepare(`SELECT COUNT(*) AS n FROM players WHERE nick IS NOT NULL AND ${where} (${col} > ? OR (${col} = ? AND at < ?))`).bind(...v, n, n, p.at);
      const r = await db.batch([over('day = ? AND', 'day_points', points.day, today), over('week = ? AND', 'week_points', points.week, week), over('', 'total', points.all)]);
      ['day', 'week', 'all'].forEach((k, i) => { if (points[k]) place[k] = r[i].results[0].n + 1; });
    }
    const [guesses, voices, reports, waiting, dares] = await db.batch([
      db.prepare('SELECT q, pick, points FROM guesses WHERE player = ? AND day >= ?').bind(p.id, addDays(today, -14)),
      db.prepare('SELECT report FROM voices WHERE voter = ?').bind(p.id),
      db.prepare('SELECT text, place, status FROM reports WHERE player = ? ORDER BY at DESC LIMIT 3').bind(p.id),
      db.prepare('SELECT (SELECT COUNT(*) FROM reports WHERE status = 0) + (SELECT COUNT(*) FROM bookings WHERE status = 0) + (SELECT COUNT(*) FROM reader_photos WHERE status = 0) + (SELECT COUNT(*) FROM notices WHERE status = 0) + (SELECT COUNT(*) FROM chais WHERE status = 0) AS n'),
      db.prepare('SELECT c.id, c.game, c.score, t.score AS theirs, p.nick FROM (SELECT * FROM challenges WHERE player = ? ORDER BY at DESC LIMIT 3) c LEFT JOIN tries t ON t.challenge = c.id LEFT JOIN players p ON p.id = t.player ORDER BY c.at DESC, t.score DESC LIMIT 30').bind(p.id),
    ]);
    return reply({ member: !!p.sub, nick: p.nick, points, place, games: Object.fromEntries(plays.filter((x) => !x.game.startsWith('c:')).map((x) => [x.game, x.points])), district: p.district, challenges: dares.results, guesses: guesses.results, voices: voices.results.map((x) => x.report), reports: reports.results, ...(p.editor ? { waiting: waiting.results[0].n } : {}) });
  }
  // The private learning game.
  if (what === 'grade1') return grade1({ request, db, post, body, now, reply, today, take, address, editor: async () => !!(await who())?.editor });
  // Visitor numbers, today's too. Only an editor sees them (/visitors/).
  if (what === 'visitors' && !post) {
    if (!(await who())?.editor) return reply({ error: 'unknown' }, 404);
    const [all, last] = await db.batch([db.prepare('SELECT MIN(day) AS first, COALESCE(SUM(n), 0) AS n FROM visits'), db.prepare('SELECT day, n FROM visits WHERE day > ?').bind(addDays(today, -30))]);
    const has = Object.fromEntries(last.results.map((x) => [x.day, x.n])), days = [];
    for (let d = 0; d < 30 && addDays(today, -d) >= (all.results[0].first || today); d++) days.push([addDays(today, -d), has[addDays(today, -d)] || 0]);
    const insta = await db.prepare('SELECT COALESCE(SUM(n), 0) AS total, COALESCE(SUM(CASE WHEN day = ?1 THEN n END), 0) AS today, COALESCE(SUM(CASE WHEN day > ?2 THEN n END), 0) AS month FROM insta_visits').bind(today, addDays(today, -30)).first();
    return reply({ since: all.results[0].first, total: all.results[0].n, days, insta });
  }
  // Writing stories, for editors only.
  if (what === 'write') {
    if (!(await who())?.editor) return reply({ error: 'unknown' }, 404);
    if (!post) return reply({ list: (await db.prepare('SELECT id, status, title, body, section, district, top, writer AS "by", photo, photo_by AS photoBy, at, edited FROM stories ORDER BY edited DESC LIMIT 200').all()).results });
    const old = body.id === undefined ? null : typeof body.id === 'string' && await db.prepare('SELECT id, status, at, photo, w, h FROM stories WHERE id = ?').bind(body.id).first();
    if (old === false || (body.id !== undefined && !old)) return reply({ error: 'gone' }, 404);
    if (body.act === 'remove') {
      if (!old) return reply({ error: 'gone' }, 404);
      // A story that was online keeps its row, so that the site knows to take it off. A draft really goes.
      await db.batch(old.at ? [db.prepare('UPDATE stories SET status = 2, edited = ? WHERE id = ?').bind(now, old.id)] : [db.prepare('DELETE FROM stories WHERE id = ?').bind(old.id), db.prepare('DELETE FROM story_photos WHERE story = ?').bind(old.id)]);
      return reply({ ok: true });
    }
    if (body.act !== 'draft' && body.act !== 'publish') return reply({ error: 'unknown' }, 400);
    const publish = body.act === 'publish';
    if (old?.status === 1 && !publish) return reply({ error: 'live' }, 409);
    const s = checkStory(body, sections, districts, publish);
    if (s.error) return reply({ error: s.error }, 400);
    const id = old?.id || `${today.replaceAll('-', '')}-${random().slice(0, 8)}`;
    const [photo, w, h] = s.photo ? [now, s.photo.w, s.photo.h] : s.photo === null ? [0, null, null] : [old?.photo || 0, old?.w ?? null, old?.h ?? null];
    await db.batch([
      db.prepare(`INSERT INTO stories (id, status, title, body, section, district, top, writer, photo, w, h, photo_by, at, edited) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)
        ON CONFLICT (id) DO UPDATE SET status = ?2, title = ?3, body = ?4, section = ?5, district = ?6, top = ?7, writer = ?8, photo = ?9, w = ?10, h = ?11, photo_by = ?12, at = ?13, edited = ?14`)
        .bind(id, publish ? 1 : old?.status || 0, s.title, s.body, s.section, s.district, s.top, s.by, photo, w, h, s.photoBy, old?.at ?? (publish ? now : null), now),
      ...(s.photo ? [db.prepare('INSERT INTO story_photos (story, data) VALUES (?1, ?2) ON CONFLICT (story) DO UPDATE SET data = ?2').bind(id, s.photo.data)] : s.photo === null ? [db.prepare('DELETE FROM story_photos WHERE story = ?').bind(id)] : []),
    ]);
    return reply({ ok: true, id });
  }
  // Selling the main banner places, for editors only.
  if (what === 'sell') {
    if (!(await who())?.editor) return reply({ error: 'unknown' }, 404);
    // `hand`: put in by hand in content/banners.json, so they can't be changed here.
    const hand = Object.keys(BANNERS).flatMap((spot) => [facts.banners?.[spot]].flat().filter((a) => a?.from && a?.to).map((a) => ({ spot, name: a.name, from: a.from, to: a.to, hand: true })));
    if (!post) return reply({ today, list: [...hand.filter((a) => a.to >= today), ...(await db.prepare('SELECT id, spot, name, url, start AS "from", stop AS "to", v FROM posters WHERE stop >= ? ORDER BY start').bind(addDays(today, -KEEP_ENDED)).all()).results] });
    const old = body.id === undefined ? null : typeof body.id === 'string' && await db.prepare('SELECT id, spot, start AS "from" FROM posters WHERE id = ?').bind(body.id).first();
    if (body.id !== undefined && !old) return reply({ error: 'gone' }, 404);
    if (body.act === 'remove') {
      if (!old) return reply({ error: 'gone' }, 404);
      await db.prepare('DELETE FROM posters WHERE id = ?').bind(old.id).run();
      return reply({ ok: true });
    }
    if (body.act !== 'save') return reply({ error: 'unknown' }, 400);
    const a = checkPoster(body, today, old);
    if (a.error) return reply({ error: a.error }, 400);
    const id = old?.id || random().slice(0, 12);
    const others = async () => [...hand.filter((x) => x.spot === a.spot), ...(await db.prepare('SELECT start AS "from", stop AS "to" FROM posters WHERE spot = ? AND id <> ? AND stop >= ?').bind(a.spot, id, today).all()).results];
    const full = async () => { const list = await others(), hit = clashes(list, a.from, a.to).sort((x, y) => (x.from < y.from ? -1 : 1))[0]; return hit && reply({ error: 'taken', from: hit.from, till: takenTill(list, hit.from) }, 409); };
    const no = await full();
    if (no) return no;
    // Looks once more while saving, in case the same days were filled from another phone just now.
    const free = 'NOT EXISTS (SELECT 1 FROM posters WHERE spot = ?2 AND id <> ?1 AND start <= ?6 AND stop >= ?5)';
    const r = old
      ? await db.prepare(`UPDATE posters SET name = ?3, url = ?4, start = ?5, stop = ?6, v = ?7, data = COALESCE(?8, data) WHERE id = ?1 AND spot = ?2 AND ${free}`).bind(id, a.spot, a.name, a.url, a.from, a.to, now, a.photo ?? null).run()
      : await db.prepare(`INSERT INTO posters (id, spot, name, url, start, stop, v, data) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8 WHERE ${free}`).bind(id, a.spot, a.name, a.url, a.from, a.to, now, a.photo).run();
    return r.meta.changes ? reply({ ok: true, id }) : (await full()) || reply({ error: 'gone' }, 409);
  }
  // The editor's desk. To everybody else it does not exist.
  if (what === 'desk') {
    const p = await who();
    if (!p?.editor) return reply({ error: 'unknown' }, 404);
    if (post && body.ad !== undefined) {
      const b = typeof body.ad === 'string' && await db.prepare('SELECT id, spot, start, stop FROM bookings WHERE id = ?').bind(body.ad).first();
      if (!b) return reply({ error: 'gone' }, 404);
      if (body.act === 'refuse') { await db.prepare('UPDATE bookings SET status = 2 WHERE id = ?').bind(b.id).run(); return reply({ ok: true }); }
      if (body.act !== 'show') return reply({ error: 'unknown' }, 400);
      // Allowed late: the shop still gets all the days it paid for.
      const late = Math.max(0, Math.round((Date.parse(addDays(today, 1)) - Date.parse(b.start)) / 864e5)), from = addDays(b.start, late), to = addDays(b.stop, late);
      if ((await taken(b.id)).some((x) => x.sure && x.spot === b.spot && overlap(x, from, to))) return reply({ error: 'taken' }, 409);
      const r = await db.prepare('UPDATE bookings SET status = 1, start = ?2, stop = ?3 WHERE id = ?1 AND status = 0').bind(b.id, from, to).run();
      return r.meta.changes ? reply({ ok: true, from, to }) : reply({ error: 'gone' }, 409);
    }
    if (post && body.notice !== undefined) {
      const n = typeof body.notice === 'string' && await db.prepare('SELECT id, start, weeks FROM notices WHERE id = ? AND status <> 2').bind(body.notice).first();
      if (!n) return reply({ error: 'gone' }, 404);
      // A refused one loses its words and picture at once; what was paid stays, for the refund.
      if (body.act === 'refuse') { await db.prepare("UPDATE notices SET status = 2, info = '{}', data = '', w = 0, h = 0 WHERE id = ?").bind(n.id).run(); return reply({ ok: true }); }
      if (body.act !== 'show') return reply({ error: 'unknown' }, 400);
      const { from, to } = daysFor(n, today);
      const r = await db.prepare('UPDATE notices SET status = 1, start = ?2, stop = ?3 WHERE id = ?1 AND status = 0').bind(n.id, from, to).run();
      return r.meta.changes ? reply({ ok: true, from, to }) : reply({ error: 'gone' }, 409);
    }
    if (post && body.chai !== undefined) {
      if (typeof body.chai !== 'string' || !['show', 'refuse'].includes(body.act)) return reply({ error: 'unknown' }, 400);
      const r = await db.prepare(body.act === 'show' ? 'UPDATE chais SET status = 1 WHERE id = ? AND status = 0' : "UPDATE chais SET status = 2, name = '' WHERE id = ? AND status <> 2").bind(body.chai).run();
      return r.meta.changes ? reply({ ok: true }) : reply({ error: 'gone' }, 404);
    }
    if (post && body.photo !== undefined) {
      if (typeof body.photo !== 'string' || !['show', 'refuse'].includes(body.act)) return reply({ error: 'unknown' }, 400);
      // One photo a day: an allowed one gets the first day after those already allowed.
      const r = body.act === 'show'
        ? await db.prepare("UPDATE reader_photos SET status = 1, shown = MAX(?2, COALESCE((SELECT date(MAX(shown), '+1 day') FROM reader_photos WHERE status = 1), ?2)) WHERE id = ?1 AND status = 0").bind(body.photo, today).run()
        : await db.prepare("UPDATE reader_photos SET status = 2, data = '' WHERE id = ? AND status <> 2").bind(body.photo).run();
      return r.meta.changes ? reply({ ok: true }) : reply({ error: 'gone' }, 404);
    }
    if (post) {
      const to = { show: 1, refuse: 2, solved: 3 }[body.act];
      if (!to || typeof body.id !== 'string') return reply({ error: 'unknown' }, 400);
      const r = await db.prepare('UPDATE reports SET status = ? WHERE id = ?').bind(to, body.id).run();
      return r.meta.changes ? reply({ ok: true }) : reply({ error: 'gone' }, 404);
    }
    const list = await db.prepare('SELECT id, day, district, kind, place, text, status, votes FROM reports WHERE status <> 2 ORDER BY status, at DESC LIMIT 200').all();
    const ads = await db.prepare('SELECT id, day, spot, name, url, phone, utr, amount, start AS "from", stop AS "to", status FROM bookings WHERE status <> 2 AND (status = 0 OR stop >= ?) ORDER BY status, start LIMIT 100').bind(today).all();
    const photos = await db.prepare('SELECT id, day, by, place, text, w, h, status, shown FROM reader_photos WHERE status = 0 OR (status = 1 AND shown > ?) ORDER BY status, shown DESC, at LIMIT 100').bind(addDays(today, -7)).all();
    const notices = await db.prepare('SELECT id, day, kind, info, phone, sender, utr, amount, weeks, start, stop, status, votes, w, h FROM notices WHERE status = 0 OR (status = 1 AND stop >= ?) ORDER BY status, at LIMIT 200').bind(today).all();
    const chais = await db.prepare('SELECT id, day, name, utr, cups, amount, status, at FROM chais WHERE status = 0 OR (status = 1 AND day >= ?) ORDER BY status, at DESC LIMIT 200').bind(addDays(today, -KEEP_CHAI)).all();
    return reply({ list: list.results, chais: chais.results, ads: ads.results, photos: photos.results, notices: notices.results.map((n) => ({ ...openNotice(n), day: n.day, phone: n.phone, sender: n.sender, utr: n.utr, amount: n.amount, weeks: n.weeks, status: n.status })) });
  }
  // A reader's own photos, so that they can follow them and take them back.
  if (what === 'snap' && !post) {
    const p = await who();
    return reply({ member: !!p?.sub, list: p?.sub ? (await db.prepare('SELECT id, by, place, status, shown FROM reader_photos WHERE player = ? ORDER BY at DESC LIMIT 20').bind(p.id).all()).results : [] });
  }
  if (!post) return reply({ error: 'unknown' }, 404);

  // Every game gets a fresh seed from here. Its moves come back, and are played again to find the score.
  if (Object.hasOwn(ARCADE, what)) {
    // A challenge game has the challenger's seed. It can be practised, so it gives no points.
    const c = body.c === undefined ? null : await findChallenge(db, body.c);
    if (body.c !== undefined && c?.game !== what) return reply({ error: 'gone' }, 404);
    const extra = {}, p = await someone(extra);
    if (!p) return rest();
    const key = c ? `c:${c.id}` : what, old = await load(p.id, key), next = { seed: c ? c.seed : seedOf(), at: now, best: old?.state.best || 0, last: old?.state.last };
    if (c && !old) await db.prepare('DELETE FROM plays WHERE player = ? AND day < ?').bind(p.id, addDays(today, -KEEP)).run();
    if (body.moves === undefined) return await save(p.id, key, old, next, old?.points || 0) ? reply({ seed: next.seed }, 200, extra) : reply({ error: 'again' }, 409, extra);
    if (!old || body.seed !== old.state.seed) return reply({ error: 'day' }, 409, extra);
    const r = ARCADE[what].replay(old.state.seed, body.moves);
    // Nobody finishes sooner than the game itself takes; three seconds are for clocks that differ.
    if (!r || r.steps * 1000 / 60 > now - old.state.at + 3000) return reply({ error: 'answer' }, 400, extra);
    next.best = Math.max(next.best, r.score);
    // What this player may send to a friend: the game just finished.
    next.last = { id: random().slice(0, 12), seed: old.state.seed, score: r.score };
    const points = c ? 0 : Math.max(old.points, ARCADE[what].points(r.score));
    if (!await save(p.id, key, old, next, points)) return reply({ error: 'again' }, 409, extra);
    if (c && p.id !== c.player) await db.prepare('INSERT INTO tries (challenge, player, score, at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT DO UPDATE SET score = ?3, at = ?4 WHERE score < ?3').bind(c.id, p.id, r.score, now).run();
    return reply({ seed: next.seed, dare: next.last.id, ...(c ? { beat: c.score } : {}), score: r.score, best: next.best, points, more: points > old.points, member: !!p.sub }, 200, extra);
  }

  // Sends the game just finished to friends. The same request twice changes nothing.
  if (what === 'challenge') {
    const p = await who(), key = body.c === undefined ? body.game : `c:${body.c}`;
    if (!p || !Object.hasOwn(ARCADE, body.game) || typeof key !== 'string') return reply({ error: 'unknown' }, 400);
    const last = (await load(p.id, key))?.state.last;
    if (!last || last.id !== body.id) return reply({ error: 'gone' }, 409);
    if (!(p.sub ? await take(p.id, LIMITS.member) : await take('guests', LIMITS.guests))) return rest();
    await db.prepare('INSERT OR IGNORE INTO challenges (id, day, player, game, seed, score, at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(last.id, today, p.id, body.game, last.seed, last.score, now).run();
    return reply({ ok: true });
  }

  // The dialect game and the hidden object: once a day each, and the first answer counts.
  if (what === 'dialect' || what === 'hidden') {
    if (body.day !== today) return reply({ error: 'day' }, 409);
    const points = what === 'dialect' ? scoreOf(today, body.picks) : body.hint ? HINTED : FOUND;
    if (points === null) return reply({ error: 'answer' }, 400);
    const extra = {}, p = await someone(extra);
    if (!p) return rest();
    const old = await load(p.id, what);
    if (old || !await save(p.id, what, null, what === 'dialect' ? body.picks : 1, points)) return reply({ points: (old || await load(p.id, what)).points, member: !!p.sub, again: true }, 200, extra);
    return reply({ points, member: !!p.sub }, 200, extra);
  }
  if (what === 'guess') {
    const x = questions(facts, now).find((y) => y.q === body.q);
    if (!x?.open) return reply({ error: 'closed' }, 409);
    if (!fits(x, body.pick)) return reply({ error: 'answer' }, 400);
    const extra = {}, p = await someone(extra);
    if (!p) return rest();
    // The answer may already be there when a match is moved or its entry corrected.
    const r = await db.prepare('INSERT INTO guesses (player, q, pick, day, at) SELECT ?1, ?2, ?3, ?4, ?5 WHERE NOT EXISTS (SELECT 1 FROM answers WHERE q = ?2) ON CONFLICT (player, q) DO UPDATE SET pick = excluded.pick, at = excluded.at').bind(p.id, x.q, body.pick, today, now).run();
    return r.meta.changes ? reply({ pick: body.pick, member: !!p.sub }, 200, extra) : reply({ error: 'closed' }, 409, extra);
  }
  // A good wish or a tribute under a family notice, one from each reader.
  if (what === 'wish') {
    const n = await findNotice(db, typeof body.id === 'string' ? body.id : '');
    if (!isOpen(n, today) || NOTICES[n.kind].page !== 'family') return reply({ error: 'gone' }, 409);
    const extra = {}, p = await someone(extra);
    if (!p) return rest();
    const r = await db.batch([
      db.prepare('INSERT OR IGNORE INTO wishes (notice, voter) VALUES (?, ?)').bind(n.id, p.id),
      db.prepare('UPDATE notices SET votes = (SELECT COUNT(*) FROM wishes WHERE notice = ?1) WHERE id = ?1').bind(n.id),
      db.prepare('SELECT votes FROM notices WHERE id = ?').bind(n.id),
    ]);
    return reply({ votes: r[2].results[0].votes }, 200, extra);
  }
  if (what === 'too') {
    const c = typeof body.id === 'string' && await db.prepare('SELECT id, player FROM reports WHERE id = ? AND status = 1').bind(body.id).first();
    if (!c) return reply({ error: 'gone' }, 409);
    const extra = {}, p = await someone(extra);
    if (!p) return rest();
    if (p.id === c.player) return reply({ error: 'own' }, 409, extra);
    const r = await db.batch([
      db.prepare('INSERT OR IGNORE INTO voices (report, voter) VALUES (?, ?)').bind(c.id, p.id),
      db.prepare('UPDATE reports SET votes = (SELECT COUNT(*) FROM voices WHERE report = ?1) WHERE id = ?1').bind(c.id),
      db.prepare('SELECT votes FROM reports WHERE id = ?').bind(c.id),
    ]);
    return reply({ votes: r[2].results[0].votes }, 200, extra);
  }

  const p = await who();
  if (!p?.sub) return reply({ error: 'signin' }, 401);
  if (what === 'report') {
    const c = checkReport(body, districts);
    if (c.error) return reply({ error: c.error }, 400);
    if (!await take(p.id, LIMITS.member)) return rest();
    // Three a day from one reader, and never more waiting than an editor can read.
    const r = await db.prepare('INSERT INTO reports (id, day, player, district, kind, place, text, at) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8 WHERE (SELECT COUNT(*) FROM reports WHERE player = ?3 AND day = ?2) < 3 AND (SELECT COUNT(*) FROM reports WHERE status = 0) < 300').bind(random().slice(0, 16), today, p.id, c.district, c.kind, c.place, c.text, now).run();
    return r.meta.changes ? reply({ ok: true }) : reply({ error: 'tries' }, 429);
  }
  if (what === 'snap') {
    const s = checkSnap(body);
    if (s.error) return reply({ error: s.error }, 400);
    if ((await db.prepare('SELECT COUNT(*) AS n FROM reader_photos WHERE status = 0').first()).n >= LIMITS.photosWaiting) return reply({ error: 'full' }, 429);
    if (!await take(`photo:${p.id}`, LIMITS.photosEach)) return reply({ error: 'tries' }, 429);
    await db.prepare('INSERT INTO reader_photos (id, day, player, by, place, text, w, h, at, data) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(random().slice(0, 16), today, p.id, s.by, s.place, s.text, s.w, s.h, now, s.data).run();
    return reply({ ok: true });
  }
  // The sender takes a photo back, also one that is already on the front page.
  if (what === 'unsnap') {
    const r = await db.prepare('DELETE FROM reader_photos WHERE id = ? AND player = ?').bind(typeof body.id === 'string' ? body.id : '', p.id).run();
    return r.meta.changes ? reply({ ok: true }) : reply({ error: 'gone' }, 404);
  }
  if (what === 'nick') {
    const n = checkName(body.nick);
    if (n.error) return reply({ error: n.error }, 400);
    if (!await take(p.id, LIMITS.member)) return rest();
    try { await db.prepare('UPDATE players SET nick = ?, nick_key = ? WHERE id = ?').bind(n.nick, n.key, p.id).run(); } catch (e) { if (/UNIQUE/i.test(e.message)) return reply({ error: 'taken' }, 409); throw e; }
    return reply({ nick: n.nick });
  }
  if (what === 'home') {
    if (!p.sub || !p.nick) return reply({ error: 'member' }, 403);
    if (!districts.includes(body.district)) return reply({ error: 'answer' }, 400);
    if (!await take(p.id, LIMITS.member)) return rest();
    await db.prepare('UPDATE players SET district = ? WHERE id = ?').bind(body.district, p.id).run();
    return reply({ ok: true });
  }
  if (what === 'logout') {
    await db.prepare('DELETE FROM sessions WHERE id = ?').bind(p.session).run();
    return reply({ ok: true }, 200, { 'set-cookie': cookie('play', '', 0) });
  }
  if (what === 'delete') {
    await db.batch([db.prepare('DELETE FROM wishes WHERE voter = ?').bind(p.id), db.prepare('DELETE FROM hearts WHERE voter = ? OR caption IN (SELECT id FROM captions WHERE player = ?)').bind(p.id, p.id), db.prepare('DELETE FROM captions WHERE player = ?').bind(p.id), db.prepare('DELETE FROM guesses WHERE player = ?').bind(p.id), db.prepare('DELETE FROM voices WHERE voter = ?1 OR report IN (SELECT id FROM reports WHERE player = ?1)').bind(p.id), db.prepare('DELETE FROM reports WHERE player = ?').bind(p.id), db.prepare('DELETE FROM reader_photos WHERE player = ?').bind(p.id), db.prepare('DELETE FROM editors WHERE player = ?').bind(p.id), db.prepare('DELETE FROM tries WHERE player = ?1 OR challenge IN (SELECT id FROM challenges WHERE player = ?1)').bind(p.id), db.prepare('DELETE FROM challenges WHERE player = ?').bind(p.id), db.prepare('DELETE FROM plays WHERE player = ?').bind(p.id), db.prepare('DELETE FROM sessions WHERE player = ?').bind(p.id), db.prepare('DELETE FROM players WHERE id = ?').bind(p.id)]);
    return reply({ ok: true }, 200, { 'set-cookie': cookie('play', '', 0) });
  }
  return reply({ error: 'unknown' }, 404);
}
