// The lock: a 6-digit code opens the game on this tablet. The editor of the site makes the code.
const $ = (q) => document.querySelector(q), API = '/api/play/grade1';
const post = (body) => fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(async (r) => ({ ok: r.ok, ...(await r.json()) }), () => ({ error: 'net' }));
const SAYS = { wrong: 'That is not the code. Try again.', wait: 'Too many tries today. Please try again tomorrow.', unset: 'There is no code yet. A parent makes it below.', easy: 'Use 6 digits that are not so easy, unlike 123456.', unknown: 'Please sign in first.', net: 'No internet. Please try again.' };
const go = (form, body) => form.addEventListener('submit', async (e) => {
  e.preventDefault(); const b = form.querySelector('button'); b.disabled = true;
  const r = await post({ ...body, code: form.code.value.replace(/\D/g, '') }); b.disabled = false;
  if (r.ok) location.replace('/grade1/'); else { $('#note').textContent = SAYS[r.error] || 'Something went wrong. Please try again later.'; form.code.value = ''; form.code.focus(); }
});
go($('#open'), { do: 'open' }); go($('#make'), { do: 'code' });
fetch(API).then((r) => r.json()).then((s) => {
  if (!s.set) { $('#note').textContent = SAYS.unset; $('#parents').open = true; }
  $('#make').hidden = !s.editor;
  if (s.editor) $('#how').textContent = `${s.set ? 'A new code closes the game on all tablets. ' : ''}Choose 6 digits that nobody can guess.`;
  else { const a = document.createElement('a'); a.href = '/write/'; a.textContent = 'Sign in here'; $('#how').append(a, ' with your editor account, then come back to this page to make the code.'); }
}).catch(() => { $('#note').textContent = SAYS.net; });
