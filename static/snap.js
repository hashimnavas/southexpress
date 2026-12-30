// The reader's photo of the day on the front page. Without one the invitation stays.
import { api, make } from './player.js';
export async function photoOfDay(box) {
  const { photo: p } = await api('photoday');
  if (!p) return;
  const fig = make('figure', p.h > p.w ? 'tall' : ''), img = make('img'), cap = make('figcaption'), by = make('p', 'snap-by'), send = make('a', 'go', 'നിങ്ങളുടെ ഫോട്ടോ അയക്കാം');
  img.src = `/api/play/pic?id=${p.id}`; img.width = p.w; img.height = p.h; img.alt = p.text || `${p.place}: ${p.by} എടുത്ത ഫോട്ടോ`; send.href = '/photo/';
  by.append('ഫോട്ടോ: ', make('b', '', p.by));
  const day = new Intl.DateTimeFormat('ml-IN-u-nu-latn', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(p.day));
  cap.append(...(p.text ? [make('p', 'snap-text', p.text)] : []), by, make('p', 'snap-at', `${p.place}. ${day}`), send);
  img.addEventListener('load', () => box.querySelector('.snap-in').replaceChildren(fig), { once: true });
  fig.append(img, cap);
}
