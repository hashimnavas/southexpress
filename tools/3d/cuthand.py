# python cuthand.py <film.mp4 or folder of pictures> <start.png> <number> <first> <last> [count]: cuts the hand out of a film that begins with start.png.
# first..last are the film's pictures from the empty table to the closed grip, while the glass still stands. Writes static/scene/hand/<number>/.
import sys,os,json,glob,io,subprocess,tempfile
import numpy as np,cv2
from PIL import Image
sys.argv=sys.argv if len(sys.argv)>5 else [*sys.argv,'','','x','0','0'];film,start,num,a,z=sys.argv[1:6];count=int(sys.argv[6]) if len(sys.argv)>6 else 30
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../static/scene/hand',num)
TONE=[float(x) for x in os.environ.get('TONE','1,1').split(',')] # colour strength and lightness of the skin, for films that came out too orange or dark
GLASS=dict(glass=[385,166],cup=180,wide=[385,405,180],tall=None) # where the glass stands in the film (640 wide), and its place and width in the two pictures; tall is filled in below
def frames():
    d=film
    if not os.path.isdir(film): d=tempfile.mkdtemp();subprocess.run(['ffmpeg','-v','error','-i',film,f'{d}/%04d.png'],check=True)
    fs=sorted(glob.glob(d+'/*.png')+glob.glob(d+'/*.webp'));return [cv2.resize(cv2.imread(f),(640,640),interpolation=cv2.INTER_CUBIC) for f in fs]
def even(f,s,m):
    'Film models drift in colour: bring the untouched table back to the first picture.'
    g=np.array([np.median(s[m][:,c]/np.maximum(f[m][:,c],1)) for c in range(3)]);return (f*g).clip(0,255)
def outline():
    m=np.zeros((640,640),np.uint8);p=np.concatenate([cv2.ellipse2Poly((360,109),(90,73),4,0,360,6),cv2.ellipse2Poly((409,244),(61,35),-8,0,360,6)]);cv2.fillConvexPoly(m,cv2.convexHull(p),1);return m
CUP=outline()
DARK=float(os.environ.get('DARK','.12')) # how dark a gap must be to count as part of the hand
EDGE=json.loads(os.environ.get('EDGE','0')) # for tea in the glass: the thumb's upper edge, {film picture: [[x,y],...]}, because tea and skin look alike
def thumb(i):
    ks=sorted(map(int,EDGE));i=min(max(i,ks[0]),ks[-1]);b=next(k for k in ks if k>=i);a=max(k for k in ks if k<=i);t=(i-a)/max(1,b-a);p=np.array(EDGE[str(a)])*(1-t)+np.array(EDGE[str(b)])*t
    return np.clip(np.arange(640)[:,None]-np.interp(np.arange(640),p[:,0],p[:,1])[None]+.5,0,1)
def moved(f,s):
    'The glass moves a little when the hand closes: bring it back to its place, and leave the arm at the edge of the picture where it is.'
    t=s[36:150,280:440].astype(np.uint8);z=f.astype(np.uint8)[6:180,250:470];q=cv2.matchTemplate(z,t,cv2.TM_CCOEFF_NORMED);_,v,_,(x,y)=cv2.minMaxLoc(q);dx,dy=x-30,y-30
    return (dx,dy) if v>.5 else (0,0)
def steady(f,dx,dy):
    Y,X=np.mgrid[:640,:640].astype(np.float32);w=np.clip(1.5-np.hypot(X-360,Y-160)/330,0,1);w=w*w*(3-2*w);return cv2.remap(f.astype(np.float32),X+dx*w,Y+dy*w,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).clip(0,255)
def cut(f,s,tea,i=0):
    'The table is grey, so colour alone tells skin from table, shadow and milk. tea: the glass held tea, which is closer to skin.'
    g=cv2.bilateralFilter(f.astype(np.uint8),7,30,5).astype(np.float32);B,G,R=g[...,0],g[...,1],g[...,2];sat=(R-B)/(R+14);dark=g.mean(-1)/(s.mean(-1)+4)
    a=np.clip((sat-.15)/.12,0,1)*np.clip(((R+6)/(G+6)-1.09-.75*np.clip(1-g.mean(-1)/140,0,1))/.12,0,1);a=np.maximum(a,np.clip((DARK-dark)/.05,0,1)*(CUP==0)) # the darkest gaps belong to the hand
    if EDGE: a=np.where(CUP>0,thumb(i),a)
    elif tea: a=np.where(cv2.dilate(CUP,np.ones((25,25)))>0,np.clip(((cv2.GaussianBlur(R/(G+6),(0,0),1.2)-1)/1.2-3*cv2.GaussianBlur((G-B)/(R+10),(0,0),1.2)+.2)/.14,0,1)*np.clip((sat-.2)/.1,0,1),a)
    m=(a>.5).astype(np.uint8);m=cv2.morphologyEx(cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5))),cv2.MORPH_CLOSE,np.ones((7,7)));n,l,st,_=cv2.connectedComponentsWithStats(m);keep=np.zeros_like(m)
    for i in range(1,n):
        if st[i,4]>300 and st[i,4]> (.03 if EDGE else .3)*st[1:,4].max(): keep|=(l==i).astype(np.uint8)
    n,l,st,_=cv2.connectedComponentsWithStats(1-keep)
    for i in range(1,n):
        if st[i,4]<120: keep[l==i]=1
    keep[(sat<.2)&(g.mean(-1)>95)]=0 # bright table seen between the fingers
    edge=cv2.dilate(keep,np.ones((3,3)));return cv2.GaussianBlur(np.where(edge>0,np.maximum(a,cv2.erode(keep,np.ones((3,3)))),0).astype(np.float32),(0,0),.8)
def compose(f,m,s):
    from PIL import Image
    free=((cv2.dilate((m>.05).astype(np.uint8),np.ones((9,9)))==0)&(cv2.dilate(CUP,np.ones((9,9)))==0)).astype(np.float32);q=np.clip((f.mean(-1)+3)/(s.mean(-1)+3),0,1.0);w=cv2.GaussianBlur(free,(0,0),6)+1e-3;wide=(cv2.GaussianBlur(q*free,(0,0),26)+1e-4)/(cv2.GaussianBlur(free,(0,0),26)+1e-4);t=np.clip(w*3,0,1);q=cv2.GaussianBlur(q*free,(0,0),6)/w*t+wide*(1-t);sh=np.clip((1-q-.05)*1.15,0,.62)*np.clip(1-cv2.GaussianBlur(CUP.astype(np.float32),(0,0),5)*1.3,0,1)
    a=m+sh*(1-m);rgb=cv2.cvtColor(f.astype(np.float32),cv2.COLOR_BGR2RGB)
    solid=(m>.9).astype(np.float32);k=cv2.GaussianBlur(solid,(0,0),2.)+1e-4;near=cv2.GaussianBlur(rgb*solid[...,None],(0,0),2.)/k[...,None];rgb=np.where((m>.9)[...,None],rgb,near) # edges take the skin's own colour, not the table's
    l=rgb.mean(-1,keepdims=True);rgb=(255*(np.clip(l+(rgb-l)*TONE[0],0,255)/255)**TONE[1]);rgb=rgb*(m/np.maximum(a,1e-3))[...,None];h,W=m.shape;im=Image.new('RGBA',(W,h+h//2));im.paste(Image.fromarray(np.dstack([rgb.clip(0,255),a*255]).astype(np.uint8),'RGBA'),(0,0));half=Image.fromarray((m*255).astype(np.uint8)).resize((W//2,h//2));z=Image.new('L',half.size);im.paste(Image.merge('RGBA',(z,z,z,half)),(0,h));return im
if __name__=='__main__':
    sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));start0=start;sys.argv=['x',''];from packbare import layer
    F=frames();TEA='milk' not in start0;S=cv2.resize(cv2.imread(start),(640,640)).astype(np.float32);a,z=int(a),int(z);pick=np.linspace(a,z,min(count,z-a+1)).round().astype(int);os.makedirs(OUT,exist_ok=True)
    M=[]
    for i in pick:
        f=F[i].astype(np.float32);m=np.abs(f-S).max(-1)<22;f=even(f,S,m) if m.sum()>2000 else f;M.append(f)
    D=cv2.GaussianBlur(np.array([moved(f,S) for f in M],np.float32),(1,9),sigmaX=.01,sigmaY=1.5) if not EDGE else np.zeros((len(M),2));M=[steady(f,*d) if abs(d).max()>.5 else f for f,d in zip(M,D)];M=[(f,cut(f,S,TEA,i)) for f,i in zip(M,pick)];print(D.round().astype(int).tolist())
    n=[];blob=b'';show=[]
    for k,(f,m) in enumerate(M):
        ms=[M[j][1] for j in (k-1,k,k+1) if 0<=j<len(M)]
        im=compose(f,m,S)
        b=io.BytesIO();im.save(b,'WEBP',quality=84,alpha_quality=80,method=6);n.append(len(b.getvalue()));blob+=b.getvalue();show.append(im)
    open(f'{OUT}/hand.webp','wb').write(blob);GLASS['tall']=[171,796,136];json.dump(dict(n=n,**GLASS),open(f'{OUT}/hand.json','w'),separators=(',',':'));print(len(n),'pictures',len(blob)//1024,'KB')
    c=Image.new('RGB',(5*330,660),(40,140,90))
    for j,k in enumerate(np.linspace(0,len(show)-1,10).astype(int)): t=show[k].crop((0,0,640,640)).resize((324,324));c.paste(t,(j%5*330,j//5*330),t)
    c.save('/tmp/cut.jpg',quality=88)
