// Days in a row that this browser read or played. Kept in this browser only; nothing is sent.
import { wholeLetters } from './letters.js';
const NEED = 5; // seconds of reading
export const dayOf = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const sound = (s) => (s && /^\d{4}-\d\d-\d\d$/.test(s.last) && Number.isInteger(s.n) && s.n > 0 ? s : null);
// The next record after reading or playing on `today`. A clock set back changes nothing.
export function step(old, today) {
  const s = sound(old);
  if (!s) return { last: today, n: 1, best: 1 };
  const g = gap(s.last, today);
  if (g <= 0) return s;
  const n = g === 1 ? s.n + 1 : 1;
  return { last: today, n, best: Math.max(s.best || 0, s.n, n), ...(g > 1 && s.n > 1 ? { lost: s.n } : {}) };
}
// none: nothing yet. done: today counts. wait: today is still open. broken: a day was missed.
export function look(old, today) {
  const s = sound(old);
  if (!s) return { is: 'none', n: 0, best: 0 };
  const g = gap(s.last, today), best = Math.max(s.best || 0, s.n);
  if (g <= 0) return { is: 'done', n: s.n, best, lost: s.lost };
  if (g === 1) return { is: 'wait', n: s.n, best };
  return s.n > 1 ? { is: 'broken', n: s.n, best } : { is: 'none', n: 0, best };
}
export function words(v) {
  if (v.is === 'none') return ['ദിവസവും വായിക്കൂ, ബാഡ്ജ് നേടൂ', 'ഒരു ദിവസം വിട്ടുപോയാൽ ബാഡ്ജ് പൊട്ടും.'];
  if (v.is === 'broken') return [`${v.n} ദിവസത്തെ ബാഡ്ജ് പൊട്ടി`, 'ഒരു ദിവസം വിട്ടുപോയി. ഇന്ന് വീണ്ടും തുടങ്ങാം.'];
  if (v.is === 'wait') return [`മുടങ്ങാതെ ${v.n} ദിവസം`, 'ഇന്ന് ഒരു വാർത്ത വായിക്കൂ, അല്ലെങ്കിൽ ഒരു കളി കളിക്കൂ.'];
  if (v.n === 1) return ['ഇന്ന് ഒന്നാം ദിവസം', v.lost ? `${v.lost} ദിവസത്തെ ബാഡ്ജ് പൊട്ടി. പുതിയത് തുടങ്ങി.` : 'നാളെയും വന്നാൽ ബാഡ്ജ് വളരും.'];
  return [`മുടങ്ങാതെ ${v.n} ദിവസം`, v.n < 7 ? `${7 - v.n} ദിവസം കൂടി കഴിഞ്ഞാൽ സ്വർണ ബാഡ്ജ്.` : 'നാളെയും വരൂ, ബാഡ്ജ് പൊട്ടാതെ നോക്കൂ.'];
}

const read = () => { try { return JSON.parse(localStorage.getItem('streak')); } catch { return null; } };
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = wholeLetters(text); return e; };
const EDGE = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2, r = i % 2 ? 43 : 48; return `${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`; }).join('L');
let made = 0;
// A rubber-stamp seal with the number of days. A missed day breaks it in two.
function seal(v) {
  const box = make('span', `seal seal-${v.is}${v.n >= 7 ? ' seal-gold' : ''}`), id = `seal${made++}`;
  const face = `<path class="edge" d="M${EDGE}z"/><circle class="ring" cx="50" cy="50" r="36"/><text x="50" y="${v.n > 99 ? 61 : 64}" text-anchor="middle"${v.n > 99 ? ' class="long"' : ''}>${v.n || '?'}</text>`;
  box.innerHTML = v.is === 'broken'
    ? `<svg viewBox="-8 -4 116 108" aria-hidden="true"><clipPath id="${id}a"><path d="M-9-9H56L44 22 58 44 42 66 54 109H-9z"/></clipPath><clipPath id="${id}b"><path d="M109-9H56L44 22 58 44 42 66 54 109H109z"/></clipPath><g transform="translate(-5 2) rotate(-7 50 50)"><g clip-path="url(#${id}a)">${face}</g></g><g transform="translate(5 1) rotate(8 50 50)"><g clip-path="url(#${id}b)">${face}</g></g></svg>`
    : `<svg viewBox="0 0 100 100" aria-hidden="true">${face}</svg>`;
  return box;
}
function fill(box, v, week) {
  const [head, text] = words(v), div = make('div');
  div.append(make('b', '', head), make('span', '', text));
  if (week) {
    const on = v.is === 'done' || v.is === 'wait' ? (v.n % 7 || (v.is === 'done' ? 7 : 0)) : 0, row = make('i', 'week'); row.ariaHidden = 'true';
    for (let i = 0; i < 7; i++) row.append(make('i', i < on ? 'on' : '')); div.append(row);
    if (v.best > v.n && v.best > 1) div.append(make('small', '', `ഇതുവരെ ഏറ്റവും കൂടുതൽ: ${v.best} ദിവസം`));
  }
  box.replaceChildren(seal(v), div);
}
function paint() { for (const box of document.querySelectorAll('.streak')) { fill(box, look(read(), dayOf()), true); box.hidden = false; } }
// Counts today. The first time each day a small note says so.
export function mark() {
  const old = read(), today = dayOf(), now = step(old, today);
  if (sound(old) && now.last === old.last) return;
  try { localStorage.setItem('streak', JSON.stringify(now)); if (!sound(read())) return; } catch { return; }
  paint();
  const note = make('div', 'streak-note'); note.setAttribute('role', 'status'); document.body.append(note);
  fill(note, look(now, today)); note.addEventListener('click', () => note.remove()); setTimeout(() => note.remove(), 6000);
}
// Reading: a story, a day's help or an old paper, or the opened front page, in view for a few seconds.
export function watch() {
  paint();
  const page = document.querySelector('.story:not(.fixed),.oldpaper,.helpers.all'), front = document.body.classList.contains('home');
  let timer, n = 0;
  const go = () => {
    clearInterval(timer); if (document.hidden) return;
    paint(); if (!page && !front) return;
    timer = setInterval(() => {
      if (look(read(), dayOf()).is === 'done') { clearInterval(timer); return; }
      if (page || document.body.classList.contains('reading') || document.documentElement.classList.contains('flat')) n++;
      if (n >= NEED) { n = 0; clearInterval(timer); mark(); }
    }, 1000);
  };
  document.addEventListener('visibilitychange', go); go();
}
