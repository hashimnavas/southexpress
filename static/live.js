// Moves the gold, currency and cricket boxes, and refreshes prices while the page is open.
import { arrow, change, GULF, LANDS, metals, moved, sane, send, toRupees, yesterday } from './rates.js';
const all = (s, e = document) => [...e.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement.dataset.root || '/';

// Split-flap letters, like an airport board. People who asked for less motion see the new figure at once.
const cells = new WeakMap();
function flap(el, text) {
  el.setAttribute('aria-label', text); el.setAttribute('role', 'text');
  const old = cells.get(el) || [];
  clearInterval(el.turning);
  const list = [...text].map((ch) => { const s = document.createElement('i'); s.ariaHidden = 'true'; s.className = ch === '.' ? 'dot' : ''; return s; });
  cells.set(el, [...text]);
  el.replaceChildren(...list);
  if (calm) { list.forEach((s, i) => { s.textContent = text[i]; }); return; }
  list.forEach((s, i) => { s.textContent = old[i] || (text[i] === '.' ? '.' : ' '); });
  let n = 0;
  el.turning = setInterval(() => {
    n++;
    list.forEach((s, i) => {
      const end = 5 + i * 3;
      if (text[i] === '.' || n > end) return;
      s.textContent = n === end ? text[i] : String(Math.floor(Math.random() * 10));
      s.classList.toggle('t1', n % 2 === 0); s.classList.toggle('t2', n % 2 === 1);
    });
    if (n > 5 + list.length * 3) clearInterval(el.turning);
  }, 70);
}
function count(el) {
  const text = el.textContent, m = text.match(/^(\d+)(.*)$/);
  if (!m || calm) return;
  const t0 = performance.now(), step = (t) => { const k = Math.min(1, (t - t0) / 1400); el.textContent = k < 1 ? Math.round(m[1] * (1 - (1 - k) ** 3)) + m[2] : text; if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

const shown = new Set();
const watch = new IntersectionObserver((list) => {
  for (const e of list) {
    e.target.classList.toggle('on', e.isIntersecting);
    if (!e.isIntersecting || shown.has(e.target)) continue;
    shown.add(e.target); e.target.classList.add('seen');
    all('.flaps', e.target).forEach((f, i) => setTimeout(() => flap(f, f.getAttribute('aria-label') || f.textContent), i * 130));
    all('[data-count]', e.target).forEach(count);
  }
}, { threshold: 0.25 });
all('.gold,.board,.cricket').forEach((b) => watch.observe(b));

// One line of the board turns again now and then.
const lines = all('.board .flaps');
if (!calm && lines.length) setInterval(() => {
  if (document.hidden || !document.querySelector('.board.on')) return;
  const el = lines[Math.floor(Math.random() * lines.length)];
  flap(el, el.getAttribute('aria-label') || el.textContent);
}, 5000);

// The gold and the ball turn while in view, unless the reader stops them or asked their device for less motion.
const films = new IntersectionObserver((list) => { for (const e of list) { const v = e.target; v.near = e.isIntersecting; if (v.near && !v.held) v.play().catch(() => {}); else v.pause(); } }, { threshold: 0.2 });
for (const box of all('.film')) {
  const v = box.querySelector('video'), b = box.querySelector('button');
  v.muted = true; v.held = calm;
  const say = () => { b.classList.toggle('stop', v.paused); b.setAttribute('aria-pressed', !v.paused); };
  v.addEventListener('play', say); v.addEventListener('pause', say);
  b.addEventListener('click', () => { v.held = !v.paused; if (v.held) v.pause(); else v.play().catch(() => {}); });
  films.observe(v);
}

// Matches: "today", "now playing" or the days left, by the reader's own clock.
for (const li of all('.next li')) {
  const a = li.querySelector('a'), now = Date.now(), from = Date.parse(li.dataset.from), to = Date.parse(li.dataset.to);
  const days = Math.round((new Date(from).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5);
  if ('timed' in li.dataset) a.textContent = new Intl.DateTimeFormat('ml-IN-u-nu-latn', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(from);
  const tag = document.createElement('em');
  if ('timed' in li.dataset && now >= from && now <= to) { tag.textContent = 'ഇപ്പോൾ നടക്കുന്നു'; li.classList.add('now'); } else tag.textContent = days <= 0 ? 'ഇന്ന്' : days === 1 ? 'നാളെ' : `${days} ദിവസം കൂടി`;
  a.after(tag);
}

// Fresh prices from our own address. When they cannot be had, the printed ones stay.
let printed;
try { printed = JSON.parse(document.querySelector('#market').textContent); } catch { /* no prices on this page */ }
async function refresh() {
  if (document.hidden) return;
  try {
    const r = await fetch(`${root}api/market`);
    if (!r.ok) return;
    const m = { ...(await r.json()), days: printed.days };
    if (!sane(m) || m.at <= printed.at || Math.abs(change(m.gold, printed.gold)) > 12 || Math.abs(change(m.fx.INR, printed.fx.INR)) > 5) return;
    printed = m;
    const y = yesterday(m);
    const set = (el, pc) => { if (el) { el.textContent = moved(pc); el.className = arrow(pc); } };
    for (const [c, , , sign] of LANDS) metals(m, c, sign).forEach((v, i) => { const td = document.querySelector(`[data-metal="${c} ${i}"]`); if (td && td.textContent !== v) { td.textContent = v; td.classList.remove('fresh'); void td.offsetWidth; td.classList.add('fresh'); } });
    set(document.querySelector('[data-move=gold]'), change(m.gold, y?.gold)); set(document.querySelector('[data-move=silver]'), change(m.silver, y?.silver));
    for (const [c] of GULF) {
      const el = document.querySelector(`[data-rate=${c}]`), v = toRupees(m, c).toFixed(2);
      if (el && (el.getAttribute('aria-label') || el.textContent) !== v) { if (cells.has(el)) flap(el, v); else el.textContent = v; }
      set(document.querySelector(`[data-move=${c}]`), change(+v, y && toRupees(y, c)));
    }
    const t = send(m), box = document.querySelector('.send');
    if (box) { box.className = `send ${t.way}`; box.querySelector('[data-send=now]').textContent = t.now; box.querySelector('[data-send=words]').textContent = t.words; }
    for (const t of all('.gold time,.board time')) { t.dateTime = m.at; t.textContent = new Intl.DateTimeFormat('ml-IN-u-nu-latn', { hour: 'numeric', minute: '2-digit' }).format(new Date(m.at)); }
  } catch { /* offline */ }
}
if (printed) { refresh(); setInterval(refresh, 3e5); document.addEventListener('visibilitychange', refresh); }
