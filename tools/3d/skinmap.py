# Unwraps the arm onto one sheet (fingers rolled out, hand and forearm flat from above and below) and paints skin on it.
import numpy as np
from hand import unit
from scipy.ndimage import gaussian_filter as blur, map_coordinates
K=7. # pixels per millimetre
FW,FL=64,112 # room for a finger, mm
HW,HL,HY=150,350,-235 # room for hand and forearm, mm; HY is where it starts
SW,SH=int((HW*2+5*0)*K),int((HL+FL)*K)
def finger_frame(a,f):
    P=[a.J[f'finger{f}-{j}'][0] for j in (1,2,3)]+[a.J[f'finger{f}-3'][1]];sx=np.sign(a.J['finger1-3'][0][0])
    U=np.array([.8*sx,0,.6]) if f==1 else np.array([0,0,1.])
    return np.array(P)*1000,U
def unwrap(a):
    V=a.V*1000;F=a.F;n=a.names
    fw=np.stack([sum(a.W[:,n.index(f'finger{f}-{j}')] for j in (1,2,3)) for f in range(1,6)],1)
    VN=np.zeros_like(V);q=V[F];fn=np.cross(q[:,2]-q[:,0],q[:,3]-q[:,1])
    for k in range(4): np.add.at(VN,F[:,k],fn)
    VN/=np.linalg.norm(VN,axis=1,keepdims=True)+1e-9
    if (VN*(V-V.mean(0))).sum()<0: VN=-VN;fn=-fn
    loc=np.zeros((len(V),5,3))
    for f in range(1,6):
        P,U=finger_frame(a,f);best=np.full(len(V),1e9);L0=0
        for j in range(3):
            d=P[j+1]-P[j];L=np.linalg.norm(d);d/=L;t=(V-P[j])@d
            tc=np.clip(t,0 if j else -30,L if j<2 else 40);c=P[j]+tc[:,None]*d;r=V-c;dist=np.linalg.norm(r,axis=1);up=unit(U-d*(U@d));la=np.cross(d,up)
            m=dist<best;best[m]=dist[m];loc[m,f-1]=np.stack([L0+tc,r@la,r@up],1)[m];L0+=L
    part=np.where(fw[F].mean(1).max(1)>.5,fw[F].mean(1).argmax(1)+1,0);uv=np.zeros((len(F),4,2));R=np.zeros(6)
    for f in range(1,6):
        i=part==f;l=loc[F[i],f-1];rr=np.hypot(l[...,1],l[...,2]);R[f]=np.median(rr);an=np.arctan2(l[...,1],l[...,2])
        an=an[:,:1]+np.angle(np.exp(1j*(an-an[:,:1])));mid=an.mean(1,keepdims=True);an-=2*np.pi*np.round(mid/(2*np.pi))
        uv[i]=np.stack([(f-1)*FW*.93+FW*.47+an*R[f],l[...,0]+12],-1)
    i=part==0;v=V[F[i]];uv[i]=np.stack([HW*.5+v[...,0],v[...,1]-HY+FL],-1)
    under=np.where(part[:,None]==0,st(-VN[F][...,2],-.18,.45),0.)
    return part,uv*K/np.array([SW,SH]),R,under
def noise(shape,s,rng): 
    x=blur(rng.normal(size=shape).astype(np.float32),s,mode='wrap');return x/x.std()
G=lambda x,s: np.exp(-(x/s)**2)
st=lambda x,a,b: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def paint(a,R,seed=3):
    rng=np.random.default_rng(seed);yy,xx=np.mgrid[0:SH,0:SW].astype(np.float32);X,Y=xx/K,yy/K
    n1,n2,n3,n4=[noise((SH,SW),s*K,rng) for s in (.35,1.1,4,14)]
    BACK,PALM,KN,NAIL,EDGE,RED,VEIN=[np.array(c)/255 for c in ((170,121,91),(212,160,133),(118,74,52),(214,160,138),(228,212,188),(188,104,80),(140,108,84))]
    C=np.zeros((SH,SW,3),np.float32);H=np.zeros((SH,SW),np.float32);S=np.full((SH,SW),.46,np.float32)
    mix=lambda C,c,k: C*(1-k[...,None])+c*k[...,None]
    ink=mix
    for f in range(1,6):
        P,_=finger_frame(a,f);L=np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1));x0=int((f-1)*FW*.93*K);sl=(slice(0,int(FL*K)),slice(x0,min(SW,x0+int(FW*.93*K))))
        t=Y[sl]-12;u=X[sl]-((f-1)*FW*.93+FW*.47);r=R[f];w1,w2,w3,w4=n1[sl],n2[sl],n3[sl],n4[sl];th=u/r
        pal=st(np.abs(th)+w3*.05,1.35,2.05);c=np.broadcast_to(BACK,t.shape+(3,)).copy();c=ink(c,PALM,pal);h=np.zeros_like(t)
        k=1-pal
        for J,amp,wid,num in ((L[0],1.,5.2,7),(L[1],.62,3.1,4)):
            if f==1 and J==L[0]: amp=.75
            d=t-J+w3*.5+.35*(u/r)**2*np.sign(t-J)*2.2;e=G(d,wid)*G(th,1.0)*k
            h+=.55*amp*G(d,wid*1.5)*G(th,.9)*k # the joint itself
            ph=d*num/wid*1.45+w2*.55+w3*.7;cre=(.5+.5*np.cos(ph))**5
            h-=.34*amp*cre*e*(.7+.3*np.clip(w2,-1,2));c=ink(c,KN,np.clip(e*(.34+.42*cre)*amp*1.05+.10*G(d,wid*1.7)*k,0,.85))
            for o in (-.9,.9) if J==L[0] else (0,): # folds on the palm side
                q=t-J+3.2+o+w3*.35;g=G(q,.42)*pal;g=g*np.clip(.75+.3*w3,0,1);h-=.38*g;c=ink(c,np.array((160,98,76))/255,.42*g)
        for o in (-1.,1.2): q=t-6+o+w3*.4;g=G(q,.45)*pal;g=g*np.clip(.7+.3*w3,0,1)*(f>1);h-=.32*g;c=ink(c,np.array((160,98,76))/255,.35*g)
        # nail
        nw=r*(.98 if f>1 else 1.02);nl=(12.4,12.6,13.8,11.9,9.0)[f-1];e0=L[2]-(-.3 if f>1 else .0);b0=e0-nl
        y=(t-b0)/nl;half=nw*.86;s=np.abs(u)/half;base=1-np.sqrt(np.clip(1-s**2,0,1));y=(t-b0-base*2.6)/nl
        inside=st(1-s,-.02,.05)*st(t-b0-base*2.6,-.12,.2)*st(e0+1.4-base*1.6-t,-.15,.2)
        fold=np.exp(-np.clip(np.maximum((s-1)*half,-(t-b0-base*2.6)),0,9)/.7)*(1-inside)*st(t,b0-3,b0)*(t<e0)
        c=ink(c,RED*.8,.42*fold*k);h+=.16*fold*k;red=st(t,b0-7,b0)*k*(1-inside);c=ink(c,RED,.20*red)
        nc=np.broadcast_to(NAIL,t.shape+(3,))*(1+.006*np.sin(u*7+w3)[...,None]+.02*w2[...,None]);nc=ink(nc,np.array((236,200,184))/255,.7*st(1-(t-b0-base*1.2)/3.,0,.5)*(f<4));nc=ink(nc,EDGE,st(t-(e0-.6-base*.6),-.15,.25)*.85)
        rim=inside*(1-st(np.minimum((1-s)*half,t-b0-base*2.6),0,.55));nc=ink(nc,KN*.8,.5*rim)
        c=c*(1-inside[...,None])+nc*inside[...,None];h=h*(1-inside)+inside*(.05-.32*rim+.004*np.sin(u*7));S[sl]=S[sl]*(1-inside)+.24*inside
        fade=st(t,-10,-2);h*=fade
        c*=1+(.022*w1+.028*w2+.03*w3)[...,None]*(1-inside[...,None]*.8);C[sl]=c;H[sl]=h+.035*w1*(1-inside)
    # hand and forearm
    x=X-HW*.5;y=Y-FL+HY;sl=(slice(int(FL*K),SH),slice(0,int(HW*K)));x,y=x[sl],y[sl];w1,w2,w3,w4=[n[sl] for n in (n1,n2,n3,n4)]
    c=np.broadcast_to(BACK,x.shape+(3,)).copy();h=np.zeros_like(x);wr=st(y,-25,15)
    for f in range(2,6):
        J=a.J[f'finger{f}-1'][0]*1000;B=np.array([(-3+(3.5-f)*3.2)*np.sign(a.J['finger1-3'][0][0]),6.]);d=J[:2]-B;L=np.linalg.norm(d);d/=L;q=(x-B[0])*d[0]+(y-B[1])*d[1];p=(x-B[0])*-d[1]+(y-B[1])*d[0]
        env=st(q,2,26)*(1-st(q,L-8,L+4));h+=.85*G(p+w4*.25,2.1)*env;c=ink(c,np.array((192,140,104))/255,.22*G(p,1.6)*env)
        g=G(q-L,6.5)*G(p,7.);h+=.75*g;cre=(.5+.5*np.cos((q-L)*1.15+w3*1.3+w2*.5+.02*p*p))**4*g*np.clip(.6+.4*w3,0,1.3);h-=.15*cre;c=ink(c,KN,np.clip(.26*g+.24*cre,0,.6))
        # web between the fingers a little darker
    sx=np.sign(a.J['finger1-3'][0][0])
    veins=[[(-9,-230),(-14,-150),(-6,-90),(-13,-40),(-16,0),(-24,30),(-27,58),(-31,80)],[(-16,0),(-10,28),(-12,55),(-10,78)],[(-12,55),(-22,66),(-27,58)],[(14,-220),(10,-140),(19,-80),(17,-30),(20,5),(12,34),(13,62),(11,80)],[(12,34),(2,44),(-10,28)],[(10,-140),(-2,-118),(-6,-90)],[(20,5),(29,22),(33,40)]]
    vm=np.zeros_like(x)
    from scipy.interpolate import splprep,splev
    for vv in veins:
        p=np.array(vv,float);p[:,0]*=sx;tck,_=splprep(p.T,s=0,k=min(3,len(p)-1));q=np.array(splev(np.linspace(0,1,500),tck)).T
        m=np.zeros_like(x);ix=((q[:,0]+HW*.5)*K).astype(int);iy=((q[:,1]-HY)*K).astype(int);ok=(ix>0)&(ix<m.shape[1])&(iy>0)&(iy<m.shape[0]);m[iy[ok],ix[ok]]=1
        from scipy.ndimage import distance_transform_edt as edt
        D=edt(1-m)/K;ends=1;vm=np.maximum(vm,G(D+w3*.12,1.45))
    h+=.62*blur(vm,.35*K);c=ink(c,VEIN,.34*blur(vm,.5*K))
    for o,am in ((0,1),(4.2,.7),(-5,.4)): # wrist folds
        g=G(y-1-o+w4*.8+.004*x*x,.5)*G(x,20);g=g*np.clip(.2+.6*w4,0,1);h-=.10*am*g;c=ink(c,KN,.12*am*g)
    c*=1+(.022*w1+.030*w2+.035*w3+.03*w4)[...,None];fr=np.clip(noise(x.shape,.45*K,rng)-3.1,0,1);c=ink(c,KN,np.clip(fr*1.2,0,.4));C[sl]=c;H[sl]=h+.035*w1
    sl=(slice(int(FL*K),SH),slice(int(HW*K),SW));x=(X-HW*1.5)[sl];y=(Y-FL+HY)[sl];w1,w2,w3,w4=[n[sl] for n in (n1,n2,n3,n4)]
    edge=st(np.abs(x)+w3,34,46);arm=1-st(y,-18,6);c=np.broadcast_to(PALM,x.shape+(3,)).copy();c=ink(c,BACK*1.06,np.maximum(edge*.7,arm*.97));h=np.zeros_like(x);xs=x*sx
    for (ax,ay,bx,by,cx,cy) in ((33,72,10,66,-36,66),(33,68,4,55,-22,40),(30,66,2,50,8,12)):
        T=np.linspace(0,1,400)[:,None];q=(1-T)**2*np.array([ax,ay])+2*T*(1-T)*np.array([bx,by])+T*T*np.array([cx,cy]);m=np.zeros_like(x);ix=((q[:,0]*sx+HW*.5)*K).astype(int);iy=((q[:,1]-HY)*K).astype(int);m[iy.clip(0,m.shape[0]-1),ix.clip(0,m.shape[1]-1)]=1
        g=G(edt(1-m)/K+w3*.35+w4*.5,.7);g=g*np.clip(.8+.3*w3,0,1);h-=.45*g;c=ink(c,np.array((158,96,74))/255,.42*g)
    for o in (0,3.5): g=G(y+1-o+w4*.6,.5)*G(x,24);h-=.35*g;c=ink(c,np.array((140,86,64))/255,.4*g)
    c=ink(c,np.array((206,128,104))/255,.22*np.clip(w4,0,1)*(1-arm));c*=1+(.02*w1+.03*w2+.035*w3)[...,None];C[sl]=c;H[sl]=h+.03*w1
    return np.clip(C,0,1),H,S
def hairs(a,part,uv,seed=9):
    'Roots on the skin (face, two weights), more on the forearm, a few on the hand.'
    rng=np.random.default_rng(seed);V=a.V;F=a.F;q=V[F];ar=np.linalg.norm(np.cross(q[:,2]-q[:,0],q[:,3]-q[:,1]),axis=1)/2;c=q.mean(1)*1000
    top=np.cross(q[:,2]-q[:,0],q[:,3]-q[:,1]);out=c-np.array([c[:,0].mean()*0,0,0]);side=top[:,2]*np.sign((top[:,2]*(c[:,2]-c[:,2].mean())).sum())>0
    d=np.where(part==0,np.where(side,.10*st(-c[:,1],-15,60)+.010*st(c[:,1],0,25)*(1-st(c[:,1],70,85)),.012*st(-c[:,1],10,70)),0.)
    d=d+np.where((part>1)&(np.abs(uv[:,:,1].mean(1)*SH/K-28)<7),.05,0)*(c[:,2]>0)
    n=rng.poisson(d*ar*1e6*.75);i=np.repeat(np.arange(len(F)),n);return i,rng.random((len(i),2)),rng
