// Kollavarsham (Malayalam era) and Hijri dates. Works in Node and the browser.
const ML_MONTHS = ['മേടം', 'ഇടവം', 'മിഥുനം', 'കർക്കടകം', 'ചിങ്ങം', 'കന്നി', 'തുലാം', 'വൃശ്ചികം', 'ധനു', 'മകരം', 'കുംഭം', 'മീനം'];
const HIJRI = ['മുഹറം', 'സഫർ', 'റബീഉൽ അവ്വൽ', 'റബീഉൽ ആഖിർ', 'ജമാദുൽ അവ്വൽ', 'ജമാദുൽ ആഖിർ', 'റജബ്', 'ശഅബാൻ', 'റമദാൻ', 'ശവ്വാൽ', 'ദുൽഖഅദ്', 'ദുൽഹിജ്ജ'];
const rad = Math.PI / 180;

function siderealLongitude(jd) {
  const n = jd - 2451545.0;
  const L = 280.46646 + 0.98564736 * n;
  const g = (357.52911 + 0.98560028 * n) * rad;
  const omega = (125.04 - 0.0529538 * n) * rad;
  const tropical = L + 1.914602 * Math.sin(g) + 0.019993 * Math.sin(2 * g) - 0.00569 - 0.00478 * Math.sin(omega);
  const ayanamsa = 23.853 + (n / 365.25) * (50.29 / 3600);
  return (((tropical - ayanamsa) % 360) + 360) % 360;
}
// The Kerala rule: a month begins on the day the sun enters the sign, if that is before about 1:12 pm.
const signOn = (day) => Math.floor(siderealLongitude(day + 2440587.5 + (13.2 - 5.5) / 24) / 30);
const istDay = (date) => Math.floor((date.getTime() + 5.5 * 3600e3) / 864e5);

export function kollavarsham(date = new Date()) {
  const today = istDay(date);
  const month = signOn(today);
  let first = today;
  while (signOn(first - 1) === month) first--;
  const greg = new Date(today * 864e5);
  // The year turns on 1 Chingam, in mid-August.
  const afterChingam = month >= 4 && month <= 8 && greg.getUTCMonth() >= 7;
  const year = greg.getUTCFullYear() - (afterChingam ? 824 : 825);
  return { day: today - first + 1, month: ML_MONTHS[month], year, text: `${year} ${ML_MONTHS[month]} ${today - first + 1}` };
}

export function hijri(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'Asia/Kolkata' }).formatToParts(date);
  const get = (t) => parseInt(parts.find((p) => p.type === t).value, 10);
  return `${get('year')} ${HIJRI[get('month') - 1]} ${get('day')}`;
}

export function gregorian(date = new Date()) {
  return new Intl.DateTimeFormat('ml-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata', numberingSystem: 'latn' }).format(date);
}

// The date as the printed paper sets it: a big day number, month and year, weekday, Kollavarsham.
export function printed(date = new Date()) {
  const f = (o) => new Intl.DateTimeFormat('ml-IN', { ...o, timeZone: 'Asia/Kolkata', numberingSystem: 'latn' }).format(date);
  return { num: f({ day: 'numeric' }), month: `${f({ month: 'long' })} ${f({ year: 'numeric' })}`, week: f({ weekday: 'long' }), era: kollavarsham(date).text };
}
