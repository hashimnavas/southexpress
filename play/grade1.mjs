// The private learning game at /grade1/: a 6-digit code opens it once on each tablet, and the progress is kept here. README "Grade 1 game".
import { clean, fresh, merge } from '../static/grade1/rules.js';
export const GRADE1 = [
  // k: 'code' (salt and fingerprint) or 'progress'.
  'CREATE TABLE IF NOT EXISTS grade1 (k TEXT PRIMARY KEY, v TEXT NOT NULL) WITHOUT ROWID',
  'CREATE TABLE IF NOT EXISTS grade1_tablets (id TEXT PRIMARY KEY, until INTEGER NOT NULL) WITHOUT ROWID',
];
export const WRONG = { each: 8, all: 60 }; // wrong codes a day, for one address and for everybody
const AGE = 390 * 864e5, hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const random = () => hex(crypto.getRandomValues(new Uint8Array(24)));
const token = (request) => (request.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-grade1=([0-9a-f]{48})(?:;|$)/)?.[1];
export async function opened(request, db, now = Date.now()) {
  const t = token(request); if (!t) return false;
  try { return !!(await db.prepare('SELECT 1 AS ok FROM grade1_tablets WHERE id = ? AND until > ?').bind(await sha(t), now).first()); } catch (e) { if (/no such table/i.test(e.message)) return false; throw e; }
}
export async function grade1({ request, db, post, body, now, reply, editor, take, address, today }) {
  const row = async (k) => (await db.prepare('SELECT v FROM grade1 WHERE k = ?').bind(k).first())?.v;
  const put = (k, v) => db.prepare('INSERT INTO grade1 (k, v) VALUES (?1, ?2) ON CONFLICT (k) DO UPDATE SET v = ?2').bind(k, v);
  const progress = async () => { const v = await row('progress'); return v ? clean(JSON.parse(v)) : fresh(); };
  const enter = async (more) => {
    const t = random();
    await db.batch([db.prepare('DELETE FROM grade1_tablets WHERE until < ?').bind(now), db.prepare('INSERT INTO grade1_tablets (id, until) VALUES (?, ?)').bind(await sha(t), now + AGE)]);
    return reply({ open: true, ...more }, 200, { 'set-cookie': `__Host-grade1=${t}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${AGE / 1000}` });
  };
  const open = await opened(request, db, now);
  if (!post) return reply({ open, set: !!(await row('code')), editor: await editor(), ...(open ? { progress: await progress() } : {}) });
  if (body.do === 'code') {
    if (!(await editor())) return reply({ error: 'unknown' }, 404);
    if (!/^\d{6}$/.test(body.code || '') || /^(\d)\1+$/.test(body.code) || ['123456', '654321'].includes(body.code)) return reply({ error: 'easy' }, 400);
    const salt = random();
    // A new code closes the game on every tablet.
    await db.batch([put('code', `${salt}:${await sha(salt + body.code)}`), db.prepare('DELETE FROM grade1_tablets')]);
    return enter({});
  }
  // 'check' asks for the code again before the parents' page opens.
  if (body.do === 'open' || (body.do === 'check' && open)) {
    const [salt, code] = ((await row('code')) || '').split(':'); if (!code) return reply({ error: 'unset' }, 409);
    const at = `grade1:${await address()}`, used = async (who) => (await db.prepare('SELECT n FROM limits WHERE day = ? AND who = ?').bind(today, who).first())?.n || 0;
    if ((await used(at)) >= WRONG.each || (await used('grade1')) >= WRONG.all) return reply({ error: 'wait' }, 429);
    // Counted before the code is looked at, so that many tries at the same moment don't slip through.
    if (!(await take(at, WRONG.each)) || !(await take('grade1', WRONG.all))) return reply({ error: 'wait' }, 429);
    if (await sha(salt + String(body.code)) !== code) return reply({ error: 'wrong' }, 403);
    await db.prepare('UPDATE limits SET n = n - 1 WHERE day = ? AND who IN (?, ?)').bind(today, at, 'grade1').run();
    return body.do === 'check' ? reply({ open }) : enter({});
  }
  if (!open) return reply({ error: 'locked' }, 403);
  if (body.do === 'save') {
    const old = await progress(), all = merge(old, body.progress), text = JSON.stringify(all);
    if (text !== JSON.stringify(old)) await put('progress', text).run();
    return reply({ progress: all });
  }
  return reply({ error: 'unknown' }, 404);
}
// Hands out the game's files to opened tablets only; everybody else gets the lock.
const FREE = /^\/grade1\/(lock\/|lock\.js|style\.css|app\.webmanifest|icon-\d+\.png|f\/[\w-]+\.woff2|p\/locked\.svg)$/;
const CSP = "default-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
export async function gate(request, db, asset) {
  const url = new URL(request.url); let path = url.pathname;
  if (path === '/grade1') return Response.redirect(`${url.origin}/grade1/`, 302);
  const ok = await opened(request, db), home = path === '/grade1/';
  if (!ok && !home && !FREE.test(path)) return new Response('Locked', { status: 404, headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
  if (!ok && home) path = '/grade1/lock/';
  const r = await asset(new URL(path, url.origin)), h = new Headers(r.headers);
  for (const [k, v] of Object.entries({ 'cache-control': home ? 'no-store' : 'no-cache', 'x-robots-tag': 'noindex, nofollow', 'x-open': ok ? '1' : '0', 'content-security-policy': CSP, 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY' })) h.set(k, v);
  return new Response(r.body, { status: r.status, headers: h });
}
