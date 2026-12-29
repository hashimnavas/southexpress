// The live boxes on the front page. Figures are printed at build time; static/live.js refreshes and animates them.
import { esc, safeUrl } from './text.mjs';
import { arrow, change, GULF, LANDS, metals, moved, send, toRupees, yesterday } from '../../static/rates.js';
import { PLACES } from './weather.mjs';
import { kollavarsham, hijri } from '../../static/calendar.js';
import { coming, daysLeft, istDate, left, on } from '../../static/days.js';

export const flag = (code, name = '') => `<span class="flag f-${code}"${name ? ` role="img" aria-label="${name}"` : ' aria-hidden="true"'}>${'<i></i>'.repeat(10)}</span>`;
const when = (d, stamp) => `<time datetime="${d}">${stamp(d)}</time>`;

// A short silent loop on the paper's own colour, with soft edges. It plays only while in view, and can be stopped.
const film = (name, w, h, alt) => `<div class="film ${name}pic"><video src="/live/${name}.mp4" poster="/live/${name}.jpg" width="${w}" height="${h}" muted loop playsinline preload="none" role="img" aria-label="${alt}"></video><button type="button" class="stop" aria-label="ചലനം തുടങ്ങുക അല്ലെങ്കിൽ നിർത്തുക" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="a" d="M7 5h4v14H7zM13 5h4v14h-4z"/><path class="b" d="M8 5l12 7-12 7z"/></svg></button></div>`;

function line(days) {
  const v = days.map((d) => d.gold), lo = Math.min(...v), hi = Math.max(...v), W = 600, H = 90;
  const at = v.map((g, i) => [(i / (v.length - 1) * (W - 12) + 6).toFixed(1), (H - 8 - (g - lo) / (hi - lo || 1) * (H - 16)).toFixed(1)]);
  return `<svg class="line" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="fill" d="M${at.map((p) => p.join(' ')).join('L')}L${W - 6} ${H}L6 ${H}z"/><path class="ink" pathLength="1" d="M${at.map((p) => p.join(' ')).join('L')}"/></svg>`;
}

export function goldBox(m, stamp) {
  const y = yesterday(m), g = change(m.gold, y?.gold), s = change(m.silver, y?.silver), month = change(m.gold, m.days[0]?.gold);
  return `<aside class="gold" aria-labelledby="gold">${film('gold', 800, 460, 'സ്വർണക്കട്ടികളും വെള്ളിക്കട്ടിയും കറങ്ങുന്ന സ്വർണനാണയവും')}
<div class="goldtext"><h2 id="gold">ഇന്നത്തെ സ്വർണം, വെള്ളി</h2><p class="moves">സ്വർണം <b class="${arrow(g)}" data-move="gold">${moved(g)}</b> വെള്ളി <b class="${arrow(s)}" data-move="silver">${moved(s)}</b> <span>ഇന്നലത്തെ വിലയിൽ നിന്ന്</span></p>
<table><thead><tr><td></td><th scope="col">പവൻ <small>22K, 8 ഗ്രാം</small></th><th scope="col">ഗ്രാം <small>22K</small></th><th scope="col">ഗ്രാം <small>24K</small></th><th scope="col">വെള്ളി <small>ഗ്രാം</small></th></tr></thead><tbody>${LANDS.map(([c, f, name, sign]) => `<tr><th scope="row">${flag(f)}<span>${name}</span></th>${metals(m, c, sign).map((v, i) => `<td data-metal="${c} ${i}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table>
${m.days.length > 5 ? `<figure class="month">${line(m.days)}<figcaption>ഒരു മാസത്തെ സ്വർണവില <b class="${arrow(month)}">${moved(month)}</b></figcaption></figure>` : ''}
<p class="note">അന്താരാഷ്ട്ര വിപണിവില. ഇന്ത്യയിലെ കടകളിൽ ഇറക്കുമതി തീരുവ, GST, പണിക്കൂലി എന്നിവ കൂടി ചേരുന്നതിനാൽ വില ഇതിലും കൂടും. ${when(m.at, stamp)}. <a href="https://xaus.com" rel="noopener">xaus.com</a></p></div></aside>`;
}

export function moneyBoard(m, stamp) {
  const y = yesterday(m), t = send(m);
  return `<aside class="board" aria-labelledby="money"><h3 id="money">ഇന്ന് എത്ര രൂപ കിട്ടും?</h3><ul>${GULF.map(([c, f, name]) => { const v = toRupees(m, c), pc = change(v, y && toRupees(y, c)); return `<li>${flag(f)}<span class="cur"><b>1 ${c}</b>${name}</span><span class="flaps" data-rate="${c}">${v.toFixed(2)}</span><em class="${arrow(pc)}" data-move="${c}">${moved(pc)}</em></li>`; }).join('')}</ul><div class="send ${t.way}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 9h-5v9H9v-9H4z"/></svg><span>1,000 ദിർഹം ഇന്ന് നാട്ടിലേക്ക് അയച്ചാൽ <b data-send="now">${t.now}</b><span data-send="words">${t.words}</span></span></div><p>${when(m.at, stamp)}. മാറ്റം ഇന്നലത്തേതിൽ നിന്ന്. ബാങ്കുകളും എക്സ്ചേഞ്ചുകളും നൽകുന്ന നിരക്ക് അല്പം കുറയും.</p></aside>`;
}

// name, "to X" as in "a win to India", flag
const TEAM = { IND: ['ഇന്ത്യ', 'ഇന്ത്യക്ക്', 'in'], SL: ['ശ്രീലങ്ക', 'ശ്രീലങ്കയ്ക്ക്', 'lk'], ZIM: ['സിംബാബ്‌വെ', 'സിംബാബ്‌വെയ്ക്ക്', 'zw'], AUS: ['ഓസ്ട്രേലിയ', 'ഓസ്ട്രേലിയക്ക്', 'au'], NZ: ['ന്യൂസിലൻഡ്', 'ന്യൂസിലൻഡിന്', 'nz'], SA: ['ദക്ഷിണാഫ്രിക്ക', 'ദക്ഷിണാഫ്രിക്കയ്ക്ക്', 'za'], RSA: ['ദക്ഷിണാഫ്രിക്ക', 'ദക്ഷിണാഫ്രിക്കയ്ക്ക്', 'za'], ENG: ['ഇംഗ്ലണ്ട്', 'ഇംഗ്ലണ്ടിന്', 'gb-eng'], PAK: ['പാകിസ്താൻ', 'പാകിസ്താന്', 'pk'], BAN: ['ബംഗ്ലാദേശ്', 'ബംഗ്ലാദേശിന്', 'bd'], AFG: ['അഫ്ഗാനിസ്താൻ', 'അഫ്ഗാനിസ്താന്', 'af'], IRE: ['അയർലൻഡ്', 'അയർലൻഡിന്', 'ie'], WIN: ['വെസ്റ്റ് ഇൻഡീസ്', 'വെസ്റ്റ് ഇൻഡീസിന്', ''], WI: ['വെസ്റ്റ് ഇൻഡീസ്', 'വെസ്റ്റ് ഇൻഡീസിന്', ''], SCO: ['സ്കോട്ട്ലൻഡ്', 'സ്കോട്ട്ലൻഡിന്', 'gb-sct'], NED: ['നെതർലൻഡ്സ്', 'നെതർലൻഡ്സിന്', 'nl'], NEP: ['നേപ്പാൾ', 'നേപ്പാളിന്', 'np'], USA: ['യുഎസ്എ', 'യുഎസ്എക്ക്', 'us'], UAE: ['യുഎഇ', 'യുഎഇക്ക്', 'ae'], NAM: ['നമീബിയ', 'നമീബിയക്ക്', 'na'], OMA: ['ഒമാൻ', 'ഒമാന്', 'om'] };
const ENGLISH = { India: 'IND', 'Sri Lanka': 'SL', Zimbabwe: 'ZIM', Australia: 'AUS', 'New Zealand': 'NZ', 'South Africa': 'SA', England: 'ENG', Pakistan: 'PAK', Bangladesh: 'BAN', Afghanistan: 'AFG', Ireland: 'IRE', 'West Indies': 'WIN', Scotland: 'SCO', Netherlands: 'NED', Nepal: 'NEP', 'United States': 'USA', 'United Arab Emirates': 'UAE', Namibia: 'NAM', Oman: 'OMA' };
const CITY = { Pune: 'പൂനെ', Kolkata: 'കൊൽക്കത്ത', Hyderabad: 'ഹൈദരാബാദ്', Mumbai: 'മുംബൈ', Nagpur: 'നാഗ്പൂർ', Chennai: 'ചെന്നൈ', Guwahati: 'ഗുവാഹത്തി', Bengaluru: 'ബെംഗളൂരു', Ahmedabad: 'അഹമ്മദാബാദ്', Rajkot: 'രാജ്കോട്ട്', Cuttack: 'കട്ടക്ക്', Delhi: 'ഡൽഹി', 'New Delhi': 'ഡൽഹി', Visakhapatnam: 'വിശാഖപട്ടണം', Thiruvananthapuram: 'തിരുവനന്തപുരം', Kochi: 'കൊച്ചി', Lucknow: 'ലഖ്നൗ', Ranchi: 'റാഞ്ചി', Indore: 'ഇൻഡോർ', Dubai: 'ദുബായ്', 'Abu Dhabi': 'അബുദാബി', Sharjah: 'ഷാർജ', Colombo: 'കൊളംബോ', Potchefstroom: 'പോച്ചെഫ്സ്ട്രൂം', London: 'ലണ്ടൻ' };
const TYPE = { T20I: 'ട്വന്റി20', ODI: 'ഏകദിനം', Test: 'ടെസ്റ്റ്' };
const team = (c) => TEAM[c] || [c, c, ''];

export function result(text) {
  const s = text.replace(/\s*\(.*$/, ''), dls = /DLS|D\/L/.test(text) ? ' (മഴനിയമം)' : '';
  const win = s.match(/^(.+?)(?: [Ww]omen)? won by (?:an )?(?:(innings) and )?(\d+) (run|wicket)s?/);
  if (win && ENGLISH[win[1]]) return `${team(ENGLISH[win[1]])[1]} ${win[2] ? 'ഇന്നിങ്സിനും ' : ''}${win[3]} ${win[4] === 'run' ? `റൺസ്${win[2] ? 'സിനും' : ''}` : 'വിക്കറ്റ്'} ജയം${dls}`.replace('റൺസ്സിനും', 'റൺസിനും');
  if (/drawn/i.test(s)) return 'മത്സരം സമനിലയിൽ';
  const over = s.match(/tied.*?\b(.+?) won the super over/i);
  if (/tied/i.test(s)) return over && ENGLISH[over[1].trim()] ? `${team(ENGLISH[over[1].trim()])[1]} സൂപ്പർ ഓവർ ജയം` : 'മത്സരം ടൈ';
  if (/no result|abandon/i.test(s)) return 'മത്സരം ഉപേക്ഷിച്ചു';
  return text;
}
const kind = (m) => `${m.women ? 'വനിതാ ' : ''}${m.no ? `${m.no}-ാം ` : ''}${TYPE[m.type]}`;
const day = (d, o = { day: 'numeric', month: 'long' }) => new Intl.DateTimeFormat('ml-IN', { ...o, timeZone: 'Asia/Kolkata', numberingSystem: 'latn' }).format(new Date(d));
const mark = (c) => (team(c)[2] ? flag(team(c)[2]) : `<span class="flag none" aria-hidden="true">${esc(c)}</span>`);

// Photos with somebody else at the right edge: show the left part only.
const LEFT = new Set(['/photos/player-d4d2a1c0f12b.jpg']);
// The player of the match, with small stumps and a ball standing in the corner of the photo.
function star(m) {
  const p = m.photo, bat = m.teams.map((t) => t.bat).find((b) => m.best && b.startsWith(m.best))?.slice(m.best.length).trim();
  const stumps = '<img class="stumps" src="/live/stumps.webp" alt="" width="256" height="280" loading="lazy" decoding="async">';
  if (!m.best) return `<div class="star bare">${stumps}</div>`;
  const name = `<figcaption><small>കളിയിലെ താരം</small><b>${esc(m.best)}</b>${bat ? `<span>${esc(bat)}</span>` : ''}</figcaption>`;
  return `<div class="star${p ? '' : ' bare'}"><figure>${p ? `<div class="print"><div class="shot${LEFT.has(p.src) ? ' left' : ''}"><img src="${esc(p.src)}" alt="${esc(m.best)}" width="${p.w}" height="${p.h}" loading="lazy" decoding="async"></div>${stumps}</div>` : stumps}${name}</figure>${p ? `<p class="by">ഫയൽ ചിത്രം: <a href="${esc(p.page)}" rel="noopener">${esc(p.credit)}</a>, ${p.licenseUrl ? `<a href="${esc(p.licenseUrl)}" rel="noopener license">${esc(p.license)}</a>` : esc(p.license)}</p>` : ''}</div>`;
}

export function cricketBox({ last, next }, now) {
  next = next.filter((m) => (m.ends || `${m.endDay}T23:59:59Z`) > now.toISOString());
  if (!last && !next.length) return '';
  const won = last && ENGLISH[last.result.match(/^(.+?)(?: [Ww]omen)? won by/)?.[1]];
  const src = (last || next[0]).source;
  return `<aside class="cricket" aria-labelledby="cricket"><h3 id="cricket">ക്രിക്കറ്റ് സ്കോർബോർഡ്</h3><div class="pitch">${last ? star(last) : ''}
${last ? `<div class="scores"><p class="meta">${kind(last)}, ${CITY[last.venue] || esc(last.venue)}, ${day(last.day)}</p>${last.teams.map((t) => `<p class="side${t.code === won ? ' won' : ''}">${mark(t.code)}<span class="tn">${esc(team(t.code)[0])}</span><span class="runs">${t.inns.map((n) => `<b data-count>${esc(n.r)}</b>`).join(' &amp; ')}${t.inns.length === 1 && t.inns[0].o ? `<small>${esc(t.inns[0].o)} ഓവർ</small>` : ''}</span>${t.bat ? `<span class="bat">${esc(t.bat)}</span>` : ''}</p>`).join('')}<p class="stamp"><span>${esc(result(last.result))}</span></p></div>` : ''}</div>
${next.length ? `<div class="next"><h4>അടുത്ത മത്സരങ്ങൾ</h4><ul>${next.map((m) => { const o = m.teams.find((t) => t.code !== 'IND')?.code; return `<li data-from="${m.at || m.day}" data-to="${m.ends || m.endDay}"${m.at ? ' data-timed' : ''}>${mark(o)}<span>${esc(team(o)[0])} <small>${kind(m)}, ${CITY[m.venue] || esc(m.venue)}</small></span><a${safeUrl(m.card) ? ` href="${esc(m.card)}" rel="noopener nofollow"` : ''}>${m.at ? day(m.at, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : day(m.day)}</a></li>`; }).join('')}</ul></div>` : ''}
<p class="note">വിവരങ്ങൾ: <a href="${esc(src)}" rel="noopener">Wikipedia</a>${last && safeUrl(last.card) ? `. <a href="${esc(last.card)}" rel="noopener nofollow">പൂർണ സ്കോർകാർഡ്</a>` : ''}</p></aside>`;
}

// The district and the hour are filled in by the browser from /weather.json.
export function weatherBox(w) {
  const known = PLACES.filter(([id]) => w.places[id]);
  return `<aside class="weather" aria-labelledby="wx" hidden><h3 id="wx">ഇന്നത്തെ കാലാവസ്ഥ</h3><div class="sky"><canvas aria-hidden="true"></canvas><label><span class="hide">സ്ഥലം തിരഞ്ഞെടുക്കുക</span><select>${known.map(([id, name]) => `<option value="${id}">${name}</option>`).join('')}</select></label><p class="deg"><b></b><span></span></p></div><p class="rainy" role="status"></p><ol class="hours"></ol><p class="note">പ്രവചനം: <a href="https://www.met.no/en" rel="noopener">MET Norway</a>, <a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener license">CC BY 4.0</a></p></aside>`;
}

export function calendarBox(now) {
  const today = istDate(now), f = (o) => new Intl.DateTimeFormat('ml-IN', { ...o, timeZone: 'Asia/Kolkata', numberingSystem: 'latn' }).format(now), k = kollavarsham(now), next = coming(today);
  if (!next.length) return '';
  return `<aside class="cal" aria-labelledby="cal"><h3 id="cal">ഇന്നത്തെ കലണ്ടർ</h3><div class="leafs"><div class="leaf" data-day="${today}"><p class="top"><b>${f({ month: 'long' })}</b> ${f({ year: 'numeric' })}</p><p class="num">${+today.slice(8)}</p><p class="wd">${f({ weekday: 'long' })}</p><p class="ml">${k.month} ${k.day} <small>കൊല്ലവർഷം ${k.year}</small></p><p class="hj">ഹിജ്റ ${hijri(now)}</p><p class="fest">${on(today).map((x) => x[1]).join(', ')}</p></div></div><h4>വരുന്ന വിശേഷദിനങ്ങൾ</h4><ul>${next.map((x) => `<li${x[2] ? ' class="off"' : ''}><span>${day(x[0], { day: 'numeric', month: 'short' })}</span><b>${x[1]}${x[3] ? '*' : ''}</b><em>${daysLeft(left(x[0], today))}</em></li>`).join('')}</ul><p class="note">ചുവപ്പ്: പൊതു അവധി.${next.some((x) => x[3]) ? ' * മാസപ്പിറവി അനുസരിച്ച് മാറാം.' : ''}</p></aside>`;
}

// The caption contest, filled in by static/caption.js.
export function captionBox(photo) {
  return `<section class="sec caption" id="caption" aria-labelledby="cp"><h2 id="cp">ചിരിക്കൊരു ക്യാപ്ഷൻ</h2><div class="won" hidden><img alt="ഇന്നലത്തെ ചിത്രം" loading="lazy"><div><h3>ഇന്നലത്തെ വിജയി</h3><blockquote></blockquote><p><cite dir="auto"></cite> <span class="hearts"></span></p></div></div>
<div class="contest"><figure class="snap"><img src="${photo.src}" width="${photo.w}" height="${photo.h}" alt="ഇന്നത്തെ മത്സരചിത്രം" loading="lazy"><figcaption><a href="${esc(photo.page)}" rel="noopener">ചിത്രം: ${esc(photo.by)}, CC BY 2.0</a></figcaption></figure>
<div><p class="soft">രസകരമായ ഒരു ക്യാപ്ഷൻ മലയാളത്തിൽ എഴുതൂ. കൂടുതൽ ♥ കിട്ടുന്നത് നാളെ ഇവിടെ വിജയിയായി വരും.</p><div class="write"></div><ol class="wall"></ol></div></div></section>`;
}

// Leaderboards, filled in by static/player.js.
export const boardBox = () => `<div class="ranks" hidden><div class="tabs" role="group" aria-label="ലീഡർബോർഡ്"><button type="button" aria-pressed="true">ഇന്ന്</button><button type="button" aria-pressed="false">ഈ ആഴ്ച</button><button type="button" aria-pressed="false">ആകെ</button></div><div class="lists">${[['day', 'ഇന്ന്'], ['week', 'ഈ ആഴ്ച'], ['all', 'ആകെ']].map(([k, n], i) => `<div data-rank="${k}"${i ? '' : ' class="on"'}><h3>${n}</h3><ol></ol></div>`).join('')}</div></div>`;
export const gamesBox = () => `<section class="sec arena" id="games" aria-labelledby="gm"><h2 id="gm">കളിക്കളം<a href="/play/">കളിക്കാം</a></h2><div class="promos"><a href="/play/#cricket"><img src="/arcade/cricket.webp" alt="" width="480" height="300" loading="lazy"><b>ക്രിക്കറ്റ്</b><small>ഒറ്റ വിക്കറ്റ്. എത്ര റൺസ് എടുക്കും?</small></a><a href="/play/#auto"><img src="/arcade/auto.webp" alt="" width="480" height="300" loading="lazy"><b>ഓട്ടോ ഓട്ടം</b><small>കുഴിയും പശുവും ബസും കടന്ന് എത്ര ദൂരം?</small></a></div>${boardBox()}</section>`;
export const playPage = () => `<h1 class="ptitle">കളിക്കളം</h1><p class="rules">എത്ര തവണയും കളിക്കാം; ദിവസത്തെ മികച്ച കളിയാണ് കണക്കാക്കുക. ക്രിക്കറ്റിൽ 2 റൺസിന് 1 പോയിന്റ്, ഓട്ടോയിൽ 20-ന് 1. ഓരോ കളിക്കും ദിവസം 50 പോയിന്റ് വരെ.</p>
<div class="you" role="status"><p>കളികൾ തുറക്കുന്നു…</p></div><noscript><p>കളിക്കാൻ JavaScript വേണം.</p></noscript>
<p class="hushed"><button type="button" class="mute" hidden></button></p><div class="yard"><section class="game" id="cricket" aria-labelledby="g1"><h2 id="g1">ക്രിക്കറ്റ്<span class="pts"></span></h2><div class="ground"></div></section>
<section class="game" id="auto" aria-labelledby="g2"><h2 id="g2">ഓട്ടോ ഓട്ടം<span class="pts"></span></h2><div class="ground"></div></section></div>
<section class="game" id="news" aria-labelledby="g3"><h2 id="g3">ചിരിക്കൊരു ക്യാപ്ഷൻ<span class="pts"></span></h2><p>ഇന്നത്തെ ചിത്രത്തിന് രസകരമായ ക്യാപ്ഷൻ എഴുതാം: വന്നാൽ 10 പോയിന്റ്, സൈൻ ഇൻ ചെയ്തവരുടെ ഓരോ ♥-നും 5. <a href="/#caption">ചിത്രം കാണാം</a></p></section>
<section class="game" id="ranks" aria-labelledby="g4"><h2 id="g4">ലീഡർബോർഡ്</h2>${boardBox()}</section><div class="account"></div>`;

// The helpful boxes (scripts/lib/daily.mjs chooses what is in them).
const ICON = {
  why: '<path d="M8 10h32a4 4 0 014 4v18a4 4 0 01-4 4H24l-9 8v-8H8a4 4 0 01-4-4V14a4 4 0 014-4z"/><path d="M19 19a5 5 0 119 3c-2 1.600-4 2.200-4 5M24 31v.5"/>',
  health: '<path d="M24 42S6 31 6 18.500A9.500 9.500 0 0124 14a9.500 9.500 0 0118 4.500C42 31 24 42 24 42z"/><path d="M11 25h8l3-6 5 11 3-5h7"/>',
  scam: '<path d="M24 6l20 35H4z"/><path d="M24 19v11M24 35v.5"/>',
  good: '<circle cx="24" cy="26" r="9"/><path d="M24 5v6M7 12l4.500 4.500M41 12l-4.500 4.500M3 28h6M39 28h6M10 42h28"/>',
  money: '<path d="M34 16c0-5-5-7-11-7S8 14 6 21c-3 0-3 7 0 8 1 3 3 5 5 6v6h6v-4h11v4h6v-6c4-3 6-7 6-11 0-3-2-6-6-8z"/><path d="M19 15h8M14 22v.5M40 22c3 0 4-2 4-4"/>',
  pravasi: '<path d="M6 30l36-14c3-1 3 4 0 5L15 33z"/><path d="M20 24L9 14l5-1 14 8M10 28l-6-6h4l7 5M10 41h28"/>',
};
export function helpBox([id, name, about], d, { url, h = 3, link = null } = {}) {
  const share = encodeURIComponent(`${name}: ${d.title}\n${url}#${id}`), H = `h${h}`;
  const from = d.wiki ? `<a href="${esc(d.wiki.url)}" rel="noopener">Wikipedia: ${esc(d.wiki.title)}</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="noopener license">CC BY-SA</a>` : d.source ? `<a href="${esc(safeUrl(d.source[1]))}" rel="noopener">${esc(d.source[0])}</a>` : '';
  return `<article class="help k-${id}" id="${id}"><header><svg viewBox="0 0 48 48" aria-hidden="true">${ICON[id]}</svg><p><b>${name}</b>${about}</p></header><${H}>${esc(d.title)}</${H}>${d.points ? `<dl>${d.points.map((p) => `<dt>${esc(p.q)}</dt><dd>${esc(p.a)}</dd>`).join('')}</dl>` : `<p class="body">${esc(d.text)}</p>`}${d.do ? `<p class="do"><b>ചെയ്യേണ്ടത്</b>${esc(d.do)}</p>` : ''}${link ? `<p class="full"><a href="${link}">വാർത്ത വായിക്കാം</a></p>` : ''}
<footer>${from ? `<p>ഉറവിടം: ${from}</p>` : ''}<a class="send-wa" href="https://wa.me/?text=${share}" rel="noopener">WhatsApp-ൽ അയക്കാം</a></footer></article>`;
}
export const helpSection = (boxes) => `<section class="sec helps" id="helps" aria-labelledby="hp"><h2 id="hp">അറിഞ്ഞിരിക്കാം<a href="/daily/">ഇന്നത്തെ 6 എണ്ണവും കാണാം</a></h2><div class="helpers">${boxes.join('')}</div></section>`;
