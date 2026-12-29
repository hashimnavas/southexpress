// Local problems on the front page: reading, "me too", and sending one.
import { api, make, signInLink } from './player.js';
import { KINDS, kindName } from './kinds.js';
const SORRY = { district: 'ജില്ല തിരഞ്ഞെടുക്കൂ.', kind: 'പ്രശ്നം ഏതു തരമാണെന്ന് തിരഞ്ഞെടുക്കൂ.', place: 'സ്ഥലം എഴുതൂ.', short: 'കുറച്ചുകൂടി വിശദമായി എഴുതൂ.', long: 'അല്പം ചുരുക്കി എഴുതൂ: 200 അക്ഷരം വരെ.', letters: 'മലയാളത്തിൽ എഴുതൂ. ലിങ്കും ഫോൺ നമ്പറും പാടില്ല.', no: 'മോശം വാക്കുകൾ ഒഴിവാക്കി എഴുതൂ.', tries: 'ഇന്ന് ഇനി അയക്കാനാവില്ല. നാളെ വീണ്ടും നോക്കൂ.', signin: 'വീണ്ടും സൈൻ ഇൻ ചെയ്യൂ.' };
const sorry = (e) => SORRY[e] || 'അയക്കാനായില്ല. വീണ്ടും ശ്രമിക്കൂ.';
const choice = (id, label, first, list) => { const p = make('p', 'field'), l = make('label', '', label), s = make('select'); l.htmlFor = s.id = id; s.required = true; s.append(...[['', first], ...list].map(([v, n]) => { const o = make('option', '', n); o.value = v; return o; })); p.append(l, s); return [p, s]; };

export async function problems(box) {
  const desk = box.querySelector('.write'), wall = box.querySelector('.wall'), where = box.querySelector('.where select');
  const [all, me] = await Promise.all([api('reports'), api('me')]);
  const districts = [...where.options].slice(1).map((o) => [o.value, o.textContent]), name = Object.fromEntries(districts), said = new Set(me.voices || []);
  let home = ''; try { home = localStorage.getItem('district') || ''; } catch { /* not known */ }
  if (!name[home]) home = '';

  const row = (c) => {
    const li = make('li'), b = make('button', 'too'), told = () => { b.replaceChildren(make('b', '', String(c.votes)), said.has(c.id) ? 'എനിക്കും ✓' : 'എനിക്കും'); b.setAttribute('aria-pressed', said.has(c.id)); b.disabled = said.has(c.id); };
    b.type = 'button'; told();
    b.addEventListener('click', async () => { b.disabled = true; const r = await api('too', { id: c.id }); if (r.votes !== undefined) { c.votes = r.votes; said.add(c.id); told(); } else if (r.error === 'own') b.textContent = 'നിങ്ങളുടേത്'; else b.disabled = false; });
    li.append(make('p', 'tag', `${kindName(c.kind)}. ${c.place}, ${name[c.district] || ''}`), make('blockquote', '', c.text), c.solved ? make('p', 'solved', 'പരിഹരിച്ചു') : b);
    return li;
  };
  const draw = () => {
    if (!all.list) { wall.replaceChildren(make('li', 'none', 'റിപ്പോർട്ടുകൾ ഇപ്പോൾ കിട്ടുന്നില്ല. അല്പം കഴിഞ്ഞു നോക്കൂ.')); return; }
    const list = all.list.filter((c) => !where.value || c.district === where.value);
    wall.replaceChildren(...(list.length ? list.map(row) : [make('li', 'none', where.value ? 'ഈ ജില്ലയിൽ നിന്ന് ഇതുവരെ റിപ്പോർട്ടില്ല.' : 'ആദ്യത്തെ റിപ്പോർട്ട് നിങ്ങളുടേതാകട്ടെ!')]));
  };
  if (home && all.list?.some((c) => c.district === home)) where.value = home;
  where.addEventListener('change', draw);

  const write = (thanks) => {
    if (me.waiting) { const a = make('a', 'go', `${me.waiting} റിപ്പോർട്ടുകൾ പരിശോധിക്കാനുണ്ട്`); a.href = '/approve/'; box.querySelector('.go.queue')?.remove(); a.classList.add('queue'); desk.before(a); }
    if (!me.member) { desk.replaceChildren(make('p', '', 'പ്രശ്നം അറിയിക്കാൻ സൈൻ ഇൻ ചെയ്യൂ. നിങ്ങളുടെ പേര് എവിടെയും കാണിക്കില്ല. "എനിക്കും" അമർത്താൻ സൈൻ ഇൻ വേണ്ട.'), signInLink()); return; }
    if (thanks) {
      const again = make('button', 'again', 'മറ്റൊന്ന് അറിയിക്കാം'); again.type = 'button'; again.addEventListener('click', () => write());
      desk.replaceChildren(make('p', 'thanks', 'നന്ദി! എഡിറ്റർ വായിച്ച ശേഷം ഇവിടെ കാണാം.'), again); return;
    }
    const f = make('form'), [p1, district] = choice('rd', 'ജില്ല', 'തിരഞ്ഞെടുക്കൂ', districts), [p2, kind] = choice('rk', 'പ്രശ്നം', 'തിരഞ്ഞെടുക്കൂ', KINDS), p3 = make('p', 'field'), place = make('input'), p4 = make('p', 'field wide'), t = make('textarea'), b = make('button', 'go', 'അയക്കാം'), say = make('p', 'say');
    const l3 = make('label', '', 'സ്ഥലം'), l4 = make('label', '', 'എന്താണ് പ്രശ്നം?'); l3.htmlFor = place.id = 'rp'; l4.htmlFor = t.id = 'rt';
    place.maxLength = 80; place.required = true; place.autocomplete = 'off'; t.rows = 3; t.maxLength = 400; t.required = true; district.value = home; say.setAttribute('role', 'status');
    p3.classList.add('wide'); p3.append(l3, place); p4.append(l4, t);
    f.append(p1, p2, p3, p4, make('small', '', 'ആളുകളുടെ പേരോ ഫോൺ നമ്പറോ എഴുതരുത്. നിങ്ങളുടെ പേര് കാണിക്കില്ല.'), b, say);
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); b.disabled = true; say.textContent = '';
      const r = await api('report', { district: district.value, kind: kind.value, place: place.value, text: t.value }); b.disabled = false;
      if (r.ok) write(true); else say.textContent = sorry(r.error);
    });
    const last = (me.reports || []).filter((r) => r.status === 0).length;
    desk.replaceChildren(f, ...(last ? [make('p', 'soft', `നിങ്ങൾ അയച്ച ${last} റിപ്പോർട്ട് എഡിറ്റർ വായിക്കാനുണ്ട്.`)] : []));
  };
  write(); draw();
}
