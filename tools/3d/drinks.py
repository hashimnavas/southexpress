from scene import *
from mathutils import noise as MN
TOP=.077
ri=lambda z:np.interp(z,[.0082,.014,.045,.080],[.0236,.0255,.0280,.0307])
def shadow_through(t,p,col):
    lp=node(t,'ShaderNodeLightPath');mm=node(t,'ShaderNodeMath',{0:lp.outputs['Is Shadow Ray'],1:lp.outputs['Is Diffuse Ray']},operation='MAXIMUM');tr=t.nodes.new('ShaderNodeBsdfTransparent');tr.inputs[0].default_value=(*col,1);mx=t.nodes.new('ShaderNodeMixShader')
    t.links.new(mm.outputs[0],mx.inputs[0]);t.links.new(p.outputs[0],mx.inputs[1]);t.links.new(tr.outputs[0],mx.inputs[2]);t.links.new(mx.outputs[0],t.nodes['Material Output'].inputs[0])
def glass_mat():
    m,t,p=mat('glass',Roughness=.015,IOR=1.47);p.inputs['Transmission Weight'].default_value=1;p.inputs['Base Color'].default_value=(.97,.99,.98,1);shadow_through(t,p,(.90,.93,.91));return m
def body(name,m,grow=0.,top=TOP):
    return lathe('liq',[(.0001,.0081)]+[(ri(z)+grow,z) for z in np.linspace(.0085,top-.001,14)]+[(ri(top)+.0002+grow,top+.0006),(ri(top)-.0010,top),(.02,top-.0002),(.01,top-.0002),(.0001,top-.0002)],m,96)
def milky(col,sss=.5):
    m,t,p=mat('liquid',Roughness=.16);p.inputs['Subsurface Weight'].default_value=sss;p.inputs['Subsurface Radius'].default_value=(1,.55,.25);p.inputs['Subsurface Scale'].default_value=.004;p.inputs['Coat Weight'].default_value=.25
    n=node(t,'ShaderNodeTexNoise',{'Vector':node(t,'ShaderNodeTexCoord').outputs['Object']},Scale=70.,Detail=5.,Distortion=1.6);r=node(t,'ShaderNodeValToRGB',{0:n.outputs[0]});e=r.color_ramp.elements;e[0].position=.3;e[1].position=.72;e[0].color=(*[c*.86 for c in col],1);e[1].color=(*[min(1,c*1.12) for c in col],1);t.links.new(r.outputs[0],p.inputs['Base Color']);return m
def clear(col,dens,glow,body_=.34):
    m,t,p=mat('liquid',Roughness=.0,IOR=1.333);p.inputs['Transmission Weight'].default_value=1-body_;p.inputs['Base Color'].default_value=(*glow,1);p.inputs['Subsurface Weight'].default_value=1;p.inputs['Subsurface Radius'].default_value=(1,.6,.2);p.inputs['Subsurface Scale'].default_value=.02;shadow_through(t,p,[c**.6 for c in col]);a=t.nodes.new('ShaderNodeVolumeAbsorption');a.inputs[0].default_value=(*col,1);a.inputs[1].default_value=dens;t.links.new(a.outputs[0],t.nodes['Material Output'].inputs['Volume']);return m
def bubble_mat(col):
    m,t,p=mat('bubble',Base_Color=(*col,1),Roughness=.08);p.inputs['Subsurface Weight'].default_value=.3;p.inputs['Subsurface Scale'].default_value=.001;p.inputs['Transmission Weight'].default_value=.42;p.inputs['IOR'].default_value=1.2;p.inputs['Coat Weight'].default_value=.8;p.inputs['Coat Roughness'].default_value=.04;return m
def bubbles(fn,n,m,sizes=(.00016,.0011),seed=4,top=TOP,squash=.72):
    """fn(rng) gives a place on the surface or None; small bubbles are far more common than large ones and never overlap much."""
    rng=np.random.default_rng(seed);bm=mesh_ico();P=[];grid={};lo,hi=sizes
    R=np.sort(lo*(hi/lo)**(rng.random(n)**2.2))[::-1]
    for b in R:
        q=fn(rng)
        if q is None or np.hypot(*q)>ri(top)-b*.7: continue
        c=(int(q[0]//.002),int(q[1]//.002));near=[w for i in (-1,0,1) for j in (-1,0,1) for w in grid.get((c[0]+i,c[1]+j),())]
        if any((w[0]-q[0])**2+(w[1]-q[1])**2<(.86*(w[2]+b))**2 for w in near): continue
        grid.setdefault(c,[]).append((q[0],q[1],b));P.append((q[0],q[1],b))
    V=np.concatenate([bm[0]*b*np.array([1,1,squash])+np.array([x,y,top+b*.12]) for x,y,b in P]);k=len(bm[0]);F=np.concatenate([bm[1]+k*i for i in range(len(P))]);return mesh('froth',V,F,m)
def foam(col,cover,seed=1,top=TOP,thick=.0011):
    """A soft layer of very fine foam. cover(r 0..1, angle, noise) says how thick it is; bare liquid shows where it is 0."""
    nr,na=90,300;R=ri(top)-.0002;V=[];F=[]
    for j in range(nr+1):
        r=R*j/nr
        for i in range(na):
            a=2*np.pi*i/na;x,y=r*np.cos(a),r*np.sin(a);n=MN.fractal(Vector((x*160+seed*7,y*160,seed)),1.,2.,5);f=MN.noise(Vector((x*1500,y*1500,seed)))
            h=float(cover(j/nr,a,n));V.append((x,y,top-.0006+h*thick+(h>.4)*f*.00011))
    for j in range(nr):
        for i in range(na): F.append((j*na+i,j*na+(i+1)%na,(j+1)*na+(i+1)%na,(j+1)*na+i))
    m,t,p=mat('foam',Roughness=.42);p.inputs['Subsurface Weight'].default_value=.5;p.inputs['Subsurface Scale'].default_value=.0012;ob=node(t,'ShaderNodeTexCoord').outputs['Object']
    v=node(t,'ShaderNodeTexVoronoi',{'Vector':ob},Scale=1900.);v2=node(t,'ShaderNodeTexVoronoi',{'Vector':ob},Scale=800.);r=node(t,'ShaderNodeValToRGB',{0:v.outputs[0]});e=r.color_ramp.elements;e[0].color=(*[min(1,c*1.12) for c in col],1);e[1].color=(*[c*.62 for c in col],1);e[1].position=.85;t.links.new(r.outputs[0],p.inputs['Base Color'])
    b=node(t,'ShaderNodeBump',{'Height':v.outputs[0]},Strength=.8,Distance=.0004,invert=True);b2=node(t,'ShaderNodeBump',{'Height':v2.outputs[0],'Normal':b.outputs[0]},Strength=.35,Distance=.0005,invert=True);t.links.new(b2.outputs[0],p.inputs['Normal']);return mesh('foam',V,F,m)
def ring(w=.0024,frac=.8,spots=()):
    def f(rng):
        if rng.random()<frac: r=ri(TOP)-.0003-abs(rng.normal(0,w));a=rng.random()*6.2832;return r*np.cos(a),r*np.sin(a)
        if not spots: return None
        x,y,s=spots[rng.integers(len(spots))];return x+rng.normal(0,s),y+rng.normal(0,s)
    return f
def leaf(L,W,m,curl=.25,serr=0.,seed=0,fold=.3,wavy=.04):
    n,k=36,10;V=[];uv={}
    for i in range(n+1):
        t=i/n;w=W/2*np.sin(np.pi*min(1,t*.96+.02)**.8)**.85*(1+serr*(abs((t*13)%1-.5)-.25))
        for j in range(-k,k+1): s=j/k;V.append((t*L,s*w,(-curl*L*(t-.45)**2+fold*abs(s)*w+wavy*W*np.sin(t*17+s*2+seed)*abs(s))))
    q=2*k+1;F=[(i*q+j,i*q+j+1,(i+1)*q+j+1,(i+1)*q+j) for i in range(n) for j in range(q-1)];V=np.array(V);o=mesh('leaf',V,F,m)
    l=o.data.uv_layers.new(name='uv');d=np.array([((v//q)/n,(v%q)/(q-1)) for f in F for v in f],np.float32);l.data.foreach_set('uv',d.ravel());return o
def leaf_mat(a,b,veins=9.,gloss=.42):
    m,t,p=mat('leaf',Roughness=gloss);uv=node(t,'ShaderNodeSeparateXYZ',{0:node(t,'ShaderNodeTexCoord').outputs['UV']})
    c=node(t,'ShaderNodeMath',{0:uv.outputs[1]},operation='SUBTRACT');c.inputs[1].default_value=.5;ab=node(t,'ShaderNodeMath',{0:c.outputs[0]},operation='ABSOLUTE')
    k=node(t,'ShaderNodeMath',{0:ab.outputs[0]},operation='MULTIPLY');k.inputs[1].default_value=-.55;s=node(t,'ShaderNodeMath',{0:uv.outputs[0],1:k.outputs[0]},operation='ADD');z=node(t,'ShaderNodeMath',{0:s.outputs[0]},operation='MULTIPLY');z.inputs[1].default_value=veins;f=node(t,'ShaderNodeMath',{0:z.outputs[0]},operation='PINGPONG');f.inputs[1].default_value=.5
    mn=node(t,'ShaderNodeMath',{0:f.outputs[0],1:node(t,'ShaderNodeMath',{0:ab.outputs[0]},operation='MULTIPLY').outputs[0]},operation='MINIMUM');mn.inputs[1].links[0].from_node.inputs[1].default_value=6.
    r=node(t,'ShaderNodeValToRGB',{0:mn.outputs[0]});e=r.color_ramp.elements;e[0].color=(*b,1);e[1].color=(*a,1);e[1].position=.16;t.links.new(r.outputs[0],p.inputs['Base Color']);bu=node(t,'ShaderNodeBump',{'Height':mn.outputs[0]},Strength=.6,Distance=.0007);t.links.new(bu.outputs[0],p.inputs['Normal'])
    p.inputs['Subsurface Weight'].default_value=.15;p.inputs['Subsurface Scale'].default_value=.001;return m
def put(o,loc,rot_=(0,0,0),sc=1): o.location=loc;o.rotation_euler=rot_;o.scale=(sc,)*3;return o
def chamomile(x,y,a,R=.0072,tilt=(0,0),z=TOP):
    e=bpy.data.objects.new('cham',None);bpy.context.scene.collection.objects.link(e);wm,t,p=mat('petal',Base_Color=(.80,.79,.72,1),Roughness=.55);p.inputs['Subsurface Weight'].default_value=.3;p.inputs['Subsurface Scale'].default_value=.001
    rng=np.random.default_rng(int(a*100)+3);n=15
    for i in range(n): o=leaf(R*(.62+rng.random()*.1),R*.27,wm,.35,fold=.1,seed=i);put(o,(0,0,.0004),(rng.normal(0,.1),rng.normal(.1,.1),2*np.pi*i/n+rng.normal(0,.05)));q=o.rotation_euler.z;o.location=(R*.30*np.cos(q),R*.30*np.sin(q),.0004);o.parent=e
    ym,t,p=mat('disc',Base_Color=(.62,.33,.015,1),Roughness=.7);bm=mesh_ico();V=[];F=[];k=0
    for i in range(170):
        r=np.sqrt(i/170);b=i*2.39996;V.append(bm[0]*R*.052+np.array([r*R*.36*np.cos(b),r*R*.36*np.sin(b),.0005+R*.24*(1-r*r)]));F.append(bm[1]+k);k+=len(bm[0])
    o=mesh('disc',np.concatenate(V),np.concatenate(F),ym);o.parent=e;e.location=(x,y,z);e.rotation_euler=(*tilt,a);return e
def lemon(x,y,a,R=.0215,tilt=(0,0),z=TOP):
    m,t,p=mat('lemon',Roughness=.22);p.inputs['Subsurface Weight'].default_value=.55;p.inputs['Subsurface Radius'].default_value=(1,.8,.3);p.inputs['Subsurface Scale'].default_value=.004
    n=360;c=bpy.data.images.new('lem',n,n,float_buffer=False);yy,xx=np.mgrid[0:n,0:n]/(n-1)*2-1;r=np.hypot(xx,yy);th=np.arctan2(yy,xx);rng=np.random.default_rng(2)
    seg_=9;f=(th/(2*np.pi)*seg_)%1;w=np.minimum(f,1-f)*2*np.pi/seg_*r;pulp=ss((w-.018)/.02)*ss((.845-r)/.02)*ss((r-.075)/.03)
    from scipy.ndimage import gaussian_filter as bl
    q=np.floor(th/(2*np.pi)*seg_*7);str_=np.sin(th*62+np.sin(r*9+np.floor(th/(2*np.pi)*seg_)*3)*1.5)*.5+.5;nz=bl(rng.normal(size=(n,n)),2.5);nz/=nz.std()
    P_=np.array([.90,.76,.22]);W=np.array([.95,.92,.74]);Y=np.array([.93,.72,.06]);col=W+(P_*(.86+.16*str_[...,None]+.05*nz[...,None])-W)*pulp[...,None];rind=ss((r-.93)/.03)[...,None];col=col*(1-rind)+Y*rind
    px=np.ones((n,n,4),np.float32);px[...,:3]=np.clip(col,0,1);c.pixels.foreach_set(px.ravel());c.pack()
    ob=node(t,'ShaderNodeTexCoord').outputs['Object'];mp=node(t,'ShaderNodeMapping',{0:ob});mp.inputs['Scale'].default_value=(.5/R,.5/R,1);mp.inputs['Location'].default_value=(.5,.5,0);im=node(t,'ShaderNodeTexImage',{'Vector':mp.outputs[0]});im.image=c;t.links.new(im.outputs[0],p.inputs['Base Color']);bw=node(t,'ShaderNodeRGBToBW',{0:im.outputs[0]});b=node(t,'ShaderNodeBump',{'Height':bw.outputs[0]},Strength=.4,Distance=.0008,invert=True);t.links.new(b.outputs[0],p.inputs['Normal'])
    h=.0016;o=lathe('lemon',[(.0001,-h),(R*.6,-h),(R*.97,-h),(R,-h*.6),(R,h*.6),(R*.97,h),(R*.6,h),(.0001,h)],m,120);put(o,(x,y,z),(*tilt,a));return o
def drink_glass(kind):
    e=bpy.data.objects.new('tea',None);bpy.context.scene.collection.objects.link(e);old=set(bpy.data.objects)
    out=[(0.0001,0),(.020,0),(.0255,.0008),(.0268,.004),(.0275,.012),(.0300,.045),(.0328,.080),(.0336,.0905),(.0334,.0921),(.0326,.0924)];inn=[(.0316,.0918),(.0310,.0900),(.0306,.080),(.0279,.045),(.0254,.014),(.0235,.0095),(.018,.0082),(.0001,.0080)]
    lathe('glass',out+inn,glass_mat(),120,1,(.006,.062))
    wall=lambda hi,k=1.: (lambda r,a,n: k*ss((r-hi-.10*n)/.10))
    if kind=='chai':
        body('l',milky((.36,.172,.068)));foam((.62,.40,.215),lambda r,a,n: max(ss((r-.80-.16*n)/.09),.9*ss((.30+.22*n-np.hypot(r*np.cos(a)+.28,r*np.sin(a)-.16))/.10)));bubbles(ring(.0021,.74,((-.0085,.005,.0032),(-.004,.009,.002),(.011,-.006,.0012))),5200,bubble_mat((.66,.44,.25)))
    if kind=='coffee':
        body('l',milky((.085,.035,.014),.3));foam((.45,.235,.100),lambda r,a,n: 1-.55*ss((.16*n+.52-abs(r-.42-.1*np.sin(a*2+n*2)))/.12-3.1)-.0,seed=5,thick=.0021);bubbles(lambda g:(lambda r,a:(r*np.cos(a),r*np.sin(a)))(ri(TOP)*np.sqrt(g.random()),g.random()*6.283) if g.random()<.35 else ring(.0016,1.)(g),2600,bubble_mat((.50,.28,.13)),(.00016,.0012),7,TOP+.0010)
    if kind=='milk':
        body('l',milky((.80,.77,.69),.6));foam((.86,.83,.75),lambda r,a,n: ss((r-.86-.12*n)/.07),seed=9);bubbles(ring(.0013,.9,((.007,.009,.0016),(-.012,-.004,.0011))),2600,bubble_mat((.86,.84,.78)),(.00016,.0010),11)
    if kind=='black': body('l',clear((.55,.14,.02),30.,(.30,.050,.008),.12),.0004);bubbles(ring(.0006,1.),90,bubble_mat((.55,.25,.08)),(.0002,.0008),3)
    if kind=='lemon':
        body('l',clear((.90,.50,.10),22.,(.80,.33,.040),.17),.0004);lemon(-.004,.003,.5,.0205,(.06,-.05),TOP+.0004);bubbles(ring(.0006,1.),60,bubble_mat((.8,.6,.3)),(.0002,.0008),3)
    if kind=='chamomile':
        body('l',clear((.93,.74,.25),16.,(.86,.60,.13),.18),.0004);chamomile(-.010,.006,.3,.0098,(.05,.08),TOP+.0003);chamomile(.0085,.013,1.7,.0086,(-.1,.04),TOP+.0003);chamomile(-.003,-.0155,2.9,.0082,(.08,-.06),TOP+.0003)
        g=leaf_mat((.045,.17,.030),(.16,.36,.10),9.)
        for (x,y,a,L,ti) in ((.004,-.002,.4,.021,-.10),(.004,-.002,2.2,.017,-.16),(.004,-.003,-1.2,.018,-.12),(.0045,-.002,3.6,.011,-.5),(.0045,-.002,5.2,.012,-.55)): put(leaf(L,L*.58,g,.5,.35,int(a*7),.35),(x,y,TOP+.0012+(abs(ti)>.4)*.002),(0,ti,a))
    if kind=='empty':
        m,t,p=mat('dreg',Base_Color=(.16,.075,.030,1),Roughness=.12);p.inputs['Alpha'].default_value=.6
        rng=np.random.default_rng(6);lathe('dreg',[(.0001,.0083),(.010,.0084),(.0175,.0086),(.0215,.0094)],m,96)
        fm=bubble_mat((.60,.42,.26));bm=mesh_ico();V=[];F=[];k=0 # dried foam on the wall and drops at the bottom
        for i in range(1500):
            a=rng.random()*6.283;z=TOP-abs(rng.normal(0,.0022)) if rng.random()<.72 else .012+rng.random()**2*.05
            if z<.07 and MN.noise(Vector((np.cos(a)*2.2,np.sin(a)*2.2,z*30)))<.12: continue
            b=rng.uniform(.0001,.00042);r=ri(z)-.0001;V.append(bm[0]*b+np.array([r*np.cos(a),r*np.sin(a),z]));F.append(bm[1]+k);k+=len(bm[0])
        mesh('froth',np.concatenate(V),np.concatenate(F),fm)
    for o in set(bpy.data.objects)-old:
        if o.parent is None: o.parent=e
    return e
