// The "Advertise with us" page: tries a shop's name on the three places, and shows the visitor numbers.
const names = document.querySelectorAll('[data-name]'), form = document.querySelector('.try'), box = form.querySelector('input');
const show = () => { for (const e of names) e.textContent = box.value.trim() || box.placeholder; };
form.hidden = false; form.addEventListener('submit', (e) => { e.preventDefault(); box.blur(); }); box.addEventListener('input', show); show();
try {
  const r = await (await fetch('/api/play/visitors')).json();
  if (Number.isInteger(r.week)) {
    for (const k of ['week', 'month']) document.querySelector(`[data-n=${k}]`).textContent = r[k].toLocaleString('en-IN');
    document.querySelector('.reach dl').hidden = false; document.querySelector('.soon').hidden = true;
  }
} catch { /* the numbers stay away */ }
