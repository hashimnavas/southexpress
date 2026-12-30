// On which days a festival table lies on the front page (India time). The feast days come from static/days.js, so the list there must be renewed every year.
import { DAYS } from '../../static/days.js';
// table: [feast in days.js, days before, days after]
const FEASTS = {
  onam: [['തിരുവോണം', 9, 2]], // from Atham, when the first pookalam is laid, to the fourth Onam
  vishu: [['വിഷു', 2, 1]],
  eid: [['ഈദുൽ ഫിത്ർ', 1, 2], ['ബക്രീദ്', 1, 2]], // wide enough for a moon that comes a day early or late
  christmas: [['ക്രിസ്മസ്', 10, 7]], // to New Year's Day
};
const move = (day, n) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10);
export const festivals = (days = DAYS) => Object.entries(FEASTS).flatMap(([table, feasts]) => feasts.flatMap(([name, before, after]) => days.filter((d) => d[1] === name).map(([day]) => ({ table, from: move(day, -before), to: move(day, after) }))));
