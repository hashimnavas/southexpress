// The daily guesses: who wins India's next match, the place in the photo (places.mjs), and what a pavan of gold costs on the next market day.
// The figures come from content/cricket.json and content/market.json, renewed with every update of the site.
import { addDays, istDay } from './day.mjs';
import { placeAnswer, placeAsk, placePoints } from './places.mjs';
import { metalPrice } from '../static/rates.js';
export const WIN = 25;
// Rupees away from the real price, and the points for it.
export const NEAR = [[100, 50], [300, 30], [700, 15]];
const midnight = (day) => Date.parse(`${day}T00:00:00+05:30`);
export const matchId = (m) => `cricket:${decodeURIComponent((m.source || '').split('/').at(-1)).slice(0, 90)}:${m.type}:${m.no || m.day}`;
const opponent = (m) => m.teams.find((t) => t.code !== 'IND')?.code;
const about = (m) => ({ opp: opponent(m), type: m.type, no: m.no, women: m.women, day: m.day });
// The market rests on Sunday, so on Saturday and Sunday the guess is for Monday.
export const goldDay = (today) => { const next = addDays(today, 1); return new Date(next).getUTCDay() ? next : addDays(next, 1); };

// Everything that can be guessed now, or waits for its result.
export function questions({ cricket, market, places }, now) {
  const out = [];
  for (const m of cricket?.next || []) {
    const opp = opponent(m); if (!opp) continue;
    // Without a known hour, guessing ends when the day of the match begins.
    const close = m.at ? Date.parse(m.at) : midnight(m.day);
    out.push({ q: matchId(m), kind: 'cricket', ...about(m), venue: m.venue, at: m.at, close, open: now < close, picks: ['IND', opp, ...(m.type === 'Test' ? ['draw'] : [])] });
  }
  if (market) {
    const day = goldDay(istDay(now)), price = Math.round(metalPrice(market, 'INR') / 10) * 10;
    out.push({ q: `gold:${day}`, kind: 'gold', day, price, low: Math.floor(price * 0.097) * 10, high: Math.ceil(price * 0.103) * 10, close: midnight(day), open: now < midnight(day) });
  }
  if (places?.length) out.push(placeAsk(places, now));
  return out;
}
export const fits = (x, pick) => (x.kind !== 'gold' ? x.picks.includes(pick) : Number.isInteger(pick) && pick % 10 === 0 && pick >= x.low && pick <= x.high);

// The answer to one question, or null while it is not known.
export function answerOf(q, { cricket, market, places }, now) {
  if (q.startsWith('place:')) return places?.length ? placeAnswer(q.slice(6), places, now) : null;
  if (q.startsWith('cricket:')) {
    const m = (cricket?.results || []).find((x) => matchId(x) === q);
    return m?.winner ? { answer: m.winner === 'IND' || m.winner === 'draw' || m.winner === 'void' ? m.winner : opponent(m), about: about(m) } : null;
  }
  const day = q.slice(5), mark = (market?.noon || []).find((x) => x.day === day);
  if (mark) return { answer: Math.round(mark.pavan), about: { day } };
  return now > midnight(addDays(day, 2)) ? { answer: 'void', about: { day } } : null;
}
// Points as SQL, so that everybody's guesses are settled in one go.
export const pointsSql = (q) => (q.startsWith('place:') ? placePoints(q.slice(6)) : q.startsWith('cricket:') ? `CASE WHEN pick = ?2 THEN ${WIN} ELSE 0 END` : `CASE WHEN typeof(?2) = 'text' THEN 0 ${NEAR.map(([d, p]) => `WHEN ABS(pick - ?2) <= ${d} THEN ${p}`).join(' ')} ELSE 0 END`);
