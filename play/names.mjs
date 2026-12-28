// Nicknames are public, so they are short, readable, and not somebody official.
export const VULGAR = ['fuck', 'shit', 'bitch', 'cunt', 'dick', 'porn', 'rape', 'nigg', 'whore', 'slut', 'asshole', 'penis', 'vagina', 'hitler', 'nazi', 'thayoli', 'kunna', 'pooru', 'pundachi', 'മൈര', 'മൈര്', 'പൂറ', 'തായോളി', 'കുണ്ണ', 'പുണ്ടച്ചി', 'കൂത്തിച്ചി', 'വേശ്യ'];
const NO = [...VULGAR, 'admin', 'moderator', 'southexpress', 'official', 'google', 'സൗത്ത്എക്സ്പ്രസ്', 'myr', 'maire', 'thendi', 'patti', 'poori', 'തെണ്ടി', 'പട്ടി'];
const LOOK = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', $: 's', '@': 'a' };
export const keyOf = (n) => n.normalize('NFKC').toLowerCase().replace(/[\u200c\u200d\s._-]/g, '');
export function checkName(raw) {
  if (typeof raw !== 'string') return { error: 'short' };
  const nick = raw.normalize('NFC').replace(/\s+/g, ' ').trim(), size = [...nick.replace(/[\p{M}\u200c\u200d]/gu, '')].length;
  if (size < 2) return { error: 'short' };
  if (size > 16 || nick.length > 40) return { error: 'long' };
  if (!/^[A-Za-z0-9\u0d00-\u0d7f\u200c\u200d ._-]+$/.test(nick) || !/[A-Za-z\u0d05-\u0d39\u0d7a-\u0d7f]/.test(nick) || /\d{6}/.test(nick)) return { error: 'letters' };
  const key = keyOf(nick), plain = [...key].map((c) => LOOK[c] || c).join('');
  if (!key || NO.some((w) => key.includes(keyOf(w)) || plain.includes(keyOf(w)))) return { error: 'taken' };
  return { nick, key };
}
