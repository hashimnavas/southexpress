// The guesses on the front page: the next cricket match and the gold price.
import { api, make, signInLink } from './player.js';
import { CITY, kind, team } from './teams.js';
const rupees = (n) => `₹${n.toLocaleString('en-IN')}`;
const when = (t, o) => new Intl.DateTimeFormat('ml-IN', { ...o, timeZone: 'Asia/Kolkata', numberingSystem: 'latn' }).format(new Date(t));
const long = { weekday: 'long', day: 'numeric', month: 'long' }, hour = { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' };
const SORRY = { closed: 'സമയം കഴിഞ്ഞു.', rest: 'ഇപ്പോൾ വിശ്രമത്തിലാണ്. അല്പം കഴിഞ്ഞു നോക്കൂ.' };
const sorry = (e) => SORRY[e] || 'അയക്കാനായില്ല. വീണ്ടും ശ്രമിക്കൂ.';
const flag = (code) => { const f = team(code)[2], e = make('span', f ? `flag f-${f}` : 'flag none', f ? undefined : code); e.setAttribute('aria-hidden', 'true'); if (f) for (let i = 0; i < 10; i++) e.append(make('i')); return e; };
const label = (pick) => (pick === 'draw' ? 'സമനില' : team(pick)[0]);

export async function guesses(box) {
  const asks = box.querySelector('.asks'), sign = box.querySelector('.signup'), past = box.querySelector('.past');
  const [all, me] = await Promise.all([api('guess'), api('me')]);
  if (!all.asks) { asks.replaceChildren(make('p', 'soft', sorry('rest'))); return; }
  const mine = new Map((me.guesses || []).map((g) => [g.q, g]));
  const joined = () => { if (!me.member) sign.replaceChildren(make('p', '', 'നിങ്ങളുടെ പ്രവചനം ചേർത്തു. പോയിന്റ് നഷ്ടപ്പെടാതിരിക്കാൻ സൈൻ ഇൻ ചെയ്യൂ.'), signInLink()); };
  const send = async (x, pick, say) => {
    say.textContent = ''; const r = await api('guess', { q: x.q, pick });
    if (r.pick === undefined) { say.textContent = sorry(r.error); return false; }
    // The shared count is up to half a minute old, so this reader's own vote is moved here.
    const old = mine.get(x.q)?.pick, at = (p) => (x.kind === 'gold' ? 'all' : p);
    if (old !== undefined && x.votes[at(old)]) x.votes[at(old)]--;
    x.votes[at(pick)] = (x.votes[at(pick)] || 0) + 1;
    mine.set(x.q, { q: x.q, pick, points: null }); joined(); return true;
  };

  const match = (x) => {
    const card = make('article', 'ask'), say = make('p', 'say'), sides = make('div', 'sides'), foot = make('p', 'soft');
    say.setAttribute('role', 'status');
    card.append(make('p', 'tag', `${kind(x)}, ${CITY[x.venue] || x.venue}`), make('h3', '', 'ആര് ജയിക്കും?'), sides, say, foot);
    const draw = () => {
      const pick = mine.get(x.q)?.pick, total = Object.values(x.votes).reduce((a, b) => a + b, 0);
      sides.replaceChildren(...x.picks.map((p) => {
        const b = make('button', 'pick'), share = total ? Math.round((x.votes[p] || 0) / total * 100) : 0;
        b.type = 'button'; b.disabled = !x.open; b.setAttribute('aria-pressed', p === pick);
        if (p !== 'draw') b.append(flag(p));
        b.append(make('b', '', label(p)));
        // How others voted is shown only after one's own choice.
        if (pick || !x.open) { b.append(make('span', 'part', `${share}%`)); b.style.setProperty('--share', `${share}%`); b.classList.add('told'); }
        b.addEventListener('click', async () => { if (p === mine.get(x.q)?.pick) return; for (const o of sides.children) o.disabled = true; await send(x, p, say); draw(); sides.children[x.picks.indexOf(p)].focus({ preventScroll: true }); });
        return b;
      }));
      foot.textContent = !x.open ? 'സമയം കഴിഞ്ഞു. ഫലം വന്നാൽ പോയിന്റ് ചേരും.' : `${x.at ? when(x.at, hour) : `${when(x.close - 6e4, { day: 'numeric', month: 'long' })} അർധരാത്രി`} വരെ. 25 പോയിന്റ്.`;
    };
    draw(); return card;
  };

  const gold = (x) => {
    const card = make('article', 'ask goldask'), say = make('p', 'say'), out = make('output'), diff = make('p', 'diff'), range = make('input'), less = make('button', 'step', '−'), more = make('button', 'step', '+'), b = make('button', 'go', 'ഉറപ്പിക്കാം'), row = make('div', 'slide'), foot = make('p', 'soft');
    say.setAttribute('role', 'status'); less.type = more.type = b.type = 'button'; less.ariaLabel = '₹10 കുറയ്ക്കുക'; more.ariaLabel = '₹10 കൂട്ടുക';
    Object.assign(range, { type: 'range', min: x.low, max: x.high, step: 10 }); range.ariaLabel = 'ഒരു പവന്റെ വില'; range.value = mine.get(x.q)?.pick ?? x.price;
    const show = () => {
      const v = +range.value, d = v - x.price, saved = mine.get(x.q)?.pick;
      out.textContent = rupees(v); diff.className = `diff ${d > 0 ? 'up' : d < 0 ? 'down' : ''}`;
      diff.textContent = d ? `ഇപ്പോഴത്തെ വിലയേക്കാൾ ${rupees(Math.abs(d))} ${d > 0 ? 'കൂടുതൽ' : 'കുറവ്'}` : 'ഇപ്പോഴത്തെ അതേ വില';
      range.setAttribute('aria-valuetext', rupees(v)); b.disabled = v === saved; b.textContent = v === saved ? 'ഉറപ്പിച്ചു ✓' : saved === undefined ? 'ഉറപ്പിക്കാം' : 'മാറ്റാം';
    };
    range.addEventListener('input', show);
    less.addEventListener('click', () => { range.stepDown(); show(); }); more.addEventListener('click', () => { range.stepUp(); show(); });
    b.addEventListener('click', async () => { b.disabled = true; await send(x, +range.value, say); show(); count(); });
    const count = () => { const n = x.votes.all || 0; foot.textContent = `${when(x.day, { weekday: 'long' })} ഉച്ചയ്ക്കുള്ള അന്താരാഷ്ട്ര വില (22K, 8 ഗ്രാം). ₹100-നുള്ളിൽ 50 പോയിന്റ്, ₹300-നുള്ളിൽ 30, ₹700-നുള്ളിൽ 15.${n ? ` ${n} പേർ പ്രവചിച്ചു.` : ''}`; };
    row.append(less, range, more);
    card.append(make('p', 'tag', when(x.day, long)), make('h3', '', 'പവന് എത്ര രൂപയാകും?'), out, diff, row, b, say, foot);
    show(); count();
    const waits = [...mine.values()].find((g) => g.q.startsWith('gold:') && g.q !== x.q && g.points === null);
    if (waits) card.append(make('p', 'waits', `${when(waits.q.slice(5), { weekday: 'long' })} നിങ്ങൾ പറഞ്ഞത് ${rupees(waits.pick)}. ഫലം ഉച്ചയ്ക്കു ശേഷം.`));
    return card;
  };

  // Matches still open come first; a closed one shows only if somebody guessed.
  const games = all.asks.filter((x) => x.kind === 'cricket' && (x.open || Object.keys(x.votes).length)).sort((a, b) => b.open - a.open).slice(0, 2);
  asks.replaceChildren(...games.map(match), ...all.asks.filter((x) => x.kind === 'gold').map(gold));

  if (all.past.length) {
    past.replaceChildren(make('li', 'head', 'കഴിഞ്ഞ ഫലങ്ങൾ'), ...all.past.map((d) => {
      const li = make('li'), g = mine.get(d.q), a = d.about, isGold = d.q.startsWith('gold:');
      li.append(make('b', '', isGold ? `സ്വർണം, ${when(a.day, { weekday: 'long' })}: ${rupees(d.answer)}` : `${kind(a)}: ${d.answer === 'draw' ? 'സമനില' : `${label(d.answer)} ജയിച്ചു`}`));
      li.append(make('span', '', d.best ? `ഏറ്റവും അടുത്ത്: ${d.best.nick} (${rupees(d.best.pick)})` : `${d.n} പേരിൽ ${d.good} പേർ ശരിയായി`));
      if (g && g.points !== null) li.append(make('em', g.points ? 'win' : '', g.points ? `നിങ്ങൾക്ക് +${g.points}` : 'നിങ്ങൾക്ക് പോയിന്റില്ല'));
      return li;
    })); past.hidden = false;
  }
}
