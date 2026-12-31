// The hidden object: which one hides today, and how it is drawn. Ink lines only, so that it looks printed on the page.
// [id, name, "a ... is hidden", drawing in a 48 by 48 box]
export const THINGS = [
  ['lizard', 'പല്ലി', '<path d="M30 6c4 0 7 3 6 7l-3 5c1 7-3 11-7 15-4 3-9 4-12 8-1 2-3 2-4 1 1-6 6-8 9-12 3-3 2-8 4-12 2-3 1-5 2-8s3-4 5-4z" class="f"/><path d="M33 19l7 1 3 5M24 17l-7-2-4 3M26 32l6 4 5-1M19 29l-7-4-5 1"/><path d="M29 10h.1M34 12h.1" class="e"/>'],
  ['umbrella', 'കുട', '<path d="M24 7C13 7 5 15 4 25c3-3 7-3 10 0 3-3 7-3 10 0 3-3 7-3 10 0 3-3 7-3 10 0C43 15 35 7 24 7z" class="f"/><path d="M24 4v36c0 5-7 5-7 0M14 25c0-8 4-15 10-18 6 3 10 10 10 18"/>'],
  ['key', 'താക്കോൽ', '<circle cx="14" cy="16" r="9"/><circle cx="14" cy="16" r="4"/><path d="M20 22l20 20M34 36l5-5M29 31l4-4"/>'],
  ['chilli', 'കാന്താരി മുളക്', '<path d="M31 12c6 2 7 8 4 14C31 35 20 42 7 42c11-5 14-12 16-20 1-6 3-11 8-10z" class="f"/><path d="M31 12c0-4 3-6 7-8M25 14c2-3 9-4 12 0"/>'],
  ['spectacles', 'കണ്ണട', '<circle cx="13" cy="28" r="8"/><circle cx="35" cy="28" r="8"/><path d="M21 27c2-2 4-2 6 0M5 26L9 13l4-1M43 26l-4-13-4-1"/>'],
  ['ant', 'ഉറുമ്പ്', '<ellipse cx="35" cy="26" rx="8" ry="6" class="f"/><circle cx="22" cy="25" r="4" class="f"/><circle cx="12" cy="23" r="5" class="f"/><path d="M20 28l-5 11M23 29v11M25 27l7 12M20 22l-4-10M23 21l1-11M25 23l8-10M9 19L4 11M13 18l1-9"/>'],
  ['coin', 'പഴയ നാണയം', '<circle cx="24" cy="24" r="18"/><circle cx="24" cy="24" r="14.500"/><path d="M17 16h14M17 21h14M20 16c8 0 8 10 0 10h-2l10 9"/>'],
  ['snail', 'ഒച്ച്', '<path d="M4 40h33c5 0 7-4 7-9v-7M38 24l-4-7M44 24l2-8M38 24c0 5-1 9-5 10"/><circle cx="20" cy="26" r="13" class="f"/><path d="M20 26c0-3 5-2 5 1 0 5-10 5-10-1 0-8 14-8 15 1"/>'],
  ['cap', 'പേനയുടെ അടപ്പ്', '<path d="M8 32L30 10c3-3 11 5 8 8L16 40c-3 2-10-5-8-8z" class="f"/><path d="M32 8l3-3 8 8-16 17M12 28l8 8"/>'],
  ['fish', 'മത്തി', '<path d="M4 24c8-11 22-12 32-2l8-7c-2 6-2 12 0 18l-8-7C26 36 12 35 4 24z" class="f"/><path d="M15 17c3 4 3 10 0 14M21 20l3 3-3 3M27 20l3 3-3 3"/><path d="M10 22h.1" class="e"/>'],
  ['slipper', 'ഒറ്റച്ചെരിപ്പ്', '<path d="M17 5c8-2 13 5 12 14-1 6 2 10 1 16-1 7-10 10-14 4-3-5 0-10-2-16C11 15 10 7 17 5z" class="f"/><path d="M21 11c-5 3-7 7-7 12M21 11c4 3 7 6 8 11"/>'],
  ['drumstick', 'ചെണ്ടക്കോൽ', '<path d="M7 41L33 13"/><path d="M10 43L36 16" /><path d="M32 13c0-6 7-10 11-6s0 11-6 11z" class="f"/>'],
  ['cashew', 'കശുവണ്ടി', '<path d="M14 8c10-5 24 2 25 15 1 11-8 18-15 17-6-1-6-8-1-10 5-3 4-8-1-9-6-1-13 1-15-4-1-4 3-7 7-9z" class="f"/><path d="M14 13c9-2 19 3 20 11"/>'],
];
const luck = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ (h >>> 13)) >>> 0; };
export const thingOf = (day) => THINGS[Math.round(Date.parse(day) / 864e5) % THINGS.length];
// The place with the lowest number wins: when a box is missing today, the others keep their order.
export const spotOf = (day, ids) => [...ids].sort((a, b) => luck(day + a) - luck(day + b))[0];
export const FOUND = 20, HINTED = 10;
