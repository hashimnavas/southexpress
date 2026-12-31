// India's last and next cricket matches, read from Wikipedia's tour articles.
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const HOST_ZONE = { India: 330, 'Sri Lanka': 330, Bangladesh: 360, Pakistan: 300, Zimbabwe: 120, 'South Africa': 120, 'the United Arab Emirates': 240, 'the UAE': 240 };
const HOURS = { T20I: 4.5, ODI: 9.5 };

const template = (text, at) => {
  let depth = 0;
  for (let i = at; i < text.length - 1; i++) {
    const two = text.slice(i, i + 2);
    if (two === '{{') { depth++; i++; } else if (two === '}}') { depth--; i++; if (!depth) return text.slice(at + 2, i - 1); }
  }
  return '';
};
export const plain = (s = '') => {
  s = s.replace(/<!--[\s\S]*?-->|<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1');
  for (let p; p !== s;) { p = s; s = s.replace(/\{\{[^{}]*\}\}/g, ''); }
  return s.replace(/<br\s*\/?>[\s\S]*/i, '').replace(/<[^>]+>|'{2,}/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
};
export function dates(text) {
  const s = plain(text).toLowerCase(), year = +(s.match(/\b20\d\d\b/g)?.at(-1) || 0);
  const days = [...s.replace(/\b20\d\d\b/g, '').matchAll(/\b(\d{1,2})\b/g)].map((m) => +m[1]);
  const months = [...s.matchAll(new RegExp(MONTHS.join('|'), 'g'))].map((m) => MONTHS.indexOf(m[0]));
  if (!year || !days.length || !months.length) return null;
  const last = months.at(-1), first = months[0];
  return { start: Date.UTC(first > last ? year - 1 : year, first, days[0]), end: Date.UTC(year, last, days.at(-1)) };
}
const score = (s) => { const m = plain(s).match(/^(\d+(?:\/\d+)?d?)(?:\s*\(([\d.]+)(?:\/\d+)?\s*ov)?/); return m ? { r: m[1], o: m[2] || '' } : null; };

export function matches(text, { title = '', url = '' } = {}) {
  const out = [];
  for (const m of text.matchAll(/\{\{\s*(single-innings|two-innings|limited overs|test)[ _](?:cricket )?match(?:es)?\b/gi)) {
    const f = {};
    for (const line of template(text, m.index).split(/\n\s*\|/).slice(1)) { const i = line.indexOf('='); if (i > 0) f[line.slice(0, i).trim()] = line.slice(i + 1).trim(); }
    const teams = [f.team1, f.team2].map((t) => (t || '').match(/\{\{\s*(cr\w*(?:-rt)?)\s*\|\s*([A-Z]+)/i));
    const when = dates(f.date || '');
    if (!teams[0] || !teams[1] || !when || !teams.some((t) => t[2] === 'IND')) continue;
    const heading = [...text.slice(0, m.index).matchAll(/^={2,5}\s*(.*?)\s*={2,5}\s*$/gm)].at(-1)?.[1] || '';
    const type = /T20/i.test(heading) ? 'T20I' : /ODI/i.test(heading) ? 'ODI' : /two|test/i.test(m[1]) ? 'Test' : '';
    if (!type) continue; // warm-up games and the like
    const inns = [1, 2].map((t) => (type === 'Test' ? [f[`score-team${t}-inns1`], f[`score-team${t}-inns2`]] : [f[`score${t}`]]).map(score).filter(Boolean));
    const host = title.match(/ in (.+?) in \d{4}/)?.[1], clock = plain(f.time || '').match(/^(\d{1,2}):(\d\d)/);
    const at = clock && host in HOST_ZONE ? when.start + (+clock[1] * 60 + +clock[2] - HOST_ZONE[host]) * 6e4 : null;
    out.push({
      type, no: +heading.match(/^(\d)/)?.[1] || null, women: teams.some((t) => /^crw/i.test(t[1])),
      teams: teams.map((t, i) => ({ code: t[2], inns: inns[i], bat: plain(f[type === 'Test' ? `runs-team${i + 1}-inns1` : `runs${i + 1}`]) })),
      result: plain(f.result), day: new Date(when.start).toISOString().slice(0, 10), endDay: new Date(when.end).toISOString().slice(0, 10),
      at: at && new Date(at).toISOString(), ends: at && type !== 'Test' ? new Date(at + HOURS[type] * 36e5).toISOString() : null,
      venue: plain((f.venue || '').split(',').at(-1)), best: plain(f.motm).replace(/\s*\([^)]*\)$/, ''),
      bestTeam: playerTeam(plain(f.motm), teams.map((t) => t[2])),
      bestPage: (f.motm || '').match(/\[\[([^\]|]+)/)?.[1].trim() || '',
      card: (f.report || '').match(/https:\/\/[^\s\]]+/)?.[0] || '', source: url,
    });
  }
  return out;
}

// "Name (SA)": the side in brackets, when it is one of the two that played.
export function playerTeam(who, codes) {
  const c = who.match(/\(([A-Za-z]{2,4})\)$/)?.[1].toUpperCase().replace(/^RSA$/, 'SA').replace(/^WI$/, 'WIN');
  return codes.find((x) => c && x.replace(/^RSA$/, 'SA').replace(/^WI$/, 'WIN') === c) || '';
}

// The article names of India's tours, from the list of the season's international cricket.
export function tours(text) {
  const out = [];
  for (const part of text.split(/^(?=={2,4}[^=])/m)) if (/^=+[^=\n]*\bIndia\b/.test(part) || /\{\{\s*cr\w*(?:-rt)?\s*\|\s*IND\b/.test(part)) for (const m of part.matchAll(/\{\{\s*(?:main|main article)\s*\|\s*([^}|]+)/gi)) out.push(m[1].trim());
  return [...new Set(out)];
}
export const seasons = (now) => { const y = now.getUTCFullYear(), s = (a) => `International cricket in ${a}–${String(a + 1).slice(2)}`; return [s(y - 1), `International cricket in ${y}`, s(y)]; };

// Who won: 'IND', 'other', 'draw', 'void' (no winner), or null when the text is not clear.
export function winner(m) {
  const s = m.result, won = s.match(/^(.+?) won by/i)?.[1] || s.match(/([A-Z][\w ]*?) won the (?:super over|one-over eliminator|bowl-out)/i)?.[1];
  if (won) return /\bIndia\b/.test(won) ? 'IND' : 'other';
  if (/drawn/i.test(s)) return 'draw';
  return /tied|no result|abandon|cancel/i.test(s) ? 'void' : null;
}

export function choose(list, now) {
  const today = now.toISOString().slice(0, 10), order = (m) => m.at || `${m.endDay}T12:00:00Z`;
  const done = list.filter((m) => m.result && m.endDay <= today && m.teams.every((t) => t.inns.length)).sort((a, b) => order(b).localeCompare(order(a)));
  const results = list.filter((m) => m.result && m.endDay <= today).sort((a, b) => order(b).localeCompare(order(a))).slice(0, 8)
    .map((m) => ({ type: m.type, no: m.no, women: m.women, day: m.day, source: m.source, teams: m.teams.map((t) => ({ code: t.code })), winner: winner(m) }));
  const next = list.filter((m) => !m.result && (m.ends ? m.ends > now.toISOString() : m.endDay >= today)).sort((a, b) => (a.at || a.day).localeCompare(b.at || b.day));
  return { last: done[0] || null, next: next.slice(0, 3), results };
}

export async function cricket(get, now = new Date()) {
  const read = async (titles) => {
    const q = new URLSearchParams({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: '1', format: 'json', formatversion: '2', titles: titles.join('|') });
    const j = await get(`https://en.wikipedia.org/w/api.php?${q}`);
    return (j.query?.pages || []).filter((p) => p.revisions).map((p) => ({ title: p.title, text: p.revisions[0].slots.main.content }));
  };
  const names = [...new Set((await read(seasons(now))).flatMap((p) => tours(p.text)))];
  const list = [];
  for (let i = 0; i < names.length; i += 10) for (const p of await read(names.slice(i, i + 10))) list.push(...matches(p.text, { title: p.title, url: `https://en.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}` }));
  const picked = choose(list, now);
  if (!picked.last && !picked.next.length) throw new Error('no matches found');
  return { at: now.toISOString(), ...picked };
}
