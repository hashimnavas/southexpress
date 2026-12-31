// The editor's page for the main banners. The server answers only to editors and checks the days again.
import { api, make, signInLink } from './player.js';
import { openPhoto } from './shrink.js';
import { clashes, dayAfter, monthFrom, takenTill } from './free.js';
const box = document.querySelector('.sell'), $ = (s) => box.querySelector(s), form = $('form'), f = form.elements, spots = JSON.parse(box.dataset.spots), say = $('.say'), shot = $('.shot'), done = $('.done');
const MOST = 400000; // letters of the picture, about 300 KB
const ERRORS = { photo: 'ഈ ചിത്രം എടുക്കാനായില്ല. JPG അല്ലെങ്കിൽ PNG ചിത്രം ചേർക്കൂ.', name: 'സ്ഥാപനത്തിന്റെ പേര് എഴുതൂ (2 മുതൽ 60 അക്ഷരം വരെ).', url: 'ശരിയായ വെബ്സൈറ്റോ WhatsApp നമ്പറോ എഴുതൂ.', from: 'തുടങ്ങുന്ന ദിവസം ഇന്നോ അതിനു ശേഷമോ ആകണം.', to: 'അവസാന ദിവസം തുടങ്ങുന്ന ദിവസത്തിനു ശേഷം, രണ്ടു വർഷത്തിനകം ആകണം.', gone: 'ഈ പരസ്യം ഇപ്പോൾ ഇല്ല. പേജ് വീണ്ടും തുറക്കൂ.', unknown: 'സൈൻ ഇൻ തീർന്നു. കളികളുടെ പേജിൽ വീണ്ടും സൈൻ ഇൻ ചെയ്യൂ.' };
const day = (d) => new Intl.DateTimeFormat('ml-IN-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(d));
const pic = (a) => `/api/play/poster?id=${a.id}&v=${a.v}`;
let today, list = [], spot, ad, photo, ownEnd = false; // ad: the one being changed; ownEnd: the last day was typed
const button = (text, cls, on) => { const b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', () => on(b)); return b; };
const others = (s, but) => list.filter((a) => a.spot === s && a.to >= today && a.id !== (but?.id ?? ''));

// Not api(): a page may not send this much while it closes.
async function send(body) {
  try { return await (await fetch('/api/play/sell', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json(); } catch { return { error: 'offline' }; }
}
// The whole picture as readers will see it: in its own shape where the place takes any, else on white in the exact size of the place.
async function draw(file) {
  const full = await openPhoto(file, () => { say.textContent = 'ഐഫോൺ ഫോട്ടോ തുറക്കുന്നു. കുറച്ചു സെക്കൻഡ് കാത്തിരിക്കൂ…'; }), t = spot.tall, k = Math.min((t || spot).w / full.width, (t || spot).h / full.height), w = full.width * k, h = full.height * k, c = document.createElement('canvas');
  const high = full.height > full.width; c.width = t ? Math.round(w) : spot.w; c.height = t ? Math.round(h) : spot.h;
  if (t && (c.width < t.least || c.height < 100)) { full.close(); return { error: 'ചിത്രം ഒരു ദിശയിലേക്ക് വളരെ നീണ്ടതാണ്. 1200 x 1000 അല്ലെങ്കിൽ 1200 x 1700 വലിപ്പത്തിൽ ചിത്രം ചോദിക്കൂ.' }; }
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high';
  if (t) g.drawImage(full, 0, 0, c.width, c.height); else g.drawImage(full, (spot.w - w) / 2, (spot.h - h) / 2, w, h);
  full.close();
  const notes = [], tall = spots.filter((s) => s.tall).map((s) => s.name).join(', ');
  if (!t && Math.min(w / spot.w, h / spot.h) < 0.97) notes.push(high ? `ഉയരം കൂടിയ ചിത്രം ഇവിടെ ചെറുതായേ കാണൂ. ഈ സ്ഥലങ്ങൾ നോക്കൂ: ${tall}.` : `ചിത്രത്തിന്റെ ആകൃതി ഈ സ്ഥലത്തിനു ചേരുന്നില്ല, അതിനാൽ വശങ്ങളിൽ വെള്ള കാണും. ${spot.w} x ${spot.h} വലിപ്പത്തിൽ ചിത്രം ചോദിക്കൂ.`);
  if (k > 1.5) notes.push('ചിത്രം ചെറുതാണ്, മങ്ങി കാണും.');
  const most = t ? MOST * 1.4 : MOST;
  let q = 0.92, url = c.toDataURL('image/jpeg', q);
  while (url.length > most && q > 0.4) url = c.toDataURL('image/jpeg', q -= 0.08);
  return { url, note: notes.join(' ') };
}
function show(src, note = '') { shot.hidden = !src; if (src) shot.firstElementChild.src = src; $('.fit').textContent = note; }

// Says at once when the chosen days are taken, till when, and offers the first free day.
function days() {
  const p = $('.clash'), from = f.from.value, to = f.to.value;
  p.replaceChildren();
  if (!from || !to || to < from) return false;
  const busy = others(spot.id, ad), hit = clashes(busy, from, to).sort((a, b) => (a.from < b.from ? -1 : 1))[0];
  if (!hit) return false;
  const till = takenTill(busy, hit.from), next = dayAfter(till);
  p.append(`${day(hit.from)} മുതൽ ${day(till)} വരെ ഈ സ്ഥലം ഒഴിവില്ല.`, button(`${day(next)} മുതൽ ഇടാം`, '', () => { f.from.value = next; f.to.value = monthFrom(next); ownEnd = false; days(); }));
  return true;
}
function open(s, a = null) {
  spot = s; ad = a; photo = undefined; ownEnd = !!a && a.to >= today; form.reset(); say.textContent = ''; done.textContent = '';
  $('.which').textContent = s.name; form.querySelector('.hint').textContent = s.where; $('.size').textContent = `${s.tall ? 'ഏത് ആകൃതിയും ആകാം, ഉയരം കൂടിയതും. നല്ലത് 1200 x 1700 അല്ലെങ്കിൽ 1200 x 1000' : `${s.w} x ${s.h} വലിപ്പത്തിൽ`}. JPG, PNG, WebP.`;
  form.querySelector('.go').textContent = a && a.to >= today ? 'മാറ്റം സൂക്ഷിക്കാം' : 'പരസ്യം ഇടാം';
  const running = a && a.to >= today, first = dayAfter(takenTill(others(s.id, a), today) ?? dayAfter(today, -1));
  f.name.value = a?.name || ''; f.url.value = a?.url || '';
  f.from.value = running ? a.from : first; f.to.value = running ? a.to : monthFrom(first);
  f.from.min = running && a.from < today ? a.from : today; f.to.min = today;
  show(a ? pic(a) : ''); form.hidden = false; days(); $('.which').focus({ preventScroll: true }); form.scrollIntoView({ block: 'start' });
}
f.photo.addEventListener('change', async () => {
  const [file] = f.photo.files;
  if (!file) return;
  say.textContent = '';
  try { const { url, note, error } = await draw(file); say.textContent = ''; if (error) { f.photo.value = ''; say.textContent = error; return; } photo = url.slice(url.indexOf(',') + 1); show(url, note); } catch { f.photo.value = ''; photo = undefined; show(ad ? pic(ad) : ''); say.textContent = ERRORS.photo; }
});
f.from.addEventListener('change', () => { if (f.from.value && !ownEnd) f.to.value = monthFrom(f.from.value); days(); });
f.to.addEventListener('change', () => { ownEnd = true; days(); });
const close = () => { form.hidden = true; $('.spots').scrollIntoView({ block: 'start' }); };
form.querySelector('.back').addEventListener('click', close);
form.addEventListener('submit', async (e) => {
  e.preventDefault(); say.textContent = '';
  if (!ad && !photo) { say.textContent = 'പരസ്യത്തിന്റെ ചിത്രം ചേർക്കൂ.'; f.photo.focus(); return; }
  if (days()) { f.from.focus(); return; }
  const go = form.querySelector('.go'); go.disabled = true;
  const r = await send({ act: 'save', ...(ad ? { id: ad.id } : { spot: spot.id }), name: f.name.value, url: f.url.value, from: f.from.value, to: f.to.value, ...(photo ? { photo } : {}) });
  go.disabled = false;
  if (r.error === 'taken') { await load(); days(); return; }
  if (!r.ok) { say.textContent = ERRORS[r.error] || 'നടന്നില്ല. അല്പം കഴിഞ്ഞ് വീണ്ടും ശ്രമിക്കൂ.'; if (f[r.error]) f[r.error].focus(); return; }
  const from = f.from.value; close(); await load();
  done.textContent = from > today ? `സൂക്ഷിച്ചു. ${day(from)} പരസ്യം തനിയെ തുടങ്ങും, അവസാന ദിവസം കഴിഞ്ഞാൽ തനിയെ മാറും.` : 'സൂക്ഷിച്ചു. സൈറ്റിന്റെ അടുത്ത പുതുക്കലിൽ, സാധാരണ രണ്ടു മണിക്കൂറിനകം, കാണാം.';
});
function item(s, a) {
  const li = make('li'), text = make('div'), acts = make('p', 'acts'), ended = a.to < today;
  text.append(make('b', '', a.name), make('span', 'state', `${day(a.from)} മുതൽ ${day(a.to)} വരെ`));
  if (a.hand) { li.append(make('span'), text); return li; }
  const img = make('img'); img.src = pic(a); img.alt = ''; if (!s.tall) { img.width = s.w; img.height = s.h; } img.loading = 'lazy';
  let sure = false;
  acts.append(button(ended ? 'വീണ്ടും ഇടാം' : 'തിരുത്താം', '', () => open(s, a)), button(ended ? 'മായ്ക്കാം' : 'നീക്കം ചെയ്യാം', '', async (b) => {
    if (!sure) { sure = true; b.textContent = 'ഉറപ്പാണോ? നീക്കാം'; return; }
    b.disabled = true;
    if ((await send({ id: a.id, act: 'remove' })).ok) { if (ad?.id === a.id) form.hidden = true; await load(); if (!ended && a.from <= today) done.textContent = 'നീക്കി. സൈറ്റിന്റെ അടുത്ത പുതുക്കലിൽ മാറും.'; } else { b.disabled = false; b.textContent = 'നടന്നില്ല. വീണ്ടും ശ്രമിക്കൂ'; }
  }));
  text.append(acts); li.append(img, text); return li;
}
async function load() {
  const r = await api('sell');
  if (!r.list) return r;
  ({ today, list } = r); done.textContent = '';
  $('.spots ol').replaceChildren(...spots.map((s) => {
    const li = make('li'), h = make('h3', '', `${s.name} `), busy = others(s.id).sort((a, b) => (a.from < b.from ? -1 : 1)), till = takenTill(busy, today), next = busy[0];
    const en = make('span', '', s.en); en.lang = 'en'; h.append(en); li.append(h);
    li.append(make('p', `is${till ? ' full' : ''}`, till ? `${day(till)} വരെ ഒഴിവില്ല` : next ? `ഇപ്പോൾ ഒഴിവുണ്ട്, ${day(dayAfter(next.from, -1))} വരെ` : 'ഒഴിവുണ്ട്'));
    if (busy.length) { const ol = make('ol', 'ads'); ol.append(...busy.map((a) => item(s, a))); li.append(ol); }
    li.append(button(till ? `${day(dayAfter(till))} മുതൽ പരസ്യം ഇടാം` : 'ഇവിടെ പരസ്യം ഇടാം', '', () => open(s))); return li;
  }));
  const old = list.filter((a) => a.to < today).reverse(), past = $('.old');
  past.hidden = !old.length;
  const ol = make('ol', 'ads'); ol.append(...old.map((a) => item(spots.find((s) => s.id === a.spot), a))); past.querySelector('ol').replaceWith(ol);
  $('.spots').hidden = false;
  return r;
}
(async () => {
  const r = await load(), wait = $('.wait');
  if (r.list) { wait.remove(); return; }
  const me = await api('me');
  if (r.error !== 'unknown') wait.textContent = 'ഇപ്പോൾ തുറക്കാനാവുന്നില്ല. അല്പം കഴിഞ്ഞു നോക്കൂ.';
  else if (me.member) wait.textContent = 'ഈ പേജ് എഡിറ്റർക്കു മാത്രമുള്ളതാണ്.';
  else { wait.textContent = 'എഡിറ്റർ സൈൻ ഇൻ ചെയ്യണം. അതിനു ശേഷം ഈ പേജ് വീണ്ടും തുറക്കൂ.'; wait.after(signInLink()); }
})();
