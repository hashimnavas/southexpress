// The games page: sign-in, nickname, cricket and the auto rickshaw. Points come from the server.
import { api, board, make, signInLink } from './player.js';
import { mark } from './streak.js';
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
  home();
  if (!me.member) {
    const p = make('p', '', me.points?.day ? `ഇന്ന് ${me.points.day} പോയിന്റ്. ലീഡർബോർഡിൽ ചേർക്കാൻ സൈൻ ഇൻ ചെയ്യൂ.` : 'സൈൻ ഇൻ ചെയ്യാതെയും കളിക്കാം. ലീഡർബോർഡിൽ വരാൻ സൈൻ ഇൻ ചെയ്യൂ.');
    const why = make('small', '', 'നിങ്ങളുടെ പേരും ഇമെയിലും ഞങ്ങൾ ചോദിക്കില്ല. '), more = make('a', '', 'സ്വകാര്യതാ നയം'); more.href = '/privacy-policy/'; why.append(more);
    you.replaceChildren(p, signInLink(), why, ...(me.challenges?.length ? [mine()] : [])); account.replaceChildren(); return;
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
  const desk = make('a', 'go', `പരിശോധിക്കാനുള്ളവ (${me.waiting})`); desk.href = '/approve/';
  const seen = make('a', 'go', 'സന്ദർശകരുടെ എണ്ണം'); seen.href = '/visitors/';
  const pen = make('a', 'go', 'വാർത്ത എഴുതാം'); pen.href = '/write/';
  const sell = make('a', 'go', 'ബാനർ പരസ്യങ്ങൾ'); sell.href = '/sell/';
  if (me.waiting !== undefined) you.append(pen, sell, desk, seen);
  if (me.challenges?.length) you.append(mine());
  account.replaceChildren(...(me.nick ? [rename] : []), out, wipe);
}
// The challenges this reader has sent, and how the friends did.
function mine() {
  const box = make('div', 'dares'), list = new Map(); box.append(make('b', '', 'നിങ്ങളുടെ ചലഞ്ചുകൾ'));
  for (const x of me.challenges) { if (!list.has(x.id)) list.set(x.id, { ...x, n: 0 }); if (x.theirs !== null) list.get(x.id).n++; }
  for (const x of list.values()) {
    const a = make('a', '', `${GAME[x.game]} ${x.score}: `); a.href = `/play/?c=${x.id}`;
    if (x.n) { const w = make('bdi', '', x.nick || FRIEND); a.append(w, ` ${x.theirs}${x.theirs > x.score ? ', ജയിച്ചു!' : ''}${x.n > 1 ? ` (${x.n} പേർ കളിച്ചു)` : ''}`); } else a.append('ആരും കളിച്ചിട്ടില്ല');
    box.append(a);
  }
  return box;
}
// District against district.
const pick = $('#home'), told = $('.home small');
function home() {
  const ok = me.member && me.nick; pick.disabled = !ok; pick.value = me.district || '';
  told.textContent = ok ? '' : me.member ? 'ആദ്യം വിളിപ്പേര് നൽകൂ.' : 'ജില്ലയ്ക്കു വേണ്ടി കളിക്കാൻ മുകളിൽ സൈൻ ഇൻ ചെയ്യൂ.';
}
pick.addEventListener('change', async () => {
  if (!pick.value) { pick.value = me.district || ''; return; }
  const r = await api('home', { district: pick.value });
  if (r.ok) { me.district = pick.value; told.textContent = 'സൂക്ഷിച്ചു. നിങ്ങളുടെ പോയിന്റ് അല്പസമയത്തിനകം ജില്ലയിൽ ചേരും.'; war(); } else { pick.value = me.district || ''; told.textContent = sorry(r.error); }
});
async function war() {
  const { list } = await api('districts'); if (!list) return;
  const most = Math.max(1, list[0].points), name = Object.fromEntries([...pick.options].map((o) => [o.value, o.textContent]));
  $('.war').replaceChildren(...list.map((d) => { const li = make('li', `${d.id === me.district ? 'me' : ''}${d.points ? '' : ' nil'}`), bar = make('meter'); bar.max = most; bar.value = d.points; bar.ariaLabel = name[d.id]; li.append(make('b', '', name[d.id]), bar, make('span', '', String(d.points))); return li; }));
}
async function know() {
  const r = await api('me');
  if (r.error) { you.replaceChildren(make('p', '', sorry(r.error))); return false; }
  me = r; show();
  // The team also becomes "My district" on the front page, if none was chosen there.
  try { if (me.district && !localStorage.getItem('district')) localStorage.setItem('district', me.district); } catch { /* not saved */ }
  dress(); pts('cricket', me.games.cricket); pts('auto', me.games.auto); const g = Object.entries(me.games).filter(([k]) => k.startsWith('guess:')); { const d = [me.games.dialect, me.games.hidden].filter((n) => n !== undefined); pts('daily3', d.length ? d.reduce((a, b) => a + b, 0) : undefined); } pts('guess', g.length ? g.reduce((n, [, v]) => n + v, 0) : undefined);
  return true;
}
// The batter wears the reader's nickname.
const stages = {};
const dress = () => { const p = stages.cricket; if (p) { p.game.wear(me.nick); p.set(p.state()); } };
const after = async () => { await know(); ranks(); };

// A friend's challenge: /play/?c=… gives the same balls or the same road, and a score to beat.
const UNIT = { cricket: 'റൺസ്', auto: 'പോയിന്റ്' }, GAME = { cricket: 'ക്രിക്കറ്റ്', auto: 'ഓട്ടോ ഓട്ടം' }, SAME = { cricket: 'അതേ 30 പന്തുകൾ', auto: 'അതേ റോഡ്' }, FRIEND = 'ഒരു സുഹൃത്ത്';
let dare = null, asked = new URLSearchParams(location.search).get('c');
try { if (asked) sessionStorage.setItem('dare', asked); else if (/id_token|error/.test(location.hash)) asked = sessionStorage.getItem('dare'); else sessionStorage.removeItem('dare'); } catch { /* only in the address */ }
async function dared() {
  const box = $('.dare'); if (!asked) return;
  const r = await api(`challenge?id=${encodeURIComponent(asked)}`);
  const plain = make('a', 'plain', 'സാധാരണ കളി'); plain.href = '/play/';
  box.hidden = false;
  if (r.error) { box.replaceChildren(make('p', '', r.error === 'gone' ? 'ഈ ചലഞ്ചിന്റെ സമയം കഴിഞ്ഞു. പുതിയൊരു കളി കളിച്ച് നിങ്ങൾക്കും ചലഞ്ച് അയക്കാം.' : sorry(r.error))); asked = null; return; }
  dare = r; const nick = make('b', '', r.nick || FRIEND); nick.dir = 'auto';
  const h = make('h2'), sum = make('p', 'beat', `${r.score} ${UNIT[r.game]}`); h.append(...(r.mine ? ['നിങ്ങളുടെ ചലഞ്ച്'] : [nick, ' ചലഞ്ച് ചെയ്യുന്നു!']));
  const go = button(r.mine ? 'വീണ്ടും കളിക്കാം' : 'ഏറ്റെടുക്കാം', 'go', () => { $(`#${r.game} .stage`)?.scrollIntoView({ block: 'center' }); stages[r.game]?.begin(); }); go.disabled = !stages[r.game];
  const list = make('ol'); for (const t of r.tries) { const li = make('li', t.score > r.score ? 'won' : ''), who = make('b', '', t.nick || FRIEND); who.dir = 'auto'; li.append(who, make('span', '', `${t.score}${t.score > r.score ? ' ജയിച്ചു' : ''}`)); list.append(li); }
  box.replaceChildren(h, sum, make('p', '', `${GAME[r.game]}: ${SAME[r.game]}. ഇതു മറികടക്കാമോ? എത്ര തവണയും ശ്രമിക്കാം. ചലഞ്ചിൽ ലീഡർബോർഡ് പോയിന്റ് ഇല്ല.`), go, plain, ...(r.tries.length ? [list] : []));
}
// The buttons under a finished game. The link is ready at once; the server keeps the challenge when one is pressed.
function send(note, game, s, id, c) {
  const url = `${location.origin}/c/${id}`, text = `${GAME[game.id]}: ഞാൻ ${s.score} ${UNIT[game.id]} നേടി. ${SAME[game.id]} നിങ്ങൾക്കും. എന്നെ തോൽപ്പിക്കാമോ?`;
  let kept = null; const row = make('div', 'send'), wa = make('a', 'wa', 'WhatsApp-ൽ ചലഞ്ച് ചെയ്യൂ');
  const keep = async () => { const r = await (kept ??= api('challenge', { game: game.id, id, ...(c ? { c } : {}) })); if (r.error) { kept = null; note.textContent = 'ചലഞ്ച് സൂക്ഷിക്കാനായില്ല. വീണ്ടും ശ്രമിക്കൂ.'; } else know(); };
  wa.href = `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`; wa.target = '_blank'; wa.rel = 'noopener'; wa.addEventListener('click', keep);
  const other = button(navigator.share ? 'മറ്റു വഴികൾ' : 'ലിങ്ക് പകർത്തുക', '', () => {
    keep();
    if (navigator.share) navigator.share({ text, url }).catch(() => {});
    else navigator.clipboard.writeText(`${text}\n${url}`).then(() => { other.textContent = 'പകർത്തി'; }, () => { other.textContent = url; });
  });
  row.append(wa, other); note.after(row);
}

await dared();
// The two games. They can be played even when the server cannot be reached; only the points are missing then.
await document.fonts.load('800 20px Anek', 'സൗത്ത്').catch(() => {});
const [{ stage }, { sound }, ...games] = await Promise.all(['stage', 'kit', 'cricket', 'auto'].map((f) => import(`./arcade/${f}.js`)));
for (const { default: game } of games) {
  const shop = $(`#${game.id}`).dataset.ad; if (shop) await game.sponsor(shop);
  let next = null, real = false; // next: the promise of the seed for the following game
  const c = dare?.game === game.id ? dare.id : null, ask = (body) => api(game.id, c ? { ...body, c } : body);
  stages[game.id] = stage($(`#${game.id} .ground`), game, {
    seed: async () => {
      let r = await next; next = null;
      if (!r?.seed) r = await ask({});
      real = Number.isInteger(r.seed); return real ? r.seed : (Math.random() * 1e9) | 0;
    },
    goal: c ? `ലക്ഷ്യം ${dare.score + 1}` : '',
    onEnd: (s, note) => {
      mark();
      if (!real) { note.textContent = 'ഈ കളിയുടെ പോയിന്റ് ചേർക്കാനായില്ല.'; return; }
      next = ask({ seed: s.seed, moves: s.moves });
      next.then((r) => {
        if (r.error) { note.textContent = r.error === 'day' ? 'പുതിയ ദിവസമോ മറ്റൊരു കളിയോ തുടങ്ങി. ഈ പോയിന്റ് ചേർത്തില്ല.' : 'ഈ കളിയുടെ പോയിന്റ് ചേർക്കാനായില്ല.'; return; }
        if (s.score > 0) send(note, game, s, r.dare, c);
        if (c) {
          const d = r.score - r.beat;
          note.textContent = dare.mine ? `നിങ്ങളുടെ ചലഞ്ച്: ${r.beat}` : d > 0 ? `ചലഞ്ച് ജയിച്ചു! ${d} കൂടുതൽ.` : d ? `${-d + 1} കൂടി വേണമായിരുന്നു.` : 'ഒപ്പത്തിനൊപ്പം! ഒന്നു കൂടി മതി.';
          dared(); return;
        }
        note.textContent = `ഇന്നത്തെ പോയിന്റ്: ${r.points}/50`; pts(game.id, r.points); if (r.more) after();
      });
    },
  });
}
{ const b = $('.dare .go'); if (b) b.disabled = false; }
const mute = $('.mute'); let quiet = false;
try { quiet = localStorage.getItem('games quiet') === '1'; } catch { /* sound on */ }
const hush = () => { sound.mute(quiet); mute.textContent = quiet ? 'ശബ്ദം കേൾക്കാം' : 'ശബ്ദം നിർത്തുക'; };
mute.addEventListener('click', () => { quiet = !quiet; hush(); try { localStorage.setItem('games quiet', quiet ? '1' : '0'); } catch { /* not kept */ } });
hush(); mute.hidden = false;

// Back from Google: the signed note is in the address, and leaves it at once.
const note = new URLSearchParams(location.hash.slice(1)), token = note.get('id_token'), refused = note.get('error');
if (token || refused) history.replaceState(null, '', asked ? `/play/?c=${encodeURIComponent(asked)}` : '/play/');
let trouble = refused ? 'സൈൻ ഇൻ പൂർത്തിയായില്ല.' : '';
if (token && (await api('login', { token })).error) trouble = 'സൈൻ ഇൻ നടന്നില്ല. വീണ്ടും ശ്രമിക്കൂ.';
// Somebody who came from the photo page goes back there.
try { if (token || refused) { const back = sessionStorage.getItem('back'); sessionStorage.removeItem('back'); if (back === '/photo/' && !trouble) location.replace(back); } } catch { /* private window */ }
if (await know()) {
  if (trouble) you.prepend(make('p', 'say', trouble));
  ranks(); war();
  if (dare) $('.dare').scrollIntoView({ block: 'center' });
  if (/^#(cricket|auto|guess|ranks|war)$/.test(location.hash)) $(location.hash).scrollIntoView();
}
