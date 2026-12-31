import json,re,os,time,html,hashlib,io,urllib.request as u,urllib.parse as p,urllib.error
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
UA=os.environ['SITE_UA']
def get(url):
    for n in range(6):
        try: return u.urlopen(u.Request(url,headers={'User-Agent':UA}),timeout=30).read()
        except urllib.error.HTTPError as e:
            if e.code!=429 and e.code<500: raise
            time.sleep(min(60,int(e.headers.get('retry-after') or 3))+1)
    raise Exception('busy')
plain=lambda s:re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>','',s))).strip()
want=json.load(open('picks.json')); titles=list(want.values()); info={}
os.makedirs('pics',exist_ok=True)
for n in range(0,len(titles),25):
    for t in range(6):
        d=json.loads(get('https://commons.wikimedia.org/w/api.php?'+p.urlencode(dict(action='query',format='json',formatversion=2,titles='|'.join('File:'+x for x in titles[n:n+25]),prop='imageinfo',iiprop='url|size|mime|extmetadata',iiurlwidth=960))))
        if d.get('query'): break
        time.sleep(5)
    for x in d['query']['pages']:
        if 'imageinfo' not in x: print('missing',x['title']); continue
        i=x['imageinfo'][0]; m=i['extmetadata']; v=lambda k:plain(str(m.get(k,{}).get('value','')))
        t=x['title'][5:]; name=i['url'].split('?')[0].split('/')[-1]
        info[t]=dict(url=i['url'].split('?')[0].replace('/wikipedia/commons/','/wikipedia/commons/thumb/')+'/960px-'+name,title=t,page=i['descriptionurl'],license=v('LicenseShortName'),licenseUrl=v('LicenseUrl'),credit=v('Artist')[:80] or 'Wikimedia Commons')
out={}
for k,t in want.items():
    x=info.get(t)
    if not x: print('no',k,t); continue
    b=get(x.pop('url')); im=Image.open(io.BytesIO(b)); f=hashlib.sha256(t.encode()).hexdigest()[:12]+'.jpg'
    open('pics/'+f,'wb').write(b); out[k]=dict(src='/photos/'+f,w=im.width,h=im.height,**x); time.sleep(.2)
json.dump(out,open('pics.json','w'),ensure_ascii=False,indent=1); print(len(out),'of',len(want))
