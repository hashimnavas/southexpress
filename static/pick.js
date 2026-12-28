// Chooses today's table and drink before the first picture loads, never the same as last time. /?scene=rock-lemon shows a chosen pair.
(() => {
  const tables = { wood: '#6b4128', rock: '#77716b', bench: '#2f6a68', concrete: '#98948d', vase: '#a97a4f', pori: '#3a1d16', vada: '#8f7059' };
  const drinks = ['chai', 'black', 'coffee', 'chamomile', 'milk', 'lemon'];
  const desk = document.querySelector('.desk'), pin = desk.querySelector('.pin'), root = document.documentElement.dataset.root || '/';
  let last = [];
  try { last = (localStorage.getItem('scene') || '').split('-'); } catch { /* not kept */ }
  const asked = (new URLSearchParams(location.search).get('scene') || '').split('-');
  const one = (list, not) => { const l = list.length > 1 ? list.filter((x) => x !== not) : list; return l[Math.floor(Math.random() * l.length)]; };
  const ready = pin.dataset.tables.split(' ').filter((t) => tables[t]);
  const table = ready.includes(asked[0]) ? asked[0] : one(ready, last[0]), drink = drinks.includes(asked[1]) ? asked[1] : one(drinks, last[1]);
  try { localStorage.setItem('scene', `${table}-${drink}`); } catch { /* not kept */ }
  const dir = `${root}table/${innerWidth / innerHeight < 0.95 ? 'tall' : 'wide'}/${table}/`;
  Object.assign(desk.dataset, { dir, drink });
  pin.style.background = tables[table];
  // a phone shows the paper from edge to edge, so it needs no table around it
  document.body.style.background = innerWidth > 640 ? `${tables[table]} url(${root}table/${table}.jpg) center top/1200px auto` : tables[table];
  const img = new Image();
  img.fetchPriority = 'high'; img.alt = pin.dataset.alt; img.src = `${dir}still-${drink}.jpg`;
  pin.prepend(img);
})();
