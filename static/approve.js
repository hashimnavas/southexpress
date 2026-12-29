// The editor's page: allow or refuse readers' reports. The server answers only to editors.
import { api, make, signInLink } from './player.js';
import { kindName } from './kinds.js';
const box = document.querySelector('.approve');
const NAMES = { 0: 'പുതിയവ', 1: 'പ്രസിദ്ധീകരിച്ചവ', 3: 'പരിഹരിച്ചവ' };
const ACTS = { 0: [['show', 'പ്രസിദ്ധീകരിക്കാം', 'yes'], ['refuse', 'വേണ്ട', 'no']], 1: [['solved', 'പരിഹരിച്ചു', ''], ['refuse', 'നീക്കം ചെയ്യാം', 'no']], 3: [['refuse', 'നീക്കം ചെയ്യാം', 'no']] };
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
  box.replaceChildren(...[0, 1, 3].flatMap((s) => {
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
