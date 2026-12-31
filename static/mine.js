// "My district" above the front stories: its news and weather first. The choice stays in this browser.
import { make } from './player.js';
import { icon, read, say } from './sky.js';
const root = document.documentElement.dataset.root || '/';
const kept = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* not saved */ } } };
const ago = (d) => { const h = (Date.now() - Date.parse(d)) / 36e5; return h < 1 ? 'ഇപ്പോൾ' : h < 24 ? `${Math.round(h)} മണിക്കൂർ മുമ്പ്` : `${Math.round(h / 24)} ദിവസം മുമ്പ്`; };
const get = async (f) => { const r = await fetch(root + f); if (!r.ok) throw new Error(f); return r.json(); };
export function mine(box) {
  const pick = box.querySelector('select'), sky = box.querySelector('.mine-sky'), out = box.querySelector('.mine-out'), ids = [...pick.options].map((o) => o.value).filter(Boolean);
  let turn = 0;
  const link = (href, x, outside) => { const li = make('li'), a = make('a', '', x.t); a.href = href; if (outside) a.rel = 'noopener nofollow'; li.append(a, make('small', '', outside ? `${x.s}, ${ago(x.d)}` : ago(x.d))); return li; };
  async function show() {
    const id = pick.value, my = ++turn; box.classList.toggle('chosen', !!id); sky.textContent = ''; out.replaceChildren();
    if (!id) return;
    const name = pick.selectedOptions[0].textContent;
    get('weather.json').then((w) => { const s = read(w[id] || []); if (s && my === turn) sky.textContent = `${icon(s.now[2])} ${s.now[1]}° ${say(s.now[2])}${s.raining || s.wet ? '. കുട കരുതാം' : ''}`; }).catch(() => {});
    try {
      const { news, more } = await get(`districts/${id}/news.json`);
      if (my !== turn) return;
      const parts = [];
      if (news.length) { const ul = make('ul', 'mine-own'); ul.append(...news.map((x) => link(root === '/' ? x.u : root + x.u, x))); parts.push(ul); } else parts.push(make('p', '', `${name} ജില്ലയിൽ നിന്ന് ഈ ദിവസങ്ങളിൽ ഞങ്ങളുടെ വാർത്തയില്ല. വരുമ്പോൾ ഇവിടെ ആദ്യം കാണാം.`));
      if (more.length) { const d = make('div', 'mine-more'), ul = make('ul'); ul.append(...more.map((x) => link(x.u, x, true))); d.append(make('b', '', 'മറ്റു മാധ്യമങ്ങളിൽ'), ul); parts.push(d); }
      if (news.length) { const a = make('a', 'mine-all', 'ജില്ലയിലെ എല്ലാ വാർത്തകളും'); a.href = `${root}districts/${id}/${root === '/' ? '' : 'index.html'}`; parts.push(a); }
      out.replaceChildren(...parts);
    } catch { if (my === turn) out.replaceChildren(make('p', '', 'ഇപ്പോൾ വാർത്തകൾ കിട്ടുന്നില്ല. അല്പം കഴിഞ്ഞ് നോക്കൂ.')); }
  }
  const saved = kept.get('district'); if (ids.includes(saved)) pick.value = saved;
  pick.addEventListener('change', () => {
    kept.set('district', pick.value);
    // The weather box and the table follow, unless the reader picked a Gulf city there.
    if (ids.includes(kept.get('weather'))) kept.set('weather', '');
    document.dispatchEvent(new Event('district')); show();
  });
  box.hidden = false; show();
}
