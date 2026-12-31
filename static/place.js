// "Name the place": a zoomed-in photo of Kerala, six names to choose from, and the whole photo with its name at 8 in the evening.
import { api, make, signInLink } from './player.js';
const link = (text, url, rel) => { if (!/^https:/.test(url || '')) return text; const a = make('a', '', text); a.href = url; a.rel = rel; return a; };
const photo = (src, alt, w, h) => { const i = make('img'); i.src = src; i.alt = alt; i.width = w; i.height = h; i.decoding = 'async'; return i; };
export async function place(box) {
  const names = JSON.parse(box.dataset.districts), [all, me] = await Promise.all([api('guess'), api('me')]), x = all.asks?.find((a) => a.kind === 'place');
  if (!x) { box.replaceChildren(make('p', 'soft', 'ഇപ്പോൾ തുറക്കാനാവുന്നില്ല. അല്പം കഴിഞ്ഞു നോക്കൂ.')); return; }
  const mine = new Map((me.guesses || []).map((g) => [g.q, g])), my = () => mine.get(x.q);
  const title = (p) => `${p.name}, ${names[p.district]}`;
  const by = (p, full) => { const c = make('figcaption'); c.append('ഫോട്ടോ: ', full ? link(p.credit, p.page, 'noopener') : p.credit, ', ', link(p.license, p.licenseUrl, 'noopener license'), ...(full ? [] : [' (ഒരു ഭാഗം മാത്രം)'])); return c; };
  const fig = make('figure', 'pl-photo'), say = make('p', 'say'), sides = make('div', 'pl-names'), foot = make('p', 'soft'), sign = make('div', 'signup'), last = make('details', 'pl-last');
  say.setAttribute('role', 'status');
  if (x.answer) {
    const a = x.answer, g = my(), i = x.picks.indexOf(g?.pick);
    fig.append(photo(a.src, title(a), a.w, a.h), by(a, true)); fig.classList.add('open');
    box.replaceChildren(make('p', 'tag', 'ഇത് എവിടെ? ഉത്തരം'), make('h3', '', title(a)), fig,
      make('p', g?.pick === a.id ? 'thanks' : '', g ? (g.pick === a.id ? `നിങ്ങൾ പറഞ്ഞതു ശരി!${g.points ? ` +${g.points} പോയിന്റ്` : ''}` : `നിങ്ങൾ പറഞ്ഞത് ${x.names[i] || 'മറ്റൊരിടം'}.`) : 'ഇന്ന് നിങ്ങൾ ഉത്തരം പറഞ്ഞില്ല.'),
      make('p', 'soft', `${x.done?.n ? `${x.done.n} പേരിൽ ${x.done.good} പേർ ശരിയായി പറഞ്ഞു. ` : ''}നാളെ രാവിലെ പുതിയ സ്ഥലം.`));
    return;
  }
  const draw = () => {
    const pick = my()?.pick, total = Object.values(x.votes).reduce((a, b) => a + b, 0);
    sides.replaceChildren(...x.picks.map((p, i) => {
      const b = make('button', 'pick'), share = total ? Math.round((x.votes[p] || 0) / total * 100) : 0;
      b.type = 'button'; b.setAttribute('aria-pressed', p === pick); b.append(make('b', '', x.names[i]));
      // How others voted is shown only after one's own choice.
      if (pick) { b.append(make('span', 'part', `${share}%`)); b.style.setProperty('--share', `${share}%`); }
      b.addEventListener('click', async () => {
        if (p === my()?.pick) return;
        for (const o of sides.children) o.disabled = true; say.textContent = '';
        const old = my()?.pick, r = await api('guess', { q: x.q, pick: p });
        if (r.pick === undefined) say.textContent = r.error === 'closed' ? 'സമയം കഴിഞ്ഞു.' : 'അയക്കാനായില്ല. വീണ്ടും ശ്രമിക്കൂ.';
        else { if (x.votes[old]) x.votes[old]--; x.votes[p] = (x.votes[p] || 0) + 1; mine.set(x.q, { q: x.q, pick: p, points: null }); if (!me.member) sign.replaceChildren(make('p', '', 'ഉത്തരം ചേർത്തു. പോയിന്റ് നഷ്ടപ്പെടാതിരിക്കാൻ സൈൻ ഇൻ ചെയ്യൂ.'), signInLink()); }
        draw(); sides.children[i].focus({ preventScroll: true });
      });
      return b;
    }));
    foot.textContent = `${pick ? 'മാറ്റാൻ സമയമുണ്ട്. ' : ''}${x.wide ? `ഇപ്പോൾ ${x.points} പോയിന്റ്.` : `ഉച്ചയ്ക്കു രണ്ടു മണി വരെ ${x.points} പോയിന്റ്; അതു കഴിഞ്ഞാൽ കൂടുതൽ കാണാം, പോയിന്റ് പകുതി.`} ഉത്തരം ഇന്ത്യൻ സമയം രാത്രി എട്ടു മണിക്ക് ഇവിടെ.`;
  };
  fig.append(photo(x.src, 'കേരളത്തിലെ ഒരു സ്ഥലത്തിന്റെ അടുത്തു നിന്നുള്ള കാഴ്ച', 960, 720), by(x, false));
  if (x.last) {
    const g = mine.get(`place:${new Date(Date.parse(x.day) - 864e5).toISOString().slice(0, 10)}`), p = x.last, old = make('figure', 'pl-photo open');
    old.append(photo(p.src, title(p), p.w, p.h), by(p, true)); old.firstChild.loading = 'lazy';
    last.append(make('summary', '', `ഇന്നലത്തെ സ്ഥലം: ${p.name}${g ? (g.pick === p.id ? ' (നിങ്ങൾ ശരി!)' : ' (നിങ്ങൾക്കു തെറ്റി)') : ''}`), old);
  }
  box.replaceChildren(make('p', 'tag', x.wide ? 'ഇപ്പോൾ കൂടുതൽ കാണാം' : 'അടുത്തു നിന്നൊരു കാഴ്ച'), make('h3', '', 'ഇത് കേരളത്തിൽ എവിടെ?'), fig, sides, say, foot, sign, ...(x.last ? [last] : []));
  draw();
}
