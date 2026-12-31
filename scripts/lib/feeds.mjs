import { decode, paragraphs, plain, safeUrl } from './text.mjs';

const UA = process.env.SITE_UA || 'NewsSiteBuilder/1.0';

export async function get(url, { timeout = 25000 } = {}) {
  const r = await fetch(url, { headers: { 'user-agent': UA, accept: '*/*' }, signal: AbortSignal.timeout(timeout) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.text();
}

const tag = (xml, name) => {
  const m = xml.match(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, 'i'));
  if (!m) return '';
  const c = m[1].match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/);
  return c ? c[1] : decode(m[1]);
};
const day = (s) => { const t = Date.parse(s); return Number.isNaN(t) ? null : new Date(t).toISOString(); };

export function parseRss(xml) {
  return (xml.match(/<item\b[\s\S]*?<\/item>/gi) || []).map((x) => ({
    title: plain(tag(x, 'title')),
    url: safeUrl(decode(tag(x, 'link')).trim()),
    date: day(tag(x, 'pubDate')),
    text: paragraphs(tag(x, 'content:encoded') || tag(x, 'description')).join('\n'),
  })).filter((i) => i.title && i.url);
}

export function parseWp(json, source) {
  return JSON.parse(json).map((p) => ({
    title: plain(p.title.rendered),
    url: safeUrl(p.link),
    date: day(p.date_gmt + 'Z'),
    text: paragraphs(p.content.rendered).join('\n'),
    categories: p.categories || [],
    media: p._embedded?.['wp:featuredmedia']?.[0],
    district: (p.categories || []).map((c) => source.categoryDistricts?.[c]).find(Boolean),
  })).filter((i) => i.title && i.url);
}

export function parsePage(html, { start, date } = {}) {
  const at = html.search(new RegExp(`class=["'][^"']*${start}`));
  if (at < 0) return { text: '', date: null };
  const block = html.slice(html.indexOf('>', at) + 1);
  const end = block.search(/<footer|class=["'][^"']*(related|share|footer)/i);
  const text = paragraphs(end > 0 ? block.slice(0, end).replace(/<[^>]*$/, '') : block).filter((p) => p.length > 40).join('\n');
  let when = null;
  if (date === 'pib') {
    const m = html.match(/(\d{1,2})\s+([A-Z]{3})\s+(\d{4})\s+(\d{1,2}):(\d{2})\s*([AP]M)/);
    if (m) when = day(`${m[1]} ${m[2]} ${m[3]} ${m[4]}:${m[5]} ${m[6]} GMT+0530`);
  }
  return { text, date: when };
}

export async function readSource(source) {
  const body = await get(source.url);
  return source.type === 'wp' ? parseWp(body, source) : parseRss(body);
}
