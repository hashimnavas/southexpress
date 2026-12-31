import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import cartoons from '../tools/cartoon/cartoons.mjs';
import { cartoonOf, cartoonsNow, funBox, funPages, loadSerials, serialsNow } from '../scripts/lib/serial.mjs';
import { mixedScript } from '../scripts/lib/text.mjs';
import { wholeLetters } from '../static/letters.js';

const list = loadSerials(new URL('../content/serial/', import.meta.url).pathname), s = list[0], at = (t) => new Date(`${t}:00+05:30`);
test('every part is complete and its letters are whole', () => {
  for (const x of list) for (const p of x.parts) {
    assert.ok(p.title && p.sum && p.body.length > 4, `${x.title} ${p.n}`);
    for (const t of [p.title, p.sum, ...p.body]) { assert.equal(wholeLetters(t), t); assert.ok(!mixedScript(t), t); }
  }
});
test('every cartoon has its pictures and whole letters', () => cartoons.forEach((c, i) => {
  for (const end of ['webp', 'jpg']) assert.ok(existsSync(new URL(`../static/cartoons/${i + 1}.${end}`, import.meta.url)), `${i + 1}.${end}`);
  for (const [t] of c.say) assert.equal(wholeLetters(t), t);
}));
test('one part every evening at seven, and never one too early', () => {
  assert.equal(serialsNow(list, at('2026-12-30T23:59')).length, 0);
  assert.equal(serialsNow(list, at('2026-12-31T09:00'))[0].out.length, 1);
  const noon = serialsNow(list, at('2027-01-01T12:00'))[0], six = serialsNow(list, at('2027-01-01T18:00'))[0];
  assert.deepEqual([noon.out.length, noon.next, six.out.length, six.next.n], [1, null, 1, 2]);
  assert.equal(serialsNow(list, at('2027-01-01T19:00'))[0].out.length, 2);
  const pages = funPages(cartoonsNow(at('2027-01-01T12:00')), [noon], 'https://a.in');
  assert.ok(pages.some((p) => p.path === '/story/1/1/') && !pages.some((p) => p.path === '/story/1/2/'));
  assert.ok(!JSON.stringify(pages).includes(s.parts[1].title));
  assert.match(funBox(cartoonsNow(at('2027-01-01T18:00')), [six], 'https://a.in', at('2027-01-01T18:00')), /data-from="\d+" hidden><p class="partno">ഭാഗം 2 /);
});
test('both leave the front page by themselves after the last ones, and stay readable', () => {
  const box = (t) => { const now = at(t); return funBox(cartoonsNow(now), serialsNow(list, now), 'https://a.in', now); };
  const last = box('2027-01-30T23:00');
  assert.match(last, /പൂർത്തിയാകുന്നു/); assert.match(last, /cartoons\/30\.webp/);
  assert.ok(last.includes(`id="fun" data-until="${at('2027-01-31T00:00').getTime()}"`));
  assert.equal(box('2027-01-31T00:01'), '');
  const now = at('2030-06-01T12:00'), paths = funPages(cartoonsNow(now), serialsNow(list, now), 'https://a.in').map((p) => p.path);
  assert.equal(new Set(paths).size, paths.length);
  for (const p of ['/story/1/30/', '/cartoon/1/', '/cartoon/30/']) assert.ok(paths.includes(p), p);
});
test('a new cartoon each day until the list ends', () => {
  assert.equal(cartoonOf('2026-12-30'), null);
  assert.equal(cartoonOf('2027-01-01').n, 2);
  assert.equal(cartoonOf('2027-01-29').n, 30);
  assert.equal(cartoonOf('2027-01-30'), null);
  assert.equal(cartoonsNow(at('2027-01-01T22:00')).next.n, 3);
});
