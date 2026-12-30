# python run.py wide|tall <table> <first> <step> <samples> <out> [frames]: renders every step-th picture, and the glass alone for each other drink.
from anim import *
import festivals
import json,time
from PIL import Image,ImageFilter
kind,table,first,step,spp,out,*pick=sys.argv[1:];N=100;port=kind=='tall';w,h=(648,1152) if port else (1440,810);os.makedirs(out,exist_ok=True);DR=('black','coffee','chamomile','milk','lemon','empty')
S=Show(int(spp),w,h,port,table,'chai',DR);S.press=festivals.press;J=[]
for i in range(N): S.at(i/(N-1));J.append(dict(m=[round(float(x),5) for x in S.M[:3].ravel()],f=round(S.f,4),p=round(S.p,5),t=[round(float(x),4) for x in (*S.tea.location,S.tea.rotation_euler[1])],b=S.box()))
json.dump(J,open(f'{out}/cam.json','w'))
for i in ([int(x) for x in pick[0].split(',')] if pick else range(int(first),N,int(step))):
    t=time.time();S.at(i/(N-1));S.go('/tmp/f.png');S.mask('/tmp/m.png');a=Image.open('/tmp/f.png').convert('RGB');m=Image.open('/tmp/m.png').convert('L').resize((w//2,h//2));c=Image.new('RGB',(w,h+h//2));c.paste(a,(0,0));c.paste(m.convert('RGB'),(0,h));c.save(f'{out}/{i:03d}.webp',quality=93,method=6);b=J[i]['b']
    if i==0: a.save(f'{out}/still.jpg',quality=90,progressive=True)
    if b:
        x,y,bw,bh=b;base=a.crop((x,y,x+bw,y+bh));e=Image.new('L',(bw,bh),0);l,tp,rr,bt=(0 if x==0 else 7),(0 if y==0 else 7),(bw if x+bw>=w else bw-7),(bh if y+bh>=h else bh-7);e.paste(255,(l,tp,rr,bt));e=e.filter(ImageFilter.BoxBlur(4))
        # keep the picture's own edge sharp where the glass leaves the frame
        for k in DR:
            S.pour(k);S.crop(b,'/tmp/c.png');q=Image.open('/tmp/c.png').convert('RGB');assert q.size==(bw,bh),(q.size,b);Image.composite(q,base,e).save(f'{out}/{i:03d}-{k}.webp',quality=93,method=6)
            if i==0: a2=a.copy();a2.paste(Image.composite(q,base,e),(x,y));a2.save(f'{out}/still-{k}.jpg',quality=90,progressive=True)
        S.pour('chai')
    print('FRAME',i,round(time.time()-t,1),flush=True)
