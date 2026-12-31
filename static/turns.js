// Shows the next cartoon and the next part of the story at their hour, also on a page that stays open.
const list = [...document.querySelectorAll('[data-from],[data-until]')];
function turn() {
  const now = Date.now(); let wait = Infinity;
  for (const e of list) {
    const from = +e.dataset.from || 0, until = +e.dataset.until || Infinity;
    e.hidden = now < from || now >= until;
    for (const t of [from, until]) if (t > now) wait = Math.min(wait, t - now);
  }
  if (wait < 864e5) setTimeout(turn, wait + 500);
}
turn();
