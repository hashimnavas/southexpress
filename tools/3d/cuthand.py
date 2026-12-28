# python cuthand.py <film.mp4 or folder of pictures> <start.png> <number> <first> <last> [count]: cuts the hand out of a film that begins with start.png.
# first..last are the film's pictures from the empty table to the closed grip, while the glass still stands. Writes static/scene/hand/<number>/.
import sys,os,json,glob,io,subprocess,tempfile
import numpy as np,cv2
from PIL import Image
sys.argv=sys.argv if len(sys.argv)>5 else [*sys.argv,'','','x','0','0'];film,start,num,a,z=sys.argv[1:6];count=int(sys.argv[6]) if len(sys.argv)>6 else 30
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../static/scene/hand',num)
GLASS=dict(glass=[385,140],cup=125,wide=[385,405,125],tall=None) # where the glass stands in the film (640 wide), and its place and width in the two pictures; tall is filled in below
def frames():
    d=film
    if not os.path.isdir(film): d=tempfile.mkdtemp();subprocess.run(['ffmpeg','-v','error','-i',film,f'{d}/%04d.png'],check=True)
    fs=sorted(glob.glob(d+'/*.png')+glob.glob(d+'/*.webp'));return [cv2.resize(cv2.imread(f),(640,640),interpolation=cv2.INTER_CUBIC) for f in fs]
def even(f,s,m):
    'Film models drift in colour: bring the untouched table back to the first picture.'
    g=np.array([np.median(s[m][:,c]/np.maximum(f[m][:,c],1)) for c in range(3)]);return (f*g).clip(0,255)
def cut(f,s,prev):
    fb,sb=cv2.bilateralFilter(f.astype(np.uint8),7,24,5).astype(np.float32),cv2.GaussianBlur(s,(0,0),1.2)
    d=np.abs(fb-sb).max(-1);q=(fb+4)/(sb+4);dark=q.mean(-1);tint=q.max(-1)-q.min(-1);shade=(dark<1.03)&(tint<.17)
    d=cv2.GaussianBlur(d,(0,0),1.5);sure=(d>38)&~shade;some=(d>16)
    sure=cv2.morphologyEx(sure.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5)));sure[-3:]|=0
    if sure.sum()<400: return np.zeros(d.shape,np.float32)
    g=np.where(some,cv2.GC_PR_BGD,cv2.GC_BGD).astype(np.uint8);g[(d>24)&~shade]=cv2.GC_PR_FGD;g[cv2.erode(sure,np.ones((7,7)))>0]=cv2.GC_FGD
    g[cv2.dilate(((d>16)).astype(np.uint8),np.ones((9,9)))==0]=cv2.GC_BGD
    cv2.grabCut(f.astype(np.uint8),g,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK);m=((g==1)|(g==3)).astype(np.uint8)
    m=cv2.morphologyEx(cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5))),cv2.MORPH_CLOSE,np.ones((9,9)))
    n,l,st,_=cv2.connectedComponentsWithStats(m);keep=np.zeros_like(m)
    for i in range(1,n):
        if st[i,4]>250 and (st[i,4]>.04*st[1:,4].max()): keep|=(l==i).astype(np.uint8)
    # holes smaller than a finger gap are mistakes
    n,l,st,_=cv2.connectedComponentsWithStats(1-keep)
    for i in range(1,n):
        if st[i,4]<160: keep[l==i]=1
    return cv2.GaussianBlur(keep.astype(np.float32),(0,0),1.1)
if __name__=='__main__':
    sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));sys.argv=['x',''];from packbare import layer
    F=frames();S=cv2.resize(cv2.imread(start),(640,640)).astype(np.float32);a,z=int(a),int(z);pick=np.linspace(a,z,min(count,z-a+1)).round().astype(int);os.makedirs(OUT,exist_ok=True)
    M=[]
    for i in pick:
        f=F[i].astype(np.float32);m=np.abs(f-S).max(-1)<22;f=even(f,S,m) if m.sum()>2000 else f;M.append((f,cut(f,S,None)))
    n=[];blob=b'';show=[]
    for k,(f,m) in enumerate(M):
        ms=[M[j][1] for j in (k-1,k,k+1) if 0<=j<len(M)];m=m*.7+.3*np.median(ms,0) if len(ms)==3 else m
        sf=f*m[...,None]+cv2.GaussianBlur(f,(0,0),2.2)*(1-m[...,None]);im=layer(cv2.cvtColor(sf.astype(np.float32),cv2.COLOR_BGR2RGB),cv2.cvtColor(cv2.GaussianBlur(S,(0,0),2.2),cv2.COLOR_BGR2RGB),m)
        b=io.BytesIO();im.save(b,'WEBP',quality=84,alpha_quality=80,method=6);n.append(len(b.getvalue()));blob+=b.getvalue();show.append(im)
    open(f'{OUT}/hand.webp','wb').write(blob);GLASS['tall']=[171,796,96];json.dump(dict(n=n,**GLASS),open(f'{OUT}/hand.json','w'),separators=(',',':'));print(len(n),'pictures',len(blob)//1024,'KB')
    c=Image.new('RGB',(5*330,660),(40,140,90))
    for j,k in enumerate(np.linspace(0,len(show)-1,10).astype(int)): t=show[k].crop((0,0,640,640)).resize((324,324));c.paste(t,(j%5*330,j//5*330),t)
    c.save('/tmp/cut.jpg',quality=88)
