// Chooses today's table and drink before the first picture loads, never the same as last time. On festival days the festival's own table is there. /?scene=pori-lemon shows a chosen pair.
(() => {
  const tables = { pori: '#3a1d16', vada: '#8f7059' };
  // festival tables: the colour, and the table picture for the space around the page
  const feasts = { onam: ['#7a2015', 'onam'], vishu: ['#3a1d16', 'pori'], eid: ['#a87f52', 'vase'], christmas: ['#2f6a66', 'bench'], newyear: ['#101d38', 'newyear'] }, feastOf = (t) => feasts[t.replace(/\d+$/, '')];
  const drinks = ['chai', 'black', 'lemon', 'chamomile'];
  const desk = document.querySelector('.desk'), pin = desk.querySelector('.pin'), root = document.documentElement.dataset.root || '/';
  let last = [];
  try { last = (localStorage.getItem('scene') || '').split('-'); } catch { /* not kept */ }
  const asked = (new URLSearchParams(location.search).get('scene') || '').split('-');
  const one = (list, not) => { const l = list.length > 1 ? list.filter((x) => x !== not) : list; return l[Math.floor(Math.random() * l.length)]; };
  const ready = pin.dataset.tables.split(' ').filter((t) => tables[t]);
  const india = new Date(Date.now() + 198e5).toISOString().slice(0, 10), drawn = pin.dataset.tables.split(' ').filter(feastOf);
  const feast = (pin.dataset.feasts || '').split(' ').map((f) => f.split('/')).find(([t, from, to]) => drawn.includes(t) && india >= from && india <= to)?.[0];
  const table = [...ready, ...drawn].includes(asked[0]) ? asked[0] : feast || one(ready, last[0]), drink = drinks.includes(asked[1]) ? asked[1] : one(drinks, last[1]);
  try { localStorage.setItem('scene', `${table}-${drink}`); } catch { /* not kept */ }
  const dir = `${root}table/${innerWidth / innerHeight < 0.95 ? 'tall' : 'wide'}/${table}/`;
  const v = `?v=${pin.dataset.v}`; // new pictures get a new address, so a browser never shows old ones
  Object.assign(desk.dataset, { dir, drink, v });
  const [colour, cloth] = feastOf(table) || [tables[table], table];
  pin.style.background = colour;
  // a phone shows the paper from edge to edge, so it needs no table around it
  document.body.style.background = innerWidth > 640 ? `${colour} url(${root}table/${cloth}.jpg) center top/1200px auto` : colour;
  // After dark in Kerala the first picture is dim too, until mood.js lights the lamp.
  const ask = new URLSearchParams(location.search).get('sky'), hour = (Date.now() / 36e5 + 5.5) % 24;
  if (ask ? /night/.test(ask) : hour < 6.2 || hour > 18.7) pin.classList.add('dim');
  const img = new Image();
  img.fetchPriority = 'high'; img.alt = pin.dataset.alt; img.src = `${dir}still-${drink}.jpg${v}`;
  pin.prepend(img);
})();
