# python light.py pori vada: makes the phone pictures of a finished table lighter, in place, without rendering again.
# The first picture stays as it is: readers look at it longest. pack.py makes new tables this light by itself. Don't run it twice on one table.
import sys,os,json,io
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../static/table/tall');GOAL=13500
def small(b,q): o=io.BytesIO();Image.open(io.BytesIO(b)).convert('RGB').save(o,'WEBP',quality=q,method=6);return min(o.getvalue(),b,key=len)
def one(t):
    d=f'{OUT}/{t}';j=json.load(open(f'{d}/cam.json'));c=j['cams'];pics=[]
    for g in range(10):
        b=open(f'{d}/p{g}.webp','rb').read();a=0
        for k in range(g*10,g*10+10): pics.append(b[a:a+c[k]['n']]);a+=c[k]['n']
    was=sum(map(len,pics));q=62
    if was/100<GOAL*1.15: return f'{t}: light already'
    while q>50 and sum(len(small(b,q)) for b in pics[4::12])/len(pics[4::12])>GOAL: q-=3
    pics=[b if i==0 else small(b,q) for i,b in enumerate(pics)]
    for i,b in enumerate(pics): c[i]['n']=len(b)
    for g in range(10): open(f'{d}/p{g}.webp','wb').write(b''.join(pics[g*10:g*10+10]))
    json.dump(j,open(f'{d}/cam.json','w'),separators=(',',':'));return f'{t}: quality {q}, {was//1024} KB before, {sum(map(len,pics))//1024} KB now'
if __name__=='__main__':
    with ProcessPoolExecutor() as p: [print(r) for r in p.map(one,sys.argv[1:])]
