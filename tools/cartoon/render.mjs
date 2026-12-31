// Draws the cartoons into static/cartoons/<number>.webp (and .jpg for link previews): node tools/cartoon/render.mjs [number ...]
// The words become part of the picture, so Malayalam letters look the same on every phone. Needs Playwright with Chromium.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import list from './cartoons.mjs';
import { INK } from './kit.mjs';
const require = createRequire(`${execSync('npm root -g').toString().trim()}/x.js`), { chromium } = require('playwright');
const root = new URL('../../', import.meta.url), font = (f) => `url(data:font/woff2;base64,${readFileSync(new URL(`static/fonts/${f}`, root)).toString('base64')})`;
const only = process.argv.slice(2).map(Number);
mkdirSync(new URL('static/cartoons/', root), { recursive: true });
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1080, height: 1080 } });
page.on('console', (m) => console.log(m.text()));
await page.setContent(`<style>@font-face{font-family:Anek;src:${font('anek-ml.woff2')};font-weight:100 800;unicode-range:U+D00-D7F,U+200B-200D}@font-face{font-family:Anek;src:${font('anek-latin.woff2')};font-weight:100 800;unicode-range:U+20-7E,U+2018-201D}*{margin:0}body{width:1080px;height:1080px;overflow:hidden;position:relative}svg{position:absolute;inset:0}p{position:absolute;box-sizing:border-box;padding:20px 26px 14px;text-align:center;font:700 43px/1.28 Anek;color:${INK};text-wrap:balance}</style><div id="a"></div>`);
for (const [i, c] of list.entries()) {
  const n = i + 1; if (only.length && !only.includes(n)) continue;
  // The one who speaks first stands on the left. A mirrored drawing may hold no words.
  if (c.mirror) Object.assign(c, { art: `<g transform="translate(1080 0) scale(-1 1)">${c.art}</g>`, say: c.say.map(([t, x, y, w, [tx, ty]]) => [t, 1080 - x - w, y, w, [1080 - tx, ty]]) });
  await page.evaluate(async ({ c, INK }) => {
    const a = document.getElementById('a');
    a.innerHTML = `<svg viewBox="0 0 1080 1080"><defs><pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="4" cy="4" r="1.7" fill="#0000001c"/></pattern><filter id="hand" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".013" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="9"/></filter></defs><g filter="url(#hand)">${c.art}</g></svg><svg id="b" viewBox="0 0 1080 1080"></svg>${c.say.map(([t, x, y, w]) => `<p style="left:${x}px;top:${y}px;width:${w}px">${t}</p>`).join('')}<svg viewBox="0 0 1080 1080"><rect x="5" y="5" width="1070" height="1070" fill="none" stroke="${INK}" stroke-width="10"/></svg>`;
    await document.fonts.load('700 43px Anek', 'അa'); await document.fonts.ready;
    document.getElementById('b').innerHTML = [...a.querySelectorAll('p')].map((p, k) => {
      const [, x, y, w, [tx, ty]] = c.say[k], h = p.offsetHeight, from = Math.max(x + 60, Math.min(x + w - 60, x + w / 2 + (tx - x - w / 2) * 0.5)), wide = p.scrollWidth > p.offsetWidth && console.log(`TOO WIDE ${c.t}: ${c.say[k][0]}`), body = `M${x + 34} ${y}H${x + w - 34}Q${x + w} ${y} ${x + w} ${y + 34}V${y + h - 34}Q${x + w} ${y + h} ${x + w - 34} ${y + h}H${from + 24}Q${from + (tx - from) * 0.4 + 10} ${y + h + (ty - y - h) * 0.6} ${tx} ${ty}Q${from + (tx - from) * 0.2 - 10} ${y + h + (ty - y - h) * 0.5} ${from - 24} ${y + h}H${x + 34}Q${x} ${y + h} ${x} ${y + h - 34}V${y + 34}Q${x} ${y} ${x + 34} ${y}Z`;
      return `<path d="${body}" fill="#fffdf6" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`;
    }).join('');
  }, { c, INK });
  const png = await page.screenshot();
  const both = await page.evaluate(async (d) => { const im = new Image(); im.src = d; await im.decode(); const k = document.createElement('canvas'); const as = (w, type, q) => { k.width = k.height = w; k.getContext('2d').drawImage(im, 0, 0, w, w); return k.toDataURL(type, q).split(',')[1]; }; return [['webp', as(1000, 'image/webp', 0.82)], ['jpg', as(720, 'image/jpeg', 0.8)]]; }, `data:image/png;base64,${png.toString('base64')}`);
  for (const [end, data] of both) writeFileSync(new URL(`static/cartoons/${n}.${end}`, root), Buffer.from(data, 'base64'));
}
await browser.close();
