from lib import *
from hand import Arm,unit,rot
W_,H_=.34,.48;H0=.0045
ss=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
def seg(u,a,b): return float(ss((u-a)/(b-a)))
mix=lambda a,b,k:np.asarray(a,float)*(1-k)+np.asarray(b,float)*k
NS,NT=48,24
def wave(x,y): return .0011*np.sin(x*21+1.3)*np.sin(y*13+.4)+.0007*np.sin(x*47+y*31)
def sheet(p):
    """Cover sheet: grid (NT+1,NS+1,3). The same maths runs in static/paper.js."""
    t=np.linspace(0,1,NT+1)[:,None];s=np.linspace(0,1,NS+1)[None,:];w=.55;k=.13
    P=p*(1+k)-k*t;th=np.pi*ss(P*(1+w)-w*(1-s))
    mid=(th[:,1:]+th[:,:-1])/2;d=W_/NS
    x=np.concatenate([np.zeros((NT+1,1)),np.cumsum(np.cos(mid)*d,1)],1);z=np.concatenate([np.zeros((NT+1,1)),np.cumsum(np.sin(mid)*d,1)],1)
    y=(t-.5)*H_*np.ones_like(x)
    base=np.where(x<0,H0*(1-ss(-x/.05))+.0012,H0+.0008)
    lift=np.clip(1-z/.05,0,1);z=z+base+lift*(wave(x,y)+.0014+.0016*np.exp(-((t-.5)/.022)**2))
    return np.stack([x,y,z],-1),th
def grid_faces(a,b):
    return [(j*(b+1)+i,j*(b+1)+i+1,(j+1)*(b+1)+i+1,(j+1)*(b+1)+i) for j in range(a) for i in range(b)]
def paper_mat():
    m,t,p=mat('paper',Roughness=.86);p.inputs['Specular IOR Level'].default_value=.18
    tc=node(t,'ShaderNodeTexCoord').outputs['Object'];n=node(t,'ShaderNodeTexNoise',{'Vector':tc},Scale=900.,Detail=5.);n2=node(t,'ShaderNodeTexNoise',{'Vector':tc},Scale=9.,Detail=3.)
    r=node(t,'ShaderNodeValToRGB',{0:n.outputs[0]});r.color_ramp.elements[0].color=(.72,.69,.62,1);r.color_ramp.elements[1].color=(.86,.835,.77,1);r.color_ramp.elements[0].position=.3;r.color_ramp.elements[1].position=.62
    t.links.new(r.outputs[0],p.inputs['Base Color']);b=node(t,'ShaderNodeBump',{'Height':n2.outputs[0]},Strength=.25,Distance=.004);t.links.new(b.outputs[0],p.inputs['Normal'])
    tr=t.nodes.new('ShaderNodeBsdfTranslucent');tr.inputs[0].default_value=(.72,.62,.45,1);mx=t.nodes.new('ShaderNodeMixShader');mx.inputs[0].default_value=.22;out=t.nodes['Material Output']
    t.links.new(p.outputs[0],mx.inputs[1]);t.links.new(tr.outputs[0],mx.inputs[2]);t.links.new(mx.outputs[0],out.inputs[0]);return m
def wood_mat():
    m,t,p=mat('wood',Roughness=.42);tc=node(t,'ShaderNodeTexCoord').outputs['Object']
    mp=node(t,'ShaderNodeMapping',{0:tc});mp.inputs['Scale'].default_value=(1.6,15,1)
    warp=node(t,'ShaderNodeTexNoise',{'Vector':mp.outputs[0]},Scale=1.7,Detail=6.,Roughness=.6,Distortion=.6)
    mp2=node(t,'ShaderNodeMapping',{0:tc});mp2.inputs['Scale'].default_value=(5,160,1);fib=node(t,'ShaderNodeTexNoise',{'Vector':mp2.outputs[0]},Scale=2.2,Detail=8.,Roughness=.7)
    wv=node(t,'ShaderNodeTexWave',{'Vector':mp.outputs[0]},Scale=.55,Distortion=11.,Detail=4.,bands_direction='Y')
    a=node(t,'ShaderNodeMix',data_type='FLOAT');a.inputs[0].default_value=.28;t.links.new(warp.outputs[0],a.inputs[2]);t.links.new(wv.outputs[1],a.inputs[3])
    b=node(t,'ShaderNodeMix',data_type='FLOAT');b.inputs[0].default_value=.55;t.links.new(a.outputs[0],b.inputs[2]);t.links.new(fib.outputs[0],b.inputs[3])
    r=node(t,'ShaderNodeValToRGB',{0:b.outputs[0]});e=r.color_ramp.elements;e[0].position=.27;e[0].color=(.070,.030,.0135,1);e[1].position=.73;e[1].color=(.250,.122,.056,1);q=e.new(.5);q.color=(.150,.068,.030,1)
    # planks
    sep=node(t,'ShaderNodeSeparateXYZ',{0:tc});pl=node(t,'ShaderNodeMath',{0:sep.outputs[1]},operation='PINGPONG');pl.inputs[1].default_value=.085
    g=node(t,'ShaderNodeMapRange',{0:pl.outputs[0]});g.inputs[1].default_value=0;g.inputs[2].default_value=.0016
    c=node(t,'ShaderNodeMix',data_type='RGBA');t.links.new(g.outputs[0],c.inputs[0]);c.inputs[6].default_value=(.008,.004,.002,1);t.links.new(r.outputs[0],c.inputs[7]);t.links.new(c.outputs[2],p.inputs['Base Color'])
    rr=node(t,'ShaderNodeMapRange',{0:fib.outputs[0]});rr.inputs[3].default_value=.30;rr.inputs[4].default_value=.58;t.links.new(rr.outputs[0],p.inputs['Roughness'])
    b1=node(t,'ShaderNodeBump',{'Height':fib.outputs[0]},Strength=.22,Distance=.0012);b2=node(t,'ShaderNodeBump',{'Height':g.outputs[0],'Normal':b1.outputs[0]},Strength=.8,Distance=.003);t.links.new(b2.outputs[0],p.inputs['Normal']);return m
def lathe(name,prof,m,n=96,ribs=0,ribz=(0,1),sub=0):
    V=[];F=[]
    for j,(r,z) in enumerate(prof):
        for i in range(n):
            a=2*np.pi*i/n;k=1+(ribs and ribz[0]<z<ribz[1])*.022*(abs(np.cos(a*10))-.5)*(ribs*ss(min(z-ribz[0],ribz[1]-z)/.008));V.append((r*k*np.cos(a),r*k*np.sin(a),z))
    for j in range(len(prof)-1):
        for i in range(n): F.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    if prof[0][0]<1e-4 or prof[0][0]>0: pass
    return mesh(name,V,F,m,sub=sub)
def tea():
    e=bpy.data.objects.new('tea',None);bpy.context.scene.collection.objects.link(e)
    gm,t,p=mat('glass',Roughness=.02,IOR=1.47);p.inputs['Transmission Weight'].default_value=1;p.inputs['Base Color'].default_value=(.97,.99,.98,1)
    lp=node(t,'ShaderNodeLightPath');mm=node(t,'ShaderNodeMath',{0:lp.outputs['Is Shadow Ray'],1:lp.outputs['Is Diffuse Ray']},operation='MAXIMUM');tr=t.nodes.new('ShaderNodeBsdfTransparent');tr.inputs[0].default_value=(.90,.93,.91,1);mx=t.nodes.new('ShaderNodeMixShader');t.links.new(mm.outputs[0],mx.inputs[0]);t.links.new(p.outputs[0],mx.inputs[1]);t.links.new(tr.outputs[0],mx.inputs[2]);t.links.new(mx.outputs[0],t.nodes['Material Output'].inputs[0])
    out=[(0.0001,0),(.020,0),(.0255,.0008),(.0268,.004),(.0275,.012),(.0300,.045),(.0328,.080),(.0336,.0905),(.0334,.0921),(.0326,.0924)]
    inn=[(.0316,.0918),(.0310,.0900),(.0306,.080),(.0279,.045),(.0254,.014),(.0235,.0095),(.018,.0082),(.0001,.0080)]
    g=lathe('glass',out+inn,gm,120,1,(.006,.062))
    lm,t,p=mat('chai',Base_Color=(.40,.150,.045,1),Roughness=.18);p.inputs['Subsurface Weight'].default_value=.6;p.inputs['Subsurface Radius'].default_value=(1,.45,.15);p.inputs['Subsurface Scale'].default_value=.006;p.inputs['Coat Weight'].default_value=.3
    top=.077;ri=lambda z:np.interp(z,[.0082,.014,.045,.080],[.0236,.0255,.0280,.0307])
    liq=lathe('liq',[(.0001,.0081)]+[(ri(z),z) for z in np.linspace(.0085,top-.001,14)]+[(ri(top)+.0002,top+.0007),(ri(top)-.0012,top),(.02,top-.0003),(.01,top-.0003),(.0001,top-.0003)],lm,96)
    # froth: a ring of bubbles that thins toward the middle
    fm,t,p=mat('froth',Base_Color=(.70,.42,.20,1),Roughness=.22);p.inputs['Subsurface Weight'].default_value=.4;p.inputs['Subsurface Scale'].default_value=.002;p.inputs['Coat Weight'].default_value=.6
    rng=np.random.default_rng(4);V=[];F=[];bm=mesh_ico();n=0
    for k in range(900):
        edge=rng.random()<.72;R=ri(top)
        if edge: r=R-.0006-abs(rng.normal(0,.0026));a=rng.random()*6.283
        else: a=rng.normal(2.3,.5);r=R*.45+rng.normal(0,.0035)
        if r<0 or r>R-.0005: continue
        b=rng.choice([.0004,.0006,.0009,.0014],p=[.4,.33,.2,.07])*(.8+.4*rng.random())
        V.append(bm[0]*b*np.array([1,1,.75])+np.array([r*np.cos(a),r*np.sin(a),top-.0001]));F.append(bm[1]+n);n+=len(bm[0])
    fr=mesh('froth',np.concatenate(V),np.concatenate(F),fm)
    for o in (g,liq,fr): o.parent=e
    return e
def mesh_ico():
    import bmesh;b=bmesh.new();bmesh.ops.create_icosphere(b,subdivisions=2,radius=1);b.verts.ensure_lookup_table();r=(np.array([v.co[:] for v in b.verts]),np.array([[v.index for v in f.verts] for f in b.faces]));b.free();return r
def cloth():
    """Blue and white striped cotton."""
    m,t,p=mat('cloth',Roughness=.95);p.inputs['Sheen Weight'].default_value=.15;p.inputs['Specular IOR Level'].default_value=.2;uv=node(t,'ShaderNodeTexCoord').outputs['UV'];sx=node(t,'ShaderNodeSeparateXYZ',{0:uv})
    k=node(t,'ShaderNodeMath',{0:sx.outputs[0]},operation='MULTIPLY');k.inputs[1].default_value=44.;f=node(t,'ShaderNodeMath',{0:k.outputs[0]},operation='FRACT');r=node(t,'ShaderNodeValToRGB',{0:f.outputs[0]});e=r.color_ramp.elements;r.color_ramp.interpolation='CONSTANT';e[0].color=(.60,.60,.57,1);e[1].position=.62;e[1].color=(.115,.20,.36,1)
    n=node(t,'ShaderNodeTexNoise',{'Vector':uv},Scale=160.,Detail=3.);mx=node(t,'ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY');mx.inputs[0].default_value=.35;t.links.new(r.outputs[0],mx.inputs[6]);t.links.new(n.outputs[0],mx.inputs[7]);t.links.new(mx.outputs[2],p.inputs['Base Color'])
    w=node(t,'ShaderNodeTexWave',{'Vector':uv},Scale=90.,bands_direction='X');w2=node(t,'ShaderNodeTexWave',{'Vector':uv},Scale=140.,bands_direction='Y');a=node(t,'ShaderNodeMath',{0:w.outputs[1],1:w2.outputs[1]},operation='ADD')
    b=node(t,'ShaderNodeBump',{'Height':a.outputs[0]},Strength=.3,Distance=.0005);n2=node(t,'ShaderNodeTexNoise',{'Vector':uv},Scale=9.,Detail=4.,Distortion=1.2);b2=node(t,'ShaderNodeBump',{'Height':n2.outputs[0],'Normal':b.outputs[0]},Strength=.7,Distance=.006);t.links.new(b2.outputs[0],p.inputs['Normal']);return m
class Sleeve:
    N,K=72,110
    def __init__(s,name,m,seed):
        rng=np.random.default_rng(seed);s.a=np.linspace(0,2*np.pi,s.N,endpoint=False);s.q=np.concatenate([[.020,.004,0,0,.003],np.linspace(.0045,.62,s.K-5)]);s.ph=rng.random(12)*6.28
        F=[(j*s.N+i,j*s.N+(i+1)%s.N,(j+1)*s.N+(i+1)%s.N,(j+1)*s.N+i) for j in range(s.K-1) for i in range(s.N)]
        uv=[[(i/s.N,s.q[j]*3),((i+1)/s.N,s.q[j]*3),((i+1)/s.N,s.q[j+1]*3),(i/s.N,s.q[j+1]*3)] for j in range(s.K-1) for i in range(s.N)]
        s.o=mesh(name,np.zeros((s.N*s.K,3)),F,m,uv,sub=1);s.w=wave
    def set(s,wrist,d,up,start=.125):
        d=unit(d);x=unit(np.cross(d,up));y=np.cross(x,d);q=s.q[:,None];a=s.a[None];ph=s.ph
        r=.041+.030*ss(q/.3)
        r=np.repeat(r,s.N,1);r[0]-=.004;r[1]-=.0025;r[2]-=.0012;r[3]+=0;r[4]+=.0012
        cuff=ss((q-.045)/.05);f=(np.sin(q*95+2.2*np.sin(a+ph[0])+ph[1])*.0024+np.sin(q*52+1.7*np.sin(2*a+ph[2])+ph[3])*.0032+np.sin(3*a+q*30+ph[4])*.0028+np.sin(7*a+q*61+ph[5])*.0011)*cuff
        r=r+f+.0012*np.sin(2*a+ph[6])-.0018*np.exp(-((q-.043)/.0022)**2)
        sag=1+.10*np.cos(a+ph[7]*.1)
        P=np.asarray(wrist)+d*(start+q)[...,None].reshape(s.K,1,1)*1.0+(r*np.cos(a)*1.08)[...,None]*x+(r*np.sin(a)*.92)[...,None]*y
        setv(s.o,P.reshape(-1,3))
# ---------- poses
OPEN={'11':(-6,0,18),'12':(6,),'13':(8,),**{f'{f}1':(16+4*f,(3-f)*-3) for f in (2,3,4,5)},**{f'{f}2':(24+2*f,) for f in (2,3,4,5)},**{f'{f}3':(12,) for f in (2,3,4,5)}}
GRIP={'11':(48.1,-24,28),'12':(-6,),'13':(44,),'21':(42.2,-3.7,1.7),'22':(10,),'23':(31.7,),'31':(46.1,1.4,2.3),'32':(16.4,),'33':(36,),'41':(39,-.9,4),'42':(12,),'43':(37,),'51':(24,4.2,-1.4),'52':(14,),'53':(26,)}
PINCH={'11':(14,0,30),'12':(20,),'13':(18,),'21':(52,0),'22':(38,),'23':(14,),'31':(58,0),'32':(44,),'33':(18,),'41':(64,),'42':(50,),'43':(24,),'51':(66,),'52':(52,),'53':(26,)}
REACH={'11':(0,0,24),'12':(10,),'13':(8,),'21':(34,2),'22':(26,),'23':(10,),'31':(42,0),'32':(32,),'33':(12,),'41':(48,-2),'42':(38,),'43':(16,),'51':(50,-4),'52':(40,),'53':(18,)}
def blend(a,b,k): return {j:tuple(mix(list(a[j])+[0]*(3-len(a[j])),list(b[j])+[0]*(3-len(b[j])),k)) for j in a}
def frame(side,Y,Z):
    Y=unit(np.asarray(Y,float));Z=np.asarray(Z,float);Z=unit(Z-Y*(Z@Y));X=np.cross(Y,Z)*(1 if side=='L' else -1);return np.stack([X,Y,Z],1)
TEA=np.array([-.165,-.035,0.])
