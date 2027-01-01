// The Grade 1 game: map, levels, tests and the parents' page. Progress stays on the tablet and is sent online when there is internet.
import { ITEMS, SAY } from './items.js';
import { LAST, LEVELS, WORLDS, clean, exam, finish, fresh, gamesOf, merge, paper, shuffle, starsOf, testOf, writing } from './rules.js';
import { ahead, fx, hush, say, wake } from './sound.js';
import { fontOf, pic, run } from './games.js';
import { check } from './ink.js';
const app = document.querySelector('#app'), API = '/api/play/grade1';
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'css') Object.assign(e.style, v); else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v);
  e.append(...kids.flat().filter((x) => x !== null && x !== undefined && x !== false)); return e;
}
const img = (n, alt = '', css = {}) => h('img', { src: `/grade1/p/${n}.svg`, alt, draggable: false, css });
const svg = (d, color = 'currentColor') => { const t = document.createElement('template'); t.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="${color}" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/></svg>`; return t.content.firstChild; };
const BACK = 'M15 4l-8 8 8 8';

// ---------- what is kept on this tablet
const KEY = 'grade1', box = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
let P = clean(box.p || fresh()), sending = 0;
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ ...box, p: P })); } catch { /* full or private: online only */ } };
async function send() {
  try {
    const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ do: 'save', progress: P }) });
    // A new code was made: back to the lock. The progress stays here and is sent afterwards.
    if (r.status === 403) { for (const k of await caches.keys()) if (k.startsWith('grade1-')) await caches.delete(k); for (const s of await navigator.serviceWorker?.getRegistrations() || []) if (s.scope.endsWith('/grade1/')) await s.unregister(); location.reload(); return false; }
    if (!r.ok) return false;
    const was = P.level; P = merge((await r.json()).progress, P); keep(); return P.level !== was;
  } catch { return false; } // no internet: the next try sends it
}
const save = () => { keep(); clearTimeout(sending); sending = setTimeout(send, 800); };
addEventListener('online', send);
addEventListener('pagehide', keep);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
let touched = 0; addEventListener('pointerdown', () => { wake(); touched = Date.now(); }, true);
setInterval(() => { if (!document.hidden && Date.now() - touched < 60000) { P.days[today()] = (P.days[today()] || 0) + 1; save(); } }, 60000);

// ---------- screens
let leave = null;
function show(screen, onleave = null) { hush(); leave?.(); leave = onleave; app.replaceChildren(screen); return screen; }
const text = (x) => h('span', { className: 'w', lang: x.l, dir: x.l === 'ar' ? 'rtl' : 'ltr' }, x.t);
const bar = (title, part, cls = '') => { const i = h('i'); i.style.width = `${part * 100}%`; return { el: h('header', { className: `bar ${cls}` }, h('button', { className: 'round', ariaLabel: 'Back to the map', onclick: () => map() }, svg(BACK)), h('b', {}, title), h('div', { className: 'meter' }, i)), to: (v) => { i.style.width = `${v * 100}%`; } }; };

function hello() {
  const name = h('input', { placeholder: 'Your name', maxLength: 20, autocomplete: 'off', value: box.name || '' });
  const go = () => { wake(); fx.win(); box.name = name.value.trim(); box.met = true; keep(); map(); };
  show(h('form', { className: 'screen hello', onsubmit: (e) => { e.preventDefault(); go(); } }, img('elephant'), h('h1', {}, 'Hi! What is your name?'), name, h('button', { className: 'big glow' }, 'Play')));
}
// On a tablet sound needs a first tap, so the game always opens with one.
function door() { const go = h('button', { className: 'big glow', onclick: () => { wake(); fx.right(); map(); say('say-welcome'); } }, 'Play'); show(h('div', { className: 'screen hello' }, img('elephant'), h('h1', {}, box.name ? `Hi ${box.name}!` : 'Hi!'), go)); }

const LANDS = [['#8fe0ff', '#9be27c', '#6fca5d', ['house', 'tree', 'sun', 'cat', 'tree', 'butterfly']], ['#a9ecff', '#b6ec8c', '#7dd36a', ['sunflower', 'hibiscus', 'rainbow', 'tortoise', 'seedling', 'butterfly']]];
// Leaving a test, or closing the game in the middle of one, counts as a test that was not passed.
function left() {
  const n = box.test; if (!n) return; box.test = 0; P = finish(P, n, 0); box.at = { n, i: 0, weak: LEVELS[n - 1].items.slice(0, 5) }; save();
}
function map() {
  left();
  const H = () => app.clientHeight, place = h('div', { className: 'land' }), road = h('div', { className: 'road' }, place);
  const draw = () => {
    const high = H(), w = Math.max(high * 1.75, 980), step = w / 10, X = (n) => step * (n - 0.5) + 40, Y = (n) => high * (0.56 + 0.17 * Math.sin(n * 1.25));
    const wide = w * 2 + 40 + high * 0.5 * 8; place.style.width = `${wide}px`; place.replaceChildren();
    const t = document.createElement('template'), pts = Array.from({ length: LAST * 6 - 5 }, (_, i) => 1 + i / 6);
    t.innerHTML = `<svg viewBox="0 0 ${wide} ${high}" preserveAspectRatio="none" aria-hidden="true">${LANDS.map(([sky, near, far], i) => `<path d="M${i * w} 0H${i ? wide : w}V${high}H${i * w}z" fill="${sky}"/><path d="M${i * w} ${high * 0.33}Q${i * w + w / 4} ${high * 0.18} ${i * w + w / 2} ${high * 0.32}T${i ? wide : w} ${high * 0.3}V${high}H${i * w}z" fill="${near}"/><path d="M${i * w} ${high * 0.86}Q${i * w + w / 3} ${high * 0.78} ${i * w + w / 2} ${high * 0.87}T${i ? wide : w} ${high * 0.86}V${high}H${i * w}z" fill="${far}"/>`).join('')}<path d="M${pts.map((n) => `${X(n)} ${Y(n)}`).join('L')}L${wide} ${high * 0.55}" fill="none" stroke="#f3d9a0" stroke-width="${high * 0.055}" stroke-linecap="round" stroke-linejoin="round"/><path d="M${pts.map((n) => `${X(n)} ${Y(n)}`).join('L')}L${wide} ${high * 0.55}" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="4 16" stroke-linecap="round"/></svg>`;
    place.append(t.content.firstChild);
    LANDS.forEach(([, , , things], k) => {
      things.forEach((p, i) => { const up = i % 2 === 0, s = high * (p === 'butterfly' ? 0.08 : 0.16); place.append(img(p, '', { left: `${k * w + 40 + w * (i + 0.6) / 6}px`, top: `${p === 'sun' || p === 'rainbow' ? high * 0.17 : up ? high * 0.26 : high * 0.88}px`, width: `${s}px` })); });
      place.append(h('div', { className: 'sign', css: { left: `${k * w + 150}px`, top: `${high * 0.13}px` } }, `${k + 1}. ${WORLDS[k]}`));
    });
    for (const l of LEVELS) {
      const now = l.n === P.level, done = l.n < P.level, stars = P.stars[l.n] || 0;
      place.append(h('button', { className: `node ${done ? 'done' : ''} ${now ? 'now' : ''} ${l.boss ? 'boss' : ''}`, disabled: l.n > P.level, ariaLabel: `Level ${l.n}: ${l.title}${now ? ', play now' : done ? ', done' : ', locked'}`, css: { left: `${X(l.n)}px`, top: `${Y(l.n)}px` }, onclick: () => { fx.tap(); level(l.n); } }, l.boss ? img(l.boss) : String(l.n), stars ? h('i', {}, '★'.repeat(stars)) : null));
    }
    for (let k = 3; k <= 10; k++) place.append(h('div', { className: 'soon', css: { left: `${w * 2 + 40 + high * 0.5 * (k - 2.45)}px`, top: `${high * 0.5}px` } }, img(`w${k}`), h('span', { className: 'chip' }, `${k}. ${WORLDS[k - 1]}`)));
    road.scrollLeft = X(Math.min(P.level, LAST)) - road.clientWidth / 2;
  };
  const got = Object.values(P.stars).reduce((a, b) => a + b, 0);
  show(h('div', { className: 'screen map' }, h('div', { className: 'top' }, h('div', { className: 'chip' }, box.name ? `${box.name} · ` : '', P.level > LAST ? 'All 20 done!' : `Level ${P.level}`), h('div', { className: 'chip' }, img('star'), String(got)), h('button', { className: 'round', ariaLabel: 'Write letters and words', onclick: () => { fx.tap(); book(); } }, img('pencil')), h('button', { className: 'round', ariaLabel: 'For parents', onclick: ask }, img('parents'))), road), () => removeEventListener('resize', draw));
  draw(); addEventListener('resize', draw);
}

// ---------- one level: listen, play, colour, play, test
function level(n) {
  const l = LEVELS[n - 1], again = box.at?.n === n ? box.at : null, [a, b] = gamesOf(n);
  const steps = again?.weak ? [['play', a, again.weak], ['test']] : [['listen'], ['play', a], ...(l.letters?.length < 4 ? [['trace']] : []), ['write'], ['play', b], ['test']];
  let i = Math.min(again?.i || 0, steps.length - 1);
  // Any step that was done once may be skipped with the back button, but never the test.
  const go = () => { box.at = { n, i, ...(again?.weak ? { weak: again.weak } : {}) }; keep(); const [what, x, only] = steps[i], k = { n, l, part: i / steps.length, next: () => { i++; go(); } }; ahead(l.items); if (what === 'listen') listen(k); else if (what === 'trace') trace(k); else if (what === 'write') write(k); else if (what === 'play') game(k, x, only); else test(k); };
  go();
}
function listen({ n, l, part, next }) {
  const ids = l.letters ? [...l.letters, ...l.items.filter((i) => !l.letters.includes(i))] : l.boss ? shuffle(l.items).slice(0, 10) : l.items, pair = (x) => (l.this && x.kind === 'word' ? Object.values(ITEMS).find((y) => y.set === 'this' && y.this === x.this) : null), left = new Set(ids), on = h('button', { className: 'big', disabled: true, onclick: next }, 'Next'), many = ids.length > 7;
  const cards = ids.map((id) => { const x = ITEMS[id], letter = x.kind === 'letter'; const e = h('button', { className: `card ${x.l} ${letter ? 'letter' : ''}`, ariaLabel: `${x.t}${x.en ? `, ${x.en}` : ''}`, onclick: () => { e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); say(...(pair(x) ? [pair(x).id, id] : [id])).then((heard) => { if (heard) { left.delete(id); e.classList.add('heard'); } if (!left.size && on.disabled) { on.disabled = false; on.classList.add('glow'); } }); } }, letter ? null : img(x.pic), pair(x) ? text({ ...x, t: `${pair(x).t} ${x.t}` }) : text(x), x.en ? h('small', {}, x.en) : null); return e; });
  show(h('div', { className: 'screen' }, bar(`${n}. ${l.title}`, part).el, h('div', { className: 'body' }, h('div', { className: `cards ${many ? 'many' : ''}` }, cards), on)));
  say(l.letters ? 'say-letters' : 'say-listen');
}
const clue = (q) => [q.show ? img(q.show) : null, q.row ? h('span', { className: 'w row', lang: q.l, dir: q.l === 'ar' ? 'rtl' : 'ltr' }, q.row) : null].filter(Boolean);
function game({ n, l, part, next }, name, only) {
  const canvas = h('canvas'), hint = h('div', { className: 'hint', hidden: true }), top = bar(`${n}. ${l.title}`, part), qs = paper(n, { ask: only ? Math.min(8, only.length * 3) : 6, only }); let now = null, first = true;
  const ask = (q) => { now = q; hint.hidden = !q.show && !q.row; hint.replaceChildren(...clue(q)); if (first) { first = false; say(`say-${name}`, ...q.say); } else say(...q.say); };
  let g = null; const s = h('div', { className: 'screen' }, top.el, h('div', { className: 'stage' }, hint, canvas, h('button', { className: 'play', ariaLabel: 'Hear it again', onclick: () => now && say(...now.say) }, img('speaker'))));
  show(s, () => g?.stop());
  g = run(canvas, name, qs, { ask, miss: (id) => { P.weak[id] = Math.min(99, (P.weak[id] || 0) + 1); save(); }, round: (k) => top.to(part + k / qs.length / 5), done: () => { say('say-great').then(() => {}); setTimeout(next, 900); } });
  window.grade1 = g.state; // for the tests in a browser
}
function trace({ n, l, part, next }) {
  let i = 0; const canvas = h('canvas', { className: 'trace' }), on = h('button', { className: 'big', disabled: true, onclick: () => { i++; if (i < l.letters.length) start(); else next(); } }, 'Next');
  const s = h('div', { className: 'screen' }, bar(`${n}. ${l.title}`, part).el, h('div', { className: 'body' }, canvas, h('div', { className: 'line' }, h('button', { className: 'big', ariaLabel: 'Hear it again', onclick: () => say(l.letters[i]) }, img('speaker', '', { width: '1.2em', display: 'block' })), on)));
  const c = canvas.getContext('2d'), ink = document.createElement('canvas'), mask = document.createElement('canvas'); let W, HH, d, dots = [], all = 1, last = null, hue = 0;
  function start() {
    const x = ITEMS[l.letters[i]]; d = Math.min(2, devicePixelRatio || 1); W = canvas.clientWidth; HH = canvas.clientHeight; for (const k of [canvas, ink, mask]) { k.width = W * d; k.height = HH * d; }
    on.disabled = true; on.classList.remove('glow'); last = null;
    const m = mask.getContext('2d'); let px = HH * 0.72; m.font = fontOf(x, px); let b = m.measureText(x.t); const fit = Math.min(1, W * 0.86 / b.width, HH * 0.84 / (b.actualBoundingBoxAscent + b.actualBoundingBoxDescent)); px *= fit;
    m.scale(d, d); m.font = fontOf(x, px); b = m.measureText(x.t); m.fillStyle = '#000'; m.textAlign = 'left'; m.fillText(x.t, (W - b.actualBoundingBoxRight + b.actualBoundingBoxLeft) / 2, (HH + b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2);
    const data = m.getImageData(0, 0, mask.width, mask.height).data, gap = Math.max(5, Math.round(HH * d / 55)); dots = [];
    for (let y = 0; y < mask.height; y += gap) for (let q = 0; q < mask.width; q += gap) if (data[(y * mask.width + q) * 4 + 3] > 128) dots.push([q / d, y / d]);
    all = dots.length || 1; paint(); say(l.letters[i]);
  }
  function paint() {
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height); c.globalCompositeOperation = 'source-over'; c.drawImage(mask, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#dbe3ee'; c.fillRect(0, 0, canvas.width, canvas.height); c.globalCompositeOperation = 'source-atop'; c.drawImage(ink, 0, 0); c.globalCompositeOperation = 'source-over';
  }
  const brush = () => Math.min(W, HH) * 0.085;
  const draw = (e) => {
    if (!e.buttons && e.type === 'pointermove') last = null; if (!last && !e.buttons) return;
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, k = ink.getContext('2d'); k.setTransform(d, 0, 0, d, 0, 0); hue = (hue + 3) % 360; k.strokeStyle = `hsl(${hue} 90% 55%)`; k.lineWidth = brush() * 2; k.lineCap = 'round'; k.beginPath(); last ||= [x, y]; k.moveTo(...last); k.lineTo(x, y); k.stroke();
    const [ax, ay] = last, len = (x - ax) ** 2 + (y - ay) ** 2 || 1; dots = dots.filter(([px, py]) => { const t = Math.max(0, Math.min(1, ((px - ax) * (x - ax) + (py - ay) * (y - ay)) / len)); return Math.hypot(px - ax - t * (x - ax), py - ay - t * (y - ay)) > brush(); }); last = [x, y]; paint();
    if (on.disabled && dots.length / all < 0.12) { on.disabled = false; on.classList.add('glow'); fx.right(); say(l.letters[i]); }
  };
  canvas.addEventListener('pointerdown', (e) => { const r = canvas.getBoundingClientRect(); last = [e.clientX - r.left, e.clientY - r.top]; try { canvas.setPointerCapture(e.pointerId); } catch { /* a made-up tap */ } draw(e); });
  canvas.addEventListener('pointermove', draw); for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, () => { last = null; });
  let wait = 0; const turn = () => { clearTimeout(wait); wait = setTimeout(start, 200); };
  show(s, () => { clearTimeout(wait); removeEventListener('resize', turn); }); addEventListener('resize', turn);
  document.fonts.load(fontOf(ITEMS[l.letters[0]], 40), ITEMS[l.letters[0]].t).finally(() => { if (s.isConnected) { start(); say('say-trace', l.letters[0]); } });
}
// ---------- writing by himself. A pad with a pen, an eraser and a check. guide: the letter shines through. model: a small one stands beside it.
const fontFor = (x) => `600 PXpx ${x.l === 'ar' ? 'Naskh' : 'NotoMl'}, sans-serif`;
function pad(x, { guide = false, model = false, tries = 3, easy = 1.25, others = [], done }) {
  const canvas = h('canvas', { className: 'trace' }), c = canvas.getContext('2d'), ok = h('button', { className: 'big', disabled: true }, 'Done'), clear = h('button', { className: 'big plain', onclick: () => { strokes = []; paint(); } }, 'Clear'), note = h('p', { className: 'say', role: 'status' });
  window.grade1pad = x.id; // for the tests in a browser
  let strokes = [], W = 1, HH = 1, d = 1, pen = null, shut = false, missed = 0, answer = false;
  const ghost = (color) => {
    c.font = fontFor(x).replace('PX', '100'); let b = c.measureText(x.t); const px = 100 * Math.min(W * 0.84 / (b.actualBoundingBoxLeft + b.actualBoundingBoxRight), HH * 0.78 / (b.actualBoundingBoxAscent + b.actualBoundingBoxDescent)) * (x.kind === 'letter' ? 0.8 : 1);
    c.font = fontFor(x).replace('PX', String(px)); b = c.measureText(x.t); c.textAlign = 'left'; c.fillStyle = color; c.fillText(x.t, (W - b.actualBoundingBoxRight + b.actualBoundingBoxLeft) / 2, (HH + b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2);
  };
  function paint() {
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, HH); c.strokeStyle = '#cfe3f2'; c.lineWidth = 2; for (const y of [0.16, 0.84]) { c.beginPath(); c.moveTo(W * 0.03, HH * y); c.lineTo(W * 0.97, HH * y); c.stroke(); }
    if (answer) ghost('#8be3a8'); else if (guide) ghost('#dde5ef');
    c.strokeStyle = '#1f4fd0'; c.lineWidth = Math.max(7, Math.min(W, HH) * 0.026); c.lineCap = c.lineJoin = 'round';
    for (const line of strokes) { c.beginPath(); c.moveTo(...line[0]); for (const q of line) c.lineTo(...q); c.stroke(); }
    ok.disabled = shut || !strokes.length; clear.disabled = shut || !strokes.length;
  }
  const size = () => { const w = canvas.clientWidth, t = canvas.clientHeight; if (!w || (w === W && t === HH)) return; W = w; HH = t; d = Math.min(2, devicePixelRatio || 1); canvas.width = W * d; canvas.height = HH * d; strokes = []; paint(); }, watch = new ResizeObserver(size); watch.observe(canvas);
  const at = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  // One finger or pen at a time, so that a resting hand does not draw.
  canvas.addEventListener('pointerdown', (e) => { if (shut || pen !== null) return; e.preventDefault(); pen = e.pointerId; try { canvas.setPointerCapture(pen); } catch { /* a made-up tap */ } const q = at(e); strokes.push([q, [q[0] + 0.5, q[1]]]); paint(); });
  canvas.addEventListener('pointermove', (e) => { if (e.pointerId !== pen) return; for (const k of e.getCoalescedEvents?.() || [e]) strokes.at(-1).push(at(k)); if (!e.getCoalescedEvents?.().length) strokes.at(-1).push(at(e)); paint(); });
  for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, (e) => { if (e.pointerId === pen) pen = null; });
  ok.addEventListener('click', async () => {
    const r = check(strokes, x.t, others, fontFor(x), x.kind === 'letter' ? easy : easy * 1.15); shut = true; paint();
    if (r.ok) { note.textContent = 'Yes!'; fx.right(); await say(x.id); await new Promise((z) => setTimeout(z, 350)); if (canvas.isConnected) done(true); return; }
    missed++; fx.wrong(); note.textContent = 'Look at the green one.'; answer = true; paint(); await new Promise((z) => setTimeout(z, 500)); await say(x.id); await new Promise((z) => setTimeout(z, 1100)); if (!canvas.isConnected) return;
    if (missed >= tries) { done(false); return; } answer = false; shut = false; strokes = []; note.textContent = 'Try again.'; paint();
  });
  return { el: [model ? h('div', { className: 'model' }, x.pic ? img(x.pic) : null, text(x)) : null, canvas, h('div', { className: 'line' }, h('button', { className: 'big', ariaLabel: 'Hear it again', onclick: () => say(x.id) }, img('speaker', '', { width: '1.2em', display: 'block' })), clear, ok, note)], stop: () => watch.disconnect() };
}
const rivals = (x, n) => (x.kind === 'letter' ? [...new Set(LEVELS.slice(0, Math.min(n, LAST)).flatMap((l) => l.items))].map((i) => ITEMS[i]).filter((y) => y.set === x.set).map((y) => y.t) : []);
const inked = (x) => document.fonts.load(fontFor(x).replace('PX', '40'), x.t);
// First with the letter shining through, then alone.
function write({ n, l, part, next }) {
  const jobs = writing(n); let i = 0;
  async function one() {
    const [id, guide] = jobs[i], x = ITEMS[id]; await inked(x);
    const p = pad(x, { guide, model: !guide, others: rivals(x, n), done: (good) => { if (!good) { P.weak[id] = Math.min(99, (P.weak[id] || 0) + 1); save(); } if (++i < jobs.length) one(); else next(); } });
    show(h('div', { className: 'screen' }, bar(`${n}. Write`, part + i / jobs.length / 6).el, h('div', { className: 'body' }, p.el)), () => p.stop()); if (i) say(id); else say('say-write', id);
  }
  one();
}
// The writing book: any letter or word he has met, as often as he likes.
function book() {
  const ids = [...new Set(LEVELS.slice(0, Math.min(P.level, LAST)).flatMap((l) => l.items))];
  show(h('div', { className: 'screen' }, bar('Writing book', 0).el, h('div', { className: 'body' }, h('div', { className: 'cards many' }, ids.map((id) => h('button', { className: `card ${ITEMS[id].l} ${ITEMS[id].kind === 'letter' ? 'letter' : ''}`, onclick: () => page(id, true) }, text(ITEMS[id])))))));
  async function page(id, guide) {
    const x = ITEMS[id]; await inked(x); const p = pad(x, { guide, model: !guide, tries: 99, others: rivals(x, P.level), done: () => page(id, !guide) });
    const top = bar('Writing book', 0); top.el.append(h('button', { className: 'chip', onclick: book }, 'Another')); show(h('div', { className: 'screen' }, top.el, h('div', { className: 'body' }, p.el)), () => p.stop()); say(id);
  }
}
function test({ n, l }) {
  box.test = n; keep();
  const t = testOf(n), qs = exam(n); let i = 0, right = 0; const missed = new Set(), top = bar(l.boss ? 'Boss test' : `Test ${n}`, 0), body = h('div', { className: 'body' });
  // No way out and no way back during a test.
  top.el.querySelector('.round').remove(); let open = true, paper1 = null; show(h('div', { className: `screen ${l.boss ? 'boss' : ''}` }, top.el, body), () => { open = false; paper1?.stop(); });
  const foe = l.boss ? img(l.boss) : null; if (foe) foe.className = 'enemy';
  const turn = () => { i++; top.to(i / qs.length); if (i < qs.length) one(); else over(); };
  const oops = (id) => { missed.add(id); P.weak[id] = Math.min(99, (P.weak[id] || 0) + 1); };
  async function one(intro) {
    const q = qs[i]; paper1?.stop(); paper1 = null;
    if (q.write) {
      const x = ITEMS[q.id]; await inked(x); if (!open) return;
      paper1 = pad(x, { tries: 2, easy: 1.15, others: rivals(x, n), done: (good) => { if (good) right++; else oops(q.id); turn(); } });
      body.replaceChildren(h('div', { className: 'ask' }, img('pencil', '', { width: 'min(12vmin,80px)' }), h('b', {}, 'Write what you hear')), ...paper1.el.filter(Boolean)); body.dataset.write = q.id; say('say-hearwrite', q.id); return;
    }
    delete body.dataset.write; let done = true; const hear = () => say(...q.say);
    const list = q.options.map((id) => { const x = ITEMS[id], e = h('button', { className: 'choice', lang: x.l, ariaLabel: x.kind === 'letter' ? x.t : x.en, 'data-id': id, onclick: async () => {
      if (done) return; done = true; const ok = id === q.id; for (const k of list) k.classList.add(k.dataset.id === q.id ? 'yes' : k === e ? 'no' : 'dim');
      if (ok) { right++; if (foe) { fx.hit(); foe.classList.remove('hit'); void foe.offsetWidth; foe.classList.add('hit'); } else fx.right(); } else { fx.wrong(); oops(q.id); }
      await new Promise((r) => setTimeout(r, 650)); if (!open) return; if (!ok || q.quiet) await say(q.id); await new Promise((r) => setTimeout(r, ok ? 250 : 500)); if (!open) return;
      turn();
    } }, x.kind === 'letter' ? x.t : img(x.pic)); if (x.set === 'this') e.classList.add('long'); return e; });
    body.replaceChildren(...[h('div', { className: 'ask' }, foe, ...clue(q), h('button', { className: 'play', ariaLabel: 'Hear it again', onclick: () => hear().then(wakeUp) }, img('speaker'))), h('div', { className: 'choices wait', 'data-answer': q.id }, list)]);
    // The answers wake up when the word was heard, so that quick tapping does not help.
    const wakeUp = () => { if (i === mine && done) { done = false; body.querySelector('.choices')?.classList.remove('wait'); } }, mine = i;
    (intro ? say(l.boss ? 'say-bosstest' : 'say-test', ...q.say) : hear()).then(wakeUp);
  }
  function over() {
    const stars = starsOf(n, right), up = stars && n === P.level; P = finish(P, n, right); box.test = 0; box.at = stars ? null : { n, i: 0, weak: [...missed] }; save(); send();
    const line = h('div', { className: 'stars' }, [1, 2, 3].map((k) => { const s = img('star'); if (k > stars) s.className = 'off'; return s; }));
    if (stars) {
      const prize = img(`s${n}`); prize.className = 'prize'; const next = n < LAST ? () => (P.level > n ? level(n + 1) : map()) : map;
      show(h('div', { className: 'screen' }, top.el, h('div', { className: 'body end' }, h('h2', {}, n === LAST ? 'You finished all 20!' : 'You did it!'), line, prize, h('p', {}, `${right} out of ${qs.length}`), h('div', { className: 'line' }, h('button', { className: 'big', onclick: () => map() }, 'Map'), n < LAST ? h('button', { className: 'big glow', onclick: next }, 'Next level') : null), Array.from({ length: 40 }, (_, k) => h('span', { className: 'fleck', css: { left: `${Math.random() * 100}%`, background: ['#ffd21f', '#ff5d5d', '#58c7ff', '#3ccf6e', '#a06bff'][k % 5], animationDelay: `${Math.random() * 2}s` } })))));
      fx.win(); setTimeout(() => say(up && n < LAST ? 'say-pass' : 'say-super'), 1100);
    } else {
      show(h('div', { className: 'screen' }, top.el, h('div', { className: 'body end' }, h('h2', {}, 'So close!'), h('p', {}, `${right} out of ${qs.length}. You need ${t.need}.`), img('muscle', '', { width: 'min(28vmin,200px)' }), h('button', { className: 'big glow', onclick: () => level(n) }, 'Practise and try again'))));
      fx.sad(); setTimeout(() => say('say-fail'), 900);
    }
  }
  one(true);
}

// ---------- parents
// The secret code, so that he can't change his own level.
function ask() {
  const code = h('input', { type: 'password', inputMode: 'numeric', autocomplete: 'off', ariaLabel: 'Secret code', maxLength: 6, css: { width: '8em', textAlign: 'center' } }), note = h('p', { role: 'status' }), go = h('button', { className: 'big' }, 'Open');
  const SAYS = { wrong: 'That is not the code.', wait: 'Too many tries today. Please try again tomorrow.' };
  show(h('form', { className: 'screen hello', onsubmit: async (e) => {
    e.preventDefault(); go.disabled = true; let r = {};
    try { const a = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ do: 'check', code: code.value }) }); r = { ok: a.ok, ...(await a.json()) }; } catch { /* no internet */ }
    if (!code.isConnected) return; go.disabled = false; if (r.ok) parents(); else { note.textContent = SAYS[r.error] || 'This page needs internet. Please try again.'; code.value = ''; code.focus(); }
  } }, h('h1', {}, 'For parents'), h('p', {}, 'Type the secret code'), code, note, h('div', { className: 'line' }, h('button', { type: 'button', className: 'big', onclick: () => map() }, 'Back'), go))); code.focus();
}
function parents() {
  const weak = Object.entries(P.weak).sort((a, b) => b[1] - a[1]).slice(0, 12), days = Object.entries(P.days).sort().slice(-7).reverse(), bad = new Set(box.bad || []);
  const pick = h('select', { ariaLabel: 'Level' }, LEVELS.map((l) => h('option', { value: l.n, selected: l.n === P.level }, `${l.n}. ${l.title}`))), note = h('p', { role: 'status' });
  const copy = h('button', { onclick: async () => { const list = `Wrong sounds: ${[...bad].join(', ') || 'none'}`; try { await navigator.clipboard.writeText(list); note.textContent = 'Copied. Paste it in the chat.'; } catch { note.textContent = list; } } }, 'Copy the wrong ones');
  let marking = false; const mark = h('button', { ariaPressed: 'false', onclick: () => { marking = !marking; mark.ariaPressed = String(marking); mark.textContent = marking ? 'Stop marking' : 'Mark a wrong one'; } }, 'Mark a wrong one');
  const sound = (id, label, l) => { const e = h('button', { className: bad.has(id) ? 'bad' : '', onclick: () => { if (marking) { if (!bad.delete(id)) bad.add(id); box.bad = [...bad]; keep(); e.className = bad.has(id) ? 'bad' : ''; } say(id); } }, h('span', { className: 'w', lang: l, dir: l === 'ar' ? 'rtl' : 'ltr' }, label)); return e; };
  const group = (title, list) => [h('p', {}, title), h('div', { className: 'list' }, list)], all = Object.values(ITEMS);
  show(h('div', { className: 'screen parents' }, h('div', { className: 'in' },
    h('div', { className: 'line' }, h('button', { onclick: () => map() }, 'Back to the game'), h('b', {}, 'For parents')),
    h('section', { className: 'box' }, h('h2', {}, P.level > LAST ? 'All 20 levels are done' : `Now on level ${P.level}: ${LEVELS[P.level - 1].title}`), h('p', {}, P.fails[P.level] ? `This test was tried ${P.fails[P.level]} ${P.fails[P.level] === 1 ? 'time' : 'times'} without passing.` : 'No failed test on this level.'), h('p', {}, days.length ? `Minutes played: ${days.map(([d, m]) => `${d.slice(8)}/${d.slice(5, 7)}: ${m}`).join(', ')}` : 'Not played yet.')),
    h('section', { className: 'box' }, h('h2', {}, 'Mistakes so far'), weak.length ? h('div', { className: 'list' }, weak.map(([id, k]) => sound(id, `${ITEMS[id].t} (${k})`, ITEMS[id].l))) : h('p', {}, 'None yet.')),
    h('section', { className: 'box' }, h('h2', {}, 'Go to a level'), h('p', {}, 'This changes the level on every tablet and clears the stars.'), h('div', { className: 'line' }, pick, h('button', { onclick: () => { const days1 = P.days; P = { ...fresh(Number(pick.value), P.reset + 1), days: days1 }; box.at = null; save(); parents(); } }, 'Change'))),
    h('section', { className: 'box' }, h('h2', {}, 'Check the sounds'), h('p', {}, 'The voice is made by AI. Tap each one. If one is wrong, mark it and paste the list in the chat.'), h('div', { className: 'line' }, mark, copy), note, group('Malayalam letters', all.filter((x) => x.kind === 'letter' && x.l === 'ml').map((x) => sound(x.id, x.t, 'ml'))), group('Arabic letters', all.filter((x) => x.kind === 'letter' && x.l === 'ar').map((x) => sound(x.id, x.t, 'ar'))), group('Malayalam words', all.filter((x) => x.l === 'ml' && x.kind === 'word').map((x) => sound(x.id, x.t, 'ml'))), group('Arabic words', all.filter((x) => x.l === 'ar' && x.kind === 'word').map((x) => sound(x.id, x.t, 'ar')))),
    h('section', { className: 'box' }, h('h2', {}, 'Secret code'), h('p', {}, h('a', { href: '/grade1/lock/' }, 'Change the code'), ' (needs your editor sign-in and internet).')))));
}

// ---------- start
for (const p of ['star', 'speaker', 'crocodile', 'auto', 'palm', 'tree', 'basket', 'gloves', 'ball', 'sun']) pic(p);
for (const x of Object.values(ITEMS)) if (x.pic) pic(x.pic);
document.fonts.load('600 40px NotoMl', 'അ'); document.fonts.load('600 40px Naskh', 'ا');
if (box.met) door(); else hello();
send(); navigator.serviceWorker?.register('/grade1/sw.js', { scope: '/grade1/' }).catch(() => {});
