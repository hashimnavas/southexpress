# python pack.py <folder>: turns the branches scene/<kind>-<table>-<part>, each checked out as <folder>/<kind>-<table>-<part>, into the site's files.
# Ten pictures travel in one file, and all patches of a drink in another; cam.json keeps the camera and the length of each.
import sys,os,json,glob,io,shutil
from concurrent.futures import ProcessPoolExecutor
from PIL import Image,ImageFilter
SRC=sys.argv[1];OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../static/table');N=100
DRINKS=('black','coffee','chamomile','milk','lemon','empty');GOAL={'tall':22500,'wide':35000} # bytes a picture, on average
SOFT={'rock':.9} # rough stone packs badly, so its pictures are softened a little
def enc(f,q,r=0): b=io.BytesIO();a=Image.open(f).convert('RGB');a=a.filter(ImageFilter.GaussianBlur(r)) if r else a;a.save(b,'WEBP',quality=q,method=6);return b.getvalue()
def one(job):
    kind,table=job;find=lambda n:next(iter(glob.glob(f'{SRC}/{kind}-{table}-*/{n}')),None);fs=[find(f'{i:03d}.webp') for i in range(N)]
    if None in fs: return f'{kind} {table}: {fs.count(None)} pictures missing, skipped'
    d=f'{OUT}/{kind}/{table}';shutil.rmtree(d,ignore_errors=True);os.makedirs(d);cams=json.load(open(find('cam.json')));q=84;r=SOFT.get(table,0)
    while q>54 and sum(len(enc(f,q,r)) for f in fs[4::12])/len(fs[4::12])>GOAL[kind]: q-=3
    tot=0
    for g in range(10):
        b=b''
        for i in range(g*10,g*10+10): x=enc(fs[i],q,r);cams[i]['n']=len(x);b+=x
        open(f'{d}/p{g}.webp','wb').write(b);tot+=len(b)
    cups={}
    for k in DRINKS:
        b=b'';cups[k]=[]
        for i in range(N):
            f=find(f'{i:03d}-{k}.webp');x=enc(f,min(84,q+8),r) if f else b'';assert bool(f)==bool(cams[i]['b']),(kind,table,k,i);cups[k].append(len(x));b+=x
        while cups[k][-1]==0: cups[k].pop()
        open(f'{d}/{k}.webp','wb').write(b);cup=len(b)
    json.dump(dict(cams=cams,cups=cups),open(f'{d}/cam.json','w'),separators=(',',':'))
    for k in ('chai',*DRINKS[:-1]): Image.open(find('still.jpg' if k=='chai' else f'still-{k}.jpg')).save(f'{d}/still-{k}.jpg',quality=74,progressive=True)
    return f'{kind} {table}: quality {q}, {tot//1024} KB and {cup//1024} KB for a drink'
if __name__=='__main__':
    jobs=[(k,t) for k in ('tall','wide') for t in ('wood','rock','bench','concrete','vase','pori','vada','onam','vishu','eid','christmas') if glob.glob(f'{SRC}/{k}-{t}-*')]
    with ProcessPoolExecutor() as p: [print(r,flush=True) for r in p.map(one,jobs)]
