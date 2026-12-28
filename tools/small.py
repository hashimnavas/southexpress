# python3 tools/small.py <site folder>: makes a light copy of every photo, for cards, phones and the paper on the table.
import sys,os,glob
from concurrent.futures import ProcessPoolExecutor
from PIL import Image,ImageOps
D=os.path.join(sys.argv[1],'photos')
def one(f):
    try:
        im=ImageOps.exif_transpose(Image.open(f)).convert('RGB');im.thumbnail((640,900),Image.LANCZOS);im.save(os.path.join(D,'s',os.path.basename(f).rsplit('.',1)[0]+'.webp'),'WEBP',quality=70,method=4)
    except Exception as e: print('No light copy of',f,e)
if __name__=='__main__':
    os.makedirs(os.path.join(D,'s'),exist_ok=True)
    with ProcessPoolExecutor() as p: list(p.map(one,[f for f in glob.glob(D+'/*') if os.path.isfile(f)],chunksize=8))
