import sys,os,json,glob
from PIL import Image
for k in ('wide','tall'):
    s=f'/tmp/3d/{k}';d=f'/home/user/southexpress/static/table/{k}';os.makedirs(d,exist_ok=True);last=None
    if not os.path.exists(s+'/cam.json'): continue
    open(d+'/cam.json','w').write(json.dumps(json.load(open(s+'/cam.json')),separators=(',',':')))
    tot=0
    for i in range(100):
        o=f'{d}/{i:03d}.webp'
        if os.path.exists(f'{s}/m{i:03d}.png'):
            if not os.path.exists(o) or os.path.getmtime(o)<os.path.getmtime(f'{s}/m{i:03d}.png') or os.path.islink(o):
                if os.path.islink(o): os.remove(o)
                a=Image.open(f'{s}/f{i:03d}.png').convert('RGB');m=Image.open(f'{s}/m{i:03d}.png').convert('L');w,h=a.size
                c=Image.new('RGB',(w,h+h//2));c.paste(a,(0,0));c.paste(m.convert('RGB'),(0,h));c.save(o,quality=84,method=5)
                if i==0: a.save(d+'/still.jpg',quality=80,progressive=True)
            last=o;tot+=os.path.getsize(o)
        elif last and '--fill' in sys.argv and not os.path.exists(o): os.symlink(last,o)
    print(k,tot//1024,'KB')
