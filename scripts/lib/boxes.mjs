// The live boxes on the front page. Figures are printed at build time; static/live.js refreshes and animates them.
import { esc, safeUrl } from './text.mjs';
import { lineAd } from './ads.mjs';
import { arrow, change, GULF, LANDS, metals, moved, send, toRupees, yesterday } from '../../static/rates.js';
import { PLACES } from './weather.mjs';
import { kollavarsham, hijri } from '../../static/calendar.js';
import { shirt } from './shirt.mjs';
import { CITY, kind, team } from '../../static/teams.js';
import { coming, daysLeft, istDate, left, mark as sign, on } from '../../static/days.js';

export const flag = (code, name = '') => `<span class="flag f-${code}"${name ? ` role="img" aria-label="${name}"` : ' aria-hidden="true"'}>${'<i></i>'.repeat(10)}</span>`;
const when = (d, stamp) => `<time datetime="${d}">${stamp(d)}</time>`;

// A short silent loop on the paper's own colour, with soft edges. It plays only while in view, and can be stopped.
const film = (name, w, h, alt) => `<div class="film ${name}pic"><video src="/live/${name}.mp4" poster="/live/${name}.jpg" width="${w}" height="${h}" muted loop playsinline preload="none" role="img" aria-label="${alt}"></video><button type="button" class="stop" aria-label="ചലനം തുടങ്ങുക അല്ലെങ്കിൽ നിർത്തുക" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="a" d="M7 5h4v14H7zM13 5h4v14h-4z"/><path class="b" d="M8 5l12 7-12 7z"/></svg></button></div>`;

function line(days) {
  const v = days.map((d) => d.gold), lo = Math.min(...v), hi = Math.max(...v), W = 600, H = 90;
  const at = v.map((g, i) => [(i / (v.length - 1) * (W - 12) + 6).toFixed(1), (H - 8 - (g - lo) / (hi - lo || 1) * (H - 16)).toFixed(1)]);
  return `<svg class="line" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="fill" d="M${at.map((p) => p.join(' ')).join('L')}L${W - 6} ${H}L6 ${H}z"/><path class="ink" pathLength="1" d="M${at.map((p) => p.join(' ')).join('L')}"/></svg>`;
}

export function goldBox(m, stamp, ad = '') {
  const y = yesterday(m), g = change(m.gold, y?.gold), s = change(m.silver, y?.silver), month = change(m.gold, m.days[0]?.gold);
  return `<aside class="gold" aria-labelledby="gold">${film('gold', 800, 460, 'സ്വർണക്കട്ടികളും വെള്ളിക്കട്ടിയും കറങ്ങുന്ന സ്വർണനാണയവും')}
<div class="goldtext"><h2 id="gold">ഇന്നത്തെ സ്വർണം, വെള്ളി</h2>${ad}<p class="moves">സ്വർണം <b class="${arrow(g)}" data-move="gold">${moved(g)}</b> വെള്ളി <b class="${arrow(s)}" data-move="silver">${moved(s)}</b> <span>ഇന്നലത്തെ വിലയിൽ നിന്ന്</span></p>
<table><thead><tr><td></td><th scope="col">പവൻ <small>22K, 8 ഗ്രാം</small></th><th scope="col">ഗ്രാം <small>22K</small></th><th scope="col">ഗ്രാം <small>24K</small></th><th scope="col">വെള്ളി <small>ഗ്രാം</small></th></tr></thead><tbody>${LANDS.map(([c, f, name, sign]) => `<tr><th scope="row">${flag(f)}<span>${name}</span></th>${metals(m, c, sign).map((v, i) => `<td data-metal="${c} ${i}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table>
${m.days.length > 5 ? `<figure class="month">${line(m.days)}<figcaption>ഒരു മാസത്തെ സ്വർണവില <b class="${arrow(month)}">${moved(month)}</b></figcaption></figure>` : ''}
<p class="note">അന്താരാഷ്ട്ര വിപണിവില. ഇന്ത്യയിലെ കടകളിൽ ഇറക്കുമതി തീരുവ, GST, പണിക്കൂലി എന്നിവ കൂടി ചേരുന്നതിനാൽ വില ഇതിലും കൂടും. ${when(m.at, stamp)}. <a href="https://xaus.com" rel="noopener">xaus.com</a></p></div></aside>`;
}

export function moneyBoard(m, stamp) {
  const y = yesterday(m), t = send(m);
  return `<aside class="board" aria-labelledby="money"><h3 id="money">ഇന്ന് എത്ര രൂപ കിട്ടും?</h3><ul>${GULF.map(([c, f, name]) => { const v = toRupees(m, c), pc = change(v, y && toRupees(y, c)); return `<li>${flag(f)}<span class="cur"><b>1 ${c}</b>${name}</span><span class="flaps" data-rate="${c}">${v.toFixed(2)}</span><em class="${arrow(pc)}" data-move="${c}">${moved(pc)}</em></li>`; }).join('')}</ul><div class="send ${t.way}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 9h-5v9H9v-9H4z"/></svg><span>1,000 ദിർഹം ഇന്ന് നാട്ടിലേക്ക് അയച്ചാൽ <b data-send="now">${t.now}</b><span data-send="words">${t.words}</span></span></div><p>${when(m.at, stamp)}. മാറ്റം ഇന്നലത്തേതിൽ നിന്ന്. ബാങ്കുകളും എക്സ്ചേഞ്ചുകളും നൽകുന്ന നിരക്ക് അല്പം കുറയും.</p></aside>`;
}

const ENGLISH = { India: 'IND', 'Sri Lanka': 'SL', Zimbabwe: 'ZIM', Australia: 'AUS', 'New Zealand': 'NZ', 'South Africa': 'SA', England: 'ENG', Pakistan: 'PAK', Bangladesh: 'BAN', Afghanistan: 'AFG', Ireland: 'IRE', 'West Indies': 'WIN', Scotland: 'SCO', Netherlands: 'NED', Nepal: 'NEP', 'United States': 'USA', 'United Arab Emirates': 'UAE', Namibia: 'NAM', Oman: 'OMA' };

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
const day = (d, o = { day: 'numeric', month: 'long' }) => new Intl.DateTimeFormat('ml-IN', { ...o, timeZone: 'Asia/Kolkata', numberingSystem: 'latn' }).format(new Date(d));
const mark = (c) => (team(c)[2] ? flag(team(c)[2]) : `<span class="flag none" aria-hidden="true">${esc(c)}</span>`);

// Photos with somebody else at the right edge: show the left part only.
const LEFT = new Set(['/photos/player-d4d2a1c0f12b.jpg']);
// The player of the match, with small stumps and a ball in the corner. Without a free photo: a team shirt with the name on it.
function star(m) {
  const p = m.photo, bat = m.teams.map((t) => t.bat).find((b) => m.best && b.startsWith(m.best))?.slice(m.best.length).trim();
  const stumps = '<img class="stumps" src="/live/stumps.webp" alt="" width="256" height="280" loading="lazy" decoding="async">';
  const side = m.bestTeam || m.teams.find((t) => m.best && t.bat.startsWith(m.best))?.code;
  if (!m.best) return `<div class="star bare">${stumps}</div>`;
  const name = `<figcaption><small>കളിയിലെ താരം</small><b>${esc(m.best)}</b>${bat ? `<span>${esc(bat)}</span>` : ''}</figcaption>`;
  return `<div class="star"><figure>${p ? `<div class="print"><div class="shot${LEFT.has(p.src) ? ' left' : ''}"><img src="${esc(p.src)}" alt="${esc(m.best)}" width="${p.w}" height="${p.h}" loading="lazy" decoding="async"></div>${stumps}</div>` : `<div class="hung">${shirt(m.best, side, m.type)}${stumps}</div>`}${name}</figure>${p ? `<p class="by">ഫയൽ ചിത്രം: <a href="${esc(p.page)}" rel="noopener">${esc(p.credit)}</a>, ${p.licenseUrl ? `<a href="${esc(p.licenseUrl)}" rel="noopener license">${esc(p.license)}</a>` : esc(p.license)}</p>` : ''}</div>`;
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
  return `<aside class="cal" aria-labelledby="cal"><h3 id="cal">ഇന്നത്തെ കലണ്ടർ</h3><div class="leafs"><div class="leaf" data-day="${today}"><p class="top"><b>${f({ month: 'long' })}</b> ${f({ year: 'numeric' })}</p><p class="num">${+today.slice(8)}</p><p class="wd">${f({ weekday: 'long' })}</p><p class="ml">${k.month} ${k.day} <small>കൊല്ലവർഷം ${k.year}</small></p><p class="hj">ഹിജ്റ ${hijri(now)}</p><p class="fest">${on(today).map((x) => x[1]).join(', ')}</p></div></div><h4>വരുന്ന വിശേഷദിനങ്ങൾ</h4><ul>${next.map((x) => `<li${x[2] ? ' class="off"' : ''}><span>${day(x[0], { day: 'numeric', month: 'short' })}</span><b>${x[1]}${sign(x)}</b><em>${daysLeft(left(x[0], today))}</em></li>`).join('')}</ul><p class="note">ചുവപ്പ്: പൊതു അവധി.${next.some((x) => x[3] === 1) ? ' * മാസപ്പിറവി അനുസരിച്ച് മാറാം.' : ''}${next.some((x) => x[3] === 2) ? ' † പ്രതീക്ഷിക്കുന്ന തീയതി.' : ''}</p></aside>`;
}

// The reader's district (static/mine.js) and days in a row (static/streak.js), above the front stories.
export const mineBox = (districts) => `<div class="yours"><section class="mine-box" aria-label="എന്റെ ജില്ല" hidden><p class="mine-head"><label for="mine">എന്റെ ജില്ല</label><select id="mine"><option value="">തിരഞ്ഞെടുക്കൂ</option>${districts.map((d) => `<option value="${d.id}">${d.name}</option>`).join('')}</select><span class="mine-sky" role="status"></span></p><p class="mine-ask">ഒരിക്കൽ തിരഞ്ഞെടുത്താൽ നിങ്ങളുടെ ജില്ലയിലെ വാർത്തയും കാലാവസ്ഥയും എന്നും ആദ്യം കാണാം.</p><div class="mine-out"></div></section><section class="streak" aria-label="മുടങ്ങാതെ വായന" hidden></section></div>`;

// The guesses, filled in by static/guess.js.
export const guessBox = () => `<section class="sec guess" id="predict" aria-labelledby="gs"><h2 id="gs">പ്രവചിക്കൂ</h2><p class="soft">ശരിയായാൽ പോയിന്റ് ലീഡർബോർഡിൽ ചേരും. സമയം തീരുംവരെ ഉത്തരം മാറ്റാം.</p><div class="asks"><p>ചോദ്യങ്ങൾ തുറക്കുന്നു…</p></div><div class="signup"></div><ul class="past" hidden></ul></section>`;
// The hidden object of the day (static/hunt.js), and today's two games: static/place.js and static/dialect.js.
export const huntBox = () => '<section class="hunt" aria-label="ഒളിച്ചിരിക്കുന്നത് കണ്ടുപിടിക്കൂ" hidden></section>';
export const todayBox = (districts) => { const names = esc(JSON.stringify(Object.fromEntries(districts.map((d) => [d.id, d.name])))); return `<section class="sec" id="today" aria-labelledby="tg"><h2 id="tg">ഇന്നത്തെ കളികൾ</h2><div class="tgames"><article class="tgame place" data-districts="${names}"><p>തുറക്കുന്നു…</p></article><article class="tgame dialect" data-districts="${names}"><p>തുറക്കുന്നു…</p></article></div></section>`; };
// Local problems, filled in by static/report.js.
export const reportBox = (districts) => `<section class="sec report" id="problems" aria-labelledby="pr"><h2 id="pr">നാട്ടിലെ പ്രശ്നം</h2><div class="civic"><div><p class="soft">പൊട്ടിയ റോഡ്, കിട്ടാത്ത വെള്ളം, കത്താത്ത വിളക്ക്: നിങ്ങളുടെ നാട്ടിലെ പ്രശ്നം അറിയിക്കൂ. എഡിറ്റർ വായിച്ച ശേഷമേ പ്രസിദ്ധീകരിക്കൂ.</p><div class="write"></div></div>
<div><label class="where"><span>ജില്ല</span><select><option value="">എല്ലാ ജില്ലകളും</option>${districts.map((d) => `<option value="${d.id}">${d.name}</option>`).join('')}</select></label><ol class="wall"></ol></div></div></section>`;
// The reader's photo of the day (play/snaps.mjs). static/snap.js puts the photo in place of the invitation.
export const photoBox = () => `<section class="sec snap" id="photo" aria-labelledby="ph"><h2 id="ph">ഇന്നത്തെ ഫോട്ടോ</h2><div class="snap-in"><div class="snap-empty"><p>ഇന്നത്തെ ഫോട്ടോ നിങ്ങളുടേതാകട്ടെ.</p><p>കേരളത്തിലോ ഗൾഫിലോ നിങ്ങൾ എടുത്ത ഒരു ഫോട്ടോ അയക്കൂ. തിരഞ്ഞെടുത്താൽ നിങ്ങളുടെ പേരോടെ ഇവിടെ കാണാം.</p><a class="go" href="/photo/">ഫോട്ടോ അയക്കാം</a></div></div></section>`;
export const photoPage = () => `<h1 class="ptitle">ഇന്നത്തെ ഫോട്ടോ</h1><div class="snap-page"><p>കേരളത്തിലോ ഗൾഫിലോ നിങ്ങൾ എടുത്ത ഒരു ഫോട്ടോ അയക്കൂ. എഡിറ്റർ തിരഞ്ഞെടുത്താൽ ഒരു ദിവസം മുൻപേജിൽ നിങ്ങളുടെ പേരോടെ കാണാം.</p>
<ul class="snap-rules"><li>നിങ്ങൾ തന്നെ എടുത്ത യഥാർഥ ഫോട്ടോ മാത്രം. AI ചിത്രവും ഇന്റർനെറ്റിൽ നിന്നെടുത്തതും വേണ്ട.</li><li>തിരിച്ചറിയാവുന്ന കുട്ടികളുള്ള ഫോട്ടോ അയക്കരുത്. മുതിർന്നവരുണ്ടെങ്കിൽ അവരുടെ സമ്മതം വാങ്ങുക.</li><li>വീട്ടുവിലാസം, ഫോൺ നമ്പർ, വണ്ടി നമ്പർ എന്നിവ കാണരുത്.</li></ul>
<div class="snap-form"><p>തുറക്കുന്നു…</p></div><section class="snap-mine" hidden><h2>നിങ്ങൾ അയച്ചവ</h2><ol></ol></section></div>`;
export const approvePage = (districts) => `<h1 class="ptitle">പരിശോധിക്കാൻ</h1><div class="approve" data-districts="${esc(JSON.stringify(Object.fromEntries(districts.map((d) => [d.id, d.name]))))}"><p>തുറക്കുന്നു…</p></div>`;

// Where the editor writes stories. static/write.js opens it for editors only.
export const writePage = (sections, districts) => `<h1 class="ptitle">വാർത്ത എഴുതാം</h1><div class="desk-w"><p class="wait">തുറക്കുന്നു…</p>
<form hidden novalidate><p class="now" hidden></p>
<label>തലക്കെട്ട്<input name="title" maxlength="140" autocomplete="off"></label>
<label>വാർത്ത<small>എന്ത്, എവിടെ, എപ്പോൾ എന്ന് ആദ്യ വരിയിൽ. പുതിയ ഖണ്ഡികയ്ക്ക് Enter അമർത്തുക.</small><textarea name="body" rows="12" maxlength="20000"></textarea></label>
<div class="two"><label>വിഭാഗം<select name="section">${sections.map((s) => `<option value="${s.id}">${s.name}</option>`).join('')}</select></label>
<label class="dist" hidden>ജില്ല<select name="district"><option value="">തിരഞ്ഞെടുക്കൂ</option>${districts.map((d) => `<option value="${d.id}">${d.name}</option>`).join('')}</select></label></div>
<label>ഫോട്ടോ<small>നിങ്ങൾ എടുത്തതോ അനുവാദം കിട്ടിയതോ മാത്രം. വേണമെങ്കിൽ മതി.</small><input name="photo" type="file" accept="image/*"></label>
<div class="shot" hidden><img alt="ചേർത്ത ഫോട്ടോ"><button type="button" class="drop">ഫോട്ടോ മാറ്റുക</button></div>
<div class="two"><label>ഫോട്ടോ എടുത്തത്<input name="photoBy" maxlength="40" autocomplete="off"></label><label>എഴുതിയത്<small>ഒഴിച്ചിട്ടാൽ പേര് കാണിക്കില്ല</small><input name="by" maxlength="40" autocomplete="off"></label></div>
<label class="tick-w"><input name="top" type="checkbox">പ്രധാന വാർത്ത (ഒന്നാം പേജിൽ മുകളിൽ വരാൻ കൂടുതൽ സാധ്യത)</label>
<p class="say" role="alert"></p><p class="acts"><button class="go">പ്രസിദ്ധീകരിക്കാം</button><button type="button" class="keep">ഡ്രാഫ്റ്റ് സൂക്ഷിക്കാം</button><button type="button" class="new">പുതിയത് എഴുതാം</button></p></form>
<section class="mine-w" hidden><h2>നിങ്ങളുടെ വാർത്തകൾ</h2><ol></ol></section></div>`;

// Visitor numbers for the editor, filled in by static/visitors.js.
export const visitorsPage = () => '<h1 class="ptitle">സന്ദർശകർ</h1><div class="visitors"><p>തുറക്കുന്നു…</p></div>';

// Leaderboards, filled in by static/player.js.
export const boardBox = () => `<div class="ranks" hidden><div class="tabs" role="group" aria-label="ലീഡർബോർഡ്"><button type="button" aria-pressed="true">ഇന്ന്</button><button type="button" aria-pressed="false">ഈ ആഴ്ച</button><button type="button" aria-pressed="false">ആകെ</button></div><div class="lists">${[['day', 'ഇന്ന്'], ['week', 'ഈ ആഴ്ച'], ['all', 'ആകെ']].map(([k, n], i) => `<div data-rank="${k}"${i ? '' : ' class="on"'}><h3>${n}</h3><ol></ol></div>`).join('')}</div></div>`;
export const gamesBox = () => `<section class="sec arena" id="games" aria-labelledby="gm"><h2 id="gm">കളിക്കളം<a href="/play/">കളിക്കാം</a></h2><div class="promos"><a href="/play/#cricket"><img src="/arcade/cricket.webp" alt="" width="480" height="300" loading="lazy"><b>ക്രിക്കറ്റ്</b><small>5 ഓവർ, ഒറ്റ വിക്കറ്റ്. സെഞ്ച്വറി അടിക്കുമോ?</small></a><a href="/play/#auto"><img src="/arcade/auto.webp" alt="" width="480" height="300" loading="lazy"><b>ഓട്ടോ ഓട്ടം</b><small>കുഴിയും പശുവും ബസും കടന്ന് എത്ര ദൂരം?</small></a></div>${boardBox()}</section>`;
export const playPage = (districts, sponsor, rider) => `<h1 class="ptitle">കളിക്കളം</h1><p class="rules">എത്ര തവണയും കളിക്കാം; ദിവസത്തെ മികച്ച കളിയാണ് കണക്കാക്കുക. ക്രിക്കറ്റിൽ 2 റൺസിന് 1 പോയിന്റ്, ഓട്ടോയിൽ 40-ന് 1. ഓരോ കളിക്കും ദിവസം 50 പോയിന്റ് വരെ.</p>
<div class="you" role="status"><p>കളികൾ തുറക്കുന്നു…</p></div><noscript><p>കളിക്കാൻ JavaScript വേണം.</p></noscript>
<section class="dare" hidden aria-live="polite"></section>
<section class="streak" aria-label="മുടങ്ങാതെ വായന" hidden></section><p class="hushed"><button type="button" class="mute" hidden></button></p><div class="yard"><section class="game" id="cricket"${sponsor ? ` data-ad="${esc(sponsor.name)}"` : ''} aria-labelledby="g1"><h2 id="g1">ക്രിക്കറ്റ്<span class="pts"></span></h2><div class="ground"></div>${lineAd(sponsor)}</section>
<section class="game" id="auto"${rider ? ` data-ad="${esc(rider.name)}"` : ''} aria-labelledby="g2"><h2 id="g2">ഓട്ടോ ഓട്ടം<span class="pts"></span></h2><div class="ground"></div>${lineAd(rider)}</section></div>
<section class="game" id="guess" aria-labelledby="g3"><h2 id="g3">പ്രവചിക്കൂ<span class="pts"></span></h2><p>ഇന്ത്യയുടെ അടുത്ത കളിയിലെ വിജയി: 25 പോയിന്റ്. അടുത്ത ദിവസത്തെ സ്വർണവില: 50 പോയിന്റ് വരെ. <a href="/#predict">പ്രവചിക്കാം</a></p></section>
<section class="game" id="daily3" aria-labelledby="g6"><h2 id="g6">ഇന്നത്തെ കളികൾ<span class="pts"></span></h2><p>ഇത് എവിടെ? (30 പോയിന്റ് വരെ), നാട്ടുഭാഷ (30), പേജിൽ ഒളിച്ചിരിക്കുന്നത് (20). മുൻപേജിൽ ദിവസവും പുതിയത്. <a href="/#today">കളിക്കാം</a></p></section>
<section class="game" id="ranks" aria-labelledby="g4"><h2 id="g4">ലീഡർബോർഡ്</h2>${boardBox()}</section>
<section class="game" id="war" aria-labelledby="g5"><h2 id="g5">ജില്ലാപ്പോര്</h2><p>ഓരോ ജില്ലയിലെയും മികച്ച 10 പേരുടെ ഈ ആഴ്ചത്തെ പോയിന്റ് കൂട്ടിയാണ് സ്ഥാനം. എല്ലാ തിങ്കളാഴ്ചയും പുതിയ പോര്.</p><div class="home"><label for="home">നിങ്ങൾ ഏതു ജില്ലയ്ക്കു വേണ്ടി കളിക്കും?</label><select id="home" disabled><option value="">ജില്ല തിരഞ്ഞെടുക്കൂ</option>${districts.map((d) => `<option value="${d.id}">${d.name}</option>`).join('')}</select><small role="status"></small></div><ol class="war"></ol></section><div class="account"></div>`;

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
export const helpSection = (boxes) => `<section class="sec helps" id="helps" aria-labelledby="hp"><h2 id="hp">അറിഞ്ഞിരിക്കാം<a href="/daily/">ആറും കാണാം</a></h2><div class="helpers">${boxes.join('')}</div></section>`;
