// /c/<id>: the address of a challenge. WhatsApp reads the title and picture here; people go on to the games page.
import { findChallenge } from './server.mjs';
const esc = (s) => String(s).replace(/[&<>"']/g, (x) => `&#${x.charCodeAt(0)};`);
const LINE = { cricket: (n) => `ക്രിക്കറ്റിൽ ${n} റൺസ്. തോൽപ്പിക്കാമോ?`, auto: (n) => `ഓട്ടോ ഓട്ടത്തിൽ ${n} പോയിന്റ്. തോൽപ്പിക്കാമോ?` };
export async function card(db, url) {
  let c = null; const id = url.pathname.split('/')[2] || '';
  // When the database rests, the games page says so itself.
  try { c = await findChallenge(db, id); } catch { /* a plain card */ }
  const to = /^[0-9a-f]{12}$/.test(id) ? `/play/?c=${id}` : '/play/';
  const title = c ? `${c.nick ? `${c.nick}: ` : ''}${LINE[c.game](c.score)}` : 'കളിക്കളം: കൂട്ടുകാരെ ചലഞ്ച് ചെയ്യൂ', about = c?.game === 'auto' ? 'അതേ റോഡ് നിങ്ങൾക്കും. സൗജന്യം, ആപ്പ് വേണ്ട.' : 'അതേ പന്തുകൾ നിങ്ങൾക്കും. സൗജന്യം, ആപ്പ് വേണ്ട.';
  const html = `<!doctype html><html lang="ml"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>${esc(title)}</title>
<meta property="og:type" content="website"><meta property="og:site_name" content="സൗത്ത് എക്സ്പ്രസ്സ്"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(about)}"><meta property="og:url" content="${esc(url.origin + url.pathname)}"><meta property="og:image" content="${esc(url.origin)}/arcade/dare-${c?.game || 'cricket'}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta http-equiv="refresh" content="0;url=${to}"></head><body><p><a href="${to}">${esc(title)}</a></p></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'" } });
}
