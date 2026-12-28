// Puzzles that follow from the date alone, so nothing has to be stored.
import { WORDS } from './words.mjs';
export const istDay = (t = Date.now()) => new Date(t + 198e5).toISOString().slice(0, 10);
export const addDays = (day, n) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10);
export const weekStart = (day) => addDays(day, -((new Date(day).getUTCDay() + 6) % 7)); // Monday
const number = (day) => Math.floor(Date.parse(day) / 864e5);

// Same numbers for the same seed, everywhere.
export function dice(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const mix = (list, r) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export const PER_DAY = 5;
export function wordsOf(day) {
  const days = Math.floor(WORDS.length / PER_DAY), n = number(day), round = Math.floor(n / days);
  const at = (n % days) * PER_DAY;
  return mix(WORDS, dice(round * 7919 + 11)).slice(at, at + PER_DAY).map((w, i) => {
    const r = dice(n * 31 + i);
    let tiles = mix(w.parts, r);
    for (let k = 0; k < 9 && tiles.join() === w.parts.join(); k++) tiles = mix(w.parts, r);
    if (tiles.join() === w.parts.join()) tiles = [...w.parts].reverse();
    return { ...w, tiles };
  });
}

// Mini sudoku: six rows, six columns, six boxes of 2 x 3.
const box = (i) => Math.floor(i / 12) * 2 + Math.floor((i % 6) / 3);
const PEERS = Array.from({ length: 36 }, (_, i) => Array.from({ length: 36 }, (_, j) => j).filter((j) => j !== i && (Math.floor(i / 6) === Math.floor(j / 6) || i % 6 === j % 6 || box(i) === box(j))));
export function solutions(grid, max = 2) {
  const g = [...grid];
  const go = () => {
    let best = -1, options = null;
    for (let i = 0; i < 36; i++) {
      if (g[i]) continue;
      const free = [1, 2, 3, 4, 5, 6].filter((v) => PEERS[i].every((j) => g[j] !== v));
      if (!options || free.length < options.length) { best = i; options = free; }
      if (!free.length) return 0;
    }
    if (best < 0) return 1;
    let n = 0;
    for (const v of options) { g[best] = v; n += go(); if (n >= max) break; }
    g[best] = 0;
    return n;
  };
  return go();
}
const made = new Map();
export function sudokuOf(day) {
  if (made.has(day)) return made.get(day);
  const r = dice(number(day) * 104729 + 5), digits = mix([1, 2, 3, 4, 5, 6], r);
  const rows = mix([0, 1, 2], r).flatMap((b) => mix([0, 1], r).map((k) => b * 2 + k)), cols = mix([0, 1], r).flatMap((b) => mix([0, 1, 2], r).map((k) => b * 3 + k));
  const answer = rows.flatMap((y) => cols.map((x) => digits[(x + (y % 2) * 3 + Math.floor(y / 2)) % 6]));
  const grid = [...answer];
  let left = 36;
  for (const i of mix(answer.map((_, k) => k), r)) {
    if (left <= 16) break;
    const was = grid[i]; grid[i] = 0;
    if (solutions(grid) === 1) left--; else grid[i] = was;
  }
  const out = { grid, answer };
  if (made.size > 3) made.clear();
  made.set(day, out);
  return out;
}
export const solved = (day, cells) => {
  const { grid } = sudokuOf(day);
  return Array.isArray(cells) && cells.length === 36 && cells.every((v, i) => Number.isInteger(v) && v >= 1 && v <= 6 && (!grid[i] || grid[i] === v) && PEERS[i].every((j) => cells[j] !== v));
};
