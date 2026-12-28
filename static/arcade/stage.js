// Runs one game in a place on the page: canvas, score, start and end cards, keys and taps.
import { sound } from './kit.js';
const W = 480, H = 640, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
let active = null;
export function stage(host, game, { seed = async () => (Math.random() * 1e9) | 0, onEnd = () => {} } = {}) {
  const box = el('div', 'stage'), cv = el('canvas'), c = cv.getContext('2d'), hud = el('p', 'hud'), now = el('b', '', '0'), top = el('span'), card = el('div', 'card');
  hud.append(now, top); box.append(cv, hud, card); host.append(box); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', game.title);
  const key = `best ${game.id}`; let best = 0; try { best = +localStorage.getItem(key) || 0; } catch { /* not kept */ }
  let s = game.start(11), on = false, last = 0, left = 0, raf = 0;
  const size = () => { const k = Math.min(2.5, (box.clientWidth / W) * (devicePixelRatio || 1)); cv.width = Math.round(W * k); cv.height = Math.round(H * k); c.setTransform(k, 0, 0, k, 0, 0); game.draw(c, s, calm); };
  const show = () => { now.textContent = s.score; top.textContent = best ? `മികച്ചത് ${best}` : ''; };
  const button = (text, cls, act) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', (e) => { e.stopPropagation(); act(); }); return b; };
  const loop = (t) => {
    if (!on) return;
    left = Math.min(100, left + t - last); last = t;
    while (left >= 1000 / 60 && !s.over) { game.step(s); left -= 1000 / 60; }
    game.draw(c, s, calm); show();
    if (s.over) return end();
    raf = requestAnimationFrame(loop);
  };
  const run = () => { active?.pause(); active = me; on = true; card.hidden = true; box.classList.add('on'); last = performance.now(); left = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); };
  const begin = async () => { sound.wake(); card.inert = true; const n = await seed(); card.inert = false; s = game.start(n); show(); run(); };
  function end() {
    on = false; active = null; box.classList.remove('on'); const record = s.score > best; if (record) { best = s.score; try { localStorage.setItem(key, best); } catch { /* not kept */ } }
    show(); const note = el('p', 'note'), again = button('ഒന്നുകൂടി', 'go', begin);
    card.replaceChildren(el('p', 'kick', record ? 'പുതിയ റെക്കോർഡ്!' : 'കളി കഴിഞ്ഞു'), el('p', 'sum', String(s.score)), el('p', 'unit', game.unit), note, again); card.hidden = false; again.focus({ preventScroll: true }); onEnd(s, note);
  }
  const me = { game, pause() { if (!on) return; on = false; active = null; box.classList.remove('on'); card.replaceChildren(el('p', 'kick', 'നിർത്തിവെച്ചു'), button('തുടരാം', 'go', () => { sound.wake(); run(); })); card.hidden = false; }, act: (d) => { if (on) game.act(s, d); }, state: () => s, set: (x) => { s = x; game.draw(c, s, calm); show(); } };
  card.append(el('p', 'how', game.how), button('കളിക്കാം', 'go', begin), el('p', 'keys', game.keys));
  cv.addEventListener('pointerdown', (e) => { if (!on) return; e.preventDefault(); const r = cv.getBoundingClientRect(); me.act(e.clientX - r.left < r.width / 2 ? -1 : 1); });
  const ro = new ResizeObserver(size); ro.observe(box); document.fonts?.ready.then(size); show();
  return me;
}
addEventListener('keydown', (e) => { if (!active) return; const d = { ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1, ' ': 1, Enter: 1, ArrowUp: 1 }[e.key]; if (!d || e.repeat) { if (d) e.preventDefault(); return; } if (active.game.id === 'auto' && ![ 'ArrowLeft', 'ArrowRight', 'a', 'd'].includes(e.key)) return; e.preventDefault(); active.act(d); });
document.addEventListener('visibilitychange', () => { if (document.hidden) active?.pause(); }); addEventListener('blur', () => active?.pause());
