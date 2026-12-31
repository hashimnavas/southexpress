// On which days a festival table lies on the front page (India time). The feast days come from static/days.js, which has them up to 2031.
import { DAYS } from '../../static/days.js';
// table: [feast in days.js, days before, days after]
const FEASTS = {
  onam: [['തിരുവോണം', 9, 2]], // from Atham, when the first pookalam is laid, to the fourth Onam
  vishu: [['വിഷു', 2, 1]],
  eid: [['ഈദുൽ ഫിത്ർ', 1, 2], ['ബക്രീദ്', 1, 2]], // wide enough for a moon that comes a day early or late
};
const move = (day, n) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10);
// Every year on the same days. The New Year table shows the year, so each year has its own pictures.
const YEARS = Array.from({ length: 73 }, (_, i) => 2027 + i);
const fixed = YEARS.flatMap((y) => [{ table: `newyear${y}`, from: `${y}-01-01`, to: `${y}-01-03` }, { table: 'christmas', from: `${y}-12-15`, to: `${y}-12-31` }]);
const all = (days) => [...fixed, ...Object.entries(FEASTS).flatMap(([table, feasts]) => feasts.flatMap(([name, before, after]) => days.filter((d) => d[1] === name).map(([day]) => ({ table, day, from: move(day, -before), to: move(day, after) }))))];
// When two feasts are close (Bakrid and Vishu in 2030), the later table waits for its own day.
export const festivals = (days = DAYS) => {
  const list = all(days).sort((a, b) => a.from.localeCompare(b.from) || (a.day || '').localeCompare(b.day || ''));
  list.forEach((f, i) => { const next = list[i + 1]; if (next && next.day && next.from <= f.to) { next.from = next.day; if (f.to >= next.day) f.to = move(next.day, -1); } });
  return list.map(({ table, from, to }) => ({ table, from, to }));
};
