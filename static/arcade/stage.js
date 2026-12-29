// Runs one game in a place on the page: canvas, score, start and end cards, keys and taps.
import { sound } from './kit.js';
const W = 480, H = 640, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
let active = null;
const icon = (d) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); s.append(p); return s; };
const PAUSE = 'M7 5h3.500v14H7zM13.500 5H17v14h-3.500z', FULL = 'M4 4h6v2.500H6.500V10H4zM14 4h6v6h-2.500V6.500H14zM4 14h2.500v3.500H10V20H4zM17.500 14H20v6h-6v-2.500h3.500z', SMALL = 'M7.500 4H10v6H4V7.500h3.500zM14 4h2.500v3.500H20V10h-6zM4 14h6v6H7.500v-3.500H4zM14 14h6v2.500h-3.500V20H14z';
export function stage(host, game, { seed = async () => (Math.random() * 1e9) | 0, onEnd = () => {}, goal = '' } = {}) {
  const box = el('div', 'stage'), cv = el('canvas'), c = cv.getContext('2d'), hud = el('p', 'hud'), now = el('b', '', '0'), top = el('span'), keys = el('div', 'knobs'), card = el('div', 'card');
  const knob = (name, d, act) => { const b = el('button'); b.type = 'button'; b.append(icon(d)); b.ariaLabel = b.title = name; b.addEventListener('click', () => { b.blur(); act(); }); keys.append(b); return b; };
  hud.append(now, top); box.append(cv, hud, card, keys); host.append(box); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', game.title);
  const key = `best2 ${game.id}`; // 2: the rules of 29 December 2026
  let best = 0; try { best = +localStorage.getItem(key) || 0; } catch { /* not kept */ }
  let s = game.start(11), on = false, last = 0, left = 0, raf = 0, view = { l: 0, t: 0, r: W, b: H }, hold = null;
  const paint = () => game.draw(c, s, calm, view);
  // The picture is 480 x 640. A full screen shows more of the surroundings instead of black edges.
  const size = () => {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    const f = Math.min(w / W, h / H), px = Math.min(devicePixelRatio || 1, 2.5, 2200 / Math.max(w, h)), over = h / f - H, low = Math.min(170, over * 0.4), k = f * px;
    view = { l: -(w / f - W) / 2, t: low - over, r: W + (w / f - W) / 2, b: H + low };
    cv.width = Math.round(w * px); cv.height = Math.round(h * px); c.setTransform(k, 0, 0, k, -view.l * k, -view.t * k); paint();
  };
  const show = () => { now.textContent = s.score; top.textContent = goal || (best ? `മികച്ചത് ${best}` : ''); };
  const button = (text, cls, act) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', (e) => { e.stopPropagation(); act(); }); return b; };
  const loop = (t) => {
    if (!on) return;
    left = Math.min(100, left + t - last); last = t;
    while (left >= 1000 / 60 && !s.over) { game.step(s); left -= 1000 / 60; }
    paint(); show();
    if (s.over) return end();
    raf = requestAnimationFrame(loop);
  };
  const run = () => { active?.pause(); active = me; on = true; card.hidden = true; stop.hidden = false; box.classList.add('on'); last = performance.now(); left = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); };
  const rest = () => { on = false; active = null; stop.hidden = true; box.classList.remove('on'); };
  const begin = async () => { sound.wake(); card.inert = true; const n = await seed(); card.inert = false; s = game.start(n); show(); run(); };
  function end() {
    rest(); const record = s.score > best; if (record) { best = s.score; try { localStorage.setItem(key, best); } catch { /* not kept */ } }
    show(); const note = el('p', 'note'), again = button('ഒന്നുകൂടി', 'go', begin);
    card.replaceChildren(el('p', 'kick', record ? 'പുതിയ റെക്കോർഡ്!' : game.last?.(s) || 'കളി കഴിഞ്ഞു'), el('p', 'sum', String(s.score)), el('p', 'unit', game.unit), note, again); card.hidden = false; again.focus({ preventScroll: true }); onEnd(s, note);
  }
  // Full screen. iPhones have none for a part of the page, so there the game covers the whole page instead.
  const wide = (yes) => {
    if (yes === !!hold) return;
    if (yes) { hold = el('div', 'stage'); box.before(hold); document.body.append(box); box.classList.add('full'); document.documentElement.classList.add('playing'); if (box.requestFullscreen) box.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); } else {
      if (document.fullscreenElement === box) document.exitFullscreen().catch(() => {});
      hold.replaceWith(box); hold = null; box.classList.remove('full'); document.documentElement.classList.remove('playing'); box.scrollIntoView({ block: 'center' });
    }
    full.replaceChildren(icon(yes ? SMALL : FULL)); full.ariaLabel = full.title = yes ? 'ചെറുതാക്കുക' : 'മുഴുവൻ സ്ക്രീൻ'; size();
  };
  const me = { game, begin, pause() { if (!on) return; rest(); const go = button('തുടരാം', 'go', () => { sound.wake(); run(); }); card.replaceChildren(el('p', 'kick', 'നിർത്തിവെച്ചു'), go); card.hidden = false; go.focus({ preventScroll: true }); }, act: (d) => { if (on) game.act(s, d); }, wide: () => wide(!hold), state: () => s, set: (x) => { s = x; paint(); show(); } };
  const stop = knob('നിർത്തിവെക്കുക', PAUSE, () => me.pause()), full = knob('മുഴുവൻ സ്ക്രീൻ', FULL, () => wide(!hold)); stop.hidden = true;
  document.addEventListener('fullscreenchange', () => { if (hold && !document.fullscreenElement) wide(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && hold && !document.fullscreenElement) wide(false); });
  card.append(el('p', 'how', game.how), button('കളിക്കാം', 'go', begin), el('p', 'keys', game.keys));
  cv.addEventListener('pointerdown', (e) => { if (!on) return; e.preventDefault(); const r = cv.getBoundingClientRect(); me.act(e.clientX - r.left < r.width / 2 ? -1 : 1); });
  const ro = new ResizeObserver(size); ro.observe(box); document.fonts?.ready.then(size); show();
  return me;
}
addEventListener('keydown', (e) => {
  if (!active || e.ctrlKey || e.metaKey || e.altKey) return;
  if (!e.repeat && (e.key === 'p' || e.key === 'P')) { e.preventDefault(); active.pause(); return; }
  if (!e.repeat && (e.key === 'f' || e.key === 'F')) { e.preventDefault(); active.wide(); return; }
  const d = { ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1, ' ': 0, Enter: 0, ArrowUp: 0 }[e.key]; if (d === undefined) return;
  e.preventDefault(); if (e.repeat || (active.game.id === 'auto' && !['ArrowLeft', 'ArrowRight', 'a', 'd'].includes(e.key))) return;
  active.act(d);
});
document.addEventListener('visibilitychange', () => { if (document.hidden) active?.pause(); }); addEventListener('blur', () => active?.pause());
