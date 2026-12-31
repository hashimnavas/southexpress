// Family notices and classifieds: today's lists, one notice at its own address, and the form. The server checks everything again and works out the price.
import { api, make } from './player.js';
import { familyCard, smallCard } from './notice-card.js';
import { AHEAD, KINDS, of, priceOf } from './notice-kinds.js';
import { shrink } from './shrink.js';
const send = (id) => api('wish', { id });
const names = (box) => { try { return JSON.parse(box.dataset.districts || document.querySelector('[data-districts]')?.dataset.districts || '{}'); } catch { return {}; } };

// The front page: up to eight family cards and nine classifieds. Without any, the invitation stays.
let asked;
export async function frontNotices(box) {
  const page = box.dataset.page, all = (await (asked ||= api('notices')))[page];
  if (!all?.length) return;
  const show = box.querySelector('.nt-show'), row = make('div', page === 'family' ? 'nt-cards' : 'nt-ads'), most = page === 'family' ? 8 : 9;
  row.append(...all.slice(0, most).map((n) => (page === 'family' ? familyCard(n, { send, link: true }) : smallCard(n, Object.fromEntries([...document.querySelectorAll('.mydist [data-d]')].map((a) => [a.dataset.d, a.textContent])), { link: true }))));
  const more = make('a', 'nt-more', all.length > most ? `എല്ലാം കാണാം (${all.length})` : KINDS[all[0].kind].page === 'family' ? 'എല്ലാ അറിയിപ്പുകളും' : 'എല്ലാ ചെറുപരസ്യങ്ങളും');
  more.href = page === 'family' ? '/family/' : '/classifieds/'; show.replaceChildren(row, more);
}

const root = document.querySelector('.nt-page');
if (root) {
  const page = root.dataset.page, small = page === 'small', districts = names(root), prices = JSON.parse(root.dataset.prices), q = new URLSearchParams(location.search);
  const card = (n, o) => (small ? smallCard(n, districts, o) : familyCard(n, o)), show = root.querySelector('.nt-show');
  const urlOf = (id) => `${location.origin}/n/${id}`;
  const nice = (d) => d.split('-').reverse().join('-');

  // One notice, opened from a link.
  const one = root.querySelector('.nt-one'), id = q.get('n');
  if (/^[0-9a-f]{12}$/.test(id || '')) {
    const r = await api(`notice?id=${id}`), back = make('a', 'nt-more', small ? 'എല്ലാ ചെറുപരസ്യങ്ങളും' : 'എല്ലാ അറിയിപ്പുകളും'); back.href = location.pathname;
    if (r.notice) {
      const share = make('p', 'nt-share'), wa = make('a', 'nt-b', 'WhatsApp-ൽ പങ്കിടാം'), copy = make('button', 'nt-b', 'ലിങ്ക് പകർത്താം'), wrong = make('a', 'nt-wrong', 'തെറ്റാണോ? അറിയിക്കൂ'), n = r.notice;
      wa.href = `https://wa.me/?text=${encodeURIComponent(`${n.title || `${KINDS[n.kind].head}: ${[n.name, n.name2].filter(Boolean).join(', ')}`}\n${urlOf(id)}`)}`; wa.target = '_blank'; wa.rel = 'noopener';
      copy.type = 'button'; copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(urlOf(id)); copy.textContent = 'പകർത്തി'; } catch { /* the address bar has it too */ } });
      wrong.href = `mailto:${root.dataset.email}?subject=${encodeURIComponent(`അറിയിപ്പ് ${id}`)}`;
      share.append(wa, copy, wrong); one.append(card(n, { send, h: 'h1' }), share, back); document.title = `${n.title || [n.name, n.name2].filter(Boolean).join(', ')} | സൗത്ത് എക്സ്പ്രസ്സ്`;
    } else one.append(make('p', 'nt-state', { waiting: 'കിട്ടി. എഡിറ്റർ പരിശോധിക്കുകയാണ്. അനുവദിച്ചാൽ ഇതേ ലിങ്കിൽ കാണാം.', soon: `അനുവദിച്ചു. ${nice(r.from || '')} മുതൽ ഇതേ ലിങ്കിൽ കാണാം.`, refused: 'ഇത് പ്രസിദ്ധീകരിക്കാനായില്ല. പണത്തെക്കുറിച്ച് അറിയാൻ ഞങ്ങളെ ബന്ധപ്പെടൂ.' }[r.state] || (r.error === 'gone' ? 'ഈ അറിയിപ്പ് ഇപ്പോൾ ഇവിടെയില്ല.' : 'ഇപ്പോൾ തുറക്കാനാവുന്നില്ല. അല്പം കഴിഞ്ഞു നോക്കൂ.')), back);
    root.classList.add('nt-single'); one.hidden = false;
  }

  // Today's list, with a filter for classifieds.
  (async () => {
    const all = (await api('notices'))[page] || [], find = root.querySelector('.nt-find'); let kind = '';
    const fill = () => {
      const d = find?.querySelector('select').value, list = all.filter((n) => (!kind || n.kind === kind) && (!d || n.district === d)), row = make('div', small ? 'nt-ads' : 'nt-cards');
      row.append(...list.map((n) => card(n, { send, link: true, h: 'h2' })));
      show.replaceChildren(...(list.length ? [row] : all.length ? [make('p', 'nt-state', 'ഇങ്ങനെയൊന്ന് ഇപ്പോഴില്ല.')] : []));
    };
    if (find && all.length > 3) {
      const chips = [['', 'എല്ലാം'], ...of('small').map(([i, k]) => [i, k.name])].filter(([i]) => !i || all.some((n) => n.kind === i)).map(([i, t]) => { const b = make('button', '', t); b.type = 'button'; b.setAttribute('aria-pressed', i === kind); b.addEventListener('click', () => { kind = i; chips.forEach((x) => x.setAttribute('aria-pressed', x === b)); fill(); }); return b; });
      find.querySelector('.nt-chips').append(...chips); find.querySelector('select').addEventListener('change', fill); find.hidden = false;
    }
    fill();
  })();

  // The form.
  const form = root.querySelector('form'), f = form.elements, fields = form.querySelector('.nt-fields'), view = form.querySelector('.nt-view>div'), say = form.querySelector('.say'), drop = form.querySelector('.nt-drop');
  const today = new Date(Date.now() + 198e5).toISOString().slice(0, 10), add = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10), KEY = `notice-${page}`;
  const note = form.querySelector('.nt-note');
  // A mistake is shown at its own field, and again beside the button.
  const clear = () => { say.textContent = ''; form.querySelectorAll('small.nt-bad').forEach((x) => x.remove()); };
  const RANGE = { wedding: [-30, 365], obituary: [-60, 0], memory: [null, 0] };
  let photo = null, old = {}, editor = false, start = q.get('new');
  // What was typed stays while the sender is away in the payment app.
  try { const d = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (d) { old = d.old; photo = d.photo; start ||= d.kind; } } catch { /* private window */ }
  if (KINDS[start]?.page !== page) start = of(page)[0][0];
  f.kind.value = start;
  const kind = () => f.kind.value, sum = () => priceOf(kind(), prices) * (small ? Number(f.weeks.value) : 1), money = (n) => `₹${n.toLocaleString('en-IN')}`;
  const NOTE = () => ({ kind: kind(), ...old, from: (KINDS[kind()].when && old.from) || today });
  const paint = () => {
    const n = NOTE(), k = KINDS[kind()];
    for (const [i, , o] of k.fields) if (o.need && !n[i] && ['name', 'name2', 'title', 'firm', 'place'].includes(i)) n[i] = { name: 'പേര്', name2: 'പേര്', title: 'തലക്കെട്ട്', firm: 'സ്ഥാപനം', place: 'സ്ഥലം' }[i];
    if (n.district !== 'abroad') delete n.licence;
    view.replaceChildren(card(n, { src: !k.nophoto && photo ? `data:image/jpeg;base64,${photo}` : undefined }));
    form.querySelector('[data-sum]').textContent = money(sum());
    for (const c of form.querySelectorAll('[data-code]')) c.hidden = Number(c.dataset.code) !== sum();
    drop.hidden = !photo || !!k.nophoto;
    if (f.licence) f.licence.closest('label').hidden = f.district.value !== 'abroad';
  };
  const keep = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ kind: kind(), old, photo })); } catch { /* full or private: only the draft is lost */ } };
  const build = () => {
    const k = KINDS[kind()];
    fields.replaceChildren(...k.fields.map(([i, label, o]) => {
      const l = make('label', '', label), e = make(o.type === 'area' ? 'textarea' : 'input'); e.name = i;
      if (o.hint) l.append(make('small', '', o.hint));
      if (o.type === 'date') { e.type = 'date'; const [a, b] = RANGE[kind()]; if (a !== null) e.min = add(today, a); else e.min = '1900-01-01'; e.max = add(today, b); } else if (o.type === 'number') { e.type = 'number'; e.min = 0; e.max = 120; e.inputMode = 'numeric'; } else { e.maxLength = o.most * 2; e.autocomplete = 'off'; if (o.type === 'area') e.rows = 3; }
      e.value = old[i] ?? ''; l.append(e); return l;
    }));
    const when = form.querySelector('.nt-when');
    if (when) { when.hidden = !k.when; when.firstChild.textContent = k.when || ''; }
    form.querySelector('.nt-photo').hidden = !!k.nophoto; form.querySelector('.nt-tick span').textContent = k.agree;
    paint();
  };
  if (f.from) { f.from.min = today; f.from.max = add(today, AHEAD); f.from.value = old.from || today; old.from = f.from.value; }
  for (const i of ['district', 'sender', 'phone', 'weeks', 'utr']) if (f[i] && old[i]) f[i].value = old[i];
  form.addEventListener('input', (e) => { const { name, value } = e.target; if (['kind', 'photo', 'agreed'].includes(name)) return; old[name] = value; paint(); keep(); });
  form.addEventListener('change', async (e) => {
    if (e.target.name === 'kind') { build(); keep(); }
    if (e.target.name !== 'photo' || !f.photo.files[0]) return;
    clear(); note.classList.remove('nt-bad'); note.hidden = true;
    try { const { url, w, h } = await shrink(f.photo.files[0], 290000, () => { note.textContent = 'ഐഫോൺ ഫോട്ടോ തുറക്കുന്നു. കുറച്ചു സെക്കൻഡ് കാത്തിരിക്കൂ…'; note.hidden = false; }, 900); note.hidden = true; if (Math.min(w, h) < 200 || url.length > 299000) throw new Error('size'); photo = url.slice(url.indexOf(',') + 1); } catch { f.photo.value = ''; photo = null; note.textContent = SORRY.photo; note.classList.add('nt-bad'); note.hidden = false; }
    paint(); keep();
  });
  drop.addEventListener('click', () => { photo = null; f.photo.value = ''; paint(); keep(); f.photo.focus(); });
  const copy = form.querySelector('.copy[data-copy]');
  copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(copy.dataset.copy); copy.textContent = 'പകർത്തി'; } catch { /* the number is there to read */ } });
  const SORRY = { date: 'ദിവസം ശരിയായി തിരഞ്ഞെടുക്കൂ.', age: 'വയസ്സ് എഴുതൂ.', licence: 'വിദേശജോലിക്ക് eMigrate ലൈസൻസ് നമ്പർ വേണം.', district: 'ജില്ല തിരഞ്ഞെടുക്കൂ.', from: 'ദിവസം ഇന്നു മുതൽ 60 ദിവസത്തിനുള്ളിലാകണം.', sender: 'നിങ്ങളുടെ പേര് എഴുതൂ.', phone: 'ഫോൺ നമ്പർ ശരിയായി എഴുതൂ.', agree: 'സമ്മതം ടിക്ക് ചെയ്യണം.', photo: 'ഈ ഫോട്ടോ എടുക്കാനായില്ല. മറ്റൊന്നു നോക്കൂ.', utr: 'UTR 12 അക്കമാണ്. പണമയച്ച ശേഷം UPI ആപ്പിൽ നോക്കൂ.', used: 'ഈ UTR ഉപയോഗിച്ചു കഴിഞ്ഞു.', long: 'ഇത് അല്പം ചുരുക്കൂ.', letters: 'മലയാളത്തിലോ ഇംഗ്ലീഷിലോ എഴുതൂ. ഇവിടെ ഫോൺ നമ്പറും ലിങ്കും പാടില്ല.', no: 'മോശം വാക്കുകൾ ഒഴിവാക്കി എഴുതൂ.', rest: 'ഇന്ന് കൂടുതൽ എടുക്കാനാവില്ല. WhatsApp-ൽ അറിയിക്കൂ.' };
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); clear();
    const k = KINDS[kind()], go = form.querySelector('.go'), body = { kind: kind(), phone: f.phone.value, utr: f.utr.value, agreed: f.agreed.checked, ...(photo && !k.nophoto ? { photo } : {}) };
    for (const [i] of k.fields) body[i] = f[i].value;
    if (small) { body.district = f.district.value; body.weeks = Number(f.weeks.value); } else { body.sender = f.sender.value; if (k.when) body.from = f.from.value; }
    go.disabled = true; let r;
    // Not api(): a page may not send a photo while it closes.
    try { r = await (await fetch('/api/play/notice', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json(); } catch { r = { error: 'offline' }; }
    go.disabled = false;
    if (!r.ok) {
      const at = r.field || (r.error === 'agree' ? 'agreed' : r.error), label = k.fields.find((x) => x[0] === at)?.[1];
      say.textContent = `${label ? `${label}: ` : ''}${SORRY[r.error] || (label ? 'ഇത് എഴുതണം.' : 'നടന്നില്ല. അല്പം കഴിഞ്ഞ് വീണ്ടും ശ്രമിക്കൂ. വീണ്ടും പണം അയക്കരുത്.')}`; const l = f[at]?.closest?.('label'); if (l) { l.append(make('small', 'nt-bad', say.textContent)); l.scrollIntoView({ block: 'center' }); f[at].focus({ preventScroll: true }); } return;
    }
    try { sessionStorage.removeItem(KEY); } catch { /* private window */ }
    const box = make('div', 'booked'), yes = make('p', 'yes', 'കിട്ടി. നന്ദി!'), tell = make('a', 'go', 'WhatsApp-ൽ അറിയിക്കാം'), link = make('a', 'nt-link', urlOf(r.id)); yes.tabIndex = -1; link.href = urlOf(r.id);
    tell.href = `https://wa.me/${root.dataset.whatsapp}?text=${encodeURIComponent(`${k.name}: ${body.title || [body.name, body.name2].filter(Boolean).join(', ')}\n${money(r.amount)}${body.utr ? `, UTR ${body.utr}` : ''}\n${location.origin}/approve/`)}`; tell.target = '_blank'; tell.rel = 'noopener';
    box.append(yes, make('p', '', 'പരിശോധിച്ച ശേഷം പ്രസിദ്ധീകരിക്കും. അപ്പോൾ ഈ ലിങ്ക് എല്ലാവർക്കും പങ്കിടാം:'), link, ...(root.dataset.whatsapp ? [make('p', '', 'വേഗം നോക്കാൻ WhatsApp-ലും അറിയിക്കൂ.'), tell] : [])); form.replaceWith(box); yes.focus();
  });
  build(); form.hidden = false;
  if (q.get('new')) root.querySelector('#new').scrollIntoView();
  api('me').then((me) => { editor = me.waiting !== undefined; form.querySelector('.nt-cash').hidden = !editor; });
}
