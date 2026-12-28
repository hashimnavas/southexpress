// Gold, silver and currency. Live from xaus.com; daily figures and the fallback from the open (CC0) currency-api.
import { GULF, sane } from '../../static/rates.js';
const CODES = ['INR', ...GULF.slice(1).map((g) => g[0])];
const KEEP = 31;
const fix = (n, p = 6) => +(+n).toPrecision(p);
const pick = (fx) => Object.fromEntries(CODES.map((c) => [c, fix(fx[c] ?? fx[c.toLowerCase()])]));
export const fromXaus = (j) => ({ at: new Date(j.price_as_of || j.updated_at).toISOString(), gold: fix(j.spot_usd_oz), silver: fix(j.silver_usd_oz), fx: pick(j.fx_rates || {}), source: 'xaus.com' });
export const fromDaily = (j) => ({ at: `${j.date}T00:00:00.000Z`, gold: fix(1 / j.usd.xau), silver: fix(1 / j.usd.xag), fx: pick(j.usd), source: 'currency-api' });
const daily = (v) => `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${v}/v1/currencies/usd.min.json`;

export async function market(get, old, now = new Date()) {
  let m;
  try { const j = await get('https://xaus.com/api/v1/spot'); if (j.stale || j.fx_stale) throw new Error('stale'); m = fromXaus(j); if (!sane(m)) throw new Error('odd figures'); } catch (e) {
    console.warn(`xaus.com: ${e.message}`);
    m = fromDaily(await get(daily('latest')));
  }
  if (!sane(m)) throw new Error('odd figures');
  if (old && old.at > m.at) m = { ...old };
  const days = new Map((old?.days || []).map((d) => [d.d, d]));
  for (let i = KEEP - 1; i > 0; i--) {
    const d = new Date(now - i * 864e5).toISOString().slice(0, 10);
    if (days.has(d)) continue;
    try { const x = fromDaily(await get(daily(d))); if (sane(x)) days.set(d, { d, gold: x.gold, silver: x.silver, fx: x.fx }); } catch { /* a missing day only shortens the line */ }
  }
  days.set(m.at.slice(0, 10), { d: m.at.slice(0, 10), gold: m.gold, silver: m.silver, fx: m.fx });
  delete m.days;
  return { ...m, days: [...days.values()].sort((a, b) => a.d.localeCompare(b.d)).slice(-KEEP) };
}
