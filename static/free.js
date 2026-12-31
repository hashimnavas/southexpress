// Which days a banner place is taken. The page /sell/ and the server (play/posters.mjs) both use this.
export const dayAfter = (day, n = 1) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10);
// The ads in `list` ({ from, to }) that share a day with from..to.
export const clashes = (list, from, to) => list.filter((a) => a.from <= to && from <= a.to);
// The last taken day when `day` is taken, counting ads that follow each other without a free day. Null when it is free.
export function takenTill(list, day) {
  let d = day;
  for (let a; (a = list.find((x) => x.from <= d && d <= x.to));) d = dayAfter(a.to);
  return d === day ? null : dayAfter(d, -1);
}
// The last day of a month that begins on `from`: 15 January to 14 February, 31 January to 28 February.
export function monthFrom(from) {
  const [y, m, d] = from.split('-').map(Number), last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return d > last ? new Date(Date.UTC(y, m, last)).toISOString().slice(0, 10) : new Date(Date.UTC(y, m, d - 1)).toISOString().slice(0, 10);
}
