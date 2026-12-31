// The dialect game: three local words a day. The reader taps the district on the map of Kerala.
import { api, make, signInLink } from './player.js';
import { mark } from './streak.js';
import { LAND, SIZE } from './kerala.js';
import { CLOSE, EACH, FROM, RIGHT, pointsOf, wordsOf } from './dialect-words.js';
import { today } from './hunt.js';
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, a) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); return e; };
const read = (day) => { try { const s = JSON.parse(localStorage.getItem('dialect')); if (s?.day === day && Array.isArray(s.picks) && s.picks.length <= EACH && s.picks.every((p) => Object.hasOwn(LAND, p))) return s; } catch { /* new */ } return { day, picks: [] }; };
const button = (cls, text, act) => { const b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', act); return b; };

export function dialect(box) {
  const day = today(), words = wordsOf(day), names = JSON.parse(box.dataset.districts), state = read(day);
  const keep = () => { try { localStorage.setItem('dialect', JSON.stringify(state)); } catch { /* only for this visit */ } };
  const side = make('div', 'dia-side'), acts = make('div', 'dia-acts'), map = svg('svg', { viewBox: `0 0 ${SIZE.join(' ')}`, class: 'dia-map', role: 'group', 'aria-label': 'കേരളത്തിന്റെ മാപ്പ്' });
  const lands = {}, label = svg('text', { class: 'dia-name', 'text-anchor': 'middle' });
  let pick = null, asking = false, sure = null;
  for (const [id, l] of Object.entries(LAND)) {
    const p = svg('path', { d: l.d, tabindex: 0, role: 'button', 'aria-label': names[id] }); lands[id] = p; map.append(p);
    const choose = () => { if (!asking) return; pick = id; paint(); name(id); sure.disabled = false; sure.textContent = `${names[id]}: ഉറപ്പിക്കാം`; };
    p.addEventListener('click', choose); p.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(); } });
  }
  map.append(label);
  const name = (id) => { label.textContent = id ? names[id] : ''; if (id) { const [x, y] = LAND[id].at; label.setAttribute('x', Math.min(310, Math.max(90, x))); label.setAttribute('y', y); } };
  const paint = (w) => { for (const [id, p] of Object.entries(lands)) { p.setAttribute('class', w ? (w.at.includes(id) ? 'yes' : id === pick ? 'no' : '') : id === pick ? 'on' : ''); if (w) p.removeAttribute('tabindex'); else p.setAttribute('tabindex', 0); } };
  const where = (w) => w.at.map((d) => names[d]).join(', ');
  const bubble = (w) => { const q = make('blockquote', 'dia-say'), [a, b] = w.say.includes(w.word) ? w.say.split(w.word, 2) : [null]; if (a === null || /^\p{M}/u.test(b)) q.append(w.say); else q.append(a, make('mark', '', w.word), b); return q; };

  const ask = () => {
    const n = state.picks.length, w = words[n]; pick = null; asking = true; paint(); name(null);
    sure = button('go', 'മാപ്പിൽ ഒരു ജില്ല തൊടൂ', () => { state.picks.push(pick); keep(); told(n); }); sure.disabled = true;
    side.replaceChildren(make('p', 'tag', `നാട്ടുഭാഷ ${n + 1}/${EACH}`), make('h3', 'dia-word', w.word), bubble(w), make('p', 'soft', `ഈ വാക്ക് കൂടുതൽ കേൾക്കുന്നത് എവിടെ? ശരിയായാൽ ${RIGHT}, തൊട്ടടുത്ത ജില്ലയായാൽ ${CLOSE} പോയിന്റ്.`)); acts.replaceChildren(sure);
  };
  const told = (n) => {
    const w = words[n], got = pointsOf(w, state.picks[n]); asking = false; pick = state.picks[n]; paint(w); name(got === RIGHT ? pick : w.at[0]);
    const src = make('p', 'soft', 'ഉറവിടം: '), a = make('a', '', FROM[w.from][0]); a.href = FROM[w.from][1]; a.rel = 'noopener'; src.append(a);
    const say = make('p', `dia-got g${got}`, got === RIGHT ? `ശരി! +${RIGHT}` : got ? `അടുത്തെത്തി! +${CLOSE}` : 'അല്ല!'); say.setAttribute('role', 'status');
    const next = button('go', n + 1 < EACH ? 'അടുത്ത വാക്ക്' : 'ഫലം കാണാം', () => (n + 1 < EACH ? ask() : end(true)));
    side.replaceChildren(make('p', 'tag', `നാട്ടുഭാഷ ${n + 1}/${EACH}`), say, make('h3', 'dia-word', w.word), make('p', 'dia-means', `അർഥം: ${w.means}`), make('p', '', `കൂടുതൽ കേൾക്കുന്നത്: ${where(w)}.`), ...(w.note ? [make('p', 'dia-note', w.note)] : []), src); acts.replaceChildren(next);
    next.focus({ preventScroll: true }); if (say.getBoundingClientRect().top < 0) side.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const end = async (fresh) => {
    asking = false; pick = null; paint({ at: [] }); name(null);
    const got = words.map((w, i) => pointsOf(w, state.picks[i])), sum = got.reduce((a, b) => a + b, 0), list = make('ol', 'dia-list'), note = make('p', 'say');
    note.setAttribute('role', 'status');
    words.forEach((w, i) => { const li = make('li', `g${got[i]}`); li.append(make('b', '', w.word), make('span', '', `${w.means}. ${where(w)}`), make('em', '', `+${got[i]}`)); list.append(li); });
    const wa = make('a', 'go dia-wa', 'WhatsApp-ൽ ചോദിക്കാം'); wa.target = '_blank'; wa.rel = 'noopener';
    wa.href = `https://wa.me/?text=${encodeURIComponent(`നാട്ടുഭാഷ: ഇന്ന് എനിക്ക് ${sum}/${EACH * RIGHT} ${got.map((g) => (g === RIGHT ? '🟩' : g ? '🟨' : '🟥')).join('')}\n“${words[0].word}” ഏതു നാട്ടിലെ വാക്കാണെന്ന് അറിയാമോ?\n${location.origin}/#today`)}`;
    side.replaceChildren(make('p', 'tag', 'നാട്ടുഭാഷ'), make('p', 'dia-sum', `${sum}/${EACH * RIGHT}`), list, note, make('p', 'soft', 'നാളെ മൂന്നു പുതിയ വാക്കുകൾ.')); acts.replaceChildren(wa); box.classList.add('over');
    if (!fresh && state.sent) return;
    if (fresh) mark();
    const r = await api('dialect', { day, picks: state.picks });
    if (r.points === undefined) { note.textContent = r.error === 'day' ? 'പുതിയ ദിവസം തുടങ്ങി. ഈ പോയിന്റ് ചേർത്തില്ല.' : 'പോയിന്റ് ചേർക്കാനായില്ല. പേജ് വീണ്ടും തുറന്നാൽ ഒന്നുകൂടി ശ്രമിക്കും.'; return; }
    state.sent = true; keep(); note.className = 'thanks'; note.textContent = `${r.points} പോയിന്റ് ചേർത്തു.`;
    if (!r.member) note.after(signInLink());
  };
  const from = make('p', 'dia-from', 'മാപ്പ്: '), by = make('a', '', 'DataMeet'), lic = make('a', '', 'CC BY 2.5 IN');
  by.href = 'https://github.com/datameet/maps'; lic.href = 'https://creativecommons.org/licenses/by/2.5/in/'; by.rel = lic.rel = 'noopener'; from.append(by, ', ', lic);
  box.replaceChildren(side, map, acts, from);
  if (state.picks.length < EACH) ask(); else end(false);
}
