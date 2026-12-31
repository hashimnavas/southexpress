import { playerPhoto } from './scripts/lib/player.mjs';
const get = async (u) => { const r = await fetch(u, { headers: { 'user-agent': process.env.SITE_UA } }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); };
for (const n of ['Tumi Sekhukhune','Dasun Shanaka','Shubman Gill','Abhishek Sharma','Jasprit Bumrah','Suné Luus','Sikandar Raza','Tilak Varma','Arshdeep Singh','Harmanpreet Kaur','Laura Wolvaardt','Varun Chakaravarthy'])
  try { const p = await playerPhoto(get, n); console.log('PLAYER', n, '|', p ? `${p.src} ${p.w}x${p.h} ${p.license} ${p.credit} ${p.page.split('File:')[1]}` : 'none'); } catch (e) { console.log('PLAYER', n, 'ERROR', e.message); }
