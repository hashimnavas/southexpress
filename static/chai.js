// "Buy us a chai": the thank-you list, on the front page too, and the form on /chai/. The server checks everything again.
import { api, make } from './player.js';
export async function thanks(box, most = 12) {
  const { list } = await api('chai'), part = box.querySelector('.ch-names');
  if (!list?.length) return;
  part.querySelector('ul').replaceChildren(...list.slice(0, most).map((x) => { const li = make('li'), name = make('b', '', x.name); name.dir = 'auto'; li.append(name, make('span', '', `${x.cups} ചായ`)); return li; }));
  part.hidden = false;
}
const root = document.querySelector('.ch-page');
if (root) {
  thanks(root, 200);
  const form = root.querySelector('form'), f = form.elements, say = form.querySelector('.say'), copy = form.querySelector('.copy');
  const SAY = { name: 'പേര് എഴുതൂ.', long: 'പേര് അല്പം ചുരുക്കൂ.', letters: 'പേര് മലയാളത്തിലോ ഇംഗ്ലീഷിലോ എഴുതൂ. ഫോൺ നമ്പറും ലിങ്കും പാടില്ല.', no: 'ഈ പേര് എടുക്കാനാവില്ല.', utr: 'UTR 12 അക്കമാണ്. പണമയച്ച ശേഷം UPI ആപ്പിൽ നോക്കൂ.', used: 'ഈ UTR ഉപയോഗിച്ചു കഴിഞ്ഞു.', rest: 'ഇന്ന് കൂടുതൽ പേരുകൾ എടുക്കാനാവില്ല. നാളെ അയക്കൂ. വീണ്ടും പണം അയക്കരുത്.' };
  const show = () => { const sum = Number(f.cups.value) * Number(root.dataset.price); form.querySelector('[data-sum]').textContent = `₹${sum}`; for (const q of form.querySelectorAll('[data-code]')) q.hidden = Number(q.dataset.code) !== sum; };
  form.addEventListener('change', show); show(); form.hidden = false;
  copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(copy.dataset.copy); copy.textContent = 'പകർത്തി'; } catch { /* the number is there to read */ } });
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); say.textContent = '';
    const go = form.querySelector('.go'); go.disabled = true;
    const r = await api('chai', { cups: Number(f.cups.value), name: f.name.value, utr: f.utr.value }); go.disabled = false;
    if (!r.ok) { say.textContent = SAY[r.error] || 'നടന്നില്ല. അല്പം കഴിഞ്ഞ് വീണ്ടും ശ്രമിക്കൂ. വീണ്ടും പണം അയക്കരുത്.'; f[{ long: 'name', letters: 'name', no: 'name', used: 'utr' }[r.error] || r.error]?.focus?.(); return; }
    const done = make('div', 'booked'), yes = make('p', 'yes', 'ചായയ്ക്ക് നന്ദി!'); yes.tabIndex = -1;
    done.append(yes, make('p', '', 'പണം ഒത്തുനോക്കിയ ശേഷം പേര് പട്ടികയിൽ ചേർക്കും.')); form.replaceWith(done); yes.focus();
  });
  api('me').then((me) => { form.querySelector('.ch-cash').hidden = me.waiting === undefined; });
}
