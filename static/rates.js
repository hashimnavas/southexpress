// Sums and wording shared by the page builder and the browser.
const OUNCE = 31.1034768;
export const GULF = [['USD', 'us', 'യുഎസ് ഡോളർ'], ['AED', 'ae', 'യുഎഇ ദിർഹം'], ['SAR', 'sa', 'സൗദി റിയാൽ'], ['QAR', 'qa', 'ഖത്തർ റിയാൽ'], ['KWD', 'kw', 'കുവൈത്ത് ദിനാർ'], ['OMR', 'om', 'ഒമാൻ റിയാൽ'], ['BHD', 'bh', 'ബഹ്റൈൻ ദിനാർ']];
export const LANDS = [['USD', 'us', 'ഡോളർ', '$'], ['AED', 'ae', 'ദിർഹം', ''], ['INR', 'in', 'രൂപ', '₹']];
export const toRupees = (m, code) => m.fx.INR / (m.fx[code] || 1);
const say = (n, sign) => sign + n.toLocaleString(sign === '₹' ? 'en-IN' : 'en-US', n < 1000 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 0 });
// Pavan (8 g) and gram of 22 carat, gram of 24 carat, gram of silver.
export const metalPrice = (m, code) => m.gold / OUNCE * (m.fx[code] || 1) * 8 * 22 / 24;
export const metals = (m, code, sign) => { const g = m.gold / OUNCE * (m.fx[code] || 1), s = m.silver / OUNCE * (m.fx[code] || 1); return [metalPrice(m, code), g * 22 / 24, g, s].map((n) => say(n, sign)); };
// Change in percent against the last day before today.
export const change = (now, before) => (before ? Math.round((now / before - 1) * 1e4) / 100 : 0);
export const yesterday = (m) => { const today = m.at.slice(0, 10); return m.days.filter((d) => d.d < today).at(-1) || null; };
export const arrow = (pc) => (pc > 0 ? 'up' : pc < 0 ? 'down' : 'same');
export const moved = (pc) => (pc ? `${pc > 0 ? '▲' : '▼'} ${Math.abs(pc).toFixed(2)}%` : 'മാറ്റമില്ല');
export const sane = (m) => m && m.gold > 500 && m.gold < 50000 && m.silver > 5 && m.silver < 1000 && ['INR', ...GULF.slice(1).map((g) => g[0])].every((c) => m.fx?.[c] > 0) && m.fx.INR > 40 && m.fx.INR < 250;
// What 1,000 dirhams bring today, and the difference from yesterday in rupees.
export const send = (m) => { const y = yesterday(m), now = Math.round(1000 * toRupees(m, 'AED')), d = y ? now - Math.round(1000 * toRupees(y, 'AED')) : 0; return { now: `₹${now.toLocaleString('en-IN')}`, way: arrow(d), words: d ? `ഇന്നലത്തേക്കാൾ ₹${Math.abs(d)} ${d > 0 ? 'കൂടുതൽ' : 'കുറവ്'}` : 'ഇന്നലത്തെ അതേ നിരക്ക്' }; };
