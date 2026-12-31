// Visitor numbers. The server answers only to editors.
import { api, make, signInLink } from './player.js';
const box = document.querySelector('.visitors'), say = (n) => n.toLocaleString('en-IN');
const date = (d) => new Intl.DateTimeFormat('ml-IN-u-nu-latn', { day: 'numeric', month: 'short', weekday: 'short', timeZone: 'UTC' }).format(new Date(d));
async function load() {
  const r = await api('visitors');
  if (!r.days) {
    const me = await api('me');
    if (r.error !== 'unknown') box.replaceChildren(make('p', '', 'ഇപ്പോൾ തുറക്കാനാവുന്നില്ല. അല്പം കഴിഞ്ഞു നോക്കൂ.'));
    else if (me.member) box.replaceChildren(make('p', '', 'ഈ പേജ് എഡിറ്റർക്കു മാത്രമുള്ളതാണ്.'));
    else box.replaceChildren(make('p', '', 'എഡിറ്റർ സൈൻ ഇൻ ചെയ്യണം. അതിനു ശേഷം ഈ പേജ് വീണ്ടും തുറക്കൂ.'), signInLink());
    return;
  }
  // The editor's own visits should not be counted from now on.
  try { localStorage.setItem('editor', '1'); } catch { /* counted once a day */ }
  const dl = make('dl'), full = r.days.slice(1, 8), top = Math.max(1, ...r.days.map((d) => d[1]));
  for (const [name, n] of [['ഇന്ന് ഇതുവരെ', r.days[0]?.[1] ?? 0], ['ഇന്നലെ', r.days[1]?.[1]], [full.length > 1 ? `ദിവസം ശരാശരി (കഴിഞ്ഞ ${full.length} ദിവസം)` : '', full.length ? Math.round(full.reduce((a, d) => a + d[1], 0) / full.length) : undefined], ['തുടങ്ങിയതു മുതൽ', r.total], ['ഇൻസ്റ്റഗ്രാമിൽ നിന്ന് ഇന്ന്', r.insta?.today], ['ഇൻസ്റ്റഗ്രാമിൽ നിന്ന് 30 ദിവസം', r.insta?.month]]) if (name && n !== undefined) { const d = make('div'); d.append(make('dt', '', name), make('dd', '', say(n))); dl.append(d); }
  const ol = make('ol', 'days');
  ol.append(...r.days.map(([d, n]) => { const li = make('li'), bar = make('i'); bar.ariaHidden = 'true'; bar.style.width = `${n / top * 100}%`; const track = make('span'); track.append(bar); li.append(make('time', '', date(d)), track, make('b', '', say(n))); return li; }));
  const again = make('button', 'go', 'പുതുക്കുക'); again.type = 'button'; again.addEventListener('click', () => { again.disabled = true; load(); });
  box.replaceChildren(dl, again, make('h2', '', 'ഓരോ ദിവസവും'), ol, make('p', 'about', 'ഒരു ബ്രൗസർ ഒരു ദിവസം ഒരു തവണ മാത്രം എണ്ണും; അടുത്ത ദിവസം വന്നാൽ വീണ്ടും എണ്ണും. അറിയപ്പെടുന്ന റോബോട്ടുകളെ എണ്ണില്ല. ദിവസം മാറുന്നത് ഇന്ത്യൻ സമയം അർധരാത്രി. ഈ ബ്രൗസറിലെ നിങ്ങളുടെ സന്ദർശനം ഇനി എണ്ണില്ല.'));
}
load();
