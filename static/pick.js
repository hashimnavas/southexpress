// Chooses today's table, drink and hand before the first picture loads, never the same as last time. /?scene=pori-lemon-1 shows a chosen set.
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
  const hands = pin.dataset.hands.split(' '), hand = hands.includes(asked[2]) ? asked[2] : one(hands, last[2]);
  try { localStorage.setItem('scene', `${table}-${drink}-${hand}`); } catch { /* not kept */ }
  const dir = `${root}scene/${innerWidth / innerHeight < 0.95 ? 'tall' : 'wide'}/${table}/`;
  Object.assign(desk.dataset, { dir, drink, hand });
  pin.style.background = tables[table];
  // a phone shows the paper from edge to edge, so it needs no table around it
  document.body.style.background = innerWidth > 640 ? `${tables[table]} url(${root}table/${table}.jpg) center top/1200px auto` : tables[table];
  const img = new Image();
  img.fetchPriority = 'high'; img.alt = pin.dataset.alt; img.src = `${dir}still-${drink}.jpg`;
  pin.prepend(img);
})();
