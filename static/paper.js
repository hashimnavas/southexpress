// The front page as a real newspaper on a table. Scrolling moves a left hand that takes the tea away and a right hand that opens the paper.
// Nothing here moves unless the reader scrolls, so it also runs for people who ask for less motion; for them the leaf shadows stand still; only steam and rain keep moving.
// The pictures are rendered in 3D beforehand; today's stories are printed onto the moving pages here.
import { FS_LIGHT, FS_RAIN, follow } from './mood.js';
import { radio } from './radio.js';
import { BRAND, CUT, carve, corners, lay } from './carve.js';

const stage = document.querySelector('.desk');
const news = JSON.parse(document.querySelector('#print')?.textContent || 'null');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement.dataset.root || '/';
const W = 0.34, H = 0.48, H0 = 0.0045, NS = 48, NT = 24;
const DISH = [[0.05, 0.345, 0.094, 0], [-0.415, 0.232, 0.094, 0]]; // where the snack plate stands on phones and computers
// The same for the festival tables: the big thing on each, and what lies in the other corner on computers. No rain falls on them.
const FEAST = { onam: [[0.008, 0.368, 0.13, 0], [-0.378, 0.162, 0.14, 0], [0.465, 0.23, 0.065]], vishu: [[0.004, 0.374, 0.125, 0], [-0.40, 0.21, 0.125, 0], [0.47, 0.19, 0.105]], eid: [[0.02, 0.36, 0.125, 0], [-0.36, 0.15, 0.10, 0], [0.45, 0.232, 0.065]], christmas: [[0.002, 0.372, 0.13, 0], [-0.39, 0.205, 0.13, 0], [0.48, 0.23, 0.10]], newyear: [[-0.006, 0.36, 0.135, 0], [-0.35, 0.185, 0.115, 0], [0.45, 0.2, 0.06]] };
// The old radio: its picture's place in the first picture of the scene (x0, y0, x1, y1), the radio itself in it, the ground it hides from the rain (middle and half size, metres), and when it fades.
const SET = [{ kind: 'tall', box: [0.46, 0.10, 0.86, 0.30], body: [0.52, 0.113, 0.784, 0.226], ground: [0.245, 0.355, 0.105, 0.09], gone: 0.40 }, { kind: 'wide', box: [0.21, 0.05, 0.49, 0.39], body: [0.235, 0.12, 0.423, 0.365], ground: [-0.126, 0.166, 0.112, 0.105], gone: 0.19 }];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const wave = (x, y) => 0.0011 * Math.sin(x * 21 + 1.3) * Math.sin(y * 13 + 0.4) + 0.0007 * Math.sin(x * 47 + y * 31);
const crease = (t) => 0.0014 + 0.0016 * Math.exp(-(((t - 0.5) / 0.022) ** 2));

// The same page-turning maths that the 3D scene was rendered with.
function sheet(p, out) {
  const w = 0.55, k = 0.13, d = W / NS;
  let n = 0;
  for (let j = 0; j <= NT; j++) {
    const t = j / NT, y = (t - 0.5) * H, P = p * (1 + k) - k * t;
    let x = 0, z = 0, a = Math.PI * ss(P * (1 + w) - w);
    for (let i = 0; i <= NS; i++) {
      if (i) { const b = Math.PI * ss(P * (1 + w) - w * (1 - i / NS)); x += Math.cos((a + b) / 2) * d; z += Math.sin((a + b) / 2) * d; a = b; }
      const base = x < 0 ? H0 * (1 - ss(-x / 0.05)) + 0.0012 : H0 + 0.0008;
      out[n++] = x; out[n++] = y; out[n++] = z + base + clamp(1 - z / 0.05) * (wave(x, y) + crease(t));
    }
  }
}

// ---------- printing the pages
const INK = '#1b1719', RED = '#b50f26', PH = 1412 / 1000;
const photo = (src) => new Promise((ok) => { if (!src) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src.startsWith('/') ? root + src.slice(1) : src; });
function press(width, draw) {
  const c = document.createElement('canvas'); c.width = width; c.height = Math.round(width * PH);
  const g = c.getContext('2d'); g.scale(width / 1000, width / 1000); g.fillStyle = '#fff'; g.fillRect(0, 0, 1000, 1412); g.fillStyle = INK; g.textBaseline = 'alphabetic';
  draw(g); return c;
}
function lines(g, text, w, max = 99) {
  const out = []; let cur = '';
  for (const word of text.split(/\s+/)) {
    if (cur && g.measureText(`${cur} ${word}`).width > w) { out.push(cur); cur = word; if (out.length === max) { out[max - 1] = `${out[max - 1].replace(/[.,;:]$/, '')}…`; return out; } } else cur = cur ? `${cur} ${word}` : word;
  }
  if (cur) out.push(cur);
  return out;
}
const head = (s) => `800 ${s}px Anek`, serif = (s) => `400 ${s}px SerifMl`;
function text(g, str, x, y, w, font, lh, { max, color = INK, center } = {}) {
  g.font = font; g.fillStyle = color; g.textAlign = center ? 'center' : 'left';
  for (const l of lines(g, str, w, max)) { y += lh; g.fillText(l, center ? x + w / 2 : x, y - lh * 0.26); }
  g.textAlign = 'left'; g.fillStyle = INK; return y;
}
const rule = (g, x, y, w, h = 1.4) => g.fillRect(x, y, w, h);
function pic(g, i, x, y, w, h) {
  if (!i) return y - 6;
  const r = Math.max(w / i.width, h / i.height), sw = w / r, sh = h / r;
  g.drawImage(i, (i.width - sw) / 2, (i.height - sh) * 0.4, sw, sh, x, y, w, h); return y + h;
}
// A story set in one or more columns.
function story(g, s, x, y, w, size, { h = 0, cols = 1, body = 6, img, room = 1390 } = {}) {
  if (y > room - size * 2) return y;
  y = text(g, s.l, x, y, w, '700 17px Anek', 25, { color: RED, max: 1 });
  // one long word must still fit its column
  g.font = head(size); size = Math.floor(size * Math.min(1, w / Math.max(...s.t.split(/\s+/).map((k) => g.measureText(k).width))));
  y = text(g, s.t, x, y, w, head(size), size * 1.27, { max: 4 }) + 8;
  if (h && y + h < room) y = pic(g, img, x, y, w, h) + 6;
  const gap = 22, cw = (w - gap * (cols - 1)) / cols; g.font = serif(19);
  const all = lines(g, s.s, cw), per = Math.min(body, Math.ceil(all.length / cols), Math.max(0, Math.floor((room - y) / 31)));
  for (let c = 0; c < cols; c++) all.slice(c * per, (c + 1) * per).forEach((l, i) => g.fillText(l, x + c * (cw + gap), y + 23 + i * 31));
  return y + per * 31 + 16;
}
async function print(width) {
  const fonts = [head(60), '700 17px Anek', serif(19)].flatMap((f) => [document.fonts.load(f, 'കേരളം'), document.fonts.load(f, 'News 1')]);
  await Promise.allSettled(fonts);
  const pics = new Map(), fetchAll = (list) => Promise.all(list.map(async (s) => pics.set(s, await photo(s.i))));
  const [, logo] = await Promise.all([fetchAll(news.one), photo('/logo-ink.png')]);
  const img = (s) => pics.get(s);
  const folio = (g, n, name) => { rule(g, 40, 62, 920, 2); g.font = '700 20px Anek'; g.fillText(n, 40, 50); g.textAlign = 'center'; g.fillText(name, 500, 50); g.textAlign = 'right'; g.fillText(news.day, 960, 50); g.textAlign = 'left'; };
  const front = press(width, (g) => {
    const day = news.date; g.textAlign = 'center';
    g.fillStyle = '#c8141e'; g.font = '800 104px SerifMl'; g.fillText(day.num, 128, 106); g.fillStyle = INK;
    g.font = '750 25px Anek'; g.fillText(day.month, 128, 140); g.font = '700 22px Anek'; g.fillText(day.week, 128, 169); g.font = '600 20px Anek'; g.fillText(day.era, 128, 196); g.textAlign = 'left';
    rule(g, 232, 34, 1.6, 164);
    if (logo) g.drawImage(logo, 250, 28, 710, 710 * logo.height / logo.width);
    rule(g, 40, 214, 920, 4); const under = news.facts ? 262 : 226;
    if (news.facts) { rule(g, 40, 252, 920, 1.4); g.textAlign = 'center'; g.font = '600 16px Anek'; g.fillText(news.facts, 500, 239); } g.textAlign = 'left';
    const [a, b, c, d, e] = news.one;
    let z = 78; do { z -= 2; g.font = head(z); } while (z > 44 && lines(g, a.t, 920).length > 2);
    let y = text(g, a.t, 40, under, 920, head(z), z * 1.27, { max: 2, center: true }) + 14;
    const top = y; y = pic(g, img(a), 40, y, 600, 372) + 8;
    g.font = serif(20); const L = lines(g, a.s, 289); L.slice(0, 5).forEach((l, i) => g.fillText(l, 40, y + 24 + i * 32)); L.slice(5, 10).forEach((l, i) => g.fillText(l, 351, y + 24 + i * 32));
    const low = y + 32 * Math.min(5, L.length) + 22;
    rule(g, 660, top, 1.2, low - top - 10);
    let r = top - 8; if (b) r = story(g, b, 680, r, 280, 31, { h: 150, img: img(b), body: 9, room: low - 6 });
    rule(g, 40, low, 920, 2);
    [c, d, e].filter(Boolean).forEach((s, i) => { story(g, s, 40 + i * 313, low + 6, 293, 32, { h: 176, img: img(s), body: img(s) ? 7 : 12 }); if (i) rule(g, 40 + i * 313 - 11, low + 16, 1.2, 1380 - low - 16); });
  });
  const inside = (list, n, name) => press(width, (g) => {
    folio(g, n, name); const [a, ...rest] = list; if (!a) return;
    let y = story(g, a, 40, 72, 920, 56, { h: 380, img: img(a), cols: 3, body: 6 }); rule(g, 40, y, 920, 2); const y0 = y + 6;
    for (let c = 0; c < 3; c++) { y = y0; if (c) rule(g, 40 + c * 313 - 11, y0 + 8, 1.2, 1380 - y0 - 8); rest.filter((_, i) => i % 3 === c).forEach((s, i) => { if (i && y < 1290) rule(g, 40 + c * 313, y, 293); y = story(g, s, 40 + c * 313, y, 293, 29, { h: i ? 0 : 172, img: img(s), body: 6 }) + 4; }); }
  });
  // The inner pages are printed once the front page is on the table.
  return { front, inner: async () => { await fetchAll([...news.two, ...news.three]); return [inside(news.two, '2', 'സൗത്ത് എക്സ്പ്രസ്സ്'), inside(news.three, '3', 'സൗത്ത് എക്സ്പ്രസ്സ്')]; } };
}

// ---------- drawing
const VS_FULL = `#version 300 es
in vec2 p;uniform vec4 fit;out vec2 uv;out vec2 sc;void main(){vec2 n=p*2.-1.;gl_Position=vec4(n,.999,1);sc=p;uv=((n/fit.xy-fit.zw))*.5+.5;}`;
const FS_FRAME = `#version 300 es
precision highp float;in vec2 uv;uniform sampler2D frame;out vec4 o;void main(){o=vec4(texture(frame,vec2(uv.x,(1.-uv.y)*2./3.)).rgb,1);}`;
const VS_PAGE = `#version 300 es
in vec3 v;in vec2 t;uniform mat4 cam;uniform vec4 fit;uniform vec2 lens;out vec2 uv;out vec2 fr;void main(){vec4 q=cam*vec4(v,1);vec2 n=lens*q.xy/-q.z;fr=n*.5+.5;uv=t;float d=-q.z;gl_Position=vec4((n+fit.zw)*fit.xy*d,(d-.05)/3.*d,d);}`;
const FS_PAGE = `#version 300 es
precision highp float;in vec2 uv;in vec2 fr;uniform sampler2D frame,front,back;uniform float two;out vec4 o;void main(){
vec2 f=clamp(fr,.001,.999);vec3 c=texture(frame,vec2(f.x,(1.-f.y)*2./3.)).rgb;float m=texture(frame,vec2(f.x*.5,2./3.+(1.-f.y)/3.)).r;
bool a=gl_FrontFacing||two<.5;vec3 ink=a?texture(front,vec2(uv.x,1.-uv.y)).rgb:texture(back,vec2(1.-uv.x,1.-uv.y)).rgb;
ink=mix(vec3(1),ink,.93);c=mix(c,min(c*1.13,vec3(.97)),m);o=vec4(c*mix(vec3(1),ink,smoothstep(.35,.9,m)),1);}`;
const FS_AIR = `#version 300 es
precision highp float;in vec2 uv;in vec2 sc;uniform float time,leaf,steam,shade,ratio;uniform vec2 cup;uniform float size;out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
void main(){
// leaves outside the window
vec2 q=vec2(uv.x*ratio,uv.y);float sway=.05*sin(leaf*.55)+.03*sin(leaf*.93+1.);float l=fbm(q*2.4+vec2(sway,leaf*.012)+fbm(q*3.+sway)*.5);float sh=smoothstep(.48,.78,l)*.20*shade;
// steam: thin curling sheets that leave the whole surface, draw together, then spread and thin out
vec2 s=(uv-cup)*vec2(ratio,1.)/size;float up=clamp(s.y/5.6,0.,1.),d=0.;
if(steam>.001&&s.y>-.3&&s.y<5.6&&abs(s.x)<9.)for(int k=0;k<3;k++){float q=float(k),t=time*(.34+.05*q)+q*17.;
float lean=(fbm(vec2(s.y*.42-t*1.15,q*9.+time*.07))-.48)*(.5+3.1*up)*smoothstep(0.,.5,up+.12)+(q-1.)*.34*(1.-up)+(ratio<1.?-1.5:.3)*up;float w=mix(.52,.34,smoothstep(0.,.25,up))+1.15*up*up+.25*up;
float x=(s.x-lean)/w;vec2 c=vec2(x*.95+q*5.,s.y*.50-t*1.7);vec2 curl=vec2(fbm(c*1.25+vec2(0.,time*.16)),fbm(c*1.25+vec2(5.2,1.3-time*.12)))-.5;
float f=fbm(c+curl*2.3);float line=1.-abs(2.*fbm(c*vec2(1.5,.8)+curl*3.1+3.7)-1.);
d+=exp(-x*x*1.9)*(smoothstep(.36,.80,f)*.52+pow(clamp(line,0.,1.),7.)*.50*smoothstep(.30,.62,f));}
d*=smoothstep(-.30,.55,s.y)*pow(1.-up,1.25)*.95*steam;d=1.-exp(-d*1.25);
o=vec4(vec3(1.,.97,.92)*d,1.-(1.-sh)*(1.-d));}`;

// The steam and shadows are soft, so they are worked out on a small picture and stretched over the big one. This keeps the graphics card free for the news tickers.
const FS_SOFT = `#version 300 es
precision mediump float;in vec2 sc;uniform sampler2D air;out vec4 o;void main(){o=texture(air,sc);}`;

function engine(canvas, cams, pages, tall, dish, side) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'low-power' });
  if (!gl) return null;
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.bindAttribLocation(p, 0, v === VS_FULL ? 'p' : 'v'); gl.bindAttribLocation(p, 1, 't'); gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
  const A = prog(VS_FULL, FS_FRAME), B = prog(VS_PAGE, FS_PAGE), C = prog(VS_FULL, FS_AIR), D = prog(VS_FULL, FS_SOFT), L = prog(VS_FULL, FS_LIGHT);
  let R = null; // made only on a rainy day
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const tex = (src, mip) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); if (src) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); if (mip) { gl.generateMipmap(gl.TEXTURE_2D); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); } } return t; };
  const blank = document.createElement('canvas'); blank.width = blank.height = 4; { const g = blank.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 4, 4); }
  const p1 = tex(pages.front, true); let p2 = tex(blank, true), p3 = tex(blank, true); const frame = tex(null), mist = tex(null), small = gl.createFramebuffer(); let mw = 0, mh = 0, misty = -1;
  const quad = gl.createVertexArray(); gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const count = (NS + 1) * (NT + 1), st = new Float32Array(count * 2), ix = []; let n = 0;
  for (let j = 0; j <= NT; j++) for (let i = 0; i <= NS; i++) { st[n++] = i / NS; st[n++] = j / NT; if (i < NS && j < NT) { const a = j * (NS + 1) + i; ix.push(a, a + 1, a + NS + 2, a, a + NS + 2, a + NS + 1); } }
  const index = new Uint16Array(ix);
  const grid = (data) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, st, gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); return { v, b }; };
  const under = new Float32Array(count * 3); n = 0;
  for (let j = 0; j <= NT; j++) for (let i = 0; i <= NS; i++) { const x = i / NS * W, y = (j / NT - 0.5) * H; under[n++] = x; under[n++] = y; under[n++] = H0 + wave(x, y) + crease(j / NT); }
  const cover = new Float32Array(count * 3), G1 = grid(under), G2 = grid(cover);
  const ratio = tall ? 9 / 16 : 16 / 9;
  let fit = [1, 1, 0, 0], shown = -1, wrap = null, set = null, card = null;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } const v = w / h; const sx = Math.max(1, ratio / v), sy = Math.max(1, v / ratio); fit = [sx, sy, tall ? (1 - 1 / sx) * 0.7 : 0, tall ? 0 : 0]; };
  const cam4 = (m) => { const [a, b, c, x, d, e, f, y, g, h, i, z] = m; return new Float32Array([a, b, c, 0, d, e, f, 0, g, h, i, 0, -(a * x + d * y + g * z), -(b * x + e * y + h * z), -(c * x + f * y + i * z), 1]); };
  return {
    size,
    // A strip bent round the front of the glass. The glass stands still until the hand has it, and the band is gone by then.
    wrap(ink, onBand) {
      const E = prog(VS_BAND, FS_BAND), v = [], t = [], S = 32;
      for (let i = 0; i <= S; i++) for (const up of [0, 1]) { v.push(...onBand(cams[0], i / S, up)); t.push(i / S, 1 - up); }
      const o = gl.createVertexArray(); gl.bindVertexArray(o); for (const [i, d, n] of [[0, v, 3], [1, t, 2]]) { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); }
      gl.activeTexture(gl.TEXTURE1); wrap = { ...E, o, n: v.length / 3, ink: tex(ink, true) };
    },
    // The name cut into the table lies flat, so it is drawn like the band, before the page.
    card(ink, at) {
      const E = prog(VS_BAND, FS_CARD), o = gl.createVertexArray(), v = corners(at).flatMap(([x, y]) => [x, y, 0.001]); gl.bindVertexArray(o);
      for (const [i, d, n] of [[0, v, 3], [1, [0, 0, 1, 0, 0, 1, 1, 1], 2]]) { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); }
      gl.activeTexture(gl.TEXTURE1); card = { ...E, o, ink: tex(ink, true) };
    },
    // The radio's two pictures, with its dial dark and lit.
    radio(off, lit, at) { const S = prog(VS_SET, FS_SET); gl.activeTexture(gl.TEXTURE1); set = { ...S, at, off: tex(off, true), lit: tex(lit, true) }; },
    // Where a point of the first picture is on the screen, in CSS pixels.
    spot(x, y) { return [((x * 2 - 1 + fit[2]) * fit[0] * 0.5 + 0.5) * canvas.clientWidth, (0.5 - (1 - y * 2 + fit[3]) * fit[1] * 0.5) * canvas.clientHeight]; },
    // Where a point beside the glass is on the screen, in CSS pixels.
    place(dx, dy) { const k = cams[0], M = cam4(k.m), p = [k.t[0] + dx, k.t[1] + dy, k.t[2]], q = [0, 1, 2].map((r) => M[r] * p[0] + M[4 + r] * p[1] + M[8 + r] * p[2] + M[12 + r]); return [((k.f * q[0] / -q[2] + fit[2]) * fit[0] * 0.5 + 0.5) * canvas.clientWidth, (0.5 - (k.f * ratio * q[1] / -q[2] + fit[3]) * fit[1] * 0.5) * canvas.clientHeight]; },
    inner([a, b]) { gl.activeTexture(gl.TEXTURE1); p2 = tex(a, true); p3 = tex(b, true); },
    load(i, { m, cup }) { gl.bindTexture(gl.TEXTURE_2D, frame); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, m); if (cup) gl.texSubImage2D(gl.TEXTURE_2D, 0, cams[i].b[0], cams[i].b[1], gl.RGBA, gl.UNSIGNED_BYTE, cup); shown = i; sheet(cams[i].p, cover); },
    draw(time, air) {
      if (shown < 0) return;
      const k = cams[shown], M = cam4(k.m), lens = [k.f, k.f * ratio];
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, frame);
      gl.useProgram(A.p); gl.uniform4fv(A.u.fit, fit); gl.uniform1i(A.u.frame, 0); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (set && air.radio > 0) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(set.p); gl.uniform4fv(set.u.fit, fit); gl.uniform4fv(set.u.box, set.at.box); gl.uniform1f(set.u.show, air.radio); gl.uniform1f(set.u.glow, air.glow); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, set.off); gl.uniform1i(set.u.off, 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, set.lit); gl.uniform1i(set.u.lit, 2); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND); }
      if (card && air.name > 0) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(card.p); gl.uniform4fv(card.u.fit, fit); gl.uniform2fv(card.u.lens, lens); gl.uniformMatrix4fv(card.u.cam, false, M); gl.uniform1f(card.u.show, air.name); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, card.ink); gl.uniform1i(card.u.ink, 1); gl.bindVertexArray(card.o); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND); }
      gl.enable(gl.DEPTH_TEST); gl.useProgram(B.p); gl.uniform4fv(B.u.fit, fit); gl.uniform2fv(B.u.lens, lens); gl.uniformMatrix4fv(B.u.cam, false, M); gl.uniform1i(B.u.frame, 0); gl.uniform1i(B.u.front, 1); gl.uniform1i(B.u.back, 2);
      const page = (g, f, b, two) => { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, f); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, b); gl.uniform1f(B.u.two, two); gl.bindVertexArray(g.v); gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0); };
      if (k.p > 0) page(G1, p3, p3, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, G2.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, cover); page(G2, p1, p2, 1);
      if (wrap && air.name > 0) { gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(wrap.p); gl.uniform4fv(wrap.u.fit, fit); gl.uniform2fv(wrap.u.lens, lens); gl.uniformMatrix4fv(wrap.u.cam, false, M); gl.uniform1f(wrap.u.show, air.name); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, wrap.ink); gl.uniform1i(wrap.u.ink, 1); gl.bindVertexArray(wrap.o); gl.drawArrays(gl.TRIANGLE_STRIP, 0, wrap.n); }
      const mood = air.mood, onTable = (g) => { gl.useProgram(g.p); gl.uniform4fv(g.u.fit, fit); gl.uniform2fv(g.u.lens, lens); gl.uniformMatrix4fv(g.u.cam, false, M); gl.uniform3f(g.u.eye, k.m[3], k.m[7], k.m[11]); gl.uniform1f(g.u.time, time); gl.bindVertexArray(quad); };
      if (mood.rain) {
        R ??= prog(VS_FULL, FS_RAIN); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); onTable(R); gl.uniform1f(R.u.time, performance.now() / 1000); // rain that stands still looks broken, so it falls for people who ask for less motion too
       
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, frame); gl.uniform1i(R.u.frame, 0); gl.uniform1f(R.u.rain, mood.rain); gl.uniform1f(R.u.show, air.drops); gl.uniform1f(R.u.ratio, canvas.width / canvas.height); gl.uniform3f(R.u.cup, cams[0].t[0], cams[0].t[1], 0); gl.uniform4f(R.u.dish, ...dish); gl.uniform3f(R.u.side, ...side); gl.uniform4fv(R.u.set, set && air.radio > 0 ? set.at.ground : [9, 9, 0, 0]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      // steam and leaf shadows are alive even when nobody scrolls
      const [x, y, z] = k.t, e = (a, b, c) => { const q = [0, 1, 2].map((r) => M[r] * a + M[4 + r] * b + M[8 + r] * c + M[12 + r]); return [lens[0] * q[0] / -q[2] * 0.5 + 0.5, lens[1] * q[1] / -q[2] * 0.5 + 0.5, -q[2]]; };
      const cup = e(x, y, z + 0.078);
      gl.disable(gl.DEPTH_TEST);
      // Steam has its own clock: steam that stands still looks broken, and it would stay behind when the glass leaves.
      const clock = performance.now() / 1000;
      if (Math.abs(clock - misty) > 0.03) { // thirty times a second is enough for steam
        misty = clock; const q = 400 / Math.max(canvas.width, canvas.height), w = Math.max(1, Math.round(canvas.width * q)), h = Math.max(1, Math.round(canvas.height * q));
        gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, mist); gl.bindFramebuffer(gl.FRAMEBUFFER, small);
        if (w !== mw || h !== mh) { mw = w; mh = h; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, mist, 0); }
        gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.useProgram(C.p); gl.uniform4fv(C.u.fit, fit); gl.uniform1f(C.u.time, clock); gl.uniform1f(C.u.leaf, time); gl.uniform1f(C.u.steam, air.steam); gl.uniform1f(C.u.shade, air.shade); gl.uniform1f(C.u.ratio, ratio); gl.uniform2f(C.u.cup, cup[0], cup[1]); gl.uniform1f(C.u.size, 0.031 * lens[1] / cup[2] * 0.5); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
      }
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, mist); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(D.p); gl.uniform1i(D.u.air, 3); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      // the light of the hour: twice the colour times the picture, so it can also brighten
      if (mood.name !== 'day' || mood.amb[0] < 1 || mood.lamp) { gl.blendFunc(gl.DST_COLOR, gl.SRC_COLOR); onTable(L); gl.uniform3fv(L.u.amb, mood.amb); gl.uniform3fv(L.u.beam, mood.beam); gl.uniform1f(L.u.lamp, mood.lamp); gl.uniform1f(L.u.west, mood.west); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    },
  };
}

// The radio stands in the picture itself, so it is drawn with the table: under the page, the steam and the light of the hour.
const VS_SET = `#version 300 es
in vec2 v;uniform vec4 fit,box;out vec2 uv;void main(){vec2 f=mix(box.xy,box.zw,v);uv=v;gl_Position=vec4((vec2(f.x,1.-f.y)*2.-1.+fit.zw)*fit.xy,0.,1.);}`;
const FS_SET = `#version 300 es
precision mediump float;in vec2 uv;uniform sampler2D off,lit;uniform float show,glow;out vec4 o;void main(){vec4 c=mix(texture(off,uv),texture(lit,uv),glow);float a=c.a*show;o=vec4(c.rgb*a,a);}`;

// ---------- the sponsor's name, printed on a band of paper around the glass
const VS_BAND = `#version 300 es
in vec3 v;in vec2 t;uniform mat4 cam;uniform vec4 fit;uniform vec2 lens;out vec2 uv;void main(){vec4 q=cam*vec4(v,1);vec2 n=lens*q.xy/-q.z;uv=t;float d=-q.z;gl_Position=vec4((n+fit.zw)*fit.xy*d,0.,d);}`;
const FS_BAND = `#version 300 es
precision mediump float;in vec2 uv;uniform sampler2D ink;uniform float show;out vec4 o;void main(){float e=abs(uv.x*2.-1.);vec3 c=texture(ink,uv).rgb*(1.-.42*e*e)*mix(.86,1.,smoothstep(0.,.5,uv.x));float a=show*smoothstep(1.,.96,e);o=vec4(c*a,a);}`;

const FS_CARD = `#version 300 es
precision mediump float;in vec2 uv;uniform sampler2D ink;uniform float show;out vec4 o;void main(){vec4 c=texture(ink,uv);float a=c.a*show;o=vec4(c.rgb*a,a);}`;

// ---------- birds, and the rustle of the page
const sound = (() => {
  const b = document.querySelector('.sound'); if (!b) return { rustle() {} };
  let ctx, air, birds, on = false, busy = false; const loud = () => (radio.on ? 0.1 : 0.7);
  const keep = { get: () => { try { return localStorage.getItem('sound'); } catch { return null; } }, set: (v) => { try { localStorage.setItem('sound', v); } catch { /* not saved */ } } };
  const show = () => { b.setAttribute('aria-pressed', on); b.querySelector('span').textContent = on ? 'ശബ്ദം നിർത്തുക' : 'കിളിനാദം കേൾക്കാം'; };
  const loop = (buffer, to) => { const n = ctx.createBufferSource(); n.buffer = buffer; n.loop = true; n.connect(to); n.start(); };
  async function start() {
    if (busy) return; busy = true; on = true; show();
    try {
      ctx ??= new AudioContext(); ctx.resume();
      if (!birds) {
        const file = await fetch(`${root}table/birds.mp3`); if (!file.ok) throw new Error(file.status);
        const song = await ctx.decodeAudioData(await file.arrayBuffer());
        birds = ctx.createGain(); birds.gain.value = 0; birds.connect(ctx.destination); loop(song, birds);
        const d = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), a = d.getChannelData(0); let c = 0;
        for (let i = 0; i < a.length; i++) { if (Math.random() < 0.0009) c = 1; c *= 0.9965; a[i] = (Math.random() * 2 - 1) * (0.18 + c); }
        const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3400; f.Q.value = 0.6; air = ctx.createGain(); air.gain.value = 0; loop(d, f); f.connect(air).connect(ctx.destination);
      }
      if (on) birds.gain.setTargetAtTime(loud(), ctx.currentTime, 1.2);
    } catch { on = false; show(); }
    busy = false;
  }
  const stop = () => { on = false; birds?.gain.setTargetAtTime(0, ctx.currentTime, 0.3); air?.gain.setTargetAtTime(0, ctx.currentTime, 0.05); show(); };
  b.addEventListener('click', (e) => { e.stopPropagation(); if (on) { stop(); keep.set('off'); } else { start(); keep.set('on'); } });
  // Browsers allow sound only after a tap or key press, so the birds begin with the first one.
  if (keep.get() !== 'off') { const first = (e) => { if (e.target.closest?.('.sound,[data-radio],.onair,a:not(.cue)')) return; for (const t of ['pointerup', 'keydown']) removeEventListener(t, first); if (!on) start(); }; for (const t of ['pointerup', 'keydown']) addEventListener(t, first); }
  // The birds grow quiet while the radio speaks.
  addEventListener('radio', () => { if (birds && on) birds.gain.setTargetAtTime(loud(), ctx.currentTime, 0.4); });
  document.addEventListener('visibilitychange', () => { if (ctx && on) document.hidden ? ctx.suspend() : ctx.resume(); });
  return { rustle: (v) => { if (air && on) air.gain.setTargetAtTime(Math.min(0.16, v), ctx.currentTime, 0.05); } };
})();

// ---------- scrolling
async function begin() {
  const canvas = stage.querySelector('canvas'), broad = document.querySelector('.broad'), cue = stage.querySelector('.cue');
  const { dir, v } = stage.dataset, tall = dir.includes('/tall/');
  let { drink } = stage.dataset;
  // The drops leave before the hand arrives. A phone that cannot keep up gets only the falling rain.
  let drawn = 0, seen = -1, pace = 16, weak = false; const chosen = /[?&]sky=/.test(location.search), wet = () => (weak ? 0 : 1 - ss((pos - 0.05) / 0.06));
  const light = follow(root, stage.querySelector('.now'));
  const [{ cams, cups }, pages] = await Promise.all([fetch(`${dir}cam.json${v}`).then((r) => r.json()), print(tall ? 1100 : Math.min(devicePixelRatio, 2) > 1.2 ? 1500 : 1100)]);
  const feast = FEAST[dir.split('/').at(-2).replace(/\d+$/, '')];
  const N = cams.length, e = engine(canvas, cams, pages, tall, (feast || DISH)[tall ? 0 : 1], (!tall && feast?.[2]) || [9, 9, 0]); if (!e) return false;
  const files = new Array(N), miss = [], ready = new Map(); let want = 0, at = -1, pos = 0, last = 0, run = true;
  // Ten pictures come in each file.
  const packs = [], pack = (g) => packs[g] ??= fetch(`${dir}p${g}.webp${v}`).then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); });
  const get = (i) => files[i] ??= pack(Math.floor(i / 10)).then((b) => { let from = 0; for (let k = i - i % 10; k < i; k++) from += cams[k].n; return b.slice(from, from + cams[i].n, 'image/webp'); }).catch(() => { packs[Math.floor(i / 10)] = undefined; miss[i] = (miss[i] || 0) + 1; if (miss[i] < 3) files[i] = undefined; });
  // The pictures show milk tea; every other drink is a small patch over the glass.
  const glass = {}, pour = async (i, kind) => {
    const long = cups[kind]?.[i]; if (!long) return null;
    glass[kind] ??= fetch(`${dir}${kind}.webp${v}`).then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); });
    try { const from = cups[kind].slice(0, i).reduce((a, n) => a + n, 0); return await createImageBitmap((await glass[kind]).slice(from, from + long, 'image/webp')); } catch { glass[kind] = undefined; return undefined; }
  };
  const drop = (i, x) => { x.m.close(); x.cup?.close(); ready.delete(i); };
  const open = async (i) => {
    if (ready.has(i)) return; ready.set(i, null);
    const b = await get(i); if (!b) return ready.delete(i);
    const kind = drink, [m, cup] = await Promise.all([createImageBitmap(b), pour(i, kind)]), x = { m, cup };
    if (cup === undefined || kind !== drink || Math.abs(i - want) > 9) drop(i, x); else ready.set(i, x);
  };
  const tidy = () => { for (const [i, x] of ready) if (x && Math.abs(i - want) > 9) drop(i, x); };
  const go = () => clamp(scrollY / Math.max(1, stage.offsetHeight - innerHeight));
  pos = go(); want = Math.round(pos * (N - 1)); await open(want); 
  const still = ready.get(want); if (!still) return false;
  // A quarter of an hour later the glass is empty. Until then the drink slowly stops steaming.
  const poured = Date.now(), LONG = 15 * 6e4, heat = { milk: 0.6, lemon: 0.8, chamomile: 0.8 }[drink] || 1; let finished = false;
  const finish = async () => {
    finished = true; const kind = 'empty', was = drink;
    if (await pour(0, kind) === undefined) { setTimeout(() => { finished = false; }, 6e4); return; }
    drink = kind;
    for (const [i, x] of [...ready]) if (x) { const cup = await pour(i, kind); if (ready.get(i) !== x || cup === undefined) { cup?.close(); if (ready.get(i) === x && i !== at) drop(i, x); continue; } x.cup?.close(); x.cup = cup; if (i === at) e.load(i, x); }
    stage.dataset.drink = kind; if (was !== kind) glass[was] = undefined;
  };
  // The sponsor, if there is one: a band on the glass and a card on the table, until the hand comes.
  const tag = stage.querySelector('.tag'), named = () => 1 - ss((pos - 0.05) / 0.04);
  // The name cut into the table: the sponsor's, or an invitation. On dark wood the cut is pale.
  const cal = stage.querySelector('.carved'), lie = CUT[tall ? 0 : innerWidth / innerHeight > 1.74 ? 1 : 2];
  const dark = () => { const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), m = still.m, [u, v] = tall ? [0.62, 0.72] : [0.10, 0.60]; c.width = c.height = 8; g.drawImage(m, m.width * u, m.height * 2 / 3 * v, 40, 30, 0, 0, 8, 8); const p = g.getImageData(0, 0, 8, 8).data; let n = 0; for (let i = 0; i < p.length; i += 4) n += p[i] * 0.3 + p[i + 1] * 0.6 + p[i + 2] * 0.1; return n / 64 < 100; };
  if (cal) { e.card(await carve(cal.dataset.name, Math.round(lie[2] * 6000), Math.round(lie[3] * 6000), { pale: dark(), ad: cal.dataset.shop === undefined ? '' : 'over' }), lie); cal.hidden = false; }
  const put = () => {
    if (cal) { const [[gx, gy]] = [cams[0].t], p = corners(lie).map(([x, y]) => e.place(x - gx, y - gy)), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x = Math.min(...xs), y = Math.min(...ys); Object.assign(cal.style, { left: `${x}px`, top: `${y}px`, width: `${Math.max(...xs) - x}px`, height: `${Math.max(...ys) - y}px` }); }
    if (!tag) return; const [x, y] = tall ? cal ? e.place(-0.075, -0.034) : e.place(0.05, 0.035) : cal ? e.place(0.045, 0.02) : e.place(-0.05, -0.055); tag.style.left = `${Math.max(12, x)}px`; tag.style.top = `${y}px`; };
  if (tag) { const { label, onBand } = await import('./band.js'); e.wrap(await label(tag.querySelector('b').textContent), onBand); }
  // The radio, once there is something to hear. The button over it belongs to static/radio.js.
  const set = SET[tall ? 0 : 1], key = stage.querySelector('.radio'); let seenAt = 0, glow = 0;
  const heard = () => (seenAt ? (calm ? 1 : clamp((performance.now() - seenAt) / 700)) * (1 - ss((pos - set.gone) / 0.06)) : 0);
  const stand = () => { const [x0, y0] = e.spot(set.body[0], set.body[1]), [x1, y1] = e.spot(set.body[2], set.body[3]); Object.assign(key.style, { left: `${x0}px`, top: `${y0}px`, width: `${x1 - x0}px`, height: `${y1 - y0}px` }); };
  radio.ready.then((ok) => ok && Promise.all(['off', 'on'].map((s) => photo(`/radio/${set.kind}-${s}.webp${v}`)))).then(async (p) => {
    if (!p || !p[0] || !p[1]) return;
    const shop = key.dataset.shop; if (shop) { const [w, h] = [p[0].width * 2, p[0].height * 2], ink = await carve(shop, 1500, 150, { two: false, ad: 'side' }); p = p.map((i) => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w; c.height = h; g.drawImage(i, 0, 0, w, h); lay(g, ink, BRAND[set.kind].map(([x, y]) => [x * w, y * h])); return c; }); }
    e.radio(...p, set); stand(); key.hidden = false; seenAt = performance.now(); seen = -1; });
  e.size(); put(); e.load(want, still); at = want; e.draw(calm ? 7 : 0, { steam: heat, shade: light().shade, name: named(), mood: light(), drops: wet() }); stage.classList.add('live');
  addEventListener('resize', () => { e.size(); put(); stand(); });
  new IntersectionObserver(([x]) => { const was = run; run = x.isIntersecting; if (run && !was) requestAnimationFrame(tick); }).observe(stage.querySelector('.pin'));
  // The arrow plays the whole movement by itself; any touch or wheel takes over.
  cue.addEventListener('click', (ev) => {
    ev.preventDefault();
    const from = scrollY, to = stage.offsetHeight - innerHeight, long = 9000 * (1 - from / to), t0 = performance.now(); let off = false;
    for (const t of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(t, () => { off = true; }, { once: true, passive: true });
    const play = (now) => { const k = clamp((now - t0) / long); if (off) return; scrollTo({ top: from + (to - from) * (k * 0.7 + ss(k) * 0.3), behavior: 'instant' }); if (k < 1) requestAnimationFrame(play); };
    requestAnimationFrame(play);
  });
  const reveal = () => {
    broad.style.opacity = ss((pos - 0.955) / 0.045);
    broad.style.pointerEvents = pos > 0.97 ? '' : 'none';
    cue.style.opacity = 1 - ss(pos / 0.06);
    if (seenAt) { const h = heard(); key.style.opacity = h; key.style.visibility = h > 0.05 ? '' : 'hidden'; }
    if (cal) cal.style.visibility = named() > 0.05 ? '' : 'hidden';
    if (tag) { tag.style.opacity = named(); tag.style.visibility = named() > 0.05 ? '' : 'hidden'; }
    document.body.classList.toggle('reading', pos > 0.9);
  };
  function tick(now) {
    if (!run) { sound.rustle(0); pos = go(); reveal(); return; }
    const goal = go(), gap = Math.min(100, now - last || 16), dt = Math.min(50, gap); last = now;
    if (light().rain && !weak && !chosen) { pace += (gap - pace) * 0.02; weak = pace > 45; }
    const step = (goal - pos) * (1 - Math.exp(-dt / 110)); pos += Math.abs(goal - pos) < 0.0004 ? goal - pos : step;
    want = Math.round(pos * (N - 1));
    // nearest picture that has arrived
    let best = -1; for (const [i, m] of ready) if (m && (best < 0 || Math.abs(i - want) < Math.abs(best - want))) best = i;
    if (best >= 0 && best !== at && (at < 0 || Math.abs(best - want) < Math.abs(at - want) || best === want)) { e.load(best, ready.get(best)); at = best; }
    for (let k = 0; k < 6; k++) { const s = goal >= pos ? 1 : -1; for (const i of [want + k * s, k < 2 ? want - k * s : -1]) if (i >= 0 && i < N) open(i); }
    tidy();
    const p = cams[at].p, fast = Math.abs(step) * 1000 / dt;
    sound.rustle(p > 0.01 && p < 0.99 ? fast * 0.35 : 0);
    const cool = clamp((Date.now() - poured) / LONG); if (cool === 1 && !finished) finish();
    const steam = drink === 'empty' ? 0 : heat * (1 - 0.65 * cool) * (1 - ss((pos - 0.24) / 0.12));
    if (at !== seen || now - drawn > (calm && !light().rain && !steam ? 250 : 31)) { drawn = now; seen = at;
    glow += ((radio.on ? 1 : 0) - glow) * (calm ? 1 : 0.15);
    e.draw(calm ? 7 : now / 1000, { radio: heard(), glow, steam, shade: light().shade * (1 - 0.75 * ss((pos - 0.8) / 0.2)), name: named(), mood: light(), drops: wet() });
    }
    reveal();
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  pages.inner().then((x) => { e.inner(x); seen = -1; }).catch(() => {});
  // the rest arrive quietly: a few across the whole movement first, then everything
  const order = [...new Set([16, 8, 4, 2, 1].flatMap((s) => Array.from({ length: Math.ceil(N / s) }, (_, i) => i * s)))].filter((i) => i < N); let q = 0;
  const pull = async () => { while (q < order.length) await get(order[q++]); };
  // but only after the news and its photos, or with the first touch. With data saving on, only with the touch.
  let going = false; const start = () => { if (going) return; going = true; for (let i = 0; i < 5; i++) pull(); };
  for (const t of ['scroll', 'touchstart', 'wheel', 'keydown', 'pointerdown']) addEventListener(t, start, { once: true, passive: true });
  if (scrollY > 0) start();
  if (!navigator.connection?.saveData) { const soon = () => setTimeout(start, 1200); document.readyState === 'complete' ? soon() : addEventListener('load', soon, { once: true }); }
  return true;
}
// A phone on a weak signal gets three tries before the plain page is shown. Open /?why to see what stopped it.
async function open3() {
  for (let n = 1; ; n++) {
    try { if (await begin()) return; throw new Error('no WebGL 2 or no pictures'); } catch (e) {
      if (n < 3 && !stage.classList.contains('live')) { await new Promise((ok) => setTimeout(ok, 1500 * n)); continue; }
      document.documentElement.classList.add('flat');
      if (location.search === '?why') document.querySelector('.broad').prepend(`${e.name}: ${e.message} | ${navigator.userAgent}`);
      return;
    }
  }
}
if (stage && news) open3();
