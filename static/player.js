// Shared by the front page and the games page: talking to the server, sign-in button, leaderboards.
import { wholeLetters } from './letters.js';
export const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = wholeLetters(text); return e; };
export async function api(what, body) {
  try {
    const r = await fetch(`/api/play/${what}`, body ? { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {});
    return await r.json();
  } catch { return { error: 'offline' }; }
}
const G = [['#4285F4', 'M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z'], ['#34A853', 'M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z'], ['#FBBC05', 'M5.84 14.09a6.6 6.6 0 010-4.18V7.07H2.18a11 11 0 000 9.86l3.66-2.84z'], ['#EA4335', 'M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z']];
export function signInLink() {
  const a = make('a', 'google'), s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
  for (const [fill, d] of G) { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('fill', fill); p.setAttribute('d', d); s.append(p); }
  a.href = '/api/play/login'; a.append(s, make('span', '', 'Google വഴി സൈൻ ഇൻ ചെയ്യുക'));
  return a;
}
// Returns a function that fetches and shows the three lists. `mine` gives the reader's nickname.
export function board(place, mine = () => null) {
  const box = place.querySelector('.ranks'), tabs = [...box.querySelectorAll('.tabs button')], lists = [...box.querySelectorAll('[data-rank]')];
  tabs.forEach((t, i) => t.addEventListener('click', () => { tabs.forEach((x, k) => x.setAttribute('aria-pressed', k === i)); lists.forEach((x, k) => x.classList.toggle('on', k === i)); }));
  return async () => {
    const r = await api('board');
    if (!r.all) return;
    for (const l of lists) {
      const rows = r[l.dataset.rank];
      l.querySelector('ol').replaceChildren(...(rows.length ? rows.map((p) => {
        const li = make('li', p.nick === mine() ? 'me' : ''), name = make('b', '', p.nick);
        name.dir = 'auto'; li.append(name, make('span', '', String(p.points))); return li;
      }) : [make('li', 'none', 'ആദ്യത്തെ പേര് നിങ്ങളുടേതാകട്ടെ!')]));
    }
    box.hidden = false;
  };
}
