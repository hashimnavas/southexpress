import test from 'node:test';
import assert from 'node:assert/strict';
import { continues, earlierBox, join, matcher, SAME, shared } from '../scripts/lib/events.mjs';
import { askNow, balance, briefPrompt } from '../scripts/lib/headlines.mjs';
import { mendNames } from '../scripts/lib/spelling.mjs';

const now = Date.parse('2026-12-31T09:00:00Z'), hours = (n) => new Date(now - n * 36e5).toISOString();
const story = (id, title, summary, h, more = {}) => ({ id, slug: `s-${id}`, brief: true, title, summary, body: [summary], section: 'india', importance: 3, date: hours(h), links: [{ name: 'a.com', url: `https://a.com/${id}`, title: `Report ${id}` }], ...more });
const filler = ['സ്വർണവില കുറഞ്ഞു', 'പാലക്കാട്ട് ആന ഇറങ്ങി', 'ദുബായിൽ പുതിയ മെട്രോ പാത', 'ചെന്നൈയിൽ കനത്ത മഴ', 'ക്രിക്കറ്റ് പരമ്പര ഇന്ത്യക്ക്', 'പുതിയ സിനിമ തിയേറ്ററിൽ'].map((t, i) => story(`f${i}`, t, `${t} എന്ന് റിപ്പോർട്ട്`, 5));
const film = story('film', 'ശരദ് പവാറിന്റെ ജീവിതം വെള്ളിത്തിരയിലേക്ക്; ഒഫീഷ്യൽ പോസ്റ്റർ ഇറങ്ങി', 'മുതിർന്ന നേതാവ് ശരദ് പവാറിന്റെ ജീവിതം സിനിമയാകുന്നു. പോസ്റ്റർ പുറത്തിറങ്ങി.', 14);
const posts = [...filler, film], alike = matcher(posts);
const brief = { title: 'ശരദ് പവാറിന്റെ ജീവിതം സിനിമയാകുന്നു', summary: 'ശരദ് പവാറിന്റെ ജീവിതം ആസ്പദമാക്കിയ സിനിമയുടെ സംവിധായകനെ പ്രഖ്യാപിച്ചു.', more: [], links: [{ name: 'b.com', url: 'https://b.com/1', title: 'x' }], importance: 4 };

test('an update joins the story it continues', () => {
  assert.ok(alike(brief, film) >= SAME);
  assert.equal(continues(brief, undefined, posts, alike, now), film);
  assert.equal(continues({ ...brief, title: 'വയനാട്ടിൽ പുതിയ പാലം', summary: 'വയനാട്ടിൽ പുതിയ പാലം തുറന്നു.' }, undefined, posts, alike, now), null);
});
test('the AI cannot join a brief to a story about something else, nor to an old, corrected or own one', () => {
  assert.equal(continues(brief, filler[0], posts, alike, now), film);
  for (const bad of [{ date: hours(40) }, { corrected: { at: hours(1), note: 'x' } }, { brief: false }]) assert.equal(continues(brief, undefined, [{ ...film, ...bad }], alike, now), null);
});
test('a joined story keeps its address and its older part, with the time', () => {
  const s = join(film, brief, hours(0));
  assert.equal(s.slug, film.slug); assert.equal(s.first, film.date); assert.equal(s.date, hours(0)); assert.equal(s.title, brief.title); assert.equal(s.importance, 4);
  assert.deepEqual(s.earlier, [{ at: film.date, text: film.body }]); assert.equal(s.links.length, 2);
  assert.equal(join(s, brief, hours(-1)).first, film.date);
  assert.match(earlierBox(s, (t) => t), /പോസ്റ്റർ/); assert.equal(earlierBox(film, (t) => t), '');
});
test('India and the world never get more new stories than Kerala, but one each at least', () => {
  const b = (section, importance) => ({ section, importance }), count = (l) => balance(l).filter((x) => ['india', 'world'].includes(x.section)).length;
  const far = [b('world', 3), b('world', 4), b('world', 3), b('india', 3), b('india', 3), b('india', 2)];
  assert.deepEqual(balance(far).map((x) => x.section), ['world', 'india']); assert.equal(balance(far)[0].importance, 4);
  assert.equal(count([...far, b('kerala', 2), b('districts', 2), b('kerala', 2)]), 3);
  assert.equal(count([...far, ...Array(9).fill(b('kerala', 2))]), 4);
  assert.equal(balance([...far, b('world', 5)]).filter((x) => x.importance === 5).length, 1);
  const old = b('world', 1); assert.ok(balance([...far, old], (x) => x === old).includes(old));
});
test('the AI is asked less often when updates come close together and at night', () => {
  assert.equal(askNow(now, undefined), true); assert.equal(askNow(now, hours(1)), false); assert.equal(askNow(now, hours(1.6)), true);
  const night = Date.parse('2026-12-31T21:00:00Z'); assert.equal(askNow(night, '2026-12-31T19:00:00Z'), false); assert.equal(askNow(night, '2026-12-31T17:00:00Z'), true);
});
test('only headlines that another site has too go on', () => {
  const h = (site, title) => ({ site, title });
  const out = shared([h('a.com', 'Earthquake shakes northern Japan, tsunami warning issued'), h('b.com', 'Tsunami warning after earthquake in northern Japan'), h('a.com', 'Ten best restaurants of Lisbon'), h('c.com', 'Minister opens library')], 10);
  assert.deepEqual(out.map((x) => x.site), ['a.com', 'b.com']);
});
test('published stories have numbers the AI can name', () => assert.match(briefPrompt([{ site: 'a.com', title: 'T' }], ['ഒന്ന്', 'രണ്ട്'], 5), /P1\. ഒന്ന്\nP2\. രണ്ട്/));
test('mends well-known names and leaves other words alone', () => {
  for (const [bad, good] of [['ശബരീമള മകരവിളക്ക്', 'ശബരിമല മകരവിളക്ക്'], ['ശബരിമളയിൽ', 'ശബരിമലയിൽ'], ['യൂഎൻ', 'യുഎൻ'], ['ഹോർമൂസ്', 'ഹോർമുസ്'], ['തൃശൂരിൽ', 'തൃശ്ശൂരിൽ'], ['കുബയിലെ', 'ക്യൂബയിലെ'], ['കോഴിക്കൊട്', 'കോഴിക്കോട്']]) assert.equal(mendNames(bad), good);
  for (const fine of ['കുബേരൻ', 'കൊല്ലാം', 'വായന', 'യുഎസിലെ', 'ആലപ്പുഴയിൽ', 'മലപ്പുറത്ത്', 'കോഴിക്കോട്ട്', 'കാസർകോട്', 'ദേവസ്വം ബോർഡ്']) assert.equal(mendNames(fine), fine);
});
