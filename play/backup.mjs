// A copy of the players, scores and reports once a week, in a second database (BACKUP). The last five weeks stay.
// The first visitor of the week sets it off. Each piece is a JSON list of rows, up to SIZE rows; see README "Backup".
import { addDays, weekStart } from './day.mjs';
export const TABLES = {
  players: ['id', 'sub', 'nick', 'nick_key', 'joined', 'base', 'day', 'day_points', 'week', 'week_points', 'total', 'at', 'district'],
  plays: ['player', 'day', 'game', 'state', 'points'],
  guesses: ['player', 'q', 'pick', 'day', 'at', 'points'],
  answers: ['q', 'answer', 'about', 'day', 'at'],
  reports: ['id', 'day', 'player', 'district', 'kind', 'place', 'text', 'status', 'votes', 'at'],
  voices: ['report', 'voter'],
  editors: ['player'],
  visits: ['day', 'n'],
  insta_visits: ['day', 'n'],
  bookings: ['id', 'day', 'spot', 'name', 'url', 'phone', 'utr', 'amount', 'start', 'stop', 'status', 'at'],
  grade1: ['k', 'v'],
  // Without the pictures.
  notices: ['id', 'day', 'page', 'kind', 'info', 'phone', 'sender', 'utr', 'amount', 'weeks', 'start', 'stop', 'status', 'votes', 'at', 'w', 'h'],
  chais: ['id', 'day', 'name', 'utr', 'cups', 'amount', 'status', 'at'],
  // Without the pictures: those that have run are in the repository.
  posters: ['id', 'spot', 'name', 'url', 'start', 'stop', 'v'],
};
const SIZE = 2000, WEEKS = 5, HOUR = 36e5;
const TABLE = 'CREATE TABLE IF NOT EXISTS copies (week TEXT NOT NULL, name TEXT NOT NULL, part INTEGER NOT NULL, rows TEXT NOT NULL, PRIMARY KEY (week, name, part))';

export async function copy(db, store, today, now) {
  if (!store) return false;
  const week = weekStart(today);
  await store.prepare(TABLE).run();
  if (await store.prepare("SELECT 1 FROM copies WHERE week = ? AND name = 'done'").bind(week).first()) return false;
  // Only one visitor does the work; if it broke off, another tries again after an hour.
  const mine = await store.prepare("INSERT INTO copies (week, name, part, rows) VALUES (?1, 'start', 0, ?2) ON CONFLICT DO UPDATE SET rows = ?2 WHERE CAST(rows AS INTEGER) < ?3").bind(week, String(now), now - HOUR).run();
  if (mine.meta.changes !== 1) return false;
  const counts = {};
  for (const [name, columns] of Object.entries(TABLES)) {
    counts[name] = 0;
    for (let part = 0; ; part++) {
      // The database makes the text itself, which costs the site almost no time.
      const r = await db.prepare(`SELECT COUNT(*) AS n, json_group_array(json(line)) AS rows FROM (SELECT json_array(${columns.join(', ')}) AS line FROM ${name} ORDER BY ${columns[0]}, ${columns[1] || columns[0]}, ${columns[2] || columns[0]} LIMIT ${SIZE} OFFSET ${part * SIZE})`).first();
      if (r.n) await store.prepare('INSERT OR REPLACE INTO copies (week, name, part, rows) VALUES (?, ?, ?, ?)').bind(week, name, part, r.rows).run();
      counts[name] += r.n;
      if (r.n < SIZE) break;
    }
  }
  await store.batch([
    store.prepare("INSERT OR REPLACE INTO copies (week, name, part, rows) VALUES (?, 'done', 0, ?)").bind(week, JSON.stringify(counts)),
    store.prepare('DELETE FROM copies WHERE week < ?').bind(addDays(week, -7 * (WEEKS - 1))),
  ]);
  return true;
}
