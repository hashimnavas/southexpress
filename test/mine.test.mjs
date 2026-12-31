import assert from 'node:assert/strict';
import { test } from 'node:test';
import { districtsIn, keepLocal, ofDistrict } from '../scripts/lib/local.mjs';
import { dayOf, look, step } from '../static/streak.js';

test('a headline finds its district, and look-alike words do not', () => {
  const yes = { 'കോഴിക്കോട് ജില്ലയില്‍ പക്ഷിപ്പനി': 'kozhikode', 'സിപിഎം കണ്ണൂര്‍ ഓഫിസ്': 'kannur', 'കണ്ണൂരിൽ മഴ': 'kannur', 'തൃശൂർ പൂരം': 'thrissur', 'തൃശ്ശൂരിൽ അപകടം': 'thrissur', 'കോട്ടയത്ത് മഴ': 'kottayam', 'വയനാട്ടിൽ പുലി': 'wayanad', 'കൊച്ചിയിൽ മെട്രോ': 'ernakulam', 'കൊച്ചിക്ക് പുതിയ പാലം': 'ernakulam', 'കാസർഗോഡ് സ്വദേശി': 'kasaragod', 'കൊല്ലം സ്വദേശിക്ക് പരിക്ക്': 'kollam', 'പാലക്കാട്ടെ ചൂട്': 'palakkad' };
  for (const [t, id] of Object.entries(yes)) assert.deepEqual(districtsIn(t), [id], t);
  for (const t of ['കാട്ടാന ആക്രമണത്തിൽ കൊല്ലപ്പെട്ടു', 'ഈ കൊല്ലം മഴ കുറവ്', 'കോട്ടയിൽ ഉത്സവം', 'ലോക വാർത്ത']) assert.deepEqual(districtsIn(t), [], t);
});
test('district headlines stay a week, a few for each district', () => {
  const now = Date.parse('2026-12-31T00:00:00Z'), h = (i, d) => ({ title: `ഇടുക്കി വാർത്ത ${i}`, url: `https://a/${i}`, site: 'a', at: new Date(now - d * 864e5).toISOString() });
  const all = keepLocal([h(1, 0), h(2, 1), h(1, 0)], [h(3, 6), h(4, 8)], now);
  assert.deepEqual(all.map((x) => x.url.slice(-1)), ['1', '2', '3']);
  assert.equal(keepLocal(Array.from({ length: 20 }, (_, i) => h(i, 1)), [], now).length, 6);
  const p = (district, title, d) => ({ district, title, date: new Date(now - d * 864e5).toISOString() });
  const r = ofDistrict('idukki', [p('idukki', 'x', 1), p('kollam', 'ഇടുക്കി', 1), p(undefined, 'ഇടുക്കി', 2), p('idukki', 'old', 30)], [{ ...all[0], title: 'ഇടുക്കിയിൽ കനത്ത മഴ, റോഡ് തകർന്നു' }, { ...all[1], title: 'ഇടുക്കിയിൽ കനത്ത മഴ, റോഡ് തകർന്നു പോയി' }, { ...all[2], title: 'കൊല്ലം സ്വദേശി' }], now);
  assert.equal(r.news.length, 2); assert.equal(r.more.length, 1);
});
test('the streak grows by a day, waits, breaks after a missed day and starts again', () => {
  let s = step(null, '2026-12-30'); assert.equal(s.n, 1);
  assert.equal(step(s, '2026-12-30'), s);
  s = step(s, '2026-12-31'); s = step(s, '2027-01-01'); assert.deepEqual(s, { last: '2027-01-01', n: 3, best: 3 });
  assert.equal(look(s, '2027-01-01').is, 'done'); assert.equal(look(s, '2027-01-02').is, 'wait'); assert.equal(look(s, '2027-01-03').is, 'broken');
  const again = step(s, '2027-01-03'); assert.deepEqual(again, { last: '2027-01-03', n: 1, best: 3, lost: 3 });
  assert.equal(step(again, '2027-01-04').lost, undefined);
  assert.equal(step(s, '2026-12-31'), s);
  for (const bad of ['x', {}, { last: '1', n: 2 }, { last: '2027-01-01', n: '<b>' }]) { assert.equal(look(bad, '2027-01-01').is, 'none'); assert.equal(step(bad, '2027-01-01').n, 1); }
  assert.match(dayOf(), /^\d{4}-\d\d-\d\d$/);
});
