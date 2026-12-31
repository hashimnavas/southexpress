import json,re,os,time,io,urllib.request as u,urllib.parse as p,urllib.error
from PIL import Image,ImageDraw
UA=os.environ['SITE_UA'];T0=time.time()
def get(url):
    for n in range(6):
        try: return u.urlopen(u.Request(url,headers={'User-Agent':UA}),timeout=30).read()
        except urllib.error.HTTPError as e:
            if e.code!=429 and e.code<500: raise
            w=min(60,int(e.headers.get('retry-after') or 3)); print(e.code,w,flush=True); time.sleep(w+1)
    raise Exception('busy')
free=re.compile(r'^(cc0|cc[ -]by([ -]sa)?[ -]\d|public domain|pd\b)',re.I)
os.makedirs('out',exist_ok=True); meta={}; cells=[]
for l in open('q.txt'):
    if '|' not in l: continue
    if time.time()-T0>800: print('time is up at',l); break
    k,cs=l.strip().split('|'); out=[]
    for c in cs.split(';'):
        try: d=json.loads(get('https://commons.wikimedia.org/w/api.php?'+p.urlencode(dict(action='query',format='json',formatversion=2,generator='categorymembers',gcmtitle='Category:'+c,gcmtype='file',gcmlimit=50,prop='imageinfo',iiprop='url|size|mime|extmetadata',iiextmetadatafilter='LicenseShortName|LicenseUrl|Artist'))))
        except Exception as e: print(k,c,e); continue
        if d.get('error'): print(k,c,str(d)[:200])
        good=[]
        for x in d.get('query',{}).get('pages',[]):
            if not x.get('imageinfo'): continue
            i=x['imageinfo'][0]; lic=(i.get('extmetadata') or {}).get('LicenseShortName',{}).get('value','')
            if i['mime']=='image/jpeg' and i['width']>1280 and 1.2<i['width']/i['height']<2.6 and free.match(lic) and x['title'][5:] not in out: good.append((x['title'][5:],i['url'].split('?')[0]))
        step=max(1,len(good)//6)
        print(k,c,len(good),flush=True)
        for t,url in good[::step][:6]:
            try: im=Image.open(io.BytesIO(get(url.replace('/wikipedia/commons/','/wikipedia/commons/thumb/')+'/330px-'+url.split('/')[-1]))).convert('RGB')
            except Exception as e: print(k,t,e); continue
            out.append(t); cells.append((f'{k} {len(out)}',im)); time.sleep(.1)
        if len(out)>=10: break
    out=out[:20]
    meta[k]=out; print(k,len(out),int(time.time()-T0),flush=True); time.sleep(.3)
json.dump(meta,open('out/metae.json','w'),ensure_ascii=False,indent=1)
for s in range(0,len(cells),60):
    sh=Image.new('RGB',(5*2*165+0,6*170),'white') if 0 else Image.new('RGB',(10*200,6*170),'white'); dr=ImageDraw.Draw(sh)
    for n,(t,im) in enumerate(cells[s:s+60]):
        im=im.copy(); im.thumbnail((194,146)); x,y=n%10*200,n//10*170; sh.paste(im,(x,y+18)); dr.text((x+3,y+3),t,fill='black',font_size=13)
    sh.save(f'out/e{s//60}.jpg',quality=85)
