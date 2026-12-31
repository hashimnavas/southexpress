// Festivals and holidays. Kerala's 2027 list, checked in three published copies on 28 December 2026.
// 2028 to 2031, made on 31 December 2026, before any official list: star and moon days worked out for Thiruvananthapuram with the Swiss Ephemeris
// by the rules that give the official 2025 to 2027 days, and compared with published calendars (Onam and Vishu: Drik Panchang, qppstudio, samvat.in;
// Eid: Umm al-Qura plus one day for India). Readers see them marked as expected.
// [date, name, public holiday, 1: can move with the moon, 2: expected, no official list yet]
const Y2027 = [
  ['2027-01-01', 'പുതുവർഷം'], ['2027-01-02', 'മന്നം ജയന്തി', 1], ['2027-01-26', 'റിപ്പബ്ലിക് ദിനം', 1], ['2027-03-06', 'മഹാശിവരാത്രി', 1], ['2027-03-10', 'ഈദുൽ ഫിത്ർ', 1, 1], ['2027-03-25', 'പെസഹാ വ്യാഴം', 1], ['2027-03-26', 'ദുഃഖവെള്ളി', 1], ['2027-03-28', 'ഈസ്റ്റർ', 1], ['2027-04-14', 'അംബേദ്കർ ജയന്തി', 1], ['2027-04-15', 'വിഷു', 1], ['2027-05-01', 'മേയ് ദിനം', 1], ['2027-05-17', 'ബക്രീദ്', 1, 1], ['2027-06-15', 'മുഹറം', 1, 1], ['2027-08-02', 'കർക്കടക വാവ്', 1], ['2027-08-14', 'നബിദിനം', 1, 1], ['2027-08-15', 'സ്വാതന്ത്ര്യദിനം', 1], ['2027-08-24', 'ശ്രീകൃഷ്ണ ജയന്തി', 1], ['2027-08-28', 'അയ്യങ്കാളി ജയന്തി', 1], ['2027-09-11', 'ഒന്നാം ഓണം', 1], ['2027-09-12', 'തിരുവോണം', 1], ['2027-09-13', 'മൂന്നാം ഓണം', 1], ['2027-09-14', 'നാലാം ഓണം', 1], ['2027-09-15', 'ശ്രീനാരായണ ഗുരു ജയന്തി', 1], ['2027-09-22', 'ശ്രീനാരായണ ഗുരു സമാധി', 1], ['2027-10-02', 'ഗാന്ധി ജയന്തി', 1], ['2027-10-09', 'മഹാനവമി', 1], ['2027-10-10', 'വിജയദശമി', 1], ['2027-10-28', 'ദീപാവലി', 1], ['2027-12-25', 'ക്രിസ്മസ്', 1],
];
// year: Shivaratri, Eid al-Fitr, Vishu, Bakrid, Muharram, Karkidaka Vavu, Nabi day, Krishna Jayanthi, Thiruvonam, Guru Jayanthi, Guru Samadhi, Mahanavami, Deepavali
const MOVING = {
  2028: ['02-23', '02-27', '04-14', '05-06', '06-04', '07-21', '08-04', '09-11', '09-01', '09-04', '09-21', '09-27', '10-17'],
  2029: ['02-11', '02-15', '04-14', '04-25', '05-24', '08-09', '07-25', '08-31', '08-22', '08-25', '09-21', '10-15', '11-05'],
  2030: ['03-02', '02-05', '04-15', '04-14', '05-14', '07-30', '07-14', '08-20', '09-09', '09-11', '09-21', '10-05', '10-26'],
  2031: ['02-20', '01-25', '04-15', '04-03', '05-03', '07-19', '07-03', '09-08', '08-30', '09-01', '09-22', '10-24', '11-13'],
};
const add = (day, n) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10);
function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, l = (32 + 2 * (b % 4) + 2 * (c >> 2) - h - (c % 4)) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), p = h + l - 7 * m + 114;
  return `${y}-${String(Math.floor(p / 31)).padStart(2, '0')}-${String(p % 31 + 1).padStart(2, '0')}`;
}
function year(y) {
  const e = easter(y), m = (MOVING[y] || []).map((d) => `${y}-${d}`), list = [
    [`${y}-01-01`, 'പുതുവർഷം'], [`${y}-01-02`, 'മന്നം ജയന്തി', 1], [`${y}-01-26`, 'റിപ്പബ്ലിക് ദിനം', 1], [add(e, -3), 'പെസഹാ വ്യാഴം', 1], [add(e, -2), 'ദുഃഖവെള്ളി', 1], [e, 'ഈസ്റ്റർ', 1], [`${y}-04-14`, 'അംബേദ്കർ ജയന്തി', 1], [`${y}-05-01`, 'മേയ് ദിനം', 1],
    [`${y}-08-15`, 'സ്വാതന്ത്ര്യദിനം', 1], [`${y}-08-28`, 'അയ്യങ്കാളി ജയന്തി', 1], [`${y}-10-02`, 'ഗാന്ധി ജയന്തി', 1], [`${y}-12-25`, 'ക്രിസ്മസ്', 1]];
  if (m.length) list.push([m[0], 'മഹാശിവരാത്രി', 1, 2], [m[1], 'ഈദുൽ ഫിത്ർ', 1, 1], [m[2], 'വിഷു', 1, 2], [m[3], 'ബക്രീദ്', 1, 1], [m[4], 'മുഹറം', 1, 1], [m[5], 'കർക്കടക വാവ്', 1, 2], [m[6], 'നബിദിനം', 1, 1], [m[7], 'ശ്രീകൃഷ്ണ ജയന്തി', 1, 2],
    [add(m[8], -1), 'ഒന്നാം ഓണം', 1, 2], [m[8], 'തിരുവോണം', 1, 2], [add(m[8], 1), 'മൂന്നാം ഓണം', 1, 2], [add(m[8], 2), 'നാലാം ഓണം', 1, 2], [m[9], 'ശ്രീനാരായണ ഗുരു ജയന്തി', 1, 2], [m[10], 'ശ്രീനാരായണ ഗുരു സമാധി', 1, 2], [m[11], 'മഹാനവമി', 1, 2], [add(m[11], 1), 'വിജയദശമി', 1, 2], [m[12], 'ദീപാവലി', 1, 2]);
  return list;
}
// After 2031 only the days with a fixed date, and Easter, go on by themselves.
export const DAYS = [...Y2027, ...Array.from({ length: 33 }, (_, i) => year(2028 + i)).flat()].sort((a, b) => a[0].localeCompare(b[0]));
export const mark = (x) => ['', '*', '†'][x[3] || 0];
export const istDate = (d = new Date()) => new Date(d.getTime() + 198e5).toISOString().slice(0, 10);
export const left = (day, today) => Math.round((Date.parse(day) - Date.parse(today)) / 864e5);
export const coming = (today, n = 4) => DAYS.filter((x) => x[0] > today).slice(0, n);
export const on = (today) => DAYS.filter((x) => x[0] === today);
export const daysLeft = (n) => (n === 1 ? 'നാളെ' : `${n} ദിവസം കൂടി`);
