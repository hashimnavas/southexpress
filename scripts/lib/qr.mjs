// A QR code as SVG, for the UPI payment on /advertise/. Always version 6 (41 x 41) with error correction M: up to 106 bytes.
const N = 41, DATA = 108, BLOCKS = 4, EC = 16;
const EXP = [], LOG = [];
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x > 255) x ^= 0x11d; }
const times = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
function correction(data) {
  let g = [1];
  for (let i = 0; i < EC; i++) { const n = Array(g.length + 1).fill(0); g.forEach((v, k) => { n[k] ^= v; n[k + 1] ^= times(v, EXP[i]); }); g = n; }
  const r = [...data, ...Array(EC).fill(0)];
  for (let i = 0; i < data.length; i++) { const f = r[i]; if (f) g.forEach((v, k) => { r[i + k] ^= times(v, f); }); }
  return r.slice(data.length);
}
const MASKS = [(r, c) => (r + c) % 2, (r) => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2, (r, c) => (r * c) % 2 + (r * c) % 3, (r, c) => ((r * c) % 2 + (r * c) % 3) % 2, (r, c) => ((r + c) % 2 + (r * c) % 3) % 2];
export function qr(text) {
  const bytes = new TextEncoder().encode(text);
  if (bytes.length > DATA - 2) throw new Error('QR text is too long');
  let bits = '0100' + [bytes.length, ...bytes].map((b) => b.toString(2).padStart(8, '0')).join('') + '0000';
  const words = bits.match(/.{8}/g).map((b) => parseInt(b, 2));
  for (let i = 0; words.length < DATA; i++) words.push(i % 2 ? 0x11 : 0xec);
  const size = DATA / BLOCKS, parts = Array.from({ length: BLOCKS }, (_, i) => words.slice(i * size, (i + 1) * size)), ecs = parts.map(correction), all = [];
  for (let i = 0; i < size; i++) for (const p of parts) all.push(p[i]);
  for (let i = 0; i < EC; i++) for (const p of ecs) all.push(p[i]);
  bits = all.map((b) => b.toString(2).padStart(8, '0')).join('');
  // The fixed parts: three corners, one small square, the dotted lines.
  const base = Array.from({ length: N }, () => Array(N).fill(null)), set = (r, c, v) => { if (r >= 0 && c >= 0 && r < N && c < N) base[r][c] = v; };
  for (const [y, x] of [[3, 3], [3, N - 4], [N - 4, 3]]) for (let r = -4; r <= 4; r++) for (let c = -4; c <= 4; c++) { const d = Math.max(Math.abs(r), Math.abs(c)); set(y + r, x + c, +(d !== 2 && d !== 4)); }
  for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) set(34 + r, 34 + c, +(Math.max(Math.abs(r), Math.abs(c)) !== 1));
  for (let i = 8; i < N - 8; i++) { base[6][i] = base[i][6] = +(i % 2 === 0); }
  const format = (m, mask) => {
    let d = mask << 10; // level M is 00
    for (let i = 4; i >= 0; i--) if (d >> (i + 10) & 1) d ^= 0x537 << i;
    const f = (mask << 10 | d) ^ 0x5412, bit = (i) => f >> i & 1;
    for (let i = 0; i < 15; i++) {
      m[i < 6 ? i : i < 8 ? i + 1 : N - 15 + i][8] = bit(i);
      m[8][i < 8 ? N - 1 - i : i < 9 ? 7 : 14 - i] = bit(i);
    }
    m[N - 8][8] = 1;
  };
  format(base, 0);
  const draw = (mask) => {
    const m = base.map((r) => [...r]); let k = 0, up = true;
    for (let c = N - 1; c > 0; c -= 2, up = !up) { if (c === 6) c--; for (let i = 0; i < N; i++) { const r = up ? N - 1 - i : i; for (const x of [c, c - 1]) if (base[r][x] === null) m[r][x] = +(bits[k++] === '1') ^ +(MASKS[mask](r, x) === 0); } }
    format(m, mask); return m;
  };
  // The mask that leaves the fewest long lines, blocks and false corners.
  const cost = (m) => {
    let n = 0; const lines = [...m.map((r) => r.join('')), ...m.map((_, c) => m.map((r) => r[c]).join(''))];
    for (const l of lines) { for (const run of l.match(/0{5,}|1{5,}/g) || []) n += run.length - 2; n += 40 * (l.match(/(?=10111010000|00001011101)/g) || []).length; }
    for (let r = 1; r < N; r++) for (let c = 1; c < N; c++) if (m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) n += 3;
    return n + 10 * Math.floor(Math.abs(m.flat().filter(Boolean).length * 20 / N / N - 10));
  };
  return MASKS.map((_, i) => draw(i)).sort((a, b) => cost(a) - cost(b))[0];
}
export function qrSvg(text) {
  const d = qr(text).flatMap((row, r) => [...row.join('').matchAll(/1+/g)].map((x) => `M${x.index + 4} ${r + 4}h${x[0].length}v1h-${x[0].length}z`)).join('');
  return `<svg viewBox="0 0 ${N + 8} ${N + 8}" shape-rendering="crispEdges" aria-hidden="true"><path fill="#fff" d="M0 0h${N + 8}v${N + 8}H0z"/><path d="${d}"/></svg>`;
}
