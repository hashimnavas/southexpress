// Draws the people, animals and things of the daily cartoon as SVG. Everything is on a square of 1080 by 1080.
export const INK = '#1f191b';
const st = (w = 5, f = 'none') => `fill="${f}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
export const path = (d, f = 'none', w = 5) => `<path d="${d}" ${st(w, f)}/>`;
export const oval = (x, y, rx, ry = rx, f = '#fff', w = 5) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${st(w, f)}/>`;
export const box = (x, y, w, h, f = '#fff', r = 6, s = 5) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${st(s, f)}/>`;
export const at = (x, y, s, t, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">${t}</g>`;
export const flip = (x, y, s, t) => `<g transform="translate(${x} ${y}) scale(${-s} ${s})">${t}</g>`;
export const words = (x, y, size, t, f = INK, turn = 0) => `<text x="${x}" y="${y}" transform="rotate(${turn} ${x} ${y})" text-anchor="middle" font-family="Anek" font-weight="750" font-size="${size}" fill="${f}">${t}</text>`;
const SKIN = { a: '#c98f62', b: '#a86f47', c: '#e0ab7d', d: '#8a5836' };

// Two bones from shoulder to hand.
function arm([sx, sy], [hx, hy], bend, skin, sleeve, long) {
  const L = 92, dx = hx - sx, dy = hy - sy, d = Math.min(Math.hypot(dx, dy), L * 2 - 1) || 1, u = [dx / Math.hypot(dx, dy), dy / Math.hypot(dx, dy)];
  const k = Math.sqrt(L * L - d * d / 4) * bend, ex = sx + u[0] * d / 2 - u[1] * k, ey = sy + u[1] * d / 2 + u[0] * k, ax = sx + u[0] * d, ay = sy + u[1] * d;
  const line = `M${sx} ${sy}L${ex} ${ey}L${ax} ${ay}`, m = long ? 0.86 : 0, cx = long ? ex + (ax - ex) * m : sx + (ex - sx) * 0.72, cy = long ? ey + (ay - ey) * m : sy + (ey - sy) * 0.72;
  const s = (p, w, c) => `<path d="${p}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const cloth = long ? `M${sx} ${sy}L${ex} ${ey}L${cx} ${cy}` : `M${sx} ${sy}L${cx} ${cy}`;
  return s(line, 42, INK) + s(line, 32, skin) + s(cloth, 54, INK) + s(cloth, 44, sleeve) + oval(ax, ay, 23, 21, skin) + path(`M${ax - 6} ${ay - 12}q12 8 6 24`, 'none', 3.5);
}

const HAIR = {
  short: (c) => path('M-84 -440C-96 -540 -40 -560 6 -552C70 -556 100 -510 84 -440C78 -480 60 -496 44 -500C10 -488 -30 -490 -56 -502C-72 -486 -80 -470 -84 -440Z', c),
  curly: (c) => path('M-86 -436c-26 -16 -22 -50 -2 -58c-8 -34 26 -52 46 -44c14 -26 54 -26 66 -4c30 -12 60 12 52 40c26 12 26 50 8 66c-4 -30 -20 -46 -40 -52c-30 10 -70 10 -92 -2c-18 10 -32 26 -38 54z', c),
  bald: (c) => path('M-84 -420c-22 -14 -20 -54 2 -62c4 20 2 40 -2 62z', c) + path('M84 -420c22 -14 20 -54 -2 -62c-4 20 -2 40 2 62z', c) + path('M-20 -522q18 -14 40 -2', 'none', 4),
  bun: (c) => oval(-70, -520, 40, 36, c) + path('M-86 -420C-104 -530 -50 -560 4 -556C66 -558 104 -520 86 -420C82 -470 50 -494 6 -520C-40 -500 -80 -470 -86 -420Z', c),
  long: (c) => path('M-86 -430C-104 -530 -50 -562 4 -558C66 -560 104 -522 88 -430C96 -380 100 -340 92 -310C80 -330 82 -390 78 -430C74 -474 50 -494 14 -516C-30 -500 -72 -474 -80 -430C-80 -390 -76 -330 -96 -300C-110 -340 -98 -390 -86 -430Z', c),
  child: (c) => path('M-84 -446C-90 -540 -40 -556 0 -556C10 -576 24 -574 22 -554C74 -552 96 -510 84 -446C60 -486 20 -494 -8 -494C-40 -490 -70 -480 -84 -446Z', c),
  plaits: (c) => path('M-80 -420q-50 20 -44 90q30 6 38 -20z', c) + path('M80 -420q50 20 44 90q-30 6 -38 -20z', c) + oval(-108, -334, 12, 12, '#c22336') + oval(108, -334, 12, 12, '#c22336') + path('M-86 -430C-100 -530 -50 -556 0 -556C60 -556 102 -526 86 -430C74 -480 40 -500 0 -522C-40 -500 -76 -480 -86 -430Z', c),
};
const MOUTH = {
  happy: 'M-30 -385q30 30 60 0', smug: 'M-24 -380q30 10 50 -12', sad: 'M-26 -370q26 -26 54 0', flat: 'M-26 -378h52', wavy: 'M-32 -378q10 -12 20 0t20 0t22 0',
};
const OPEN = { grin: 'M-38 -394q38 12 78 0q-6 44 -40 44q-32 0 -38 -44z', shock: 'M-18 -374a18 24 0 1 1 36 0a18 24 0 1 1 -36 0z', shout: 'M-30 -386q34 -20 62 0q6 38 -30 40q-34 0 -32 -40z', cry: 'M-32 -360q32 -40 66 0q-32 14 -66 0z' };
const BROWS = { happy: [-6, 0], smug: [-10, 4], sad: [8, -8], flat: [0, 0], wavy: [8, -8], grin: [-8, 0], shock: [-18, 0], shout: [6, 10], cry: [6, -10], sleep: [0, 0] };

function face(o) {
  const g = o.look ?? 1, skin = SKIN[o.skin || 'a'], [lift, tilt] = BROWS[o.mood] || [0, 0], hairC = o.hairC || '#2a2022', x = g * 8;
  const eye = (ex, side) => (o.mood === 'sleep' ? path(`M${ex - 18} -442q18 14 36 0`) : oval(ex, -446, 21, o.mood === 'shock' ? 27 : 23, '#fff', 4) + `<circle cx="${ex + g * 8}" cy="${-444 + (o.down || 0)}" r="9.5" fill="${INK}"/>${o.woman ? path(`M${ex + side * 14} -464l${side * 14} -10`, 'none', 4) : ''}`) + path(`M${ex - 20} ${-482 + lift - side * -tilt}L${ex + 20} ${-482 + lift - side * tilt}`, 'none', o.old || o.woman ? 6 : 9);
  return oval(-g * 80, -430, 17, 23, skin) + path('M-82 -450C-88 -540 88 -540 84 -450C88 -370 50 -326 2 -326C-48 -326 -88 -370 -82 -450Z', skin) + (g > 0 ? '' : '')
    + `<path d="M${-g * 74} -470C${-g * 80} -380 ${-g * 44} -336 0 -332C${-g * 40} -350 ${-g * 54} -390 ${-g * 54} -470Z" fill="#0002"/>`
    + eye(x - 32, -1) + eye(x + 32, 1)
    + path(`M${x + g * 2} -436q${g * 34} 26 ${g * 6} 36q${-g * 10} 2 ${-g * 16} -5`, skin)
    + (OPEN[o.mood] ? `<g transform="translate(${x} 0)">${path(OPEN[o.mood], '#6e1722')}${o.mood === 'grin' ? '<path d="M-34 -391q36 10 70 0l-3 12q-32 8 -64 0z" fill="#fff"/>' : ''}</g>` : `<g transform="translate(${x} 0)">${path(MOUTH[o.mood === 'sleep' ? 'flat' : o.mood || 'happy'], 'none', 6)}</g>`)
    + (o.mo ? `<g transform="translate(${x} ${OPEN[o.mood] ? -6 : 0})">${path('M0 -402C-14 -412 -40 -404 -54 -386C-34 -388 -14 -388 0 -394C14 -388 34 -388 54 -386C40 -404 14 -412 0 -402Z', o.old ? '#d8d2c8' : hairC, 4)}</g>` : '')
    + HAIR[o.hair || 'short'](hairC)
    + (o.glasses ? `<g transform="translate(${x} 0)" fill="#ffffff55" stroke="${INK}" stroke-width="5"><circle cx="-34" cy="-444" r="30"/><circle cx="34" cy="-444" r="30"/><path d="M-6 -448q6 -6 12 0" fill="none"/></g>` : '')
    + (o.tears ? path(`M${x - 44} -418q-14 24 0 30q14 -6 0 -30z`, '#8cc4dc', 3) + path(`M${x + 44} -414q-14 24 0 30q14 -6 0 -30z`, '#8cc4dc', 3) : '')
    + (o.sweat ? path('M92 -510q-14 22 0 28q14 -6 0 -28z', '#8cc4dc', 3) + path('M104 -460q-10 18 0 22q10 -4 0 -22z', '#8cc4dc', 3) : '');
}

// legs: mundu, lungi, pants, saree, skirt, shorts. sit: knees forward, seat 170 above the ground.
export function person(o) {
  o = { skin: 'acb'[Math.round(o.x / 10) % 3], ...o };
  const skin = SKIN[o.skin || 'a'], top = o.top || '#d9a441', g = o.look ?? 1, R = o.R || [112, -178], L = o.L || [-112, -178], legs = o.legs || 'mundu', w = o.fat ? 1.25 : 1, sx = 64 * w;
  const cloth = { mundu: '#f6f0e2', lungi: '#5b86a3', pants: '#46526b', saree: o.saree || '#a8324a', skirt: o.saree || '#7a4a86', shorts: '#46526b' }[legs];
  const foot = (x) => path(`M${x - 16} -8q${g * 2} -14 16 -14q22 0 ${g > 0 ? 44 : 20} 12q4 14 -8 14h-46q-10 -2 -6 -12z`, skin);
  let low;
  if (o.sit) low = foot(g * 66) + path(`M${g * 20} -150L${g * 26} -20H${g * 96}L${g * 100} -150Z`, cloth) + foot(g * 100) + path(`M${-60 * w * g} -190L${-54 * w * g} -120L${g * 60} -118L${g * 66} -14L${g * 138} -14L${g * 142} -176Q${g * 120} -200 ${g * 60} -196Z`, cloth) + (legs === 'mundu' ? path(`M${g * 68} -34h${g * 68}`, 'none', 8).replace(INK, '#c79a35') : '');
  else if (legs === 'pants' || legs === 'shorts') { const b = legs === 'shorts' ? -90 : -14; low = (legs === 'shorts' ? path(`M-44 -100V-10M44 -100V-10`, 'none', 40) + path(`M-44 -100V-12M44 -100V-12`, 'none', 30).replace(INK, skin) : '') + foot(-40) + foot(40) + path(`M${-58 * w} -190L${-64 * w} ${b}H-14L0 -120L14 ${b}H${64 * w}L${58 * w} -190Z`, cloth); }
  else low = foot(-34) + foot(36) + path(`M${-60 * w} -195C${-72 * w} -120 -76 -60 -78 ${legs === 'lungi' ? -40 : -18}H78C76 -60 ${72 * w} -120 ${60 * w} -195Z`, cloth) + (legs === 'mundu' ? `<path d="M-76 -28H76" stroke="#c79a35" stroke-width="9"/><path d="M10 -190Q24 -100 14 -34" stroke="${INK}" stroke-width="3.5" fill="none"/>` : legs === 'lungi' ? '<path d="M-68 -90H70M-72 -140H66M-34 -190V-42M6 -190V-42M42 -190V-42" stroke="#f0e6cf" stroke-width="5" opacity=".7"/>' : '<path d="M-20 -190Q-34 -100 -30 -22M14 -190Q22 -100 18 -22M-76 -34H76" stroke="#e5b84c" stroke-width="5" fill="none"/>');
  const body = path(`M${-sx} -322Q0 -350 ${sx} -322L${66 * w} -250Q${72 * w} -210 ${62 * w} -178H${-62 * w}Q${-72 * w} -210 ${-66 * w} -250Z`, top)
    + (legs === 'saree' ? path(`M${-60 * w} -326L${-14} -336Q50 -250 ${66 * w} -178H${-6 * w}Q-20 -270 ${-60 * w} -326Z`, cloth) + '<path d="M-22 -330Q40 -250 58 -180" stroke="#e5b84c" stroke-width="5" fill="none"/>' : o.plain ? '' : path('M-22 -338L2 -308L26 -338M2 -308V-182', 'none', 4))
    + (o.towel ? path(`M${-sx - 4} -330Q-30 -350 -24 -330L-20 -220H-58Z`, '#f3ead2', 4) + '<path d="M-56 -236H-22" stroke="#a8324a" stroke-width="7"/>' : '') + (o.coat ? path('M-30 -340L-6 -240V-180M34 -340L10 -240V-180', 'none', 5) : '');
  const neck = `<path d="M-22 -350V-318Q2 -300 26 -318V-350Z" ${st(5, skin)}/>`;
  const back = arm([g > 0 ? -sx + 8 : sx - 8, -300], g > 0 ? L : R, g > 0 ? (o.bL ?? 1) : (o.bR ?? -1), skin, top, o.long);
  const front = arm([g > 0 ? sx - 8 : -sx + 8, -300], g > 0 ? R : L, g > 0 ? (o.bR ?? -1) : (o.bL ?? 1), skin, top, o.long);
  const k = o.s || 1.12;
  return `<g transform="translate(${o.x} ${o.y ?? 1000}) scale(${k})">${o.sit ? '' : '<ellipse cx="6" cy="2" rx="104" ry="13" fill="#0002"/>'}${o.behind || ''}${low}${neck}${body}${back}${front}${at(0, 0, 1, `<g transform="rotate(${o.nod || 0} 0 -330)">${face(o)}</g>`)}${o.over || ''}</g>`;
}

const leaf = (x, y, a, l, c = '#4f7d4a') => at(x, y, 1, path(`M0 0Q${l * 0.5} -${l * 0.34} ${l} ${l * 0.16}Q${l * 0.5} ${l * 0.02} 0 0Z`, c, 4), a);
export const palm = (x, y, h, s = 1) => path(`M${x - 16 * s} ${y}Q${x - 6} ${y - h / 2} ${x + 14} ${y - h}L${x + 32} ${y - h}Q${x + 22 * s} ${y - h / 2} ${x + 24 * s} ${y}Z`, '#a98b63') + Array.from({ length: Math.floor(h / 44) }, (_, i) => `<path d="M${x - 2 + i * 1.5} ${y - 30 - i * 44}q12 8 24 0" stroke="${INK}" stroke-width="3" fill="none"/>`).join('') + [-170, -140, -100, -60, -25, 10, 35, 150, 190].map((a) => leaf(x + 22, y - h, a, 190 * s)).join('') + [[4, 12], [30, 18], [50, 6]].map(([a, b]) => oval(x + a, y - h + b, 19 * s, 21 * s, '#8a6a35', 4)).join('');
export const cloud = (x, y, s = 1, c = '#fff') => at(x, y, s, path('M-90 20q-40 -6 -26 -40q14 -26 44 -16q10 -40 54 -34q30 -30 66 4q46 -10 50 32q30 20 2 48q-90 12 -190 6z', c, 4));

export const BG = {
  room: (wall = '#e9d6a7', more = '') => `<rect width="1080" height="1080" fill="${wall}"/><rect width="1080" height="1080" fill="url(#dots)"/><path d="M0 905H1080V1080H0Z" fill="#b98f66"/><path d="M0 905H1080M0 922H1080" stroke="${INK}" stroke-width="4"/><path d="M120 922L40 1080M420 922L390 1080M700 922L730 1080M960 922L1040 1080" stroke="${INK}" stroke-width="3" opacity=".5"/>${more}`,
  out: (sky = '#bfdcd9', ground = '#cdb685', more = '') => `<rect width="1080" height="1080" fill="${sky}"/><rect width="1080" height="1080" fill="url(#dots)"/><path d="M0 800Q160 700 330 780T700 760T1080 790V1080H0Z" fill="#7ba06e" stroke="${INK}" stroke-width="4"/><path d="M0 900Q540 870 1080 900V1080H0Z" fill="${ground}" stroke="${INK}" stroke-width="4"/>${more}`,
};
export const windowFrame = (x, y, inside = '#bfdcd9') => box(x, y, 200, 220, '#8a5a34') + box(x + 18, y + 18, 164, 184, inside, 2, 4) + path(`M${x + 100} ${y + 18}v184M${x + 18} ${y + 80}h164M${x + 18} ${y + 140}h164`, 'none', 5);
export const frame = (x, y, w = 130, h = 160) => box(x, y, w, h, '#8a5a34') + box(x + 14, y + 14, w - 28, h - 28, '#f4ecd8', 2, 3) + path(`M${x + 24} ${y + h - 34}l${w * 0.25} -40l${w * 0.2} 22l${w * 0.2} -34`, 'none', 4);
export const table = (x, y, w, h = 150, c = '#96643c') => path(`M${x + 24} ${y + 26}V${y + h}M${x + w - 24} ${y + 26}V${y + h}`, 'none', 26) + path(`M${x + 24} ${y + 26}V${y + h - 3}M${x + w - 24} ${y + 26}V${y + h - 3}`, 'none', 16).replace(INK, c) + box(x, y, w, 30, c);
export const chair = (x, y, c = '#a8324a', side = 1) => path(`M${x - side * 90} ${y - 330}q${side * 26} -30 ${side * 54} 0l${side * 14} 150h${side * 150}v${40}h${-side * 210}z`, c) + path(`M${x - side * 74} ${y - 140}v140M${x + side * 114} ${y - 140}v140`, 'none', 14);
export const phone = (x, y, a = 0, s = 1) => at(x, y, s, box(-26, -46, 52, 92, '#22252e', 9) + box(-20, -36, 40, 66, '#9fd6e0', 3, 2), a);
export const tea = (x, y, s = 1) => at(x, y, s, path('M-24 -66H24L18 0H-18Z', '#f8f3e8', 4) + path('M-22 -48H22L18 -3H-18Z', '#b0703a', 3) + path('M-8 -80q-12 -16 0 -30M10 -80q-12 -16 0 -30', 'none', 3.5));
export const umbrella = (x, y, s = 1, a = 0, c = '#2d2b33') => at(x, y, s, path('M0 0V-250', 'none', 9) + path('M0 0q0 26 -22 22', 'none', 9) + path('M-190 -200Q-150 -350 0 -356Q150 -350 190 -200Q160 -226 126 -200Q94 -226 62 -200Q30 -226 0 -200Q-30 -226 -62 -200Q-94 -226 -126 -200Q-160 -226 -190 -200Z', c) + path('M-62 -200Q-50 -300 0 -356Q50 -300 62 -200', 'none', 3), a);
export const rain = (n = 90) => Array.from({ length: n }, (_, i) => { const x = (i * 397) % 1120, y = (i * 641) % 1060; return `<path d="M${x} ${y}l-16 46" stroke="#4d7a90" stroke-width="5" stroke-linecap="round" opacity=".75"/>`; }).join('');
export const jackfruit = (x, y, s = 1) => at(x, y, s, path('M-6 -118q-4 -36 14 -50', 'none', 12) + oval(0, 0, 92, 122, '#8f9a3c') + Array.from({ length: 52 }, (_, i) => { const r = Math.sqrt(i / 52), a = i * 2.4; return `<path d="M${r * 78 * Math.cos(a) - 6} ${r * 106 * Math.sin(a) + 4}l6 -10l6 10" stroke="${INK}" stroke-width="3" fill="none"/>`; }).join(''));
export const plate = (x, y, food = '', s = 1) => at(x, y, s, food + path('M-90 0Q0 34 90 0Q60 40 0 40Q-60 40 -90 0Z', '#f8f3e8', 4));
export const heap = (c = '#f0b84a', h = 70, w = 74) => path(`M${-w} 6Q${-w * 0.7} ${-h} 0 ${-h}T${w} 6Q0 26 ${-w} 6Z`, c, 4);
export const balls = (list, c = '#c07a2c') => list.map(([x, y]) => oval(x, y, 24, 22, c, 4)).join('');
export const bird = (x, y, s = 1, more = '') => at(x, y, s, path('M-20 40V72M14 40V72M-32 74h22M4 74h22', 'none', 5) + path('M-120 20Q-70 0 -60 -30Q-30 -80 30 -70Q50 -120 96 -104Q124 -92 122 -70L160 -58L120 -46Q100 0 60 30Q10 60 -50 40Z', '#33323c') + path('M-50 -14Q0 10 50 -20Q20 40 -40 30Z', '#4b4a57', 4) + oval(92, -80, 11, 11, '#fff', 3) + `<circle cx="95" cy="-79" r="5" fill="${INK}"/>` + more);
export const cat = (x, y, s = 1, o = {}) => at(x, y, s, (o.lie ? path('M150 0Q210 -10 200 -60Q196 -90 172 -84', 'none', 26) + path('M150 0Q210 -10 200 -60Q196 -90 172 -84', 'none', 17).replace(INK, '#d98d3d') + path('M-110 4Q-120 -90 0 -96Q150 -96 164 4Z', '#d98d3d') + path('M30 -92q-6 24 4 34M70 -88q-6 24 4 34M108 -76q-4 20 6 28', 'none', 5) : path('M60 -10Q130 -10 122 -80Q116 -110 96 -96', 'none', 24) + path('M60 -10Q130 -10 122 -80Q116 -110 96 -96', 'none', 15).replace(INK, '#d98d3d') + path('M-66 4Q-70 -130 0 -140Q72 -130 74 4Z', '#d98d3d') + path('M-26 4V-40M26 4V-40M58 -70h-24M62 -44h-24', 'none', 4))
  + at(o.lie ? -84 : 0, o.lie ? -80 : -170, 1, path('M-66 -20L-62 -84L-26 -56Q0 -62 26 -56L62 -84L66 -20Q66 46 0 48Q-66 46 -66 -20Z', '#d98d3d') + (o.sleep ? path('M-42 -10q14 12 28 0M14 -10q14 12 28 0', 'none', 5) : oval(-27, -10, 16, 18, '#fff', 3.5) + oval(27, -10, 16, 18, '#fff', 3.5) + `<circle cx="${-27 + (o.look || 0) * 7}" cy="${-10 + (o.up || 0) * -7}" r="8" fill="${INK}"/><circle cx="${27 + (o.look || 0) * 7}" cy="${-10 + (o.up || 0) * -7}" r="8" fill="${INK}"/>`) + path('M-7 12h14l-7 8zM0 20q-10 14 -20 6M0 20q10 14 20 6M-34 14h-40M34 14h40M-34 24l-36 10M34 24l36 10', '#7a3028', 3.5) + path('M-10 -56v18M10 -56v18', 'none', 4)));
export const fish = (x, y, s = 1, a = 0) => at(x, y, s, path('M-70 0Q-30 -40 30 -26Q60 -16 74 0Q60 18 30 28Q-30 40 -70 0ZM-66 0L-104 -26Q-94 0 -104 26Z', '#9db7c0', 4) + `<circle cx="48" cy="-6" r="5" fill="${INK}"/>` + path('M24 -22q-10 22 0 44', 'none', 3), a);
export const mosquito = (x, y, s = 1, o = {}) => at(x, y, s, path('M-30 30q-40 40 -50 90M-10 36q-14 40 -10 90M20 34q30 40 40 88', 'none', 5) + path('M-20 -16Q-90 -120 -20 -130Q20 -100 0 -20M6 -18Q40 -130 96 -96Q90 -40 20 -10', '#dcebee', 4) + path('M-100 60Q-90 10 -20 -20Q30 -20 26 16Q0 46 -100 60Z', '#6d5a52', 5) + path('M-76 54l-6 -24M-52 46l-8 -30M-28 38l-8 -32', 'none', 5) + oval(56, -14, 44, 42, '#7d6860') + path('M92 0L150 34', 'none', 7) + oval(48, -26, 15, 17, '#fff', 3) + oval(78, -24, 13, 16, '#fff', 3) + `<circle cx="53" cy="-24" r="6.5" fill="${INK}"/><circle cx="81" cy="-22" r="6.5" fill="${INK}"/>` + path('M40 6q18 14 34 2M40 -54q-6 -30 -26 -34M70 -54q8 -28 28 -28', 'none', 4) + (o.bib ? path('M20 20q34 22 60 4l-8 54q-26 12 -48 -4z', '#fff', 4) + path('M34 44h30', 'none', 4).replace(INK, '#c22336') : ''));
export const newspaper = (x, y, s = 1, a = 0) => at(x, y, s, box(-120, -80, 240, 160, '#efe9dc', 2) + `<path d="M-100 -52H100" stroke="#a80d23" stroke-width="16"/><path d="M-100 -24H-8M-100 -4H-8M-100 16H-8M-100 36H-8M-100 56H-8M12 40H100M12 58H100" stroke="${INK}" stroke-width="4" opacity=".7"/>` + box(12, -28, 88, 54, '#b9b2a4', 1, 3), a);
export const sun = (x, y, r = 60) => Array.from({ length: 12 }, (_, i) => at(x, y, 1, path(`M0 ${-r - 16}V${-r - 42}`, 'none', 7), i * 30)).join('') + oval(x, y, r, r, '#f2bd45');
export const wheel = (x, y, r = 58) => oval(x, y, r, r, '#2b2a30') + oval(x, y, r * 0.5, r * 0.5, '#c9c5bd', 4);
