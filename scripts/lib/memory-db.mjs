// Cloudflare D1's calls on Node's own SQLite, for tests and the local site.
import { DatabaseSync } from 'node:sqlite';
export function memoryDb() {
  const db = new DatabaseSync(':memory:');
  const prepare = (sql, values = []) => {
    const all = () => { const s = db.prepare(sql), reads = /^\s*SELECT/i.test(sql); return reads ? { results: s.all(...values).map((r) => ({ ...r })), meta: { changes: 0 } } : { results: [], meta: { changes: Number(s.run(...values).changes) } }; };
    return { bind: (...v) => prepare(sql, v), all: async () => all(), run: async () => all(), first: async () => all().results[0] ?? null, now: all };
  };
  return { prepare: (s) => prepare(s), batch: async (list) => { db.exec('BEGIN'); try { const r = list.map((s) => s.now()); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } } };
}
