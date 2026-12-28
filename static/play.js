// The games page: sign-in, nickname, the letter game and the mini sudoku. Points come from the server.
import { api, board, make, signInLink } from './player.js';
const $ = (s, e = document) => e.querySelector(s);
const you = $('.you'), account = $('.account');
let me = { member: false, games: {} };
const ranks = board($('#ranks'), () => me.nick);
const SORRY = { rest: 'കളികൾ ഇപ്പോൾ വിശ്രമത്തിലാണ്. അല്പം കഴിഞ്ഞോ നാളെയോ വീണ്ടും നോക്കൂ.', off: 'കളികൾ ഉടൻ തുടങ്ങും.', day: 'പുതിയ ദിവസമായി! പേജ് വീണ്ടും തുറക്കൂ.' };
const sorry = (e) => SORRY[e] || 'ഇപ്പോൾ ബന്ധം കിട്ടുന്നില്ല. വീണ്ടും ശ്രമിക്കൂ.';
const button = (text, cls, act) => { const b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', act); return b; };
const pts = (id, n) => { $(`#${id} .pts`).textContent = n === undefined ? '' : `${n} പോയിന്റ്`; };

function nameForm() {
  const f = make('form', 'name'), l = make('label', '', 'ലീഡർബോർഡിലെ വിളിപ്പേര്'), i = make('input'), b = make('button', 'go', 'സൂക്ഷിക്കുക'), say = make('p', 'say');
  i.id = 'nick'; l.htmlFor = 'nick'; i.maxLength = 40; i.autocomplete = 'off'; i.required = true; i.value = me.nick || ''; say.setAttribute('role', 'alert');
  f.append(l, i, b, make('small', '', 'ഇത് എല്ലാവർക്കും കാണാം. യഥാർഥ പേരോ ഫോൺ നമ്പറോ നൽകരുത്.'), say);
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); b.disabled = true;
    const r = await api('nick', { nick: i.value }); b.disabled = false;
    if (r.nick) { me.nick = r.nick; await know(); ranks(); return; }
    say.textContent = { short: 'രണ്ട് അക്ഷരമെങ്കിലും വേണം.', long: '16 അക്ഷരം വരെ മാത്രം.', letters: 'മലയാളമോ ഇംഗ്ലീഷോ അക്ഷരങ്ങളും അക്കങ്ങളും മാത്രം ഉപയോഗിക്കൂ.', taken: 'ഈ പേര് എടുക്കാനാവില്ല. മറ്റൊന്ന് നോക്കൂ.' }[r.error] || sorry(r.error);
  });
  return f;
}
function show() {
  if (!me.member) {
    const p = make('p', '', me.points?.day ? `ഇന്ന് ${me.points.day} പോയിന്റ്. ലീഡർബോർഡിൽ ചേർക്കാൻ സൈൻ ഇൻ ചെയ്യൂ.` : 'സൈൻ ഇൻ ചെയ്യാതെയും കളിക്കാം. ലീഡർബോർഡിൽ വരാൻ സൈൻ ഇൻ ചെയ്യൂ.');
    const why = make('small', '', 'നിങ്ങളുടെ പേരും ഇമെയിലും ഞങ്ങൾ ചോദിക്കില്ല. '), more = make('a', '', 'സ്വകാര്യതാ നയം'); more.href = '/privacy-policy/'; why.append(more);
    you.replaceChildren(p, signInLink(), why); account.replaceChildren(); return;
  }
  if (!me.nick) { you.replaceChildren(nameForm()); $('#nick').focus({ preventScroll: true }); } else {
    const hi = make('p', 'hi'), nick = make('b', '', me.nick), score = make('ul', 'score'); nick.dir = 'auto'; hi.append(nick);
    for (const [k, n] of [['day', 'ഇന്ന്'], ['week', 'ഈ ആഴ്ച'], ['all', 'ആകെ']]) { const li = make('li'); li.append(make('small', '', n), make('b', '', String(me.points[k])), make('span', '', me.place[k] ? `#${me.place[k]}` : '')); score.append(li); }
    you.replaceChildren(hi, score);
  }
  const out = button('സൈൻ ഔട്ട്', '', async () => { if ((await api('logout', {})).ok) location.replace('/play/'); });
  const rename = button('വിളിപ്പേര് മാറ്റുക', '', () => { you.replaceChildren(nameForm()); $('#nick').focus(); });
  let sure = false;
  const wipe = button('അക്കൗണ്ട് മായ്ക്കുക', '', async () => {
    if (!sure) { sure = true; wipe.textContent = 'ഉറപ്പാണോ? എല്ലാ പോയിന്റും എന്നേക്കുമായി പോകും'; wipe.className = 'sure'; return; }
    if ((await api('delete', {})).ok) location.replace('/play/'); else wipe.textContent = sorry();
  });
  account.replaceChildren(...(me.nick ? [rename] : []), out, wipe);
}
async function know() {
  const r = await api('me');
  if (r.error) { you.replaceChildren(make('p', '', sorry(r.error))); return false; }
  me = r; show(); pts('words', me.games.words); pts('sudoku', me.sudoku.done ? me.games.sudoku : undefined); pts('news', me.games.quiz);
  return true;
}
const after = async () => { await know(); ranks(); };

// Letter game: tap the pieces into order.
const yard = $('#words .ground');
let words, today;
function word() {
  const i = words.findIndex((w) => !w.end), row = make('ol', 'steps');
  row.append(...words.map((w, k) => make('li', w.end === 1 ? 'ok' : w.end ? 'no' : k === i ? 'at' : '', w.end ? w.word : String(k + 1))));
  if (i < 0) { yard.replaceChildren(row, make('p', 'done', `5-ൽ ${words.filter((w) => w.end === 1).length} വാക്കുകൾ കണ്ടെത്തി!`), make('p', 'soft', 'നാളെ പുതിയ 5 വാക്കുകൾ.')); return; }
  const w = words[i], picked = [], slots = make('div', 'slots'), tiles = make('div', 'tiles'), say = make('p', 'say');
  say.setAttribute('role', 'status');
  const draw = () => {
    slots.replaceChildren(...w.tiles.map((_, k) => { const s = button(picked[k] === undefined ? '' : w.tiles[picked[k]], picked[k] === undefined ? '' : 'on', () => { if (picked[k] !== undefined) { picked.splice(k, 1); draw(); } }); s.disabled = picked[k] === undefined; s.ariaLabel = picked[k] === undefined ? `കളം ${k + 1}, ഒഴിവ്` : `${w.tiles[picked[k]]}, മാറ്റുക`; return s; }));
    [...tiles.children].forEach((t, k) => { t.disabled = picked.includes(k); });
  };
  const send = async (body) => {
    yard.inert = true;
    const r = await api('words', { day: today, i, ...body });
    yard.inert = false;
    if (!r.words) { say.textContent = sorry(r.error); picked.length = 0; draw(); return; }
    words = r.words; pts('words', r.points);
    if (words[i].end) { word(); after(); } else { slots.classList.remove('bad'); void slots.offsetWidth; slots.classList.add('bad'); say.textContent = 'അതല്ല. ഒന്നുകൂടി നോക്കൂ.'; picked.length = 0; draw(); }
  };
  tiles.append(...w.tiles.map((t, k) => button(t, '', () => { picked.push(k); draw(); if (picked.length === w.tiles.length) send({ order: [...picked] }); })));
  yard.replaceChildren(row, make('p', 'clue', w.clue), slots, tiles, say, button('ഉത്തരം കാണിക്കൂ', 'quiet', () => send({ skip: true })));
  draw();
}

// Mini sudoku.
const field = $('#sudoku .ground');
let clock;
const mmss = (ms) => `${Math.floor(ms / 6e4)}:${String(Math.floor(ms / 1e3) % 60).padStart(2, '0')}`;
const same = (a, b) => a !== b && (Math.floor(a / 6) === Math.floor(b / 6) || a % 6 === b % 6 || (Math.floor(a / 12) === Math.floor(b / 12) && Math.floor((a % 6) / 3) === Math.floor((b % 6) / 3)));
function sudoku(s, day) {
  clearInterval(clock);
  if (!s.grid) {
    field.replaceChildren(make('p', 'clue', 'ഓരോ വരിയിലും നിരയിലും കട്ടിയുള്ള കള്ളിയിലും 1 മുതൽ 6 വരെ ഒരിക്കൽ മാത്രം.'), make('p', 'soft', 'തുടങ്ങുമ്പോൾ സമയം ഓടിത്തുടങ്ങും. വേഗം തീർത്താൽ കൂടുതൽ പോയിന്റ്.'), button('തുടങ്ങാം', 'go', async (e) => {
      const b = e.currentTarget; b.disabled = true;
      const r = await api('sudoku', {}); if (r.grid) sudoku(r, r.day); else { b.disabled = false; b.after(make('p', 'say', sorry(r.error))); }
    })); return;
  }
  if (s.done) { pts('sudoku', s.points); field.replaceChildren(make('p', 'done', `${mmss(s.ms)} മിനിറ്റിൽ തീർത്തു!`), make('p', 'soft', 'നാളെ പുതിയ സുഡോകു.')); return; }
  const key = `sudoku ${day}`, t0 = Date.now() - s.ms;
  let cells = [...s.grid], at = cells.indexOf(0), sending = false;
  try { const kept = JSON.parse(localStorage.getItem(key)); if (Array.isArray(kept) && kept.length === 36) cells = s.grid.map((v, i) => v || (kept[i] >= 1 && kept[i] <= 6 ? kept[i] : 0)); } catch { /* start fresh */ }
  const timer = make('p', 'timer', mmss(s.ms)), grid = make('div', 'grid'), pad = make('div', 'pad'), say = make('p', 'say');
  say.setAttribute('role', 'status'); timer.setAttribute('aria-hidden', 'true'); grid.setAttribute('role', 'group'); grid.ariaLabel = 'സുഡോകു';
  clock = setInterval(() => { timer.textContent = mmss(Date.now() - t0); }, 1000);
  const draw = () => [...grid.children].forEach((b, i) => {
    const bad = cells[i] && cells.some((v, j) => v === cells[i] && same(i, j));
    b.textContent = cells[i] || ''; b.className = [s.grid[i] ? 'fixed' : '', i === at ? 'at' : '', at >= 0 && same(i, at) ? 'near' : '', bad ? 'bad' : ''].join(' ').trim();
    b.ariaLabel = `വരി ${Math.floor(i / 6) + 1}, നിര ${i % 6 + 1}: ${cells[i] || 'ഒഴിവ്'}`; b.tabIndex = i === Math.max(at, 0) ? 0 : -1;
  });
  const put = async (v) => {
    if (at < 0 || s.grid[at] || sending) return;
    cells[at] = v; try { localStorage.setItem(key, JSON.stringify(cells)); } catch { /* not kept */ }
    draw();
    if (cells.includes(0)) return;
    if (cells.some((c, i) => cells.some((d, j) => c === d && same(i, j)))) { say.textContent = 'ചുവന്ന അക്കങ്ങൾ ആവർത്തിക്കുന്നു.'; return; }
    sending = true; const r = await api('sudoku', { day, cells }); sending = false;
    if (r.done) { try { localStorage.removeItem(key); } catch { /* fine */ } sudoku(r, day); after(); } else say.textContent = r.error ? sorry(r.error) : 'എവിടെയോ പിശകുണ്ട്. ഒന്നുകൂടി നോക്കൂ.';
  };
  const move = (i) => { at = i; draw(); grid.children[i].focus({ preventScroll: true }); };
  grid.append(...cells.map((_, i) => button('', '', () => { at = i; say.textContent = ''; draw(); })));
  grid.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -6, ArrowDown: 6 }[e.key];
    if (step) { e.preventDefault(); const to = at + step; if (to >= 0 && to < 36 && (Math.abs(step) === 6 || Math.floor(to / 6) === Math.floor(at / 6))) move(to); } else if (/^[1-6]$/.test(e.key)) put(+e.key); else if (['Backspace', 'Delete', '0'].includes(e.key)) { e.preventDefault(); put(0); }
  });
  pad.append(...[1, 2, 3, 4, 5, 6].map((v) => button(String(v), '', () => put(v))), button('മായ്ക്കുക', 'rub', () => put(0)));
  field.replaceChildren(timer, grid, pad, say); draw();
}

// Back from Google: the signed note is in the address, and leaves it at once.
const note = new URLSearchParams(location.hash.slice(1)), token = note.get('id_token'), refused = note.get('error');
if (token || refused) history.replaceState(null, '', '/play/');
let trouble = refused ? 'സൈൻ ഇൻ പൂർത്തിയായില്ല.' : '';
if (token && (await api('login', { token })).error) trouble = 'സൈൻ ഇൻ നടന്നില്ല. വീണ്ടും ശ്രമിക്കൂ.';
if (await know()) {
  if (trouble) you.prepend(make('p', 'say', trouble));
  const w = await api('words');
  if (w.words) { words = w.words; today = w.day; word(); } else yard.replaceChildren(make('p', 'say', sorry(w.error)));
  sudoku(me.sudoku, today);
  ranks();
  if (/^#(words|sudoku|news|ranks)$/.test(location.hash)) $(location.hash).scrollIntoView();
}
