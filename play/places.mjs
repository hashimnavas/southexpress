// "Name the place": one zoomed-in photo of Kerala a day, from content/places.json. The answer opens at 8 in the evening, India time.
import { addDays, istDay } from './day.mjs';
export const EARLY = 30, LATE = 15; // points before and after the wider picture comes
const at = (day, hour) => Date.parse(`${day}T${String(hour).padStart(2, '0')}:00:00+05:30`);
export const widerAt = (day) => at(day, 14), opensAt = (day) => at(day, 20);
const dayNo = (day) => Math.round(Date.parse(day) / 864e5);
// A steady order that looks like chance: the same for everybody, different every day.
const luck = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ (h >>> 13)) >>> 0; };
const mixed = (list, key) => [...list].sort((a, b) => luck(key + a.id) - luck(key + b.id));
// The list's own order from its first day, so places added at the end change nothing before the list starts again.
const FIRST = dayNo('2026-12-31');
export const placeOf = (day, list) => list[(((dayNo(day) - FIRST) % list.length) + list.length) % list.length];
// Six names: the place itself, up to three of the same kind, and others.
export function namesOf(day, list) {
  const p = placeOf(day, list), others = mixed(list.filter((x) => x.id !== p.id), day);
  const like = others.filter((x) => x.kind === p.kind).slice(0, 3);
  return mixed([p, ...like, ...others.filter((x) => !like.includes(x)).slice(0, 5 - like.length)], `${day}names`);
}
const whole = (p) => ({ id: p.id, name: p.name, district: p.district, src: `/places/${p.file}.jpg`, w: p.w, h: p.h, title: p.title, page: p.page, credit: p.credit, license: p.license, licenseUrl: p.licenseUrl });
// What the reader may know now. The name, and the photo's own title and address, stay out until the evening.
export function placeAsk(list, now) {
  const day = istDay(now), p = placeOf(day, list), open = now < opensAt(day), wide = now >= widerAt(day), before = placeOf(addDays(day, -1), list);
  return { q: `place:${day}`, kind: 'place', day, open, close: opensAt(day), wider: widerAt(day), wide, points: wide ? LATE : EARLY, picks: namesOf(day, list).map((x) => x.id), names: namesOf(day, list).map((x) => x.name),
    src: `/places/${p.file}-${wide ? 'b' : 'a'}.jpg`, credit: p.credit, license: p.license, licenseUrl: p.licenseUrl, ...(open ? {} : { answer: whole(p) }), ...(dayNo(day) > FIRST ? { last: whole(before) } : {}) };
}
export const placeAnswer = (day, list, now) => (now >= opensAt(day) ? { answer: placeOf(day, list).id, about: { day } } : null);
// Points as SQL. ?1 is the question, ?2 the answer.
export const placePoints = (day) => `CASE WHEN pick <> ?2 THEN 0 WHEN at < ${widerAt(day)} THEN ${EARLY} ELSE ${LATE} END`;
