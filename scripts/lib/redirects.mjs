// Cloudflare reads at most 100 rules once it has met one with a star, and 2,000 plain ones before that. So the plain rules come first.
// Old links written with small letters (%e0 instead of %E0) never match here; a Redirect Rule in Cloudflare catches them (README, Addresses).
export function redirects({ categories, pages, posts }) {
  const plain = [
    ...pages.map(([from, to]) => `/${encodeURI(from)}/ /${to}/ 301`),
    ...posts.map((x) => `/${encodeURI(x)}/ / 301`),
    ...['/GRADE1', '/Grade1'].flatMap((p) => [`${p} /grade1/ 302`, `${p}/ /grade1/ 302`]),
    '/live/ / 302', '/feed/ /feed.xml 301', '/wp-sitemap.xml /sitemap.xml 301',
  ];
  const starred = [...Object.entries(categories).map(([from, to]) => `/category/${encodeURI(from)}/* /${to}/ 301`), '/page/* / 301'];
  if (plain.length > 2000 || starred.length > 100) throw new Error(`${plain.length} plain and ${starred.length} starred redirects; Cloudflare allows 2,000 and 100.`);
  return [...plain, ...starred].join('\n') + '\n';
}
