// /n/<id>: the address of one notice, for WhatsApp. The title and photo are read here; people go on to the notice itself.
import { KINDS } from '../static/notice-kinds.js';
import { istDay } from './day.mjs';
import { NOTICE, findNotice, isOpen } from './notices.mjs';
const esc = (s) => String(s).replace(/[&<>"']/g, (x) => `&#${x.charCodeAt(0)};`);
export async function noticeLink(db, url, now = Date.now()) {
  const id = url.pathname.split('/')[2] || ''; let n = null;
  try { n = await findNotice(db, id); } catch { /* the page itself says that the database rests */ }
  const seen = isOpen(n, istDay(now)), i = seen ? JSON.parse(n.info) : {}, k = n && KINDS[n.kind], to = `/${k?.page === 'small' ? 'classifieds' : 'family'}/${NOTICE.test(id) ? `?n=${id}` : ''}`;
  const title = !seen ? 'സൗത്ത് എക്സ്പ്രസ്സ് അറിയിപ്പ്' : k.page === 'small' ? `${i.title}, ${i.place}` : `${k.head}: ${[i.name, i.name2].filter(Boolean).join(', ')}`;
  const about = seen ? [i.price, i.words].filter(Boolean).join('. ') || 'സൗത്ത് എക്സ്പ്രസ്സിൽ കാണാം.' : 'സൗത്ത് എക്സ്പ്രസ്സിൽ കാണാം.';
  const pic = seen && n.w ? `${url.origin}/api/play/noticepic?id=${id}` : `${url.origin}/share.png`;
  const html = `<!doctype html><html lang="ml"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>${esc(title)}</title>
<meta property="og:type" content="website"><meta property="og:site_name" content="സൗത്ത് എക്സ്പ്രസ്സ്"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(about)}"><meta property="og:url" content="${esc(url.origin + url.pathname)}"><meta property="og:image" content="${esc(pic)}">${seen && n.w ? `<meta property="og:image:width" content="${n.w}"><meta property="og:image:height" content="${n.h}">` : ''}<meta name="twitter:card" content="summary_large_image">
<meta http-equiv="refresh" content="0;url=${to}"></head><body><p><a href="${to}">${esc(title)}</a></p></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=60', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'" } });
}
