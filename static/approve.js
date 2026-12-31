// The editor's page: allow or refuse readers' reports. The server answers only to editors.
import { api, make, signInLink } from './player.js';
import { FRIEND } from './chai-cups.js';
import { kindName } from './kinds.js';
import { familyCard, phoneLink, smallCard } from './notice-card.js';
import { KINDS as NOTICES } from './notice-kinds.js';
const box = document.querySelector('.approve');
const NAMES = { 0: 'പുതിയവ', 1: 'പ്രസിദ്ധീകരിച്ചവ', 3: 'പരിഹരിച്ചവ' };
const ACTS = { 0: [['show', 'പ്രസിദ്ധീകരിക്കാം', 'yes'], ['refuse', 'വേണ്ട', 'no']], 1: [['solved', 'പരിഹരിച്ചു', ''], ['refuse', 'നീക്കം ചെയ്യാം', 'no']], 3: [['refuse', 'നീക്കം ചെയ്യാം', 'no']] };
const SPOTS = { tea: 'ചായഗ്ലാസ്', cricket: 'ക്രിക്കറ്റ്', gold: 'സ്വർണവില', auto: 'ഓട്ടോ', radio: 'റേഡിയോ', table: 'മേശപ്പുറത്തെ കലണ്ടർ' };
const AD_ACTS = { 0: [['show', 'പണം കിട്ടി, പ്രസിദ്ധീകരിക്കാം', 'yes'], ['refuse', 'വേണ്ട', 'no']], 1: [['refuse', 'നീക്കം ചെയ്യാം', 'no']] };
// Booked ads. The editor compares the amount and the UTR with the Google Pay app before allowing one.
function ads(list) {
  return [0, 1].flatMap((s) => {
    const mine = list.filter((a) => a.status === s);
    if (!mine.length) return [];
    const ol = make('ol', 'wall');
    ol.append(...mine.map((a) => {
      const li = make('li'), acts = make('p', 'acts'), say = make('p', 'say'), go = make('a', '', a.url), call = make('a', '', a.phone);
      go.href = a.url; go.rel = 'noopener nofollow'; go.target = '_blank'; call.href = `tel:${a.phone.length === 10 ? '' : '+'}${a.phone}`;
      const where = make('p', 'who'); where.append(go, ' · ', call);
      for (const [act, text, cls] of AD_ACTS[s]) {
        const b = make('button', cls, text); b.type = 'button';
        b.addEventListener('click', async () => { for (const x of acts.children) x.disabled = true; const r = await api('desk', { ad: a.id, act }); if (r.ok) load(); else { say.textContent = r.error === 'taken' ? 'ഈ ദിവസങ്ങളിൽ മറ്റൊരു പരസ്യമുണ്ട്. സ്ഥാപനവുമായി സംസാരിക്കൂ.' : 'നടന്നില്ല. വീണ്ടും ശ്രമിക്കൂ.'; for (const x of acts.children) x.disabled = false; } });
        acts.append(b);
      }
      li.append(make('p', 'tag', `${SPOTS[a.spot]}. ${a.from} – ${a.to}`), make('blockquote', '', a.name), where, make('p', 'money', `₹${a.amount.toLocaleString('en-IN')} · UTR ${a.utr}`), acts, say); return li;
    }));
    return [make('h2', '', `${s ? 'അനുവദിച്ച പരസ്യങ്ങൾ' : 'പുതിയ പരസ്യങ്ങൾ'} (${mine.length})`), ...(s ? [] : [make('p', '', 'തുകയും UTR-ഉം Google Pay-യിൽ ഒത്തുനോക്കിയ ശേഷം മാത്രം അനുവദിക്കുക. വേണ്ടെന്നു വച്ചാൽ പണം Google Pay വഴി തിരികെ അയക്കണം.')]), ol];
  });
}
// Readers' photos. Each allowed one takes the next free day.
const PHOTO_ACTS = { 0: [['show', 'പ്രസിദ്ധീകരിക്കാം', 'yes'], ['refuse', 'വേണ്ട', 'no']], 1: [['refuse', 'നീക്കം ചെയ്യാം', 'no']] };
function photos(list) {
  return [0, 1].flatMap((s) => {
    const mine = list.filter((p) => p.status === s);
    if (!mine.length) return [];
    const ol = make('ol', 'wall snaps');
    ol.append(...mine.map((p) => {
      const li = make('li'), acts = make('p', 'acts'), say = make('p', 'say'), img = make('img');
      img.src = `/api/play/pic?id=${p.id}`; img.width = p.w; img.height = p.h; img.alt = p.text || p.place; img.loading = 'lazy';
      for (const [act, text, cls] of PHOTO_ACTS[s]) {
        const b = make('button', cls, text); b.type = 'button';
        b.addEventListener('click', async () => { for (const x of acts.children) x.disabled = true; if ((await api('desk', { photo: p.id, act })).ok) load(); else { say.textContent = 'നടന്നില്ല. വീണ്ടും ശ്രമിക്കൂ.'; for (const x of acts.children) x.disabled = false; } });
        acts.append(b);
      }
      li.append(make('p', 'tag', s ? `മുൻപേജിൽ വരുന്ന ദിവസം: ${p.shown}` : `അയച്ചത്: ${p.day}`), img, ...(p.text ? [make('blockquote', '', p.text)] : []), make('p', 'who', `${p.by}, ${p.place}`), acts, say); return li;
    }));
    return [make('h2', '', `${s ? 'അനുവദിച്ച ഫോട്ടോകൾ' : 'പുതിയ ഫോട്ടോകൾ'} (${mine.length})`), ...(s ? [] : [make('p', '', 'തിരിച്ചറിയാവുന്ന കുട്ടികൾ, വീട്ടുവിലാസം, വണ്ടി നമ്പർ, ഫോൺ നമ്പർ, അപകടദൃശ്യം, മറ്റാരുടെയെങ്കിലും ഫോട്ടോ എന്നു സംശയം: ഇവയുണ്ടെങ്കിൽ വേണ്ടെന്നു വയ്ക്കുക. അനുവദിക്കുന്നവ ദിവസം ഒന്നു വീതം വരും.')]), ol];
  });
}
// Family notices and classifieds.
const NOTE_ACTS = (n) => (n.status ? [['refuse', 'നീക്കം ചെയ്യാം', 'no']] : [['show', n.kind === 'obituary' ? 'വിളിച്ച് ഉറപ്പാക്കി, പ്രസിദ്ധീകരിക്കാം' : 'പണം കിട്ടി, പ്രസിദ്ധീകരിക്കാം', 'yes'], ['refuse', 'വേണ്ട', 'no']]);
function notes(list) {
  return [0, 1].flatMap((s) => {
    const mine = list.filter((n) => n.status === s);
    if (!mine.length) return [];
    const ol = make('ol', 'wall');
    ol.append(...mine.map((n) => {
      const li = make('li'), acts = make('p', 'acts'), say = make('p', 'say'), call = make('a', '', phoneLink(n.phone)), who = make('p', 'who'), hand = n.utr.startsWith('hand'); call.href = `tel:${phoneLink(n.phone)}`;
      who.append(...(n.sender ? [`${n.sender} · `] : []), call);
      for (const [act, text, cls] of NOTE_ACTS(n)) {
        const b = make('button', cls, text); b.type = 'button'; let sure = !s;
        b.addEventListener('click', async () => { if (!sure) { sure = true; b.textContent = 'ഉറപ്പാണോ?'; return; } for (const x of acts.children) x.disabled = true; if ((await api('desk', { notice: n.id, act })).ok) load(); else { say.textContent = 'നടന്നില്ല. വീണ്ടും ശ്രമിക്കൂ.'; for (const x of acts.children) x.disabled = false; } });
        acts.append(b);
      }
      li.append(make('p', 'tag', `${NOTICES[n.kind].name}. ${s ? `${n.from} – ${n.to}` : NOTICES[n.kind].when ? `തുടങ്ങേണ്ടത് ${n.from}` : 'അനുവദിച്ചാലുടൻ തുടങ്ങും'}`), NOTICES[n.kind].page === 'small' ? smallCard(n, districts, { calls: false }) : familyCard(n), who, make('p', 'money', `₹${n.amount.toLocaleString('en-IN')} · ${hand ? 'എഡിറ്റർ ചേർത്തത്' : `UTR ${n.utr}`}`), acts, say); return li;
    }));
    return [make('h2', '', `${s ? 'പ്രസിദ്ധീകരിച്ച അറിയിപ്പുകൾ' : 'പുതിയ അറിയിപ്പുകൾ, ചെറുപരസ്യങ്ങൾ'} (${mine.length})`), ...(s ? [] : [make('p', '', 'തുകയും UTR-ഉം Google Pay-യിൽ ഒത്തുനോക്കുക. ചരമ അറിയിപ്പിൽ നിർബന്ധമായും വിളിച്ച് ഉറപ്പാക്കുക. വിദേശജോലി അനുവദിക്കരുത്. വേണ്ടെന്നു വച്ചാൽ പണം Google Pay വഴി തിരികെ അയക്കണം.')]), ol];
  });
}
// Readers who bought a chai and want their name on the thank-you list.
function chais(list) {
  return [0, 1].flatMap((s) => {
    const mine = list.filter((x) => x.status === s);
    if (!mine.length) return [];
    const ol = make('ol', 'wall');
    ol.append(...mine.map((x) => {
      const li = make('li'), acts = make('p', 'acts'), say = make('p', 'say');
      for (const [act, text, cls] of AD_ACTS[s]) {
        const b = make('button', cls, act === 'show' ? 'പണം കിട്ടി, പട്ടികയിൽ ചേർക്കാം' : text); b.type = 'button';
        b.addEventListener('click', async () => { for (const y of acts.children) y.disabled = true; if ((await api('desk', { chai: x.id, act })).ok) load(); else { say.textContent = 'നടന്നില്ല. വീണ്ടും ശ്രമിക്കൂ.'; for (const y of acts.children) y.disabled = false; } });
        acts.append(b);
      }
      li.append(make('p', 'tag', `${x.cups} ചായ. ${x.day}`), make('blockquote', '', x.name || `${FRIEND} (പേരില്ല)`), make('p', 'money', `₹${x.amount} · ${x.utr.startsWith('hand') ? 'എഡിറ്റർ ചേർത്തത്' : x.utr.startsWith('none') ? `UTR ഇല്ല. അയച്ചത് ${new Date(x.at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })} (ഇന്ത്യൻ സമയം)` : `UTR ${x.utr}`}`), acts, say); return li;
    }));
    return [make('h2', '', `${s ? 'ചായ: നന്ദിപ്പട്ടിക' : 'ചായ: പുതിയവ'} (${mine.length})`), ...(s ? [] : [make('p', '', 'തുകയും UTR-ഉം Google Pay-യിൽ ഒത്തുനോക്കിയ ശേഷം മാത്രം ചേർക്കുക. UTR ഇല്ലെങ്കിൽ തുകയും സമയവും നോക്കുക. കടയുടെ പേരോ പ്രശസ്തരുടെ പേരോ ആണെങ്കിൽ വേണ്ടെന്നു വയ്ക്കുക.')]), ol];
  });
}
const districts = JSON.parse(box.dataset.districts);
async function load() {
  const r = await api('desk');
  if (!r.list) {
    const me = await api('me');
    if (r.error !== 'unknown') box.replaceChildren(make('p', '', 'ഇപ്പോൾ തുറക്കാനാവുന്നില്ല. അല്പം കഴിഞ്ഞു നോക്കൂ.'));
    else if (me.member) box.replaceChildren(make('p', '', 'ഈ പേജ് എഡിറ്റർക്കു മാത്രമുള്ളതാണ്.'));
    else box.replaceChildren(make('p', '', 'എഡിറ്റർ സൈൻ ഇൻ ചെയ്യണം. അതിനു ശേഷം ഈ പേജ് വീണ്ടും തുറക്കൂ.'), signInLink());
    return;
  }
  box.replaceChildren(...notes(r.notices || []), ...ads(r.ads || []), ...chais(r.chais || []), ...photos(r.photos || []), ...[0, 1, 3].flatMap((s) => {
    const list = r.list.filter((c) => c.status === s);
    if (!list.length && s) return [];
    const ol = make('ol', 'wall');
    ol.append(...(list.length ? list.map((c) => {
      const li = make('li'), acts = make('p', 'acts'), say = make('p', 'say');
      for (const [act, text, cls] of ACTS[s]) {
        const b = make('button', cls, text); b.type = 'button';
        b.addEventListener('click', async () => { for (const x of acts.children) x.disabled = true; const a = await api('desk', { id: c.id, act }); if (a.ok) load(); else { say.textContent = 'നടന്നില്ല. വീണ്ടും ശ്രമിക്കൂ.'; for (const x of acts.children) x.disabled = false; } });
        acts.append(b);
      }
      li.append(make('p', 'tag', `${kindName(c.kind)}. ${c.place}, ${districts[c.district] || c.district}. ${c.day}${s ? `. ${c.votes} പേർ` : ''}`), make('blockquote', '', c.text), acts, say); return li;
    }) : [make('li', 'none', 'പുതിയ റിപ്പോർട്ടുകളില്ല.')]));
    return [make('h2', '', `${NAMES[s]} (${list.length})`), ol];
  }));
}
load();
