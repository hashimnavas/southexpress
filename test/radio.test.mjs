import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adFile, adLine, asWav, broadcast, keyOf, sane, script, seconds, speak, stillGood } from '../scripts/lib/radio.mjs';
const list = [1, 2, 3, 4, 5].map((n) => ({ title: `വാർത്ത ${n}`, say: 'ഒരു ചെറിയ വാക്യം', path: `/news/${n}/` }));
const text = script(list), pcm = (sec) => Buffer.alloc(24000 * 2 * sec, 1);
const reply = (sec) => ({ ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/L16;rate=24000', data: pcm(sec).toString('base64') } }] } }] }) });
const quiet = () => {};
test('the bulletin holds every story once and ends each sentence', () => {
  for (const s of list) assert.equal(text.split(s.title).length, 2);
  assert.ok(text.includes('ഒരു ചെറിയ വാക്യം.'));
});
test('a new order of the same stories needs no new sound, a changed word does', () => {
  assert.equal(keyOf(list), keyOf([...list].reverse()));
  assert.notEqual(keyOf(list), keyOf([{ ...list[0], say: 'തിരുത്തി' }, ...list.slice(1)]));
});
test('raw sound becomes a WAV of the right length, and tuning in adds about a second', () => {
  const wav = asWav(pcm(3), 'audio/L16;rate=24000');
  assert.equal(seconds(wav), 3); assert.equal(asWav(wav), wav);
  assert.ok(Math.abs(seconds(broadcast(wav)) - 4.1) < 0.01); assert.equal(seconds(Buffer.from('no')), 0);
});
test('goes to the next voice when one is used up or cuts the news short', async () => {
  const good = Math.round(text.length / 14); assert.ok(sane(good, text)); let n = 0;
  const said = await speak(text, 'k', { log: quiet, fetcher: async () => [{ ok: false, status: 429, text: async () => 'quota' }, reply(1), reply(good)][n++] });
  assert.equal(n, 3); assert.equal(said.sec, good);
  assert.equal(await speak(text, 'k', { log: quiet, fetcher: async () => { throw new Error('down'); } }), null);
});
test('an old bulletin is dropped when it is old, odd, or a story in it is gone', () => {
  const now = Date.parse('2026-12-30T12:00:00Z'), old = { at: '2026-12-30T08:00:00Z', file: '/radio/0123456789ab.mp3', list };
  assert.ok(stillGood(old, () => true, now));
  assert.ok(!stillGood(old, (p) => p !== '/news/3/', now));
  assert.ok(!stillGood({ ...old, at: '2026-12-29T08:00:00Z' }, () => true, now));
  assert.ok(!stillGood({ ...old, file: '/../x.mp3' }, () => true, now)); assert.ok(!stillGood(null, () => true, now));
});
test('the sponsor is announced as an advertisement, in a sound of its own', () => {
  assert.match(adLine('Achu Bakery'), /^പരസ്യം\..*Achu Bakery\.$/); assert.match(adFile(adLine('A')), /^\/radio\/ad-[0-9a-f]{12}\.mp3$/);
  assert.notEqual(adFile(adLine('A')), adFile(adLine('B'))); assert.ok(!text.includes('പരസ്യം'));
});
