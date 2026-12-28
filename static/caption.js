// The daily caption contest on the front page.
import { api, make, signInLink } from './player.js';
const SORRY = { short: 'കുറച്ചുകൂടി എഴുതൂ.', long: '80 അക്ഷരം വരെ മാത്രം.', letters: 'മലയാളത്തിൽ എഴുതൂ. ലിങ്കും നമ്പറും പാടില്ല.', no: 'ഈ ക്യാപ്ഷൻ പ്രസിദ്ധീകരിക്കാനാവില്ല. ആരെയും വേദനിപ്പിക്കാത്ത മറ്റൊന്ന് എഴുതൂ.', tries: 'ഇന്നത്തെ അവസരങ്ങൾ കഴിഞ്ഞു. നാളെ പുതിയ ചിത്രം.', day: 'പുതിയ ദിവസമായി! പേജ് വീണ്ടും തുറക്കൂ.', rest: 'ഇപ്പോൾ വിശ്രമത്തിലാണ്. അല്പം കഴിഞ്ഞു നോക്കൂ.' };
const sorry = (e) => SORRY[e] || 'അയക്കാനായില്ല. വീണ്ടും ശ്രമിക്കൂ.';
export async function captions(box) {
  const $ = (s) => box.querySelector(s), desk = $('.write'), wall = $('.wall'), won = $('.won'), photo = $('.snap');
  const [all, me] = await Promise.all([api('caption'), api('me')]);
  if (!all.list) { desk.replaceChildren(make('p', 'soft', sorry(all.error === 'off' ? 'rest' : all.error))); return; }
  const picture = (p, fig) => { const i = fig.querySelector('img'), a = fig.querySelector('a'); if (i.getAttribute('src') !== p.src) { i.width = p.w; i.height = p.h; i.src = p.src; } a.textContent = `ചിത്രം: ${p.by}, CC BY 2.0`; a.href = p.page; };
  picture(all.photo, photo);
  if (all.won) {
    won.querySelector('img').src = all.won.photo.src; won.querySelector('blockquote').textContent = all.won.text;
    won.querySelector('cite').textContent = all.won.nick; won.querySelector('.hearts').textContent = `♥ ${all.won.votes}`; won.hidden = false;
  }
  const liked = new Set(me.hearts || []); let mine = me.caption || null, list = all.list;
  const row = (c) => {
    const li = make('li'), own = mine?.id === c.id, say = make('blockquote', '', c.text), by = make('cite', '', c.nick), b = make('button', 'heart', `♥ ${c.votes}`);
    by.dir = 'auto'; b.type = 'button'; b.setAttribute('aria-pressed', liked.has(c.id)); b.ariaLabel = `ഇഷ്ടം, ${c.votes}`; b.disabled = own || liked.has(c.id);
    b.addEventListener('click', async () => {
      b.disabled = true; const r = await api('heart', { id: c.id, day: all.day });
      if (r.votes === undefined) { b.disabled = false; return; }
      liked.add(c.id); c.votes = r.votes; b.textContent = `♥ ${c.votes}`; b.setAttribute('aria-pressed', 'true'); b.classList.add('beat');
    });
    li.append(say, by, b);
    if (me.member && !own) {
      const f = make('button', 'flag', 'പരാതി'); f.type = 'button'; f.ariaLabel = 'ഈ ക്യാപ്ഷനെക്കുറിച്ച് പരാതിപ്പെടുക';
      f.addEventListener('click', async () => { f.disabled = true; const r = await api('flag', { id: c.id, day: all.day }); f.textContent = r.ok ? 'അറിയിച്ചു' : 'പരാതി'; f.disabled = !!r.ok; }); li.append(f);
    }
    if (own) li.className = 'mine';
    return li;
  };
  const draw = () => {
    if (mine?.status === 1 && !list.some((c) => c.id === mine.id)) list = [{ ...mine, nick: me.nick }, ...list];
    wall.replaceChildren(...(list.length ? list.map(row) : [make('li', 'none', 'ആദ്യത്തെ ക്യാപ്ഷൻ നിങ്ങളുടേതാകട്ടെ!')]));
  };
  const write = () => {
    if (!me.member) { desk.replaceChildren(make('p', '', 'ക്യാപ്ഷൻ എഴുതാൻ സൈൻ ഇൻ ചെയ്യൂ. ഇഷ്ടപ്പെട്ടതിന് ♥ നൽകാൻ സൈൻ ഇൻ വേണ്ട.'), signInLink()); return; }
    if (!me.nick) { const p = make('p', '', 'എഴുതുന്നതിനു മുമ്പ് '), a = make('a', '', 'ഒരു വിളിപ്പേര് തിരഞ്ഞെടുക്കൂ'); a.href = '/play/'; p.append(a, '.'); desk.replaceChildren(p); return; }
    if (mine && (mine.status === 0 || mine.status === 1)) {
      const p = make('p', 'thanks', mine.status ? 'നിങ്ങളുടെ ക്യാപ്ഷൻ വന്നു! കൂടുതൽ ♥ കിട്ടാൻ പങ്കിടൂ.' : 'നിങ്ങളുടെ ക്യാപ്ഷൻ പരിശോധിക്കുന്നു. കഴിഞ്ഞാൽ ഇവിടെ കാണാം.'); desk.replaceChildren(p);
      if (mine.status) { const a = make('a', 'wa', 'WhatsApp-ൽ പങ്കിടാം'); a.rel = 'noopener'; a.href = `https://wa.me/?text=${encodeURIComponent(`സൗത്ത് എക്സ്പ്രസ്സിലെ ഇന്നത്തെ ചിത്രത്തിന് എന്റെ ക്യാപ്ഷൻ:\n“${mine.text}”\nഇഷ്ടമായാൽ ♥ തരൂ, അല്ലെങ്കിൽ ഇതിലും നല്ലത് എഴുതൂ!\n${location.origin}/#caption`)}`; desk.append(a); }
      return;
    }
    const f = make('form'), l = make('label', '', 'ഈ ചിത്രം എന്തു പറയുന്നു?'), t = make('textarea'), b = make('button', 'go', 'അയക്കാം'), say = make('p', 'say');
    t.id = 'cap'; l.htmlFor = 'cap'; t.rows = 2; t.maxLength = 160; t.required = true; say.setAttribute('role', 'status');
    if (mine?.status > 1) say.textContent = sorry('no');
    f.append(l, t, b, say);
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); b.disabled = true; say.textContent = 'വായിച്ചു നോക്കുന്നു…';
      const r = await api('caption', { text: t.value, day: all.day }); b.disabled = false;
      if (r.caption && r.caption.status < 2) { mine = r.caption; write(); draw(); } else say.textContent = sorry(r.error || 'no');
    });
    desk.replaceChildren(f);
  };
  write(); draw();
}
