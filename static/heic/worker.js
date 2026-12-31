// Opens one iPhone photo (HEIC) away from the page, which stays usable meanwhile. Turning is already done by the library.
import build from './libheif.js';
onmessage = async ({ data }) => {
  try {
    const all = new (build().HeifDecoder)().decode(data), one = all.find((i) => i.is_primary()) || all[0], w = one.get_width(), h = one.get_height();
    const shot = await new Promise((ok, no) => { one.display(new ImageData(new Uint8ClampedArray(w * h * 4).fill(255), w, h), (d) => (d ? ok(d) : no(new Error('empty')))); });
    postMessage({ shot }, [shot.data.buffer]);
  } catch (e) { postMessage({ error: String(e) }); }
};
