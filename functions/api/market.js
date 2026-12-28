// The latest gold, silver and currency figures, asked for by the page. Cached for five minutes.
const CODES = ['INR', 'AED', 'SAR', 'QAR', 'KWD', 'OMR', 'BHD'];
export async function onRequestGet() {
  try {
    const r = await fetch('https://xaus.com/api/v1/spot', { cf: { cacheTtl: 300, cacheEverything: true }, signal: AbortSignal.timeout(6000) });
    const j = await r.json();
    if (!r.ok || j.stale || j.fx_stale) throw new Error('not fresh');
    const m = { at: new Date(j.price_as_of).toISOString(), gold: j.spot_usd_oz, silver: j.silver_usd_oz, fx: Object.fromEntries(CODES.map((c) => [c, j.fx_rates[c]])) };
    return Response.json(m, { headers: { 'cache-control': 'public, max-age=300' } });
  } catch {
    return Response.json({ error: 'unavailable' }, { status: 503, headers: { 'cache-control': 'no-store' } });
  }
}
