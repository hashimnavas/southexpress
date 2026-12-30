// The editor's writing page. The server answers only to editors; unsaved words also stay in this browser.
import { api, make, signInLink } from './player.js';
const box = document.querySelector('.desk-w'), form = box.querySelector('form'), f = form.elements, wait = box.querySelector('.wait'), say = form.querySelector('.say'), now = form.querySelector('.now'), shot = form.querySelector('.shot'), mine = box.querySelector('.mine-w');
const KEY = 'story', TEXT = ['title', 'body', 'section', 'district', 'photoBy', 'by'];
const ERRORS = { title: 'തലക്കെട്ട് എഴുതൂ (8 മുതൽ 140 അക്ഷരം വരെ).', body: 'വാർത്ത കുറച്ചുകൂടി എഴുതൂ (80 അക്ഷരമെങ്കിലും).', district: 'ജില്ല തിരഞ്ഞെടുക്കൂ.', photo: 'ഈ ഫോട്ടോ എടുക്കാനായില്ല. മറ്റൊന്നു നോക്കൂ.', gone: 'ഈ വാർത്ത ഇപ്പോൾ ഇല്ല.', unknown: 'സൈൻ ഇൻ തീർന്നു. കളികളുടെ പേജിൽ വീണ്ടും സൈൻ ഇൻ ചെയ്യൂ. എഴുതിയത് ഈ ബ്രൗസറിലുണ്ട്; ഫോട്ടോ വീണ്ടും ചേർക്കണം.' };
let id, live = false, photo; // photo: undefined as it was, null removed, or a new one
const tell = (text, good) => { say.textContent = text; say.classList.toggle('good', !!good); };
const store = (v) => { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch { /* private window */ } };
const stored = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const picture = (src) => { shot.hidden = !src; if (src) shot.firstElementChild.src = src; };
const look = () => { form.querySelector('.dist').hidden = f.section.value !== 'districts'; form.querySelector('.keep').hidden = live; form.querySelector('.go').textContent = live ? 'മാറ്റം പ്രസിദ്ധീകരിക്കാം' : 'പ്രസിദ്ധീകരിക്കാം'; now.hidden = !id; now.textContent = live ? 'സൈറ്റിലുള്ള വാർത്ത തിരുത്തുന്നു' : 'സൂക്ഷിച്ച വാർത്ത തുടരുന്നു'; };
function open(s) {
  form.reset(); id = s?.id; live = s?.status === 1; photo = undefined; tell('');
  for (const k of TEXT) if (s?.[k]) f[k].value = s[k];
  f.top.checked = !!s?.top;
  picture(s?.photo ? `/api/play/photo?id=${s.id}&v=${s.photo}` : ''); look();
}
form.addEventListener('input', () => { look(); store({ id, status: live ? 1 : 0, top: f.top.checked, ...Object.fromEntries(TEXT.map((k) => [k, f[k].value])) }); });
f.photo.addEventListener('change', async () => {
  const [file] = f.photo.files;
  if (!file) return;
  tell('');
  try {
    const full = await createImageBitmap(file), k = Math.min(1, 1280 / Math.max(full.width, full.height)), c = document.createElement('canvas');
    c.width = Math.round(full.width * k); c.height = Math.round(full.height * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(full, 0, 0, c.width, c.height); full.close();
    // Drawing it again leaves out the hidden details, such as the place where it was taken.
    let q = 0.84, url = c.toDataURL('image/jpeg', q);
    while (url.length > 800000 && q > 0.4) url = c.toDataURL('image/jpeg', q -= 0.12);
    photo = { data: url.slice(url.indexOf(',') + 1), w: c.width, h: c.height }; picture(url);
  } catch { f.photo.value = ''; tell(ERRORS.photo); }
});
form.querySelector('.drop').addEventListener('click', () => { photo = null; f.photo.value = ''; picture(''); });
form.querySelector('.new').addEventListener('click', () => { store(null); open(); f.title.focus(); });
// Not api(): a page may not send this much while it closes.
async function send(body) {
  try { return await (await fetch('/api/play/write', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json(); } catch { return { error: 'offline' }; }
}
async function save(act) {
  const buttons = [...form.querySelectorAll('.acts button')];
  buttons.forEach((b) => { b.disabled = true; }); tell('');
  const r = await send({ ...(id ? { id } : {}), act, top: f.top.checked, ...Object.fromEntries(TEXT.map((k) => [k, f[k].value])), ...(photo !== undefined ? { photo } : {}) });
  buttons.forEach((b) => { b.disabled = false; });
  if (!r.ok) { tell(ERRORS[r.error] || 'നടന്നില്ല. അല്പം കഴിഞ്ഞ് വീണ്ടും ശ്രമിക്കൂ.'); if (f[r.error]) f[r.error].focus(); return; }
  store(null);
  const s = await list(r.id);
  if (act === 'publish') { open(); tell('പ്രസിദ്ധീകരിച്ചു. സൈറ്റിന്റെ അടുത്ത പുതുക്കലിൽ, സാധാരണ രണ്ടു മണിക്കൂറിനകം, കാണാം.', true); } else { if (s) open(s); tell('ഡ്രാഫ്റ്റ് സൂക്ഷിച്ചു. മറ്റാർക്കും കാണാനാവില്ല.', true); }
}
form.addEventListener('submit', (e) => { e.preventDefault(); save('publish'); });
form.querySelector('.keep').addEventListener('click', () => save('draft'));
const STATE = ['ഡ്രാഫ്റ്റ്', 'പ്രസിദ്ധീകരിച്ചു', 'സൈറ്റിൽ നിന്ന് മാറ്റി'];
const day = (t) => new Intl.DateTimeFormat('ml-IN-u-nu-latn', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(new Date(t));
// Shows the list again and gives back the story asked for.
async function list(want) {
  const r = await api('write');
  if (!r.list) return null;
  mine.hidden = !r.list.length;
  mine.querySelector('ol').replaceChildren(...r.list.map((s) => {
    const li = make('li'), acts = make('p', 'acts'), edit = make('button', '', s.status === 2 ? 'വീണ്ടും എടുക്കാം' : 'തിരുത്താം');
    edit.type = 'button'; edit.addEventListener('click', () => { store(null); open(s); form.scrollIntoView({ block: 'start' }); });
    acts.append(edit);
    if (s.status !== 2) {
      let sure = false;
      const off = make('button', '', s.status ? 'സൈറ്റിൽ നിന്ന് മാറ്റാം' : 'മായ്ക്കാം'); off.type = 'button';
      off.addEventListener('click', async () => { if (!sure) { sure = true; off.textContent = 'ഉറപ്പാണോ?'; return; } off.disabled = true; if ((await send({ id: s.id, act: 'remove' })).ok) { if (id === s.id) { store(null); open(); } list(); } else { off.disabled = false; off.textContent = 'നടന്നില്ല. വീണ്ടും ശ്രമിക്കൂ'; } });
      acts.append(off);
    }
    if (s.status === 1) { const a = make('a', '', 'വായിക്കാം'); a.href = `/news/${s.id}/`; acts.append(a); }
    li.append(make('b', '', s.title || '(തലക്കെട്ടില്ല)'), make('span', `state${s.status === 1 ? ' on' : ''}`, `${STATE[s.status]}. ${day(s.edited)}`), acts); return li;
  }));
  return r.list.find((s) => s.id === want);
}
(async () => {
  const r = await api('write');
  if (!r.list) {
    const me = await api('me');
    if (r.error !== 'unknown') wait.textContent = 'ഇപ്പോൾ തുറക്കാനാവുന്നില്ല. അല്പം കഴിഞ്ഞു നോക്കൂ.';
    else if (me.member) wait.textContent = 'ഈ പേജ് എഡിറ്റർക്കു മാത്രമുള്ളതാണ്.';
    else { wait.textContent = 'എഡിറ്റർ സൈൻ ഇൻ ചെയ്യണം. അതിനു ശേഷം ഈ പേജ് വീണ്ടും തുറക്കൂ.'; wait.after(signInLink()); }
    return;
  }
  const left = stored(), known = left?.id && r.list.find((s) => s.id === left.id);
  // Words from last time. If that story is gone meanwhile, they become a new one.
  open(left ? { ...known, ...left, id: known?.id, status: known?.status } : null);
  wait.remove(); form.hidden = false; await list();
})();
