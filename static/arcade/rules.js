// The rules of both games, sixty steps a second. No drawing here, so the server can replay a game and check its score.
export function dice(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Cricket. One tap a ball. `off` is how many steps early (-) or late (+) the bat came down; null means no shot.
export function ballOf(seed, i) {
  const r = dice(seed * 31 + i * 977), kind = i > 4 && r() < 0.2 ? 'slow' : i > 2 && r() < 0.25 ? 'spin' : 'fast';
  const base = 62 - Math.min(26, i * 0.9) + (r() * 8 - 4);
  return { kind, steps: Math.round(kind === 'slow' ? base + 18 : kind === 'spin' ? base + 9 : base), wide: i > 3 && r() < 0.22, luck: r(), side: r() < 0.5 ? -1 : 1 };
}
export function shot(b, off) {
  if (off === null) return b.wide ? { runs: 0, how: 'left' } : { runs: 0, how: 'bowled', out: true };
  const e = Math.abs(off);
  if (e <= 3) return { runs: 6, how: 'six' };
  if (e <= 6) return { runs: 4, how: 'four' };
  if (e <= 9) return { runs: 2, how: 'run' };
  if (e <= 12) return { runs: 1, how: 'run' };
  if (e <= 17) return b.luck < 0.45 ? { runs: 0, how: 'caught', out: true } : { runs: 0, how: 'edge' };
  return b.wide ? { runs: 0, how: 'miss' } : { runs: 0, how: 'bowled', out: true };
}

// Auto rickshaw. Three lanes; a row of trouble arrives every `gap` steps. One lane is always open and within reach.
export const TURN = 8;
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
      rows.push({ at, lanes, coin }); at += Math.max(31, Math.round(68 - n * 0.5));
    }
    return rows[i];
  };
}
export const speed = (t) => Math.min(40, 15 + t * 0.0055); // metres a second, for drawing only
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
export const RUN = 54, REST = 46, LATE = 18;
export function cricketReplay(seed, offs) {
  if (!Array.isArray(offs) || !offs.length || offs.length > 500) return null;
  let score = 0, steps = 0;
  for (let i = 0; i < offs.length; i++) {
    const b = ballOf(seed, i), off = offs[i];
    if (off !== null && (!Number.isInteger(off) || off < -b.steps || off > LATE)) return null;
    const r = shot(b, off); score += r.runs; steps += RUN + b.steps + REST;
    if (!!r.out !== (i === offs.length - 1)) return null;
  }
  return { score, steps };
}
// A turn is the step it was made on, times two, plus one for right.
export function autoReplay(seed, turns) {
  if (!Array.isArray(turns) || turns.length > 4000 || !turns.every((m, i) => Number.isInteger(m) && m >= 0 && (!i || m >> 1 > turns[i - 1] >> 1))) return null;
  const s = autoNew(seed); let k = 0;
  while (!s.over && s.t < 72000) autoStep(s, k < turns.length && turns[k] >> 1 === s.t ? (turns[k++] % 2 ? 1 : -1) : 0);
  return s.over && k === turns.length ? { score: s.score, steps: s.t } : null;
}
