// The old radio on the table reads the five front stories. The sound is made at every publish (scripts/radio.mjs).
// Without it, a phone or computer that has its own Malayalam voice reads them; without that too, there is no radio.
const all = (s) => [...document.querySelectorAll(s)], root = document.documentElement.dataset.root || '/';
const box = document.querySelector('.onair'), keys = all('[data-radio]');
export const radio = { on: false, ready: Promise.resolve(false) };
const talk = globalThis.speechSynthesis, mine = () => talk?.getVoices().find((v) => /^ml\b/i.test(v.lang)) || null;
const voice = () => new Promise((ok) => { if (!talk || mine()) return ok(talk ? mine() : null); talk.addEventListener?.('voiceschanged', () => ok(mine()), { once: true }); setTimeout(() => ok(mine()), 2500); });

if (box && keys.length) radio.ready = (async () => {
  let news; try { news = await (await fetch(`${root}radio.json`)).json(); } catch { return false; }
  if (!news?.list?.length) return false;
  const own = news.file ? null : await voice();
  if (!news.file && !own) return false;
  const $ = (s) => box.querySelector(s), bar = $('progress'), hold = $('.hold'), fail = $('.fail');
  const ago = Math.max(0, Math.round((Date.now() - Date.parse(news.at)) / 6e4));
  $('small').textContent = ago < 60 ? 'ഇപ്പോൾ പുതുക്കിയത്' : `${Math.round(ago / 60)} മണിക്കൂർ മുമ്പ്`;
  $('ol').replaceChildren(...news.list.map((s) => { const li = document.createElement('li'), a = document.createElement('a'); a.href = s.path; a.textContent = s.title; li.append(a); return li; }));
  if (own) $('.by').textContent = 'നിങ്ങളുടെ ഫോണിലെ ശബ്ദം';
  const show = (on) => {
    radio.on = on; box.classList.toggle('still', !on); hold.setAttribute('aria-label', on ? 'നിർത്തുക' : 'കേൾക്കുക');
    for (const k of keys) k.setAttribute('aria-pressed', on);
    const chip = document.querySelector('.radio span'); if (chip) chip.textContent = on ? 'നിർത്തുക' : 'വാർത്ത കേൾക്കാം';
    dispatchEvent(new Event('radio'));
  };
  const sorry = () => { fail.textContent = 'ശബ്ദം കിട്ടിയില്ല. അൽപം കഴിഞ്ഞ് വീണ്ടും നോക്കൂ.'; show(false); };
  let start, stop;
  if (news.file) {
    // The sponsor, if there is one, comes before the news. When its sound is missing, the news starts at once.
    const parts = [...(news.ad?.file ? [news.ad] : []), news], total = parts.reduce((n, p) => n + p.sec, 0), sound = new Audio(); let at = 0, over = false;
    const tune = (i) => { at = i; sound.src = root + parts[i].file.slice(1); }, more = () => at < parts.length - 1;
    const go = () => sound.play().catch((e) => { if (e.name === 'AbortError') return; if (more()) { tune(at + 1); go(); } else sorry(); });
    sound.preload = 'none'; tune(0);
    sound.addEventListener('timeupdate', () => { bar.value = Math.min(1, (parts.slice(0, at).reduce((n, p) => n + p.sec, 0) + sound.currentTime) / total); });
    sound.addEventListener('play', () => show(true)); sound.addEventListener('pause', () => { if (!sound.ended || !more()) show(false); });
    sound.addEventListener('ended', () => { if (more()) { tune(at + 1); go(); } else { over = true; show(false); } });
    start = () => { if (over && parts.length > 1) tune(0); else if (sound.error) sound.load(); over = false; go(); };
    stop = () => sound.pause();
    if ('mediaSession' in navigator && globalThis.MediaMetadata) sound.addEventListener('play', () => { navigator.mediaSession.metadata = new MediaMetadata({ title: 'പ്രധാന വാർത്തകൾ', artist: 'സൗത്ത് എക്സ്പ്രസ്സ് റേഡിയോ' }); });
  } else {
    // One story at a time: some phones fall silent in the middle of a long text.
    const lines = [...(news.ad ? [news.ad.say] : []), ...news.list.map((s) => `${s.title}. ${s.say}`)]; let at = 0, turn = 0;
    const next = (t) => {
      if (t !== turn) return;
      if (at >= lines.length) { at = 0; bar.value = 1; show(false); return; }
      const u = new SpeechSynthesisUtterance(lines[at]); u.voice = own; u.lang = own.lang; u.rate = 0.95;
      u.onend = () => { if (t !== turn) return; at++; bar.value = at / lines.length; next(t); };
      u.onerror = () => { if (t === turn) { turn++; sorry(); } };
      talk.speak(u);
    };
    start = () => { talk.cancel(); bar.value = at / lines.length; show(true); next(++turn); };
    stop = () => { turn++; talk.cancel(); show(false); };
    addEventListener('pagehide', () => { if (radio.on) stop(); });
  }
  const flip = () => { if (radio.on) stop(); else { fail.textContent = ''; box.hidden = false; start(); } };
  for (const k of keys) { k.addEventListener('click', flip); if (!k.matches('.radio')) k.hidden = false; } // the one on the table waits for its picture
  hold.addEventListener('click', flip);
  $('.shut').addEventListener('click', () => { stop(); box.hidden = true; });
  return true;
})();
