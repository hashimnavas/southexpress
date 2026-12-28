import sys,re;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import numpy as np
from mhp import load
H,A,_=load('base.pack');T,TA,_=load('targets.pack')
V=A['positions'].reshape(-1,3).astype(float).copy()
def tgt(n,w):
    o,c,s=T['meta']['targets'][n];i=TA['idx'][o:o+c]
    for k,ax in enumerate('xyz'):
        q=(TA[ax+'lo'][o:o+c].astype(np.uint16)|(TA[ax+'hi'][o:o+c].astype(np.uint16)<<8)).astype(np.int16)
        np.add.at(V[:,k],i,q*s*w)
for n,w in [('macrodetails/asian-male-young',.5),('macrodetails/caucasian-male-young',.5)]: tgt(n,w)
u=[k for k in T['meta']['targets'] if 'universal-male-young-averagemuscle-averageweight' in k]
print('universal',u)
for n in u: tgt(n,1)
V*=.1 # metres
J={k:V[v].mean(0) for k,v in H['meta']['joints'].items()}
B={b['name']:b for b in H['meta']['bones']};BI=[b['name'] for b in H['meta']['bones']]
unit=lambda v:v/np.linalg.norm(v)
def rot(ax,a):
    ax=unit(np.asarray(ax,float));K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
class Arm:
    """One forearm and hand. Local frame: origin wrist, +x toward the thumb side, +y along the fingers, +z out of the back of the hand."""
    def __init__(s,side,scale=1.0):
        s.side=side;S='.'+side
        want=[i for i,n in enumerate(BI) if n.endswith(S) and re.match(r'finger|metacarpal|wrist|lowerarm|upperarm02',n)]
        W=np.zeros((len(V),len(BI)));off=A['wOff']
        rows=np.repeat(np.arange(len(V)),np.diff(off.astype(int)));W[rows,A['wBone']]=A['wVal']
        keep=W[:,[i for i in want if not BI[i].startswith('upperarm')]].sum(1)>.5
        F=A['faceVerts'].reshape(-1,4);FU=A['faceUVs'].reshape(-1,4);ok=keep[F].all(1)
        F=F[ok];s.fuv=A['uvs'].reshape(-1,2)[FU[ok]]
        ids,inv=np.unique(F,return_inverse=True);s.F=inv.reshape(-1,4)
        o=J['wrist'+S+'____head'];tip=lambda n:J[n+S+'____head']
        f=unit(J['finger3-1'+S+'____head']-o);side_=tip('finger2-1')-tip('finger5-1');z=unit(np.cross(side_,f))
        # back of hand: fingers curl away from it in the rest pose
        c=(J['finger3-3'+S+'____tail']-o);c=c-f*(c@f)
        if z@c>0: z=-z
        x=np.cross(f,z)
        if x@side_<0: x=-x
        s.R=np.stack([x,f,z]);s.hand=np.linalg.det(s.R)
        loc=lambda p:(np.asarray(p)-o)@s.R.T*scale
        s.V=loc(V[ids]);w=W[ids][:,want];s.W=w/w.sum(1,keepdims=True);s.names=[BI[i][:-2] for i in want]
        s.J={k[:-2]:(loc(J[k+'____head']),loc(J[k+'____tail'])) for k in [BI[i] for i in want]}
    def pose(s,P):
        """P: joint -> (flex,spread,twist) degrees; elbow: point the forearm runs toward (local)."""
        G={}
        def add(n,M,at): G[n]=(M,at)
        I=np.eye(3);up=np.array([0,0,1.]);O=np.zeros(3)
        # forearm swings about the wrist
        e=P.get('elbow');fa=unit(s.J['lowerarm01'][0]);Mf=I
        if e is not None:
            t=unit(np.asarray(e,float));ax=np.cross(fa,t);n=np.linalg.norm(ax)
            if n>1e-6: Mf=rot(ax,np.arctan2(n,fa@t))
        for n in ('lowerarm01','lowerarm02','upperarm02'): add(n,Mf,(O,O))
        add('wrist',I,(O,O))
        for k in range(1,5): add(f'metacarpal{k}',I,(O,O))
        for f in range(1,6):
            Mp,tp=I,O
            for j in (1,2,3):
                n=f'finger{f}-{j}';h,tl=s.J[n];d=unit(tl-h);fl,sp,tw=(list(P.get(f'{f}{j}',(0,0,0)))+[0,0,0])[:3]
                if f==1:
                    ax=P.get('tax',(0,0,0));axis=unit(np.cross(d,unit(np.array([.55,.25,-1.]) if j==1 else np.array([-.8,.0,-.6]))))
                else: axis=unit(np.cross(d,-up))
                M=rot(d,np.radians(tw))@rot(up,np.radians(sp))@rot(axis,np.radians(fl))
                hw=Mp@h+tp;M2=Mp@M;t2=hw-M2@h;add(n,M2,(t2,O));Mp,tp=M2,t2
        out=np.zeros_like(s.V)
        for i,n in enumerate(s.names):
            M,(t,_)=G[n];out+=s.W[:,i:i+1]*(s.V@M.T+t)
        s.G=G;return out
    def tip(s,f):
        M,(t,_)=s.G[f'finger{f}-3'];return M@s.J[f'finger{f}-3'][1]+t
if __name__=='__main__':
    a=Arm('R');b=Arm('L');print(a.hand,b.hand,a.V.min(0),a.V.max(0),len(a.V));
    for k in ('lowerarm01','finger1-1','finger1-3','finger3-3','finger5-3'): print(k,a.J[k],b.J[k])
