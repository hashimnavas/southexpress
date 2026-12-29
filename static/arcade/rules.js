// The rules of both games, sixty steps a second. No drawing here, so the server can replay a game and check its score.
export function dice(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Cricket. Five overs or one wicket, one tap a ball. Two fast bowlers, two spinners and a medium pacer bowl an over each,
// and each of them has six different deliveries, so all thirty balls differ.
// steps: flight time. bounce: where it lands (0 the hand, 1 the bat; above 1 it does not land). line: where it is going, in
// pixels right of the middle stump. swing: bend in the air. turn: how far it moves after landing. loft: height at the bat.
const ball = (name, steps, bounce, line, swing, turn, loft, kph, loop = 0) => ({ name, steps, bounce, line, swing, turn, loft, kph, loop });
export const BOWLERS = [
  { id: 'fast', title: 'ഫാസ്റ്റ് ബൗളർ', arm: 1, run: 58, balls: [ball('ഔട്ട് സ്വിങ്', 46, 0.66, 10, -18, 62, 92, 138), ball('ഇൻ സ്വിങ്', 45, 0.66, 60, 20, -50, 88, 139), ball('യോർക്കർ', 42, 0.93, 6, 0, 0, 22, 145), ball('ബൗൺസർ', 43, 0.46, 8, 0, 4, 190, 142), ball('സ്ലോ ബോൾ', 63, 0.62, 0, 0, 6, 82, 106), ball('സ്ട്രെയ്റ്റ് ബോൾ', 43, 0.7, -4, 0, 2, 90, 143)] },
  { id: 'left', title: 'ഇടംകൈ ഫാസ്റ്റ് ബൗളർ', arm: -1, run: 58, balls: [ball('ഇടംകൈ ഇൻ സ്വിങ്', 45, 0.68, -30, -20, 34, 90, 137), ball('ക്രോസ് സീം', 46, 0.6, 8, 0, 0, 114, 136), ball('ഫുൾ ടോസ്', 45, 1.25, 2, 0, 0, 0, 139), ball('റിവേഴ്സ് സ്വിങ്', 44, 0.85, 46, 34, -42, 48, 144), ball('ഷോർട്ട് ബോൾ', 44, 0.42, 46, 0, 12, 170, 141), ball('എവേ സ്വിങ്', 45, 0.68, 18, -10, 58, 86, 138)] },
  { id: 'medium', title: 'മീഡിയം പേസർ', arm: 1, run: 52, balls: [ball('ഓഫ് കട്ടർ', 54, 0.64, 50, 0, -44, 88, 122), ball('ലെഗ് കട്ടർ', 54, 0.64, 2, 0, 66, 88, 121), ball('നക്കിൾ ബോൾ', 67, 0.7, 4, 12, 0, 74, 104), ball('സീം അപ്പ്', 50, 0.66, -2, 0, 8, 94, 128), ball('വൈഡ് യോർക്കർ', 51, 0.92, 76, 0, 0, 24, 126), ball('ബാക്ക് ഓഫ് ദ ഹാൻഡ്', 71, 0.6, 12, 0, -14, 108, 101)] },
  { id: 'leg', title: 'ലെഗ് സ്പിന്നർ', arm: 1, run: 46, balls: [ball('ലെഗ് ബ്രേക്ക്', 70, 0.62, -24, -8, 92, 86, 84, 20), ball('ഗൂഗ്ലി', 70, 0.62, 60, 8, -58, 90, 84, 20), ball('ടോപ് സ്പിൻ', 66, 0.58, 2, 0, 4, 112, 88, 14), ball('ഫ്ലിപ്പർ', 56, 0.74, 4, 0, 0, 40, 98), ball('സ്ലൈഡർ', 62, 0.68, -8, 0, 24, 66, 92, 6), ball('ലൂപ്പ് ലെഗ് സ്പിൻ', 79, 0.6, -40, -10, 62, 92, 76, 70)] },
  { id: 'off', title: 'ഓഫ് സ്പിന്നർ', arm: 1, run: 46, balls: [ball('ഓഫ് ബ്രേക്ക്', 68, 0.62, 60, 8, -58, 86, 86, 18), ball('ദൂസ്ര', 68, 0.62, 4, 0, 66, 88, 86, 18), ball('കാരം ബോൾ', 64, 0.66, 24, 0, -16, 78, 90, 8), ball('ആം ബോൾ', 60, 0.7, -4, 4, 12, 70, 95), ball('ഫ്ലോട്ടർ', 81, 0.6, 0, 10, 0, 96, 74, 78), ball('അണ്ടർ കട്ടർ', 58, 0.72, 12, 0, -10, 34, 97)] },
];
export const OVERS = 5, BALLS = 30, REST = 46, LATE = 18, SIX = 2, FOUR = 5, TWO = 8, ONE = 11, EDGE = 16;
const mix = (list, r) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export function ballOf(seed, i) {
  const over = Math.floor(i / 6), by = mix(BOWLERS, dice(seed * 13 + 5))[over], b = mix(by.balls, dice(seed * 31 + over * 977))[i % 6], r = dice(seed * 7 + i * 7919);
  const steps = b.steps + Math.floor(r() * 5) - 2, end = b.line + b.turn;
  // safe: it misses the stumps by itself, so it can be left alone.
  return { ...b, by, steps, line: b.line + Math.round(r() * 8 - 4), kph: b.kph + b.steps - steps, safe: Math.abs(end) > 40 || b.loft > 130, luck: r(), side: r() < 0.5 ? -1 : 1 };
}
// `off` is how many steps early (-) or late (+) the bat came down; null means no shot.
export function shot(b, off) {
  const e = off === null ? 99 : Math.abs(off);
  if (e <= SIX) return { runs: 6, how: 'six' };
  if (e <= FOUR) return { runs: 4, how: 'four' };
  if (e <= TWO) return { runs: 2, how: 'run' };
  if (e <= ONE) return { runs: 1, how: 'run' };
  if (e <= EDGE) return b.luck < 0.5 ? { runs: 0, how: 'caught', out: true } : { runs: 0, how: 'edge' };
  if (b.safe) return { runs: 0, how: off === null ? 'left' : 'miss' };
  return { runs: 0, how: 'bowled', out: true };
}

// Auto rickshaw. Three lanes; a row of trouble arrives every `gap` steps. One lane is always open and within reach.
// The first minute is easy going. After it the gears keep going up and the rows come closer, until nobody can steer in time.
export const TURN = 8, MINUTE = 3600;
export const gapAt = (t) => Math.max(10, Math.round(t < MINUTE ? 68 - t / 150 : 44 - (t - MINUTE) / 170));
export const gearOf = (t) => (t < MINUTE ? 1 + Math.floor(t / 1200) : Math.min(9, 4 + Math.floor((t - MINUTE) / 900)));
export function road(seed) {
  const r = dice(seed * 17 + 3), rows = []; let at = 110, open = 1;
  return (i) => {
    while (rows.length <= i) {
      const n = rows.length;
      open = Math.max(0, Math.min(2, open + Math.floor(r() * 3) - 1));
      const two = r() < Math.min(0.75, 0.15 + n * 0.02), others = [0, 1, 2].filter((l) => l !== open), only = others[Math.floor(r() * 2)];
      const lanes = [null, null, null], after = rows[n - 1]?.lanes[2] === 'bus';
      for (const l of two ? others : [only]) { const k = r(); lanes[l] = l === 2 && k < 0.5 && n > 3 ? 'bus' : k < 0.42 ? 'hole' : k < 0.72 ? 'cow' : 'works'; }
      if (after && lanes[2] && lanes[2] !== 'bus') lanes[2] = 'hole';
      const coin = r() < 0.55 ? (r() < 0.6 ? open : [0, 1, 2].filter((l) => !lanes[l])[0]) : -1;
      rows.push({ at, lanes, coin }); at += gapAt(at);
    }
    return rows[i];
  };
}
// For drawing only: metres a second, and metres gone after t steps.
const V0 = 15, UP = 0.0052, UP2 = 0.0075, V1 = V0 + UP * MINUTE;
export const speed = (t) => (t < MINUTE ? V0 + UP * t : V1 + UP2 * (t - MINUTE));
export const gone = (t) => (t < MINUTE ? t * (V0 + UP * t / 2) : MINUTE * (V0 + V1) / 2 + (t - MINUTE) * (V1 + UP2 * (t - MINUTE) / 2)) / 60;
export function autoNew(seed) { return { t: 0, x: 1, to: 1, row: 0, score: 0, coins: 0, past: [], road: road(seed), over: false, told: null }; }
export function autoStep(s, dir = 0) {
  if (s.over) return s;
  s.told = null;
  if (dir) s.to = Math.max(0, Math.min(2, s.to + dir));
  s.x = Math.abs(s.to - s.x) <= 1 / TURN ? s.to : s.x + Math.sign(s.to - s.x) / TURN;
  s.past.push(s.x); if (s.past.length > 16) s.past.shift();
  s.t++;
  const w = s.road(s.row);
  if (s.t < w.at) return s;
  const hit = w.lanes.findIndex((k, l) => k && Math.abs(s.x - l) < 0.55);
  if (hit >= 0) { s.over = true; s.told = { what: 'crash', kind: w.lanes[hit] }; return s; }
  s.row++; s.score += 10;
  const close = w.lanes.some((k, l) => k && Math.abs(s.past[0] - l) < 0.5);
  if (w.coin >= 0 && Math.abs(s.x - w.coin) < 0.6) { s.score += 20; s.coins++; s.told = { what: 'coin' }; } else if (close) { s.score += 5; s.told = { what: 'close' }; }
  return s;
}

// Replays. Each gives the score and the least number of steps the game takes, or null for moves that cannot be.
export function cricketReplay(seed, offs) {
  if (!Array.isArray(offs) || !offs.length || offs.length > BALLS) return null;
  let score = 0, steps = 0, out = false;
  for (let i = 0; i < offs.length; i++) {
    const b = ballOf(seed, i), off = offs[i];
    if (out || (off !== null && (!Number.isInteger(off) || off < -b.steps || off > LATE))) return null;
    const r = shot(b, off); score += r.runs; steps += b.by.run + b.steps + REST; out = !!r.out;
  }
  return out || offs.length === BALLS ? { score, steps } : null;
}
// A turn is the step it was made on, times two, plus one for right.
export function autoReplay(seed, turns) {
  if (!Array.isArray(turns) || turns.length > 4000 || !turns.every((m, i) => Number.isInteger(m) && m >= 0 && (!i || m >> 1 > turns[i - 1] >> 1))) return null;
  const s = autoNew(seed); let k = 0;
  while (!s.over && s.t < 72000) autoStep(s, k < turns.length && turns[k] >> 1 === s.t ? (turns[k++] % 2 ? 1 : -1) : 0);
  return s.over && k === turns.length ? { score: s.score, steps: s.t } : null;
}
