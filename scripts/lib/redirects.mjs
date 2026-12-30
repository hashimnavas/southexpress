// Cloudflare reads at most 100 rules once it has met one with a star, and 2,000 plain ones before that.
// So the plain rules come first. Codes in addresses count as written: old WordPress links use small letters (%e0), Google capital ones (%E0).
const small = (s) => s.replace(/%[0-9A-F]{2}/g, (x) => x.toLowerCase());
const both = (from, rest) => [...new Set([encodeURI(from), small(encodeURI(from))])].map((x) => `${x} ${rest}`);

export function redirects({ categories, pages, posts }) {
  const plain = [
    ...pages.flatMap(([from, to]) => both(`/${from}/`, `/${to}/ 301`)),
    ...posts.flatMap((x) => both(`/${x}/`, '/ 301')),
    '/live/ / 302', '/feed/ /feed.xml 301', '/wp-sitemap.xml /sitemap.xml 301',
  ];
  const starred = [...Object.entries(categories).flatMap(([from, to]) => both(`/category/${from}/*`, `/${to}/ 301`)), '/page/* / 301'];
  if (plain.length > 2000 || starred.length > 100) throw new Error(`${plain.length} plain and ${starred.length} starred redirects; Cloudflare allows 2,000 and 100.`);
  return [...plain, ...starred].join('\n') + '\n';
}
