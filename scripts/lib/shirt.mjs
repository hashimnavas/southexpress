// The back of a cricket shirt in the team's colours, for a player of the match without a free photo. No badges or sponsors.
import { esc } from './text.mjs';
import { team } from '../../static/teams.js';
// shirt, trim, lettering
const KIT = { IND: ['#1d58b8', '#f58220', '#fff'], SL: ['#15357f', '#f6c343', '#fff'], ZIM: ['#c4142d', '#ffd200', '#fff'], AUS: ['#f3c02c', '#0b5d3b', '#0b4a30'], NZ: ['#24272b', '#a9c0c9', '#fff'], SA: ['#1b7a49', '#ffc72c', '#ffd95e'], RSA: ['#1b7a49', '#ffc72c', '#ffd95e'], ENG: ['#1b3565', '#d3202f', '#fff'], PAK: ['#10633f', '#cfe36f', '#fff'], BAN: ['#0c6e4c', '#e03a3e', '#fff'], AFG: ['#1756a8', '#d32f2f', '#fff'], IRE: ['#2f9150', '#14284b', '#fff'], WIN: ['#7f2038', '#f5c542', '#fff'], WI: ['#7f2038', '#f5c542', '#fff'], SCO: ['#43307c', '#e9e4f5', '#fff'], NED: ['#ee6a1f', '#14284b', '#fff'], NEP: ['#23428f', '#d81e3a', '#fff'], USA: ['#22335f', '#c8203a', '#fff'], UAE: ['#5b6066', '#c4142d', '#fff'], NAM: ['#1f4391', '#d7282f', '#fff'], OMA: ['#b92a2e', '#1f7a45', '#fff'] };
const PLAIN = ['#e9e2d2', '#a80d23', '#7d0b1b'], WHITE = '#f3efe4';
const BODY = 'M108 30C122 44 178 44 192 30L234 50C239 120 235 220 241 310C200 325 100 325 59 310C65 220 61 120 66 50Z';
const LEFT = 'M108 30L66 50C44 62 26 98 12 146L64 166C67 146 70 132 74 112Z', RIGHT = 'M192 30L234 50C256 62 274 98 288 146L236 166C233 146 230 132 226 112Z';

export function shirt(name, code, type) {
  const [own, trim, ink] = KIT[code] || PLAIN, white = type === 'Test', body = white ? WHITE : own, letters = white ? (own === '#f3c02c' ? trim : own) : ink;
  const last = name.trim().split(/\s+/).at(-1).toUpperCase(), side = KIT[code] ? team(code)[0] : '';
  // Long names are pressed together to stay between the shoulders.
  const fit = (n, max) => (n > max ? ` textLength="${max}" lengthAdjust="spacingAndGlyphs"` : '');
  return `<svg class="kit" viewBox="0 0 300 330" role="img" aria-label="${esc(name)}${side ? `, ${esc(side)}` : ''}"><defs><clipPath id="kit-c"><path d="${BODY}"/><path d="${LEFT}"/><path d="${RIGHT}"/></clipPath><linearGradient id="kit-s"><stop offset=".18" stop-color="#000" stop-opacity=".34"/><stop offset=".36" stop-color="#fff" stop-opacity=".1"/><stop offset=".52" stop-color="#fff" stop-opacity=".17"/><stop offset=".68" stop-color="#000" stop-opacity=".03"/><stop offset=".83" stop-color="#000" stop-opacity=".4"/></linearGradient><linearGradient id="kit-g"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".42"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><filter id="kit-b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4"/></filter></defs>
<g clip-path="url(#kit-c)"><path fill="${body}" d="${LEFT}${RIGHT}"/><path fill="none" stroke="${trim}" stroke-width="15" d="M8 142L68 164M292 142L232 164"/><path fill="#000" opacity=".22" d="M66 50C70 90 72 130 62 170L40 160C56 130 62 90 66 50ZM234 50C230 90 228 130 238 170L260 160C244 130 238 90 234 50Z" filter="url(#kit-b)"/>
<path fill="${body}" d="${BODY}"/><path fill="${trim}" d="M63 112C80 180 82 250 72 318L59 316V310C63 230 62 170 63 112ZM237 112C220 180 218 250 228 318L241 316V310C237 230 238 170 237 112Z"/><path fill="url(#kit-s)" d="${BODY}"/>
<g fill="none" stroke-width="9" stroke-linecap="round" filter="url(#kit-b)"><path stroke="#000" opacity=".28" d="M96 196C112 226 110 262 98 306M202 180C188 222 194 264 206 300M150 232C144 258 150 284 146 316M78 66C92 84 98 104 92 128M222 66C208 84 202 104 208 128"/><path stroke="#fff" opacity=".22" d="M112 200C126 232 122 266 114 304M186 196C174 230 178 262 188 302M88 58C104 78 108 98 104 122"/></g>
<path fill="none" stroke="#0005" stroke-width="1" stroke-dasharray="3 2" d="M61 303C102 317 198 317 239 303"/></g>
<path fill="${trim}" d="M106 31C122 48 178 48 194 31L188 24C174 37 126 37 112 24Z"/><path fill="#0004" d="M112 24C126 37 174 37 188 24C174 29 126 29 112 24Z"/>
<g fill="${letters}" text-anchor="middle"><text x="150" y="112" font-size="33" font-weight="800"${fit(last.length * 21, 142)}>${esc(last)}</text>${side ? `<text x="150" y="146" font-size="19" font-weight="700"${fit([...side].length * 10, 124)}>${esc(side)}</text>` : ''}</g>
<g clip-path="url(#kit-c)"><path class="gleam" fill="url(#kit-g)" d="M-150 -20H-60L-130 350H-220Z"/></g></svg>`;
}
