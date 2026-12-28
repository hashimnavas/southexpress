// Moves the gold, currency and cricket boxes, and refreshes prices while the page is open.
import { arrow, change, GULF, LANDS, metals, moved, sane, send, toRupees, yesterday } from './rates.js';
import { icon, paint, read, say } from './sky.js';
import { coming, daysLeft, istDate, left, on } from './days.js';
import { api, board, signInLink } from './player.js';
import { hijri, kollavarsham } from './calendar.js';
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
all('.gold,.board,.cricket,.cal,.quiz').forEach((b) => watch.observe(b));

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

const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const saved = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* not saved */ } } };
const clock = (t) => new Intl.DateTimeFormat('ml-IN-u-nu-latn', { hour: 'numeric' }).format(new Date(t));

// Weather for the place the reader picked; the choice stays in this browser.
const wx = document.querySelector('.weather');
if (wx) (async () => {
  const places = await (await fetch(`${root}weather.json`)).json();
  const pick = wx.querySelector('select'), sky = paint(wx.querySelector('canvas'), calm);
  const mine = [saved.get('weather'), saved.get('district'), 'ernakulam'].find((p) => p && places[p]);
  if (mine) pick.value = mine;
  let shownFor = '';
  const show = () => {
    const w = read(places[pick.value] || []);
    wx.hidden = !w;
    if (!w) return;
    wx.querySelector('.deg b').textContent = `${w.now[1]}°`;
    wx.querySelector('.deg span').textContent = say(w.now[2]);
    wx.querySelector('.rainy').textContent = w.raining ? 'ഇപ്പോൾ മഴ പെയ്യാൻ സാധ്യത. കുട എടുക്കാം.' : w.wet ? `${clock(w.wet)} മുതൽ മഴയ്ക്ക് സാധ്യത. കുട കരുതാം.` : w.hours > 20 ? 'അടുത്ത 24 മണിക്കൂറിൽ മഴയ്ക്ക് സാധ്യത കുറവ്.' : 'അടുത്ത മണിക്കൂറുകളിൽ മഴയ്ക്ക് സാധ്യത കുറവ്.';
    wx.querySelector('.hours').replaceChildren(...w.next.map((h) => { const li = make('li'); const i = make('span', 'ic', icon(h[2])); i.setAttribute('role', 'img'); i.setAttribute('aria-label', say(h[2])); li.append(make('span', '', clock(h[0] * 36e5)), i, make('b', '', `${h[1]}°`)); return li; }));
    const key = `${w.now[2]} ${wx.clientWidth}`;
    if (key !== shownFor) { shownFor = key; sky.show(w.now[2]); }
  };
  show();
  pick.addEventListener('change', () => { saved.set('weather', pick.value); show(); });
  new IntersectionObserver(([e]) => sky.run(e.isIntersecting)).observe(wx);
  new ResizeObserver(show).observe(wx);
  setInterval(show, 6e5);
})().catch(() => { wx.hidden = true; });

// The calendar shows today even when the page was made yesterday, and yesterday's leaf is torn off.
const leaf = document.querySelector('.leaf');
if (leaf) {
  const now = new Date(), today = istDate(now), f = (o, d = now) => new Intl.DateTimeFormat('ml-IN-u-nu-latn', { ...o, timeZone: 'Asia/Kolkata' }).format(d), put = (s, t, e = leaf) => { e.querySelector(s).textContent = t; };
  const fill = (d, e) => { const k = kollavarsham(d); put('.top b', f({ month: 'long' }, d), e); put('.num', +istDate(d).slice(8), e); put('.wd', f({ weekday: 'long' }, d), e); e.querySelector('.ml').firstChild.data = `${k.month} ${k.day} `; put('.ml small', `കൊല്ലവർഷം ${k.year}`, e); put('.hj', `ഹിജ്റ ${hijri(d)}`, e); put('.fest', on(istDate(d)).map((x) => x[1]).join(', '), e); };
  if (leaf.dataset.day !== today) {
    fill(now, leaf);
    const list = coming(today);
    all('.cal li').forEach((li, i) => { const x = list[i]; if (!x) return li.remove(); li.className = x[2] ? 'off' : ''; put('span', f({ day: 'numeric', month: 'short' }, new Date(x[0])), li); put('b', x[1] + (x[3] ? '*' : ''), li); });
  }
  all('.cal li').forEach((li, i) => { const x = coming(today)[i]; if (x) put('em', daysLeft(left(x[0], today)), li); });
  if (!calm) { const old = leaf.cloneNode(true); old.setAttribute('aria-hidden', 'true'); old.classList.add('old'); fill(new Date(now - 864e5), old); old.addEventListener('animationend', () => old.remove()); leaf.after(old); }
}

// Leaderboards are asked for when they come near.
const arena = document.querySelector('.arena');
const ranks = arena && board(arena);
if (ranks) new IntersectionObserver((list, o) => { if (list.some((e) => e.isIntersecting)) { o.disconnect(); ranks(); } }, { rootMargin: '600px' }).observe(arena);

// The daily quiz. Days in a row stay in this browser.
const qz = document.querySelector('.quiz');
if (qz) {
  const { day, questions } = JSON.parse(document.querySelector('#quizdata').textContent), box = qz.querySelector('.qbox');
  let past; try { past = JSON.parse(saved.get('quiz')) || {}; } catch { past = {}; }
  let at = 0, right = 0;
  const link = (slug) => { const a = make('a', 'more', 'വാർത്ത വായിക്കാം'); a.href = `${root}news/${slug}/`; return a; };
  const end = () => {
    const marks = make('p', 'marks'); marks.setAttribute('aria-hidden', 'true');
    past.answers.forEach((ok, i) => { const s = make('i', ok ? 'ok' : 'no', ok ? '✓' : '✗'); s.style.animationDelay = `${i * 0.15}s`; marks.append(s); });
    const share = make('a', 'wa', 'WhatsApp-ൽ സുഹൃത്തുക്കളെ വെല്ലുവിളിക്കാം');
    share.href = `https://wa.me/?text=${encodeURIComponent(`ഇന്നത്തെ സൗത്ത് എക്സ്പ്രസ്സ് ക്വിസിൽ എനിക്ക് 5-ൽ ${past.score}! ${past.answers.map((ok) => (ok ? '🟩' : '🟥')).join('')}\nനിങ്ങൾക്ക് എത്ര കിട്ടും?\n${location.origin}/#quiz`)}`; share.rel = 'noopener';
    const words = ['നാളെ വീണ്ടും നോക്കാം!', 'തുടക്കം നന്നായി!', 'കൊള്ളാം!', 'നന്നായി!', 'ഗംഭീരം!', 'തകർത്തു! മുഴുവൻ ശരി!'][past.score];
    const out = make('div', 'end'); out.append(make('p', 'big', `5-ൽ ${past.score}`), make('p', 'say', words), marks);
    if (past.row > 1) out.append(make('p', 'row', `തുടർച്ചയായി ${past.row} ദിവസം 🔥`));
    out.append(share, make('p', 'later', 'നാളെ പുതിയ 5 ചോദ്യങ്ങൾ.'));
    if (past.join && document.querySelector('.arena')) out.append(make('p', 'join', `${past.score * 10} പോയിന്റ് ലീഡർബോർഡിൽ ചേർക്കണോ?`), signInLink());
    if (past.score >= 4 && !calm) for (let i = 0; i < 36; i++) { const c = make('i', 'bit'); c.style.cssText = `left:${Math.random() * 100}%;background:${['#a80d23', '#d9a627', '#0b6237', '#2f7fc9'][i % 4]};animation-delay:${Math.random() * 0.8}s;--x:${Math.random() * 120 - 60}px`; out.append(c); }
    box.replaceChildren(out);
  };
  const ask = (focus) => {
    const x = questions[at], card = make('div', 'q'), h = make('h3', '', x.q), list = make('div', 'opts'), told = make('p', 'told');
    told.setAttribute('role', 'status'); h.tabIndex = -1;
    const dots = make('p', 'dots', `${at + 1} / ${questions.length}`);
    const next = () => {
      at++;
      if (at < questions.length) return ask(true);
      const before = new Date(Date.parse(day) - 864e5).toISOString().slice(0, 10);
      past = { day, score: right, answers: past.answers, join: past.join, row: past.day === before ? (past.row || 1) + 1 : 1 };
      saved.set('quiz', JSON.stringify(past)); end();
      if (ranks) ranks();
    };
    x.options.forEach((o, i) => {
      const b = make('button', '', o); b.type = 'button';
      b.addEventListener('click', async () => {
        const buttons = all('button', list);
        buttons.forEach((n) => { n.disabled = true; }); b.classList.add('wait');
        // The server knows the answer. The preview has no server and carries its own.
        const r = x.answer === undefined ? await api('quiz', { day, i: at, choice: i }) : { right: x.answer };
        b.classList.remove('wait');
        if (r.given) { // Already begun in another window: go on from there.
          past.answers = r.given.map((g) => g.choice === g.right); right = past.answers.filter(Boolean).length; at = r.given.length - 1;
          return next();
        }
        if (r.right === undefined) {
          if (r.error === 'day') { told.textContent = 'പുതിയ ക്വിസ് വന്നു. പേജ് വീണ്ടും തുറക്കൂ.'; return; }
          buttons.forEach((n) => { n.disabled = false; });
          told.textContent = 'ഉത്തരം അയക്കാനായില്ല. വീണ്ടും അമർത്തി നോക്കൂ.'; return;
        }
        const ok = i === r.right;
        buttons[r.right].classList.add('ok');
        if (!ok) b.classList.add('no'); else right++;
        (past.answers = at ? past.answers : []).push(ok);
        past.join = r.member === false;
        const go = make('button', 'nextq', at + 1 < questions.length ? 'അടുത്ത ചോദ്യം' : 'എന്റെ സ്കോർ കാണാം'); go.type = 'button';
        go.addEventListener('click', next);
        told.replaceChildren(make('b', '', ok ? 'ശരിയുത്തരം! ' : 'തെറ്റി. '), link(x.slug)); told.after(go); go.focus({ preventScroll: true });
      });
      list.append(b);
    });
    card.append(dots, h, list, told); box.replaceChildren(card);
    if (focus) h.focus({ preventScroll: true });
  };
  qz.hidden = false;
  if (past.day === day && past.answers) end(); else ask();
}
