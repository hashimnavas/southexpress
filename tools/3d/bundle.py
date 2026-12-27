# Ten pictures travel in one file; cam.json keeps the length of each.
import json,os,glob
for k in ('wide','tall'):
    d=f'/home/user/southexpress/static/table/{k}/';c=json.load(open(d+'cam.json'))
    for g in range(10):
        b=b''
        for i in range(g*10,g*10+10): x=open(f'{d}{i:03d}.webp','rb').read();c[i]['n']=len(x);b+=x
        open(f'{d}p{g}.webp','wb').write(b)
    json.dump(c,open(d+'cam.json','w'),separators=(',',':'))
    for f in glob.glob(d+'[0-9]*.webp'): os.remove(f)
