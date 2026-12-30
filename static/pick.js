// Chooses today's table and drink before the first picture loads, never the same as last time. /?scene=pori-lemon shows a chosen pair.
(() => {
  const tables = { pori: '#3a1d16', vada: '#8f7059' };
  const drinks = ['chai', 'black', 'lemon', 'chamomile'];
  const desk = document.querySelector('.desk'), pin = desk.querySelector('.pin'), root = document.documentElement.dataset.root || '/';
  let last = [];
  try { last = (localStorage.getItem('scene') || '').split('-'); } catch { /* not kept */ }
  const asked = (new URLSearchParams(location.search).get('scene') || '').split('-');
  const one = (list, not) => { const l = list.length > 1 ? list.filter((x) => x !== not) : list; return l[Math.floor(Math.random() * l.length)]; };
  const ready = pin.dataset.tables.split(' ').filter((t) => tables[t]);
  const table = ready.includes(asked[0]) ? asked[0] : one(ready, last[0]), drink = drinks.includes(asked[1]) ? asked[1] : one(drinks, last[1]);
  try { localStorage.setItem('scene', `${table}-${drink}`); } catch { /* not kept */ }
  const dir = `${root}table/${innerWidth / innerHeight < 0.95 ? 'tall' : 'wide'}/${table}/`;
  const v = `?v=${pin.dataset.v}`; // new pictures get a new address, so a browser never shows old ones
  Object.assign(desk.dataset, { dir, drink, v });
  pin.style.background = tables[table];
  // a phone shows the paper from edge to edge, so it needs no table around it
  document.body.style.background = innerWidth > 640 ? `${tables[table]} url(${root}table/${table}.jpg) center top/1200px auto` : tables[table];
  // After dark in Kerala the first picture is dim too, until mood.js lights the lamp.
  const ask = new URLSearchParams(location.search).get('sky'), hour = (Date.now() / 36e5 + 5.5) % 24;
  if (ask ? /night/.test(ask) : hour < 6.2 || hour > 18.7) pin.classList.add('dim');
  const img = new Image();
  img.fetchPriority = 'high'; img.alt = pin.dataset.alt; img.src = `${dir}still-${drink}.jpg${v}`;
  pin.prepend(img);
})();
