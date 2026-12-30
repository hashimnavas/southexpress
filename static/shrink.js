// Makes a photo smaller in the browser. Drawing it again leaves out the hidden details, such as the place where it was taken.
export async function shrink(file, most) {
  const full = await createImageBitmap(file), k = Math.min(1, 1280 / Math.max(full.width, full.height)), c = document.createElement('canvas');
  c.width = Math.round(full.width * k); c.height = Math.round(full.height * k);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(full, 0, 0, c.width, c.height); full.close();
  let q = 0.84, url = c.toDataURL('image/jpeg', q);
  while (url.length > most && q > 0.3) url = c.toDataURL('image/jpeg', q -= 0.12);
  return { url, w: c.width, h: c.height };
}
