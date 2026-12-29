import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkGood, checkText, frontKinds, KINDS, makeDaily, tipOf } from '../scripts/lib/daily.mjs';

const tips = JSON.parse(readFileSync(new URL('../content/tips.json', import.meta.url)));
const LISTS = ['health', 'money', 'scam', 'pravasi'];

test('every tip is complete, in Malayalam and has a source', () => {
  for (const k of LISTS) for (const t of tips[k]) {
    assert.ok(tips.sources[t.s]?.[1].startsWith('https://'), t.t);
    assert.equal(checkText([t.t, t.p, t.do], `${t.t} ${t.p} ${t.do}`, [[8, 90], [60, 330], [20, 160]]), null, t.t);
  }
});
test('every tip reaches the front page', () => {
  for (const k of LISTS) {
    const seen = new Set();
    for (let d = 0; d < 60; d++) { const day = new Date(Date.UTC(2026, 11, 30 + d)).toISOString().slice(0, 10); if (frontKinds(day, () => true).includes(k)) seen.add(tipOf(tips, k, day).t); }
    assert.equal(seen.size, tips[k].length, k);
  }
});
test('three boxes a day, all six in two days, and no empty one', () => {
  const a = frontKinds('2026-12-29', () => true), b = frontKinds('2026-12-30', () => true);
  assert.equal(new Set([...a, ...b]).size, KINDS.length);
  assert.deepEqual(frontKinds('2026-12-29', (id) => id !== 'why' && id !== 'good').length, 3);
});

const posts = [{ path: '/news/a/', title: 'ക്യൂബയിൽ പുതിയ സംഭവം', summary: 'ക്യൂബയിൽ ഇന്ന് പുതിയ സംഭവവികാസം ഉണ്ടായി.', links: [{ title: 'Cuba news' }] }, { path: '/news/b/', title: 'ഖനിയിൽ കുടുങ്ങിയവരെ രക്ഷിച്ചു', summary: 'എല്ലാവരെയും സുരക്ഷിതരായി പുറത്തെത്തിച്ചു.' }];
const page = (t) => ({ query: { pages: [{ title: t, fullurl: 'https://en.wikipedia.org/wiki/X', extract: 'In 1962 something happened. '.repeat(40) }] } });
const why = { title: 'ക്യൂബ: എന്താണ് കാര്യം?', points: [1, 2, 3].map(() => ({ q: 'എന്താണ് സംഭവിച്ചത്?', a: 'ക്യൂബയിൽ 1962-ൽ നടന്ന സംഭവത്തിന്റെ പശ്ചാത്തലമാണിത്.' })) };
const story = { title: 'മല തുരന്ന് വഴി വെട്ടിയ മനുഷ്യൻ', text: 'ഗ്രാമത്തിന് നല്ല വഴിയില്ലായിരുന്നു. ആശുപത്രിയിൽ എത്താൻ ഏറെ ദൂരം പോകണം. അദ്ദേഹം ഒറ്റയ്ക്ക് പാറ പൊട്ടിച്ചു തുടങ്ങി. ഒടുവിൽ വഴി തുറന്നു. നാട്ടുകാർക്ക് യാത്ര എളുപ്പമായി.' };
const fake = (pick, log = []) => async ({ rules }, judge) => { const a = rules.includes('topics:') ? pick : rules.includes('points:') ? why : story; log.push(a); const bad = judge(a); return bad ? { rejected: bad } : { answer: a }; };

test('writes both boxes, and nothing more the same day', async () => {
  const log = [], get = async () => page('Cuba');
  const one = await makeDaily({ day: '2026-12-29', old: null, posts, request: fake({ topics: [{ id: 1, article: 'Cuba' }], good: 2 }, log), get, log() {} });
  assert.equal(one.why.path, '/news/a/');
  assert.equal(one.good.path, '/news/b/');
  assert.equal(log.length, 2);
  const again = await makeDaily({ day: '2026-12-29', old: one, posts, request: () => assert.fail('asked again'), get });
  assert.deepEqual(again.why, one.why);
});
test('without good news it tells the next story, and skips a missing article', async () => {
  let n = 0;
  const get = async (u) => (u.includes('Cuba') || n++ ? page('Someone') : { query: { pages: [{ missing: true }] } });
  const out = await makeDaily({ day: '2026-12-30', old: { day: '2026-12-29', next: 4, why: { path: '/news/a/', wiki: { title: 'Cuba' } } }, posts, request: fake({ topics: [], good: 0 }), get, log() {} });
  assert.equal(out.good.wiki.title, 'Someone');
  assert.equal(out.next, 6);
  assert.equal(out.why, undefined);
  assert.ok(out.past.includes('/news/a/') && out.past.includes('Cuba'));
});
test('a made-up number is refused', () => assert.match(checkGood({ ...story, text: `${story.text} 22 വർഷം.` }, 'He worked alone.'), /22/));
