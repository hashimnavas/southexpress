import { test } from 'node:test';
import assert from 'node:assert/strict';
import { edition, papersOf } from '../scripts/lib/papers.mjs';
const TITLES = ['മഴ കനത്തു', 'സ്വർണവില കുറഞ്ഞു', 'വിമാനം വൈകി', 'പാലം തുറന്നു', 'പരീക്ഷ മാറ്റി', 'ടീം ജയിച്ചു', 'സിനിമ റിലീസ്'];
const story = (i, date, more) => ({ id: `${date}-${i}`, title: TITLES[i], date, importance: 3, section: 'sports', ...more });
const now = new Date('2026-12-30T10:00:00Z');

test('past days only, in Indian time, and only full enough ones', () => {
  const full = (d) => TITLES.slice(0, 5).map((_, i) => story(i, d));
  // 19:00 UTC on the 28th is already the 29th in India.
  const p = papersOf([...full('2026-12-30T05:00:00Z'), ...full('2026-12-28T19:00:00Z'), story(0, '2026-12-27T05:00:00Z')], now);
  assert.deepEqual(p.map((x) => [x.day, x.posts.length]), [['2026-12-29', 5]]);
});
test('an old paper keeps the front page order and prints each story once', () => {
  const d = '2026-12-29T05:00:00Z';
  const posts = [story(0, d, { section: 'gulf' }), story(1, d, { section: 'india' }), story(2, d, { section: 'districts', district: 'kannur' }), story(3, d, { section: 'kerala' }), story(4, d, { section: 'world' }), story(5, d), story(6, d, { section: 'cinema' })];
  const e = edition(posts, [{ id: 'sports' }, { id: 'cinema' }]);
  assert.deepEqual(e.lead.slice(0, 5).map((p) => p.section), ['world', 'kerala', 'districts', 'india', 'gulf']);
  const all = [...e.lead, ...e.blocks.flatMap((b) => b.list), ...e.rest];
  assert.equal(new Set(all.map((p) => p.id)).size, posts.length); assert.equal(all.length, posts.length);
});
