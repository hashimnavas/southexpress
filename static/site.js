import { wholeLetters } from './letters.js';
import { gregorian, hijri, kollavarsham, printed } from './calendar.js';
const $ = (s) => document.querySelector(s);
const root = document.documentElement.dataset.root || '/';
const now = new Date();
const make = (tag, text) => { const e = document.createElement(tag); e.textContent = wholeLetters(text); return e; };

try { const d = printed(now); $('#day')?.replaceChildren(make('b', d.num), make('span', d.month), make('span', d.week), make('span', d.era)); } catch { /* the built date stays */ }
try { $('#dates')?.replaceChildren(gregorian(now), make('span', `കൊല്ലവർഷം ${kollavarsham(now).text}`), make('span', `ഹിജ്റ ${hijri(now)}`)); } catch { /* the built date stays */ }

const ago = (d) => {
  const m = Math.round((now - new Date(d)) / 6e4);
  if (m < 1) return 'ഇപ്പോൾ';
  if (m < 60) return `${m} മിനിറ്റ് മുമ്പ്`;
  if (m < 1440) return `${Math.round(m / 60)} മണിക്കൂർ മുമ്പ്`;
  return null;
};
for (const t of document.querySelectorAll('time')) { const a = ago(t.dateTime); if (a) { t.title = t.textContent; t.textContent = a; } }

// The reader's district is remembered in this browser only.
const store = { get: () => { try { return localStorage.getItem('district'); } catch { return null; } }, set: (v) => { try { localStorage.setItem('district', v); } catch { /* not saved */ } } };
const mine = document.querySelector(`.mydist [data-d="${CSS.escape(store.get() || '-')}"]`);
if (mine) { mine.classList.add('mine'); mine.parentElement.prepend(mine); }
$('.mydist')?.addEventListener('click', (e) => { const a = e.target.closest('[data-d]'); if (a) store.set(a.dataset.d); });

for (const b of document.querySelectorAll('[data-copy]')) b.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'ലിങ്ക് പകർത്തി'; } catch { b.textContent = b.dataset.copy; }
});

// Counts this browser once a day, after a few seconds of reading. Nothing about the reader is sent.
const today = new Date(now.getTime() + 198e5).toISOString().slice(0, 10), counted = { get: () => localStorage.getItem('counted'), set: () => localStorage.setItem('counted', today) };
if (root === '/' && today >= '2026-12-30' && !navigator.webdriver) setTimeout(() => {
  const count = () => {
    if (document.hidden) return;
    document.removeEventListener('visibilitychange', count);
    // A browser that keeps nothing would be counted on every page, so it is left out.
    try { if (counted.get() === today || localStorage.getItem('editor')) return; counted.set(); if (counted.get() !== today) return; } catch { return; }
    fetch('/api/play/visitors', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }).catch(() => {});
  };
  document.addEventListener('visibilitychange', count); count();
}, 4000);

// Search. Old and new ways of typing chillu letters count as the same.
const CHILLU = { 'ൺ': 'ണ്', 'ൻ': 'ന്', 'ർ': 'ര്', 'ൽ': 'ല്', 'ൾ': 'ള്', 'ൿ': 'ക്' };
const fold = (s) => s.normalize('NFC').replace(/[ൺൻർൽൾൿ]/g, (x) => CHILLU[x]).replace(/[\u200b-\u200d]/g, '').replace(/\u0d57/g, '\u0d4c').toLowerCase();
let index;
async function search(q) {
  const box = $('#results'), found = $('#found');
  const words = fold(q).split(/\s+/).filter(Boolean);
  if (!words.length) return;
  $('#q').value = q;
  try { index ??= await (await fetch(`${root}search.json`)).json(); } catch { found.textContent = 'തിരച്ചിൽ ഇപ്പോൾ ലഭ്യമല്ല. പേജ് വീണ്ടും തുറന്ന് നോക്കൂ.'; return; }
  const hits = index.filter(([t, , l]) => { const f = fold(`${t} ${l}`); return words.every((w) => f.includes(w)); });
  found.textContent = hits.length ? `“${q}”: ${hits.length} വാർത്തകൾ` : `“${q}” കണ്ടെത്തിയില്ല. മറ്റൊരു വാക്ക് നോക്കൂ.`;
  box.replaceChildren(...hits.slice(0, 60).map(([t, u, l, d]) => {
    const art = make('article', ''); art.className = 'card';
    const div = make('div', ''), h = make('h2', ''), a = make('a', t), m = make('p', `${l}  ${ago(d) || new Date(d).toLocaleDateString('ml-IN-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' })}`);
    a.href = root === '/' ? u : root + u; m.className = 'meta'; h.append(a); div.append(h, m); art.append(div); return art;
  }));
}
if ($('#results')) {
  search(new URLSearchParams(location.search).get('q') || '');
  $('form[role=search]').addEventListener('submit', (e) => { e.preventDefault(); search($('#q').value); if (root === '/') history.replaceState(null, '', `?q=${encodeURIComponent($('#q').value)}`); });
}
$('.sections [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });

// Tickers move at a steady speed whatever their length, and can be stopped.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
for (const t of document.querySelectorAll('.tick')) {
  const row = t.querySelector('ul');
  if (calm || !row.children.length) continue;
  const copy = row.cloneNode(true);
  copy.setAttribute('aria-hidden', 'true'); copy.inert = true;
  row.after(copy);
  const pace = () => t.style.setProperty('--d', `${Math.max(20, row.scrollWidth / (t.classList.contains('slow') ? 42 : 72))}s`);
  document.fonts.ready.then(pace); pace();
  t.classList.add('run');
  t.querySelector('button')?.addEventListener('click', (e) => { const off = t.classList.toggle('stop'); e.currentTarget.setAttribute('aria-pressed', off); });
}

// A photo travels from the card into its story.
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  const im = a && (a.closest('.card,.piece')?.querySelector('img'));
  if (im && !document.querySelector('.hero img') ) im.style.viewTransitionName = 'photo';
});

