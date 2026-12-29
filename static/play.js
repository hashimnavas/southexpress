// The games page: sign-in, nickname, cricket and the auto rickshaw. Points come from the server.
import { api, board, make, signInLink } from './player.js';
const $ = (s, e = document) => e.querySelector(s);
const you = $('.you'), account = $('.account');
let me = { member: false, games: {} };
const ranks = board($('#ranks'), () => me.nick);
const SORRY = { rest: 'കളികൾ ഇപ്പോൾ വിശ്രമത്തിലാണ്. അല്പം കഴിഞ്ഞോ നാളെയോ വീണ്ടും നോക്കൂ.', off: 'കളികൾ ഉടൻ തുടങ്ങും.' };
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
  const desk = make('a', 'go', `റിപ്പോർട്ടുകൾ പരിശോധിക്കാം (${me.waiting})`); desk.href = '/approve/';
  if (me.waiting !== undefined) you.append(desk);
  account.replaceChildren(...(me.nick ? [rename] : []), out, wipe);
}
async function know() {
  const r = await api('me');
  if (r.error) { you.replaceChildren(make('p', '', sorry(r.error))); return false; }
  me = r; show(); dress(); pts('cricket', me.games.cricket); pts('auto', me.games.auto); const g = Object.entries(me.games).filter(([k]) => k.startsWith('guess:')); pts('guess', g.length ? g.reduce((n, [, v]) => n + v, 0) : undefined);
  return true;
}
// The batter wears the reader's nickname.
const stages = {};
const dress = () => { const p = stages.cricket; if (p) { p.game.wear(me.nick); p.set(p.state()); } };
const after = async () => { await know(); ranks(); };

// The two games. They can be played even when the server cannot be reached; only the points are missing then.
await document.fonts.load('800 20px Anek', 'സൗത്ത്').catch(() => {});
const [{ stage }, { sound }, ...games] = await Promise.all(['stage', 'kit', 'cricket', 'auto'].map((f) => import(`./arcade/${f}.js`)));
for (const { default: game } of games) {
  let next = null, real = false; // next: the promise of the seed for the following game
  const ask = (body) => api(game.id, body);
  stages[game.id] = stage($(`#${game.id} .ground`), game, {
    seed: async () => {
      let r = await next; next = null;
      if (!r?.seed) r = await ask({});
      real = Number.isInteger(r.seed); return real ? r.seed : (Math.random() * 1e9) | 0;
    },
    onEnd: (s, note) => {
      if (!real) { note.textContent = 'ഈ കളിയുടെ പോയിന്റ് ചേർക്കാനായില്ല.'; return; }
      next = ask({ seed: s.seed, moves: s.moves });
      next.then((r) => {
        if (r.error) { note.textContent = r.error === 'day' ? 'പുതിയ ദിവസമോ മറ്റൊരു കളിയോ തുടങ്ങി. ഈ പോയിന്റ് ചേർത്തില്ല.' : 'ഈ കളിയുടെ പോയിന്റ് ചേർക്കാനായില്ല.'; return; }
        note.textContent = `ഇന്നത്തെ പോയിന്റ്: ${r.points}/50`; pts(game.id, r.points); if (r.more) after();
      });
    },
  });
}
const mute = $('.mute'); let quiet = false;
try { quiet = localStorage.getItem('games quiet') === '1'; } catch { /* sound on */ }
const hush = () => { sound.mute(quiet); mute.textContent = quiet ? 'ശബ്ദം കേൾക്കാം' : 'ശബ്ദം നിർത്തുക'; };
mute.addEventListener('click', () => { quiet = !quiet; hush(); try { localStorage.setItem('games quiet', quiet ? '1' : '0'); } catch { /* not kept */ } });
hush(); mute.hidden = false;

// Back from Google: the signed note is in the address, and leaves it at once.
const note = new URLSearchParams(location.hash.slice(1)), token = note.get('id_token'), refused = note.get('error');
if (token || refused) history.replaceState(null, '', '/play/');
let trouble = refused ? 'സൈൻ ഇൻ പൂർത്തിയായില്ല.' : '';
if (token && (await api('login', { token })).error) trouble = 'സൈൻ ഇൻ നടന്നില്ല. വീണ്ടും ശ്രമിക്കൂ.';
if (await know()) {
  if (trouble) you.prepend(make('p', 'say', trouble));
  ranks();
  if (/^#(cricket|auto|guess|ranks)$/.test(location.hash)) $(location.hash).scrollIntoView();
}
