from lib import *
import skinmap as sm
from PIL import Image
def real_skin(a,name,seed=3):
    part,uv,R,under=sm.unwrap(a);f=f'/tmp/skin_{name}'
    if not os.path.exists(f+'.npz'):
        C,Hm,S=sm.paint(a,R,seed);np.savez(f+'.npz',C=C,H=Hm,S=S)
    z=np.load(f+'.npz');C,Hm,S=z['C'],z['H'],z['S'];h,w=Hm.shape
    def img(n,arr,cs):
        i=bpy.data.images.new(n,w,h,float_buffer=cs=='Non-Color');i.colorspace_settings.name=cs;p=np.ones((h,w,4),np.float32);p[...,:3]=arr if arr.ndim==3 else arr[...,None];i.pixels.foreach_set(p.ravel());i.update();i.pack();return i
    m,t,p=mat('skin_'+name);L=t.links;u=node(t,'ShaderNodeUVMap',uv_map='uv').outputs[0];fac=node(t,'ShaderNodeSeparateXYZ',{0:node(t,'ShaderNodeUVMap',uv_map='under').outputs[0]}).outputs[0]
    sh=node(t,'ShaderNodeVectorMath',{0:u},operation='ADD');sh.inputs[1].default_value=(sm.HW*sm.K/w,0,0);u2=sh.outputs[0]
    def both(im,**k):
        A_=node(t,'ShaderNodeTexImage',{'Vector':u},**k);B_=node(t,'ShaderNodeTexImage',{'Vector':u2},**k);A_.image=B_.image=im;q=node(t,'ShaderNodeMix',data_type='RGBA');L.new(fac,q.inputs[0]);L.new(A_.outputs[0],q.inputs[6]);L.new(B_.outputs[0],q.inputs[7]);return q.outputs[2]
    ci=both(img('col'+name,C,'sRGB'));hi=both(img('hgt'+name,Hm*.12+.5,'Non-Color'),interpolation='Cubic');si=node(t,'ShaderNodeTexImage',{'Vector':u});si.image=img('rgh'+name,S,'Non-Color')
    L.new(ci,p.inputs['Base Color'])
    p.inputs['Subsurface Weight'].default_value=.12;p.inputs['Subsurface Radius'].default_value=(1,.32,.14);p.inputs['Subsurface Scale'].default_value=.0022;p.inputs['Specular IOR Level'].default_value=.45
    mp=node(t,'ShaderNodeMapping',{0:u});mp.inputs['Scale'].default_value=(w/sm.K,h/sm.K,1)
    v=node(t,'ShaderNodeTexVoronoi',{'Vector':mp.outputs[0]},Scale=1.15,feature='DISTANCE_TO_EDGE');nn=node(t,'ShaderNodeTexNoise',{'Vector':mp.outputs[0]},Scale=.9,Detail=5.)
    rr=node(t,'ShaderNodeMath',{0:si.outputs[0]},operation='ADD');mr=node(t,'ShaderNodeMapRange',{0:nn.outputs[0]});mr.inputs[3].default_value=-.09;mr.inputs[4].default_value=.09;L.new(mr.outputs[0],rr.inputs[1]);L.new(rr.outputs[0],p.inputs['Roughness'])
    b1=node(t,'ShaderNodeBump',{'Height':v.outputs[0]},Strength=.35,Distance=.00016);b2=node(t,'ShaderNodeBump',{'Height':hi,'Normal':b1.outputs[0]},Strength=1.,Distance=.001/.12);L.new(b2.outputs[0],p.inputs['Normal'])
    return m,uv,part,under
class Hair:
    """Short dark hairs that follow the posed skin."""
    def __init__(s,a,name,part,uv):
        s.a=a;s.i,s.w,rng=sm.hairs(a,part,uv);n=len(s.i);s.len=rng.uniform(.004,.011,n)*np.where(a.V[a.F[s.i]].mean(1)[:,1]>0,.45,1.);s.sw=rng.normal(0,.35,n);s.cur=rng.normal(0,.3,n);s.n=n
        c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=.000032;c.bevel_resolution=0
        for k in range(n): sp=c.splines.new('POLY');sp.points.add(3);[setattr(sp.points[j],'radius',(1,.85,.6,.15)[j]) for j in range(4)]
        m,t,p=mat('hair_'+name,Base_Color=(.022,.013,.009,1),Roughness=.5);c.materials.append(m);s.o=bpy.data.objects.new(name,c);bpy.context.scene.collection.objects.link(s.o)
    def set(s,V,down):
        q=V[s.a.F[s.i]];u,v=s.w[:,:1],s.w[:,1:];r=(q[:,0]*(1-u)+q[:,1]*u)*(1-v)+(q[:,3]*(1-u)+q[:,2]*u)*v
        N=np.cross(q[:,2]-q[:,0],q[:,3]-q[:,1]);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
        ctr=V.mean(0);N*=s.sgn if hasattr(s,'sgn') else 1
        T=down-N*(N@down)[:,None];T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9;B=np.cross(N,T);T=T+B*s.sw[:,None];L=s.len[:,None]
        P=np.stack([r-N*.0003,r+N*L*.16+T*L*.28,r+N*L*.24+T*L*.62+B*(L*s.cur[:,None]*.1),r+N*L*.24+T*L+B*(L*s.cur[:,None]*.3)],1)
        for k,sp in enumerate(s.o.data.splines): sp.points.foreach_set('co',np.c_[P[k],np.ones(4)].ravel().astype(np.float32))

def under_uv(o,under):
    l=o.data.uv_layers.new(name='under');l.data.foreach_set('uv',np.stack([under,under*0],-1).astype(np.float32).ravel())
