from hand import *
a=Arm('L');rng=np.random.default_rng(0);R=.0322
def axisd(p,c): return np.hypot(p[...,1]-c[1],p[...,2]-c[2])
best=None
def pts(P,f):
    a_=a.pose(P);M=lambda j:a.G[f'finger{f}-{j}']
    return [M(j)[0]@a.J[f'finger{f}-{j}'][0]+M(j)[1][0] for j in (2,3)]+[a.tip(f)]
import itertools
rf={1:.0105,2:.0095,3:.0095,4:.009,5:.0078}
c=np.array([.0,.082,-.0325-.0135]);P={}
def cost(f,v):
    Q={f'{f}1':v[:3],f'{f}2':(v[3],),f'{f}3':(v[4],)};q=pts(Q,f);d=np.array([axisd(p,c) for p in q])
    e=((d-R-np.array([rf[f],rf[f]*.95,rf[f]*.8]))**2*np.array([1,1.5,2])).sum()*1e6
    if f==1: # thumb runs round the near side, a little below the rim
        e+=((q[2]-np.array([.022,c[1]-.012,c[2]-.040]))**2).sum()*2.5e5
    return e+.004*(np.array(v)**2*np.array([.1,1,.3,.1,.3])).sum()
lim={1:([-30,-40,0,-10,-5],[60,45,75,50,60]),0:([0,-6,-4,0,0],[85,6,4,95,60])}
for f in range(1,6):
    lo,hi=map(np.array,lim[1 if f==1 else 0]);bv=None
    for st in range(4):
        v=lo+(hi-lo)*rng.random(5);e=cost(f,v);sg=20.
        for it in range(420):
            w=np.clip(v+rng.normal(0,sg,5)*(rng.random(5)<.5),lo,hi);ew=cost(f,w)
            if ew<e: v,e=w,ew
            sg=max(.6,sg*.991)
        if bv is None or e<bv[1]: bv=(v,e)
    v=bv[0].round(1).tolist();P.update({f'{f}1':tuple(v[:3]),f'{f}2':(v[3],),f'{f}3':(v[4],)});print(f,bv[1],v)
S=a.pose(P);hv=S[S[:,1]>.0];d=axisd(hv,c);print('min skin dist',d.min(),'inside',(d<R-.001).sum(),'c',c)
print('GRIP=',P)
