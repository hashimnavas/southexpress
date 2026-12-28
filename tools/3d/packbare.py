# python packbare.py <folder>: turns the branches bare/<kind>-<table>-<part>, each checked out as <folder>/<kind>-<table>-<part>, into the site's files.
# Picture 0 is the empty table, then come pictures 48 to 99. Ten travel in one file. A glass is a cut-out with its shadow, laid over picture 0.
# Under each picture and each cut-out is a second one, half as wide: where the paper is (picture), or what hides the paper (cut-out).
import sys,os,json,glob,io,shutil
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image,ImageFilter
SRC=sys.argv[1] if len(sys.argv)>1 else '';OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../static/scene')
DRINKS=('chai','black','coffee','chamomile','milk','lemon','empty');GOAL={'tall':24000,'wide':38000};SOFT={'rock':.9} # rough stone packs badly, so its pictures are softened a little
def enc(f,q,r=0): b=io.BytesIO();a=Image.open(f).convert('RGB');a=a.filter(ImageFilter.GaussianBlur(r)) if r else a;a.save(b,'WEBP',quality=q,method=6);return b.getvalue()
def over(top,base):
    'The thinnest see-through layer (RGBA) that turns base into top.'
    s,t=top.astype(np.float32),base.astype(np.float32);a=np.where(s<t,1-s/np.maximum(t,1),(s-t)/np.maximum(255-t,1)).max(-1).clip(0,1);a=a*((a-.03)/.06).clip(0,1) # forget the grain
    c=((s-t*(1-a[...,None]))/np.maximum(a[...,None],1e-3)).clip(0,255);return c,a
def layer(top,base,solid):
    'solid (0 to 1) is what stands in front of the table; everything else becomes shadow.'
    c,a=over(top,base);k=solid[...,None];al=np.maximum(a,solid);rgb=np.where(al[...,None]>0,(top*k+c*(a[...,None])*(1-k))/np.maximum(k+a[...,None]*(1-k),1e-3),0);al=solid+a*(1-solid)
    h,w=solid.shape;im=Image.new('RGBA',(w,h+h//2));im.paste(Image.fromarray(np.dstack([rgb.clip(0,255),al*255]).astype(np.uint8),'RGBA'),(0,0))
    half=Image.fromarray((solid*255).astype(np.uint8)).resize((w//2,h//2));z=Image.new('L',half.size);im.paste(Image.merge('RGBA',(z,z,z,half)),(0,h));return im
def one(job):
    kind,table=job;find=lambda n:next(iter(sorted(glob.glob(f'{SRC}/{kind}-{table}-*/{n}'))),None);ids=[0,*range(48,100)];fs=[find(f'{i:03d}.webp') for i in ids]
    if None in fs or not find('outline.png'): return f'{kind} {table}: {fs.count(None)} pictures missing, skipped'
    d=f'{OUT}/{kind}/{table}';shutil.rmtree(d,ignore_errors=True);os.makedirs(d);j=json.load(open(find('cam.json')));cams=[j['cams'][i] for i in ids];q=86;r=SOFT.get(table,0);x,y,w,h=j['b']
    while q>54 and sum(len(enc(f,q,r)) for f in fs[4::12])/len(fs[4::12])>GOAL[kind]: q-=3
    tot=0
    for g in range(0,len(fs),10):
        b=b''
        for i in range(g,min(g+10,len(fs))): e=enc(fs[i],q,r);cams[i]['n']=len(e);b+=e
        open(f'{d}/p{g//10}.webp','wb').write(b);tot+=len(b)
    full=Image.open(fs[0]).convert('RGB');W,H=full.width,full.height*2//3;full=full.crop((0,0,W,H));base=np.asarray(full.crop((x,y,x+w,y+h)));solid=np.asarray(Image.open(find('outline.png')).convert('L').filter(ImageFilter.GaussianBlur(.7))).astype(np.float32)/255
    for k in DRINKS:
        im=layer(np.asarray(Image.open(find(f'glass-{k}.webp')).convert('RGB')).astype(np.float32),base,solid);im.save(f'{d}/{k}.webp',quality=88,method=6)
        s=full.copy();t=im.crop((0,0,w,h));s.paste(t,(x,y),t);k!='empty' and s.save(f'{d}/still-{k}.jpg',quality=76,progressive=True)
    json.dump(dict(cams=cams,b=j['b'],t=j['t']),open(f'{d}/cam.json','w'),separators=(',',':'));return f'{kind} {table}: quality {q}, {tot//1024} KB'
if __name__=='__main__':
    jobs=[(k,t) for k in ('tall','wide') for t in ('wood','rock','bench','concrete','vase','pori','vada') if glob.glob(f'{SRC}/{k}-{t}-*')]
    with ProcessPoolExecutor() as p: [print(r,flush=True) for r in p.map(one,jobs)]
