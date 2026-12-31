// /photo/: a signed-in reader sends a photo, follows it and can take it back.
import { api, make, signInLink } from './player.js';
import { shrink } from './shrink.js';
const box = document.querySelector('.snap-page'), desk = box.querySelector('.snap-form'), mine = box.querySelector('.snap-mine');
const SORRY = { by: 'പേര് എഴുതൂ (2 മുതൽ 30 അക്ഷരം വരെ).', place: 'സ്ഥലം എഴുതൂ.', long: 'കുറിപ്പ് അല്പം ചുരുക്കൂ: 120 അക്ഷരം വരെ.', letters: 'മലയാളത്തിലോ ഇംഗ്ലീഷിലോ എഴുതൂ. ലിങ്കും ഫോൺ നമ്പറും പാടില്ല.', no: 'മോശം വാക്കുകൾ ഒഴിവാക്കി എഴുതൂ.', agree: 'രണ്ടു കള്ളിയും ടിക്ക് ചെയ്യണം.', photo: 'ഈ ഫോട്ടോ എടുക്കാനായില്ല. 300 പിക്സലിൽ കൂടുതൽ വീതിയും ഉയരവുമുള്ള മറ്റൊന്നു നോക്കൂ.', open: 'ഈ ഫയൽ തുറക്കാനായില്ല. JPG അല്ലെങ്കിൽ PNG ഫോട്ടോ നോക്കൂ.', none: 'ആദ്യം ഒരു ഫോട്ടോ തിരഞ്ഞെടുക്കൂ.', tries: 'ഇന്ന് ഇനി അയക്കാനാവില്ല. നാളെ വീണ്ടും നോക്കൂ.', full: 'ഒരുപാട് ഫോട്ടോകൾ പരിശോധിക്കാനുണ്ട്. കുറച്ചു ദിവസം കഴിഞ്ഞ് അയക്കൂ.', signin: 'സൈൻ ഇൻ തീർന്നു. പേജ് വീണ്ടും തുറന്ന് സൈൻ ഇൻ ചെയ്യൂ.' };
const field = (name, label, most, hint) => { const l = make('label', '', label), i = make('input'); i.name = name; i.maxLength = most; i.autocomplete = 'off'; if (hint) l.append(make('small', '', hint)); l.append(i); return l; };
const tick = (name, text) => { const l = make('label', 'snap-tick'), i = make('input'); i.type = 'checkbox'; i.name = name; l.append(i, make('span', '', text)); return l; };
// Not api(): a page may not send this much while it closes.
async function send(body) {
  try { return await (await fetch('/api/play/snap', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json(); } catch { return { error: 'offline' }; }
}
function write() {
  const f = make('form'), file = field('photo', 'ഫോട്ടോ', 0), show = make('img'), say = make('p', 'say'), note = make('p', 'say'), go = make('button', 'go', 'അയക്കാം');
  const pick = file.querySelector('input'); pick.removeAttribute('maxlength'); pick.type = 'file'; pick.accept = 'image/*';
  let photo = null; show.hidden = true; show.alt = 'തിരഞ്ഞെടുത്ത ഫോട്ടോ'; say.setAttribute('role', 'status'); note.setAttribute('role', 'status'); f.noValidate = true;
  pick.addEventListener('change', async () => {
    say.textContent = ''; note.textContent = ''; photo = null; show.hidden = true;
    if (!pick.files[0]) return;
    // The message stands beside the button, where the reader is looking.
    go.disabled = true;
    try { const { url } = await shrink(pick.files[0], 590000, () => { note.textContent = 'ഐഫോൺ ഫോട്ടോ തുറക്കുന്നു. കുറച്ചു സെക്കൻഡ് കാത്തിരിക്കൂ…'; }); photo = url.slice(url.indexOf(',') + 1); show.src = url; show.hidden = false; note.textContent = ''; } catch { pick.value = ''; note.textContent = SORRY.open; }
    go.disabled = false;
  });
  f.append(file, note, show, field('by', 'നിങ്ങളുടെ പേര്', 60, 'ഫോട്ടോയ്ക്കൊപ്പം എല്ലാവർക്കും കാണാം.'), field('place', 'എടുത്ത സ്ഥലം', 80, 'ഉദാ: വർക്കല, തിരുവനന്തപുരം. വീട്ടുവിലാസം വേണ്ട.'), field('text', 'കുറിപ്പ്', 240, 'വേണമെങ്കിൽ മതി.'),
    tick('mine', 'ഇത് ഞാൻ എടുത്ത ഫോട്ടോയാണ്. എന്റെ പേരോടെ സൗത്ത് എക്സ്പ്രസ്സിൽ സൗജന്യമായി കാണിക്കാം.'), tick('agreed', 'ഫോട്ടോയിൽ തിരിച്ചറിയാവുന്നവർക്ക് സമ്മതമാണ്. തിരിച്ചറിയാവുന്ന കുട്ടികൾ ഇതിലില്ല.'),
    make('small', '', 'എടുത്ത സ്ഥലവും സമയവും പോലെ ഫയലിൽ ഒളിഞ്ഞിരിക്കുന്ന വിവരങ്ങൾ ഞങ്ങൾ നീക്കം ചെയ്യും.'), go, say);
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); say.textContent = '';
    if (!photo) { note.textContent = SORRY.none; pick.focus(); return; }
    const v = f.elements; go.disabled = true;
    const r = await send({ photo, by: v.by.value, place: v.place.value, text: v.text.value, mine: v.mine.checked, agreed: v.agreed.checked }); go.disabled = false;
    if (!r.ok) { say.textContent = SORRY[r.error] || 'അയക്കാനായില്ല. വീണ്ടും ശ്രമിക്കൂ.'; v[r.error]?.focus?.(); return; }
    const again = make('button', 'snap-b', 'മറ്റൊന്ന് അയക്കാം'); again.type = 'button'; again.addEventListener('click', write);
    desk.replaceChildren(make('p', 'snap-thanks', 'നന്ദി! എഡിറ്റർ നോക്കിയ ശേഷം തിരഞ്ഞെടുത്താൽ മുൻപേജിൽ കാണാം.'), again); desk.scrollIntoView({ block: 'center' }); list();
  });
  desk.replaceChildren(f);
}
const state = (p) => (p.status === 0 ? 'എഡിറ്റർ നോക്കാനുണ്ട്' : p.status === 1 ? `തിരഞ്ഞെടുത്തു. ദിവസം: ${p.shown}` : 'തിരഞ്ഞെടുത്തില്ല. ഫോട്ടോ മായ്ച്ചു.');
async function list() {
  const r = await api('snap');
  mine.hidden = !r.list?.length;
  mine.querySelector('ol').replaceChildren(...(r.list || []).map((p) => {
    const li = make('li'), b = make('button', 'snap-b', p.status === 2 ? 'പട്ടികയിൽ നിന്ന് മാറ്റാം' : 'പിൻവലിച്ച് മായ്ക്കാം'); b.type = 'button';
    let sure = p.status === 2;
    b.addEventListener('click', async () => { if (!sure) { sure = true; b.textContent = 'ഉറപ്പാണോ?'; return; } b.disabled = true; if ((await api('unsnap', { id: p.id })).ok) list(); else { b.disabled = false; b.textContent = 'നടന്നില്ല. വീണ്ടും ശ്രമിക്കൂ'; } });
    if (p.status !== 2) { const i = make('img'); i.src = `/api/play/pic?id=${p.id}`; i.alt = ''; i.loading = 'lazy'; li.append(i); }
    const d = make('div'); d.append(make('b', '', p.place), make('p', '', state(p)), b); li.append(d); return li;
  }));
  return r;
}
const r = await list();
if (r.member) write();
else if (r.error) desk.replaceChildren(make('p', '', 'ഇപ്പോൾ തുറക്കാനാവുന്നില്ല. അല്പം കഴിഞ്ഞു നോക്കൂ.'));
else {
  const a = signInLink(); a.addEventListener('click', () => { try { sessionStorage.setItem('back', '/photo/'); } catch { /* private window */ } });
  desk.replaceChildren(make('p', '', 'ഫോട്ടോ അയക്കാൻ സൈൻ ഇൻ ചെയ്യൂ. നിങ്ങളുടെ ഇമെയിൽ ഞങ്ങൾ സൂക്ഷിക്കില്ല.'), a);
}
