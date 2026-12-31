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
    k,q=l.strip().split('|')
    d={}
    for n in range(6):
        try: d=json.loads(get('https://commons.wikimedia.org/w/api.php?'+p.urlencode(dict(action='query',format='json',formatversion=2,generator='search',gsrnamespace=6,gsrlimit=30,gsrsearch=q+' filetype:bitmap filew:>1280',prop='imageinfo',iiprop='url|size|mime|extmetadata',iiextmetadatafilter='LicenseShortName|LicenseUrl|Artist'))))
        except Exception as e: print(k,e); break
        if d.get('query'): break
        print(k,str(d)[:200],flush=True); time.sleep(4*(n+1))
    out=[]
    for x in sorted(d.get('query',{}).get('pages',[]),key=lambda x:x['index']):
        i=x['imageinfo'][0]; m=i.get('extmetadata',{}); lic=m.get('LicenseShortName',{}).get('value','')
        if i['mime']!='image/jpeg' or not 1.2<i['width']/i['height']<2.6 or not free.match(lic): continue
        name=i['url'].split('/')[-1].split('?')[0]
        base=i['url'].split('?')[0].replace('/wikipedia/commons/','/wikipedia/commons/thumb/')
        try: im=Image.open(io.BytesIO(get(f'{base}/330px-{name}'))).convert('RGB')
        except Exception as e: print(k,x['title'],e); continue
        out.append(x['title'][5:]); im.thumbnail((250,190)); cells.append((f'{k} {len(out)}',im))
        time.sleep(.15)
        if len(out)==5: break
    meta[k]=out; print(k,len(out),int(time.time()-T0),flush=True); time.sleep(.5)
json.dump(meta,open('out/metab.json','w'),ensure_ascii=False,indent=1)
for s in range(0,len(cells),60):
    sh=Image.new('RGB',(5*2*165+0,6*170),'white') if 0 else Image.new('RGB',(10*200,6*170),'white'); dr=ImageDraw.Draw(sh)
    for n,(t,im) in enumerate(cells[s:s+60]):
        im=im.copy(); im.thumbnail((194,146)); x,y=n%10*200,n//10*170; sh.paste(im,(x,y+18)); dr.text((x+3,y+3),t,fill='black',font_size=13)
    sh.save(f'out/b{s//60}.jpg',quality=85)
