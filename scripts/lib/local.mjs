// Which Kerala district a headline speaks of, for "My district" on the front page.
import { similarity } from './text.mjs';
const fold = (s) => s.normalize('NFC').replace(/[\u200b-\u200d]/g, '').replace(/ൺ/g, 'ണ്').replace(/ൻ/g, 'ന്').replace(/ർ/g, 'ര്').replace(/ൽ/g, 'ല്').replace(/ൾ/g, 'ള്');
// "കൊല്ലം" also means year, and starts the word for murder, so Kollam needs a clearer sign.
const NAMES = {
  thiruvananthapuram: 'തിരുവനന്തപുര', kollam: 'കൊല്ലം (?:ജില്ല|സ്വദേശി|നഗര|കോര്പ്പറേഷ|കോര്പറേഷ|കലക്ടര്|കളക്ടര്|ബീച്ച്|തുറമുഖ)', pathanamthitta: 'പത്തനംതിട്ട', alappuzha: 'ആലപ്പുഴ', kottayam: 'കോട്ടയം|കോട്ടയത്ത',
  idukki: 'ഇടുക്കി', ernakulam: 'എറണാകുള|കൊച്ചി(?:യി|യെ|ക്ക| )', thrissur: 'തൃശൂര|തൃശ്ശൂര', palakkad: 'പാലക്കാ', malappuram: 'മലപ്പുറ', kozhikode: 'കോഴിക്കോ', wayanad: 'വയനാ(?:ട|ട്ട)', kannur: 'കണ്ണൂര', kasaragod: 'കാസര്കോ|കാസര്ഗോ|കാസറഗോ',
};
const RULES = Object.entries(NAMES).map(([id, r]) => [id, new RegExp(`(?<![\\p{L}\\p{M}])(?:${r})`, 'u')]);
export const districtsIn = (title) => { const t = fold(`${title} `); return RULES.filter(([, r]) => r.test(t)).map(([id]) => id); };

const DAY = 864e5;
// Headlines that name a district stay a week, since a district has far fewer of them than the whole state.
export function keepLocal(items, before, now, each = 6) {
  const n = {}, seen = new Set(), out = [];
  for (const h of [...items, ...before].sort((a, b) => b.at.localeCompare(a.at))) {
    if (now - Date.parse(h.at) > 7 * DAY || seen.has(h.url)) continue;
    const ids = districtsIn(h.title).filter((id) => (n[id] || 0) < each);
    if (!ids.length) continue;
    seen.add(h.url); for (const id of ids) n[id] = (n[id] || 0) + 1;
    out.push({ title: h.title, url: h.url, site: h.site, at: h.at });
  }
  return out;
}
// Our own stories of the last two weeks first, then links to other sites.
export function ofDistrict(id, posts, heads, now, n = 3) {
  const news = posts.filter((p) => now - Date.parse(p.date) < 14 * DAY && (p.district ? p.district === id : districtsIn(p.title).includes(id))).slice(0, n), more = [];
  // A headline about an event we already tell, or that another site already shows, is left out.
  for (const h of heads) if (more.length < n && districtsIn(h.title).includes(id) && !news.some((p) => p.links?.some((l) => l.url === h.url)) && ![...news, ...more].some((x) => similarity(x.title, h.title) > 0.4)) more.push(h);
  return { news, more };
}
