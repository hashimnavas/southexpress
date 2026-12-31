// Opens a picture. Chrome, Edge and Firefox can't open iPhone photos (HEIC), so those go through static/heic/, fetched only then.
// `slow` is called when that begins, because it takes a few seconds.
export async function openPhoto(file, slow = () => {}) {
  try { return await createImageBitmap(file); } catch (e) {
    if (!/^ftyp(hei[cxms]|hev[cxms]|mif1|msf1)/.test(await file.slice(4, 12).text())) throw e;
  }
  slow();
  const worker = new Worker('/heic/worker.js', { type: 'module' });
  try {
    const shot = await new Promise((ok, no) => {
      worker.onmessage = ({ data }) => (data.shot ? ok(data.shot) : no(new Error(data.error))); worker.onerror = () => no(new Error('worker'));
      file.arrayBuffer().then((b) => worker.postMessage(b, [b]), no);
    });
    return await createImageBitmap(shot);
  } finally { worker.terminate(); }
}
// Makes a photo smaller in the browser. Drawing it again leaves out the hidden details, such as the place where it was taken.
export async function shrink(file, most, slow, side = 1280) {
  const full = await openPhoto(file, slow), k = Math.min(1, side / Math.max(full.width, full.height)), c = document.createElement('canvas');
  c.width = Math.round(full.width * k); c.height = Math.round(full.height * k);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(full, 0, 0, c.width, c.height); full.close();
  let q = 0.84, url = c.toDataURL('image/jpeg', q);
  while (url.length > most && q > 0.3) url = c.toDataURL('image/jpeg', q -= 0.12);
  return { url, w: c.width, h: c.height };
}
