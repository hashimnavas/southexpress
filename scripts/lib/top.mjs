// The front page's top story. After six hours it gives way to the best newer one.
export const TOP_HOURS = 6;

// "list" comes best first. With no story under six hours old, the newest one leads.
export function topFirst(list, now, hasPhoto) {
  const young = list.filter((p) => now - Date.parse(p.date) < TOP_HOURS * 36e5);
  const pool = young.length ? young : [...list].sort((a, b) => Date.parse(b.date) - Date.parse(a.date)).slice(0, 1);
  if (!pool.length) return list;
  // The top place needs a photo: if the first story has none, the next one that is about as important and has one goes up, or else any with one.
  const top = pool.find((p) => hasPhoto(p) && p.importance >= pool[0].importance - 1) || pool.find(hasPhoto) || pool[0];
  return [top, ...list.filter((p) => p !== top)];
}
