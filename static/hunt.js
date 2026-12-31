// The hidden object of the day on the front page. It stands in the line, in a free place of a box that is neither news nor an ad,
// so it never covers anything. The choice of place is the same for everybody.
import { api, make } from './player.js';
import { mark } from './streak.js';
import { FOUND, HINTED, spotOf, thingOf } from './hunt-things.js';
// [id, where it goes, the part of the paper named in the hint]
const SPOTS = [
  ['gold', '.gold .note', 'സ്വർണവിലയുടെ അടുത്ത്'], ['money', '.board > p:last-child', 'കറൻസി നിരക്കിന്റെ അടുത്ത്'], ['cricket', '.cricket > .note', 'ക്രിക്കറ്റ് സ്കോർബോർഡിൽ'],
  ['cal', '.cal > .note', 'കലണ്ടറിന്റെ അടുത്ത്'], ['helps', '#helps .help:last-child footer', 'അറിഞ്ഞിരിക്കാം എന്ന ഭാഗത്ത്'], ['predict', '#predict > .soft', 'പ്രവചിക്കൂ എന്ന ഭാഗത്ത്'], ['problems', '#problems .soft', 'നാട്ടിലെ പ്രശ്നം എന്ന ഭാഗത്ത്'],
  ['games', '#games .promos a:last-child small', 'കളിക്കളത്തിൽ'], ['mypaper', '#mypaper p:last-of-type', 'എന്റെ പത്രം എന്ന ഭാഗത്ത്'], ['others', '#others .else .note', 'മറ്റു മാധ്യമങ്ങളിൽ എന്ന ഭാഗത്ത്'], ['others2', '#others li:nth-child(9)', 'മറ്റു മാധ്യമങ്ങളിലെ തലക്കെട്ടുകൾക്കിടയിൽ'],
  ['dist', '.mydist .dl', 'ജില്ലകളുടെ പട്ടികയിൽ'], ['imprint', '.imprint .ai', 'പേജിന്റെ ഏറ്റവും താഴെ'], ['index', '.index', 'മുകളിലെ മെനുവിൽ'],
];
export const today = () => new Date(Date.now() + 198e5).toISOString().slice(0, 10);
const picture = (t, cls) => { const s = make('span', `thing ${cls}`); s.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">${t[2]}</svg>`; return s; };
const read = () => { try { const s = JSON.parse(localStorage.getItem('hunt')); return s?.day === today() ? s : { day: today() }; } catch { return { day: today() }; } };
const keep = (s) => { try { localStorage.setItem('hunt', JSON.stringify(s)); } catch { /* only for this visit */ } };

export function hunt(box) {
  const day = today(), t = thingOf(day), here = SPOTS.filter(([, s]) => { const e = document.querySelector(s); return e && !e.closest('[hidden]'); });
  if (!here.length) return;
  const id = spotOf(day, here.map((s) => s[0])), [, where, hint] = here.find((s) => s[0] === id), state = read();
  const spot = document.querySelector(where), b = make('button', 'hidden-thing'); b.type = 'button'; b.ariaLabel = t[1]; b.append(picture(t, 'small'));
  // Never inside a link: a tap must not leave the page.
  const link = spot.closest('a'); if (link) link.after(b); else spot.append(' ', b);
  const words = make('div'), acts = make('p', 'hunt-acts');
  const show = (points) => {
    b.classList.toggle('found', !!state.found);
    if (state.found) {
      words.replaceChildren(make('b', '', `${t[1]}: കണ്ടുപിടിച്ചു!`), make('span', '', points === undefined ? 'നാളെ മറ്റൊന്ന് ഒളിച്ചിരിക്കും.' : `+${points} പോയിന്റ്. നാളെ മറ്റൊന്ന് ഒളിച്ചിരിക്കും.`));
      const wa = make('a', 'hunt-b', 'കൂട്ടുകാരെ വെല്ലുവിളിക്കാം'); wa.href = `https://wa.me/?text=${encodeURIComponent(`ഇന്നത്തെ സൗത്ത് എക്സ്പ്രസ്സിൽ ഒളിച്ചിരിക്കുന്ന ${t[1]} ഞാൻ കണ്ടുപിടിച്ചു${state.hint ? '' : ', സൂചനയില്ലാതെ'}! നിങ്ങൾക്കു പറ്റുമോ?\n${location.origin}/`)}`; wa.target = '_blank'; wa.rel = 'noopener';
      acts.replaceChildren(wa); return;
    }
    words.replaceChildren(make('b', '', `ഈ പേജിൽ എവിടെയോ ഇതുപോലൊന്ന് ഒളിച്ചിരിക്കുന്നു: ${t[1]}`), make('span', '', state.hint ? `സൂചന: ${hint}. കണ്ടാൽ തൊടൂ, ${HINTED} പോയിന്റ്.` : `കണ്ടാൽ തൊടൂ, ${FOUND} പോയിന്റ്.`));
    const h = make('button', 'hunt-b', `സൂചന വേണോ? (${HINTED} പോയിന്റ് മാത്രം)`); h.type = 'button';
    h.addEventListener('click', () => { state.hint = true; keep(state); show(); });
    acts.replaceChildren(...(state.hint ? [] : [h]));
  };
  box.replaceChildren(picture(t, 'big'), words, acts); show(); box.hidden = false;
  b.addEventListener('click', async () => {
    if (state.found) return;
    state.found = true; keep(state); show(); mark();
    const note = make('div', 'hunt-note'); note.setAttribute('role', 'status'); note.append(picture(t, 'big'), make('b', '', 'കണ്ടുപിടിച്ചു!')); document.body.append(note);
    setTimeout(() => note.remove(), 4000);
    const r = await api('hidden', { day, hint: !!state.hint });
    if (r.points !== undefined) { note.append(make('span', '', `+${r.points} പോയിന്റ്`)); show(r.points); } else note.append(make('span', '', 'പോയിന്റ് ചേർക്കാനായില്ല.'));
  });
}
