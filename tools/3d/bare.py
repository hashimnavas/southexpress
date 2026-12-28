# python bare.py wide|tall <table> <part> <parts> <samples> <out> [pictures]: the table with no hands on it.
# pictures: a list such as 0,60, or the word glass for the glass alone.
# Picture 0 is the empty table. The camera and the page stand still until picture 48, so 1 to 47 are left out. Part 0 also makes the glass: one small picture for each drink, and its outline.
from anim import *
import json,time
from PIL import Image
kind,table,part,parts,spp,out,*pick=sys.argv[1:];N=100;port=kind=='tall';w,h=(648,1152) if port else (1440,810);os.makedirs(out,exist_ok=True);DR=('chai','black','coffee','chamomile','milk','lemon','empty')
S=Show(int(spp),w,h,port,table,'chai',DR[1:]);J=[]
for i in range(N): S.bare(i/(N-1),False);J.append(dict(m=[round(float(x),5) for x in S.M[:3].ravel()],f=round(S.f,4),p=round(S.p,5)))
S.bare(0,True);b=S.box(24);json.dump(dict(cams=J,b=b,t=[round(float(x),4) for x in S.TEA]),open(f'{out}/cam.json','w'))
if part=='0':
    for k in DR: S.pour(k);S.crop(b,'/tmp/c.png');Image.open('/tmp/c.png').convert('RGB').save(f'{out}/glass-{k}.webp',quality=95,method=6)
    S.pour('chai');cup=set(S.cups['chai']);S.mask('/tmp/m.png',lambda o,m:o in cup);x,y,bw,bh=b;Image.open('/tmp/m.png').convert('L').resize((w,h)).crop((x,y,x+bw,y+bh)).save(f'{out}/outline.png');print('FRAME glass',flush=True)
for i in ([int(x) for x in pick[0].split(',') if x!='glass'] if pick else [0,*range(48,N)][int(part)::int(parts)]):
    t=time.time();S.bare(i/(N-1),False);S.go('/tmp/f.png');S.mask('/tmp/m.png');a=Image.open('/tmp/f.png').convert('RGB');m=Image.open('/tmp/m.png').convert('L').resize((w//2,h//2));c=Image.new('RGB',(w,h+h//2));c.paste(a,(0,0));c.paste(m.convert('RGB'),(0,h));c.save(f'{out}/{i:03d}.webp',quality=93,method=6);print('FRAME',i,round(time.time()-t,1),flush=True)
