from drinks import *
def setup(name,rough=.5):
    m,t,p=mat(name,Roughness=rough);return m,t,p,node(t,'ShaderNodeTexCoord').outputs['Object']
def N(t,v,s,d=5.,r=.6,dis=0.,sc=None):
    if sc: mp=node(t,'ShaderNodeMapping',{0:v});mp.inputs['Scale'].default_value=sc;v=mp.outputs[0]
    return node(t,'ShaderNodeTexNoise',{'Vector':v},Scale=float(s),Detail=float(d),Roughness=float(r),Distortion=float(dis)).outputs[0]
def ramp(t,f,*st_):
    r=node(t,'ShaderNodeValToRGB',{0:f});e=r.color_ramp.elements
    while len(e)<len(st_): e.new(.5)
    for q,(pos,c) in zip(e,st_): q.position=pos;q.color=(*(c if hasattr(c,'__len__') else (c,)*3),1)
    return r.outputs[0]
def mx(t,f,a,b,mode='MIX'):
    q=node(t,'ShaderNodeMix',data_type='RGBA',blend_type=mode)
    for s,v in ((0,f),(6,a),(7,b)):
        if hasattr(v,'links') or hasattr(v,'is_output'): t.links.new(v,q.inputs[s])
        else: q.inputs[s].default_value=v if s==0 else (*v,1)
    return q.outputs[2]
def bump(t,p,*hs):
    n=None
    for h,s,d in hs: b=node(t,'ShaderNodeBump',{'Height':h,**({'Normal':n} if n else {})},Strength=float(s),Distance=float(d));n=b.outputs[0]
    t.links.new(n,p.inputs['Normal'])
def rough(t,p,f,a,b): r=node(t,'ShaderNodeMapRange',{0:f});r.inputs[3].default_value=a;r.inputs[4].default_value=b;t.links.new(r.outputs[0],p.inputs['Roughness'])
def boards(name,dark,mid,light,width=.17,gap=.0016,turn=False,ro=(.30,.58),shift=0.):
    """Planed boards; grain runs along them and every board differs a little."""
    def make():
        m,t,p,v=setup(name);mp0=node(t,'ShaderNodeMapping',{0:v});mp0.inputs['Rotation'].default_value[2]=math.pi/2 if turn else 0;mp0.inputs['Location'].default_value=(0,shift,0);v=mp0.outputs[0];s=node(t,'ShaderNodeSeparateXYZ',{0:v})
        d=node(t,'ShaderNodeMath',{0:s.outputs[1]},operation='DIVIDE');d.inputs[1].default_value=width;fl=node(t,'ShaderNodeMath',{0:d.outputs[0]},operation='FLOOR');wn=node(t,'ShaderNodeTexWhiteNoise',noise_dimensions='1D');t.links.new(fl.outputs[0],wn.inputs['W'])
        sc=node(t,'ShaderNodeVectorMath',{0:wn.outputs[1]},operation='SCALE');sc.inputs['Scale'].default_value=7.;ad=node(t,'ShaderNodeVectorMath',{0:v,1:sc.outputs[0]},operation='ADD');q=ad.outputs[0]
        a=N(t,q,1.7,6,.6,.8,(1.5,13,1));fib=N(t,q,2.2,9,.72,0,(5,170,1));mpw=node(t,'ShaderNodeMapping',{0:q});mpw.inputs['Scale'].default_value=(1.2,11,1);wv=node(t,'ShaderNodeTexWave',{'Vector':mpw.outputs[0]},Scale=.7,Distortion=9.,Detail=4.,bands_direction='Y').outputs[1]
        f1=node(t,'ShaderNodeMix',data_type='FLOAT');f1.inputs[0].default_value=.30;t.links.new(a,f1.inputs[2]);t.links.new(wv,f1.inputs[3]);f2=node(t,'ShaderNodeMix',data_type='FLOAT');f2.inputs[0].default_value=.5;t.links.new(f1.outputs[0],f2.inputs[2]);t.links.new(fib,f2.inputs[3])
        c=ramp(t,f2.outputs[0],(.27,dark),(.5,mid),(.73,light));hv=node(t,'ShaderNodeMapRange',{0:wn.outputs[0]});hv.inputs[3].default_value=.78;hv.inputs[4].default_value=1.18;c=mx(t,1.,c,ramp(t,hv.outputs[0],(0,0),(1,1)),'MULTIPLY')
        fr=node(t,'ShaderNodeMath',{0:s.outputs[1]},operation='PINGPONG');fr.inputs[1].default_value=width/2;g=node(t,'ShaderNodeMapRange',{0:fr.outputs[0]});g.inputs[2].default_value=gap;t.links.new(mx(t,g.outputs[0],(.006,.004,.003),c),p.inputs['Base Color']);rough(t,p,fib,*ro);bump(t,p,(fib,.22,.0012),(g.outputs[0],.8,.003));return m
    return make
def rock():
    m,t,p,v=setup('rock',.72);big=N(t,v,5,8,.62,.4);med=N(t,v,28,8,.66);fine=N(t,v,170,6,.7);cr=node(t,'ShaderNodeTexVoronoi',{'Vector':v},Scale=430.).outputs[1];g=node(t,'ShaderNodeRGBToBW',{0:cr}).outputs[0]
    c=ramp(t,g,(0,(.035,.034,.036)),(.16,(.12,.118,.115)),(.5,(.24,.232,.22)),(.86,(.40,.385,.36)),(1,(.58,.56,.52)));c=mx(t,.85,c,ramp(t,med,(.3,(.52,.50,.48)),(.72,(1.0,.98,.95))),'MULTIPLY');c=mx(t,.9,c,ramp(t,big,(.32,(.55,.49,.42)),(.62,(1,1,1))),'MULTIPLY')
    li=N(t,v,11,9,.72,.8);lm=ramp(t,li,(.60,0),(.66,1));lf=ramp(t,fine,(.42,0),(.55,1));k=mx(t,1.,lm,lf,'MULTIPLY');c=mx(t,k,c,(.30,.32,.20));t.links.new(c,p.inputs['Base Color'])
    ck=node(t,'ShaderNodeTexVoronoi',{'Vector':mx(t,.12,v,node(t,'ShaderNodeTexNoise',{'Vector':v},Scale=9.,Detail=6.).outputs[1])},Scale=2.3,feature='DISTANCE_TO_EDGE').outputs[0];cm=ramp(t,ck,(0,0),(.010,1))
    bump(t,p,(big,1.,.022),(med,.9,.006),(cm,.9,.004),(fine,.8,.0011));return m
def concrete():
    m,t,p,v=setup('concrete',.8);big=N(t,v,3.2,7,.6,.5);med=N(t,v,24,7,.62);fine=N(t,v,420,5,.75);tr=N(t,v,2.,6,.6,.4,(3,26,1))
    c=ramp(t,big,(.28,(.200,.196,.186)),(.52,(.275,.270,.258)),(.76,(.345,.338,.322)));c=mx(t,.7,c,ramp(t,med,(.3,(.78,.77,.75)),(.7,(1.08,1.08,1.07))),'MULTIPLY');c=mx(t,.5,c,ramp(t,fine,(.32,(.6,.6,.6)),(.62,(1.08,1.08,1.08))),'MULTIPLY')
    ho=node(t,'ShaderNodeTexVoronoi',{'Vector':v},Scale=95.);pm=ramp(t,ho.outputs[0],(.07,0),(.13,1));hs=ramp(t,node(t,'ShaderNodeRGBToBW',{0:ho.outputs[1]}).outputs[0],(.66,1),(.70,0));pit=mx(t,hs,pm,(1,1,1))
    ck=node(t,'ShaderNodeTexVoronoi',{'Vector':mx(t,.16,v,node(t,'ShaderNodeTexNoise',{'Vector':v},Scale=5.,Detail=5.,Roughness=.5).outputs[1])},Scale=1.05,feature='DISTANCE_TO_EDGE').outputs[0];cm=ramp(t,ck,(.0004,0),(.0022,1))
    c=mx(t,1.,c,mx(t,.75,(1,1,1),pit),'MULTIPLY');c=mx(t,1.,c,mx(t,.7,(1,1,1),cm),'MULTIPLY');t.links.new(c,p.inputs['Base Color']);bump(t,p,(tr,.35,.004),(med,.35,.003),(fine,.5,.0006),(pit,.9,.0018),(cm,.8,.002));return m
def bench():
    """Old tea shop bench: painted planks, worn down to grey wood where people sit."""
    m,t,p,v=setup('bench',.5);s=node(t,'ShaderNodeSeparateXYZ',{0:v});fib=N(t,v,2.2,9,.74,0,(5,150,1));gr=N(t,v,1.8,7,.62,.9,(1.6,14,1))
    wood=ramp(t,mx(t,.5,gr,fib),(.30,(.060,.042,.028)),(.5,(.165,.120,.082)),(.7,(.300,.232,.165)));sh=N(t,v,6,5);paint=ramp(t,sh,(.3,(.026,.105,.112)),(.7,(.058,.175,.172)));paint=mx(t,.5,paint,ramp(t,fib,(.3,(.62,.62,.62)),(.7,(1.08,1.08,1.08))),'MULTIPLY')
    pp=node(t,'ShaderNodeMath',{0:s.outputs[1]},operation='PINGPONG');pp.inputs[1].default_value=.0925;ed=node(t,'ShaderNodeMapRange',{0:pp.outputs[0]});ed.inputs[1].default_value=.002;ed.inputs[2].default_value=.022;ed.inputs[3].default_value=.24;ed.inputs[4].default_value=0
    wear=N(t,v,5.5,10,.74,.5,(1.,2.6,1));w=node(t,'ShaderNodeMath',{0:wear,1:ed.outputs[0]},operation='ADD');w2=node(t,'ShaderNodeMath',{0:w.outputs[0],1:node(t,'ShaderNodeMapRange',{0:fib}).outputs[0]},operation='ADD');w2.inputs[1].links[0].from_node.inputs[3].default_value=-.09;w2.inputs[1].links[0].from_node.inputs[4].default_value=.09
    k=ramp(t,w2.outputs[0],(.555,0),(.575,1));c=mx(t,k,paint,wood);dirt=N(t,v,14,8,.7);c=mx(t,.6,c,ramp(t,dirt,(.3,(.55,.5,.44)),(.62,(1,1,1))),'MULTIPLY');g=node(t,'ShaderNodeMapRange',{0:pp.outputs[0]});g.inputs[1].default_value=.0022;g.inputs[2].default_value=.0042
    t.links.new(mx(t,g.outputs[0],(.004,.003,.002),c),p.inputs['Base Color']);rough(t,p,k,.34,.74);inv=ramp(t,w2.outputs[0],(.555,1),(.580,0));bump(t,p,(fib,.35,.0014),(inv,.7,.0007),(g.outputs[0],1.,.006));return m
# ---------- things on the table
def spot(portrait): return (.050,.345) if portrait else (-.415,.232)
def steel_plate(x,y,R=.082):
    m,t,p,v=setup('steel',.2);p.inputs['Metallic'].default_value=1;p.inputs['Base Color'].default_value=(.62,.61,.59,1);n=N(t,v,60,4);rough(t,p,n,.16,.34)
    o=lathe('plate',[(.0001,.0016),(R*.72,.0016),(R*.80,.0030),(R*.90,.0125),(R*.93,.0140),(R,.0146),(R*1.012,.0138),(R*1.0,.0128),(R*.94,.0120),(R*.82,.0004),(.0001,.0002)],m,160);o.location=(x,y,0);return o
def banana_leaf(x,y,R,a=0.,z=.0030):
    m=leaf_mat((.055,.200,.028),(.13,.32,.07),34.,.34);o=leaf(R*2.2,R*1.55,m,.0,fold=.02,wavy=.035);c,s=np.cos(a),np.sin(a);put(o,(x-R*1.1*c,y-R*1.1*s,z),(0,0,a));return o
def crust(name,cols,scale=1.):
    m,t,p,v=setup(name,.45);a=N(t,v,60*scale,7,.66,.6);b=N(t,v,420*scale,5,.7);c=ramp(t,a,*cols);c=mx(t,.55,c,ramp(t,b,(.3,(.62,.55,.48)),(.65,(1.12,1.1,1.05))),'MULTIPLY');t.links.new(c,p.inputs['Base Color']);rough(t,p,a,.55,.26);p.inputs['Subsurface Weight'].default_value=.18;p.inputs['Subsurface Radius'].default_value=(1,.5,.2);p.inputs['Subsurface Scale'].default_value=.002;p.inputs['Coat Weight'].default_value=.25;p.inputs['Coat Roughness'].default_value=.2;bump(t,p,(a,.5,.0016),(b,.6,.0006));return m
def ball(nu=220,nv=110):
    u=np.linspace(0,2*np.pi,nu,endpoint=False);v=np.linspace(0,np.pi,nv);uu,vv=np.meshgrid(u,v);P=np.stack([np.sin(vv)*np.cos(uu),np.sin(vv)*np.sin(uu),np.cos(vv)],-1).reshape(-1,3);F=[(j*nu+i,(j+1)*nu+i,(j+1)*nu+(i+1)%nu,j*nu+(i+1)%nu) for j in range(nv-1) for i in range(nu)];return P,F
def fritter(seed,m,L=.112,W=.040,T_=.024):
    """Pazham pori: a thick slice of ripe banana in soft batter that puffed, folded and browned unevenly."""
    P,F=ball(280,140);s=seed*3.7;V=np.sign(P)*np.abs(P)**np.array([.66,.78,.86])*np.array([L/2,W/2,T_/2]);out=[];col=[]
    for q,n in zip(V,P):
        a=MN.fractal(Vector(q*38)+Vector((s,0,0)),1.,2.,3);c=MN.noise(Vector((q[0]*26+s,q[1]*75,q[2]*40)));fold=max(0,1-abs(c)/.11);blis=max(0,MN.noise(Vector(q*260)+Vector((0,s,0)))-.18);end=abs(q[0])/(L/2)
        w=1-.20*(q[0]/(L/2))*(1 if seed%2 else -1)+.05*np.sin(q[0]*90+s);b=.07*(q[0]/(L/2))**2*W*2.2;h=a*.0042-fold*.0016+blis*.0022;skirt=.0030*max(0,1-abs(q[2]+.004)/.0035)*max(0,.4+MN.noise(Vector((q[0]*70+s,q[1]*70,0))))
        o=q*np.array([1,w,1])+n*(h+skirt*np.array([1,1,0]));out.append((o[0],o[1]+b,o[2]));col.append(np.clip(.46+a*.62+.18*max(0,n[2])*(1-end)-.30*fold+blis*.5+.22*MN.noise(Vector(q*22)+Vector((9,s,0))),0,1))
    o=mesh('pori',out,F,m);l=o.data.attributes.new('g','FLOAT','POINT');l.data.foreach_set('value',np.array(col,np.float32));return o
def crumpled(x,y,z,w,h,a,seed,col=(.80,.79,.76)):
    """A sheet of thin white paper, creased, lying in the plate."""
    m,t,p=mat('tissue',Base_Color=(*col,1),Roughness=.75);p.inputs['Subsurface Weight'].default_value=.15;p.inputs['Subsurface Scale'].default_value=.001;V=[];n=90
    for i in range(n+1):
        for j in range(n+1):
            u,v=(i/n-.5)*w,(j/n-.5)*h;d,_=MN.voronoi(Vector((u*26+seed,v*26,seed)));r=np.hypot(u,v);V.append((u+.002*MN.noise(Vector((v*60,seed,0))),v+.002*MN.noise(Vector((u*60,seed,3))),z+.0045*min(.6,d[1]-d[0])+.0030*(1+MN.noise(Vector((u*22,v*22,seed))))+.012*ss((r-.050)/.045)))
    o=mesh('tissue',V,[(i*(n+1)+j,(i+1)*(n+1)+j,(i+1)*(n+1)+j+1,i*(n+1)+j+1) for i in range(n) for j in range(n)],m);put(o,(x,y,0),(0,0,a));return o
def pori(portrait):
    x,y=spot(portrait);steel_plate(x,y,.092);crumpled(x+.004,y-.002,.0026,.150,.122,.35,3);crumpled(x-.006,y+.003,.0040,.128,.112,-.42,8,(.86,.85,.82))
    m,t,p,v=setup('batter',.4);at=node(t,'ShaderNodeAttribute',attribute_name='g').outputs['Fac'];a=N(t,v,75,7,.68,.5);b=N(t,v,520,5,.7);d=N(t,v,210,4,.65)
    c=ramp(t,at,(.02,(.66,.50,.090)),(.34,(.70,.47,.085)),(.52,(.66,.31,.050)),(.70,(.42,.125,.020)),(.95,(.16,.038,.010)));c=mx(t,.55,c,ramp(t,a,(.34,(1.1,1.08,1.0)),(.66,(.72,.50,.36))),'MULTIPLY');c=mx(t,.8,c,ramp(t,d,(.68,(1,1,1)),(.78,(.45,.22,.13))),'MULTIPLY')
    t.links.new(c,p.inputs['Base Color']);p.inputs['Subsurface Weight'].default_value=.3;p.inputs['Subsurface Radius'].default_value=(1,.6,.2);p.inputs['Subsurface Scale'].default_value=.004;p.inputs['Coat Weight'].default_value=.45;p.inputs['Coat Roughness'].default_value=.14;rough(t,p,a,.42,.28);bump(t,p,(a,.35,.0012),(b,.55,.0005))
    for i,(dx,dy,z,rz,rx,ry) in enumerate(((-.004,-.037,.0185,.10,.05,0),(.004,.004,.0185,-.05,-.04,0),(-.003,.044,.0185,.06,.04,0),(.006,-.012,.0390,.62,.06,.04))): put(fritter(i+1,m),(x+dx,y+dy,z),(rx,ry,rz+.25))
def patty(seed,R=.0225,T_=.0165):
    """Parippuvada: coarsely ground lentils pressed into a round and fried to a gritty orange-brown crust. Returns places on top for whole lentils too."""
    P,F=ball(320,160);s=seed*5.1;V=np.sign(P)*np.abs(P)**np.array([.94,.94,.82])*np.array([R,R,T_/2]);out=[];col=[]
    for q,n in zip(V,P):
        a=MN.voronoi(Vector(q*620)+Vector((s,s,0)))[0][0];b=MN.voronoi(Vector(q*1100)+Vector((0,s,s)))[0][0];lump=MN.fractal(Vector(q*110)+Vector((s,0,0)),1.,2.,3);crack=MN.noise(Vector(q*230)+Vector((0,0,s)))
        h=.00085*(1-min(1,a/.55)**2)+.00040*(1-min(1,b/.55)**2)+lump*.0013-.0011*max(0,-crack-.25)
        rag=1+.05*MN.noise(Vector((n[0]*1.7+s,n[1]*1.7,0)))+.02*MN.noise(Vector((n[0]*6+s,n[1]*6,0)));out.append(q*np.array([rag,rag,1])+n*h);col.append(np.clip(.5+lump*.55+(.35-a)*.35-.5*max(0,-crack-.2)-.55*(1-abs(n[2]))**2.2,0,1))
    return out,F,col
def dark_plate(x,y,R=.092):
    m,t,p=mat('plate',Base_Color=(.012,.012,.014,1),Roughness=.34);p.inputs['Coat Weight'].default_value=.25;p.inputs['Coat Roughness'].default_value=.25
    o=lathe('plate',[(.0001,.0022),(R*.60,.0022),(R*.72,.0032),(R*.86,.0085),(R*.965,.0165),(R*.99,.0178),(R,.0172),(R*.985,.0155),(R*.88,.0070),(R*.74,.0008),(R*.58,.0002),(.0001,.0002)],m,160);put(o,(x,y,.0004));return o
def vada(portrait):
    x,y=spot(portrait);dark_plate(x,y)
    m,t,p,v=setup('vada',.55);at=node(t,'ShaderNodeAttribute',attribute_name='g').outputs['Fac'];a=N(t,v,70,5,.7);b=N(t,v,900,4,.75);d=N(t,v,330,3,.6)
    c=ramp(t,at,(.02,(.105,.022,.005)),(.36,(.40,.125,.018)),(.68,(.60,.255,.038)),(.98,(.74,.40,.075)));c=mx(t,.7,c,ramp(t,a,(.32,(.66,.50,.38)),(.62,(1.14,1.08,1.0))),'MULTIPLY');c=mx(t,1.,c,ramp(t,d,(.24,(.20,.09,.07)),(.34,(1,1,1))),'MULTIPLY')
    t.links.new(c,p.inputs['Base Color']);p.inputs['Subsurface Weight'].default_value=.12;p.inputs['Subsurface Scale'].default_value=.0015;rough(t,p,a,.62,.34);p.inputs['Coat Weight'].default_value=.18;bump(t,p,(b,.75,.0007))
    dm,_,dp=mat('dal',Base_Color=(.80,.43,.055,1),Roughness=.36);dp.inputs['Subsurface Weight'].default_value=.4;dp.inputs['Subsurface Scale'].default_value=.0015;dp.inputs['Coat Weight'].default_value=.3
    gm=leaf_mat((.030,.095,.012),(.085,.19,.035),8.,.32);km=leaf_mat((.018,.040,.010),(.03,.06,.015),6.,.4);rm,_,_=mat('chilli',Base_Color=(.20,.020,.018,1),Roughness=.35);rng=np.random.default_rng(8)
    from mathutils.bvhtree import BVHTree
    spots=[(-.040,-.030,.0108,.04,.03),(.008,-.047,.0108,-.03,.05),(.049,-.018,.0108,.05,-.03),(.042,.031,.0108,-.05,-.04),(-.004,.047,.0108,.03,.04),(-.046,.018,.0108,.02,-.05),(.001,.000,.0108,0,0),(-.021,-.010,.0235,.12,-.10),(.022,.014,.0240,-.10,.13),(-.012,.026,.0250,-.16,-.05)]
    for i,(dx,dy,z,rx,ry) in enumerate(spots):
        V,F,g=patty(i+1);sc=rng.uniform(.93,1.06);V=np.array(V)*sc;tree=BVHTree.FromPolygons([Vector(q) for q in V],[tuple(f) for f in F]);e=bpy.data.objects.new('vada',None);bpy.context.scene.collection.objects.link(e)
        o=mesh('vada',V,F,m);l=o.data.attributes.new('g','FLOAT','POINT');l.data.foreach_set('value',np.array(g,np.float32));o.parent=e
        for k in range(26):
            r=.0205*sc*np.sqrt(rng.random());q=rng.random()*6.283;hit=tree.ray_cast(Vector((r*np.cos(q),r*np.sin(q),.05)),Vector((0,0,-1)))
            if hit[0] is None: continue
            at_,nn=np.array(hit[0]),hit[1];spin=(rng.normal(0,.25),rng.normal(0,.25),rng.random()*6.28)
            if k<9: b=mesh_ico();w=rng.uniform(.0016,.0023);u=mesh('dal',b[0]*np.array([w,w*.9,w*.62])+0,b[1],dm,sub=1);put(u,at_-np.array(nn)*w*.12,spin)
            elif k<18: u=leaf(rng.uniform(.003,.006),rng.uniform(.0014,.0024),km,.5,seed=k);put(u,at_+np.array([0,0,.0001]),spin)
            else: u=leaf(rng.uniform(.003,.006),.0014,rm,.7,seed=k);put(u,at_+np.array([0,0,.0001]),spin)
            u.parent=e
        put(e,(x+dx*.98,y+dy*.98,z),(rx,ry,i*1.3))
    # a sprig of curry leaves across the front
    sx,sy,sa=x-.062,y-.052,.62;tw,_,_=mat('twig',Base_Color=(.13,.17,.04,1),Roughness=.5)
    for k in range(5):
        f=k/4;u,w=sx+.085*f*np.cos(sa),sy+.085*f*np.sin(sa);z=.026+.012*np.sin(f*2.2)
        for sd in ((-1,1) if k<4 else (0,)): L=.026*(1-.25*abs(f-.45));put(leaf(L,L*.44,gm,.35,.10,k,.25),(u,w,z),(sd*.18,-.10,sa+sd*.95+rng.normal(0,.1)))
    n=9;V=[];F=[]
    for i in range(n):
        f=i/(n-1)*1.06-.06;c_=np.array([sx+.085*f*np.cos(sa),sy+.085*f*np.sin(sa),.0255+.012*np.sin(max(0,f)*2.2)])
        for h in range(6): q=h/6*6.283;V.append(c_+.0008*(np.cos(q)*np.array([-np.sin(sa),np.cos(sa),0])+np.sin(q)*np.array([0,0,1])))
    for i in range(n-1):
        for h in range(6): F.append((i*6+h,i*6+(h+1)%6,(i+1)*6+(h+1)%6,(i+1)*6+h))
    mesh('twig',V,F,tw)
def marigold(R,m,seed):
    rng=np.random.default_rng(seed);V=[];F=[];k=0;n=150
    for i in range(n):
        q=(i+.5)/n;a=i*2.39996;el=np.pi/2-q**.62*2.0;L=R*(.32+.55*q**.5);w=R*(.20+.17*q);ca,sa=np.cos(a),np.sin(a);d=np.array([np.cos(el)*ca,np.cos(el)*sa,np.sin(el)]);la=np.array([-sa,ca,0]);up=np.cross(d,la);b0=np.array([0,0,-R*.12])+d*R*.18
        for u in np.linspace(0,1,6):
            for s in (-1,-.5,0,.5,1): V.append(b0+d*L*u*(1-.10*abs(s)*u)+la*s*w*(.35+.65*u**.8)+up*(-.16*R*u*u+.07*R*np.sin(s*5+i+u*2)*u+.05*R*s*s))
        for iu in range(5):
            for j in range(4): F.append((k+iu*5+j,k+iu*5+j+1,k+(iu+1)*5+j+1,k+(iu+1)*5+j))
        k+=30
    return mesh('mg',V,F,m,sub=1)
def vase(portrait):
    x,y=(.045,.330) if portrait else (-.398,.212);m,t,p,v=setup('ceramic',.16);n=N(t,v,20,5);c=ramp(t,n,(.3,(.030,.085,.150)),(.7,(.055,.140,.220)));sp=N(t,v,900,2);c=mx(t,ramp(t,sp,(.68,0),(.72,1)),c,(.5,.48,.42));t.links.new(c,p.inputs['Base Color']);p.inputs['Coat Weight'].default_value=.6
    o=lathe('vase',[(.0001,0),(.026,0),(.030,.003),(.040,.024),(.0435,.045),(.039,.068),(.028,.088),(.0235,.098),(.0265,.110),(.0255,.1115),(.0215,.099),(.026,.086),(.0001,.080)],m,140);o.location=(x,y,0)
    rng=np.random.default_rng(12);gm=leaf_mat((.030,.115,.020),(.09,.22,.055),8.,.45);sm_,_,_=mat('stem',Base_Color=(.05,.13,.03,1),Roughness=.6)
    def petal(a,b):
        m,t,p,v=setup('petals',.55);n=N(t,v,70,4);t.links.new(ramp(t,n,(.3,a),(.7,b)),p.inputs['Base Color']);p.inputs['Subsurface Weight'].default_value=.3;p.inputs['Subsurface Radius'].default_value=(1,.5,.1);p.inputs['Subsurface Scale'].default_value=.002;return m
    pm=[petal((.62,.15,.004),(.80,.29,.012)),petal((.74,.36,.010),(.86,.52,.035)),petal((.70,.66,.55),(.84,.81,.72))]
    top=np.array([x,y,.108])
    for i,(a,r,z,R,c) in enumerate(((.4,.046,.060,.027,0),(1.7,.050,.052,.025,1),(2.9,.044,.064,.026,0),(4.1,.052,.050,.024,2),(5.3,.048,.058,.026,1),(0,.004,.084,.027,0),(3.5,.070,.034,.019,2),(.95,.074,.030,.018,2))):
        d=np.array([r*np.cos(a),r*np.sin(a),z]);e=top+d;o=marigold(R,pm[c],i);put(o,e,(-.55*np.sin(a)*(r>.01)*-1*-1,.55*np.cos(a)*(r>.01),a))
        cu=bpy.data.curves.new('st','CURVE');cu.dimensions='3D';cu.bevel_depth=.0013;sp=cu.splines.new('BEZIER');sp.bezier_points.add(1);A_,B_=sp.bezier_points;A_.co=top-np.array([0,0,.02]);B_.co=e-np.array([0,0,R*.3]);A_.handle_left_type=A_.handle_right_type=B_.handle_left_type=B_.handle_right_type='AUTO';cu.materials.append(sm_);bpy.context.scene.collection.objects.link(bpy.data.objects.new('st',cu))
    for i in range(16): a=i*2.4+rng.normal(0,.2);r=.030+.028*rng.random();put(leaf(.052+.018*rng.random(),.021,gm,.8,.12,i),(x+r*.55*np.cos(a),y+r*.55*np.sin(a),.112+.022*rng.random()),(rng.normal(0,.3),-.25+rng.normal(0,.25),a))
none=lambda portrait:None
def small(make,k,at=None):
    def go(portrait):
        old=set(bpy.data.objects);make(portrait);new=[o for o in set(bpy.data.objects)-old if o.parent is None];x,y=at(portrait) if at else spot(portrait)
        e=bpy.data.objects.new('g',None);bpy.context.scene.collection.objects.link(e);e.scale=(k,k,k);e.location=(x*(1-k),y*(1-k),0)
        for o in new: o.parent=e
    return go
TABLES={'wood':(wood_mat,none),'rock':(rock,none),'bench':(bench,none),'concrete':(concrete,none),
 'vase':(boards('oak',(.205,.112,.050),(.330,.200,.098),(.440,.290,.158),.21,.0011,False,(.34,.6),.03),small(vase,.80,lambda p:(.045,.330) if p else (-.398,.212))),
 'pori':(boards('rosewood',(.018,.0075,.0045),(.050,.019,.010),(.105,.042,.020),.24,.0012,False,(.16,.40),.10),small(pori,.84)),
 'vada':(boards('teak',(.115,.070,.040),(.215,.142,.086),(.320,.225,.145),.125,.0020,True,(.40,.68),.02),small(vada,.84))}
