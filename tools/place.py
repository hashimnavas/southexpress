"""Cuts the three pictures of one place for "Name the place" (play/places.mjs) into static/places.
python tools/place.py photo.jpg id x y [near] [far]
x, y: the middle of the zoomed-in part (0 to 1). near, far: how much of the width the morning and the afternoon picture show.
Prints file, w and h for content/places.json. The file name says nothing about the place."""
import hashlib, json, os, sys
from PIL import Image

def cut(photo, id, x, y, near=.24, far=.5, out=os.path.join(os.path.dirname(__file__), '../static/places')):
    im = Image.open(photo).convert('RGB'); W, H = im.size; name = hashlib.sha256(f'{id} place'.encode()).hexdigest()[:10]
    os.makedirs(out, exist_ok=True)
    for part, end in ((near, '-a'), (far, '-b')):
        w = min(W * part, H * 4 / 3); h = w * 3 / 4
        l = min(max(0, W * x - w / 2), W - w); t = min(max(0, H * y - h / 2), H - h)
        im.crop((round(l), round(t), round(l + w), round(t + h))).resize((960, 720), Image.LANCZOS).save(f'{out}/{name}{end}.jpg', quality=80, optimize=True, progressive=True)
    im.thumbnail((1280, 1280), Image.LANCZOS); im.save(f'{out}/{name}.jpg', quality=80, optimize=True, progressive=True)
    return {'file': name, 'w': im.width, 'h': im.height}

if __name__ == '__main__':
    a = sys.argv[1:]; print(json.dumps(cut(a[0], a[1], *map(float, a[2:]))))
