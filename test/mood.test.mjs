import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FS_RAIN, asked, mood, sun } from '../static/mood.js';

const ist = (day, time) => Date.parse(`${day}T${time}:00+05:30`);
test('sunrise and sunset in Kochi are right to a few minutes', () => {
  const near = (m, h, min) => assert.ok(Math.abs(m + 330 - (h * 60 + min)) < 6, `${(m + 330) / 60}`);
  const dec = sun(ist('2026-12-30', '12:00')), june = sun(ist('2027-06-21', '12:00'));
  near(dec.rise, 6, 42); near(dec.set, 18, 14); near(june.rise, 6, 4); near(june.set, 18, 47);
});
test('the table follows the hour in Kerala', () => {
  for (const [time, name] of [['01:00', 'night'], ['05:00', 'night'], ['07:15', 'dawn'], ['12:30', 'day'], ['17:50', 'evening'], ['20:00', 'night'], ['23:59', 'night']]) assert.equal(mood(ist('2026-12-30', time)).name, name, time);
  assert.equal(mood(ist('2026-12-30', '22:00')).lamp, 1); assert.equal(mood(ist('2026-12-30', '12:30')).lamp, 0);
});
test('rain falls only when the forecast has real rain', () => {
  const noon = ist('2026-12-30', '12:30');
  assert.equal(mood(noon, 'lightrain', 0.1).rain, 0); assert.ok(mood(noon, 'rain', 1.5).rain > 0); assert.equal(mood(noon, 'clearsky_day', 0).rain, 0);
  assert.ok(mood(noon, 'heavyrain', 6).rain > mood(noon, 'lightrain', 0.4).rain);
});
test('the light never jumps', () => {
  let last = mood(ist('2026-12-30', '00:00'));
  for (let m = 1; m < 1440; m++) { const x = mood(ist('2026-12-30', '00:00') + m * 6e4); assert.ok(Math.abs(x.amb[0] - last.amb[0]) < 0.03 && Math.abs(x.lamp - last.lamp) < 0.04, String(m)); last = x; }
});
test('/?sky= shows a chosen light, and nothing else does', () => {
  assert.equal(asked('night-rain').name, 'night'); assert.ok(asked('night-rain').rain); assert.equal(asked('evening').name, 'evening'); assert.equal(asked('x'), null); assert.equal(asked(null), null);
});
test('the rain never measures or reads with gradients inside its loop, which Windows draws as a mosaic', () => {
  const loop = FS_RAIN.slice(FS_RAIN.indexOf('for(int k'));
  assert.ok(!/fwidth|dFd[xy]/.test(loop)); assert.ok(!/texture\(/.test(FS_RAIN));
});
