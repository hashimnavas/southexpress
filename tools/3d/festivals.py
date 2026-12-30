# The festival tables: Onam, Vishu, Eid, Christmas and New Year. Each one is an ordinary table for run.py and pack.py; static/festival.js says on which days it is shown.
from tables import *
def merge(parts):
    V=[];F=[];k=0
    for v,f in parts: V.append(v);F.append(np.asarray(f)+k);k+=len(v)
    return np.concatenate(V),np.concatenate(F)
def turn(rx,ry,rz):
    a,b,c=np.cos([rx,ry,rz]);x,y,z=np.sin([rx,ry,rz])
    return np.array([[b*c,x*y*c-a*z,a*y*c+x*z],[b*z,x*y*z+a*c,a*y*z-x*c],[-y,x*b,a*b]])
def petal_shape(L,W,cup=.25,n=5,m=2,blunt=.7):
    """A petal that starts at 0 and points along x."""
    V=[]
    for i in range(n+1):
        t=i/n;w=W/2*(np.sin(np.pi*(.06+.90*t**blunt)))**.6
        for j in range(-m,m+1): s=j/m;V.append((L*t,w*s,cup*L*(t*t*.6+.5*s*s*(w/(W/2)))))
    q=2*m+1;return np.array(V),np.array([(i*q+j,i*q+j+1,(i+1)*q+j+1,(i+1)*q+j) for i in range(n) for j in range(q-1)])
def flesh(name,a,b,scale=70.,ro=.5,sss=.3):
    m,t,p,v=setup(name,ro);n=N(t,v,scale,4);t.links.new(ramp(t,n,(.3,a),(.7,b)),p.inputs['Base Color']);p.inputs['Subsurface Weight'].default_value=sss;p.inputs['Subsurface Radius'].default_value=(1,.5,.15);p.inputs['Subsurface Scale'].default_value=.0015;return m
def metal(name,col,lo=.16,hi=.36,scale=60.):
    m,t,p,v=setup(name,.25);p.inputs['Metallic'].default_value=1;n=N(t,v,scale,6,.65);t.links.new(ramp(t,n,(.3,[c*.72 for c in col]),(.7,col)),p.inputs['Base Color']);rough(t,p,n,lo,hi);return m
def light(name,col,power):
    m,t,p=mat(name,Base_Color=(*col,1),Roughness=.6);p.inputs['Emission Color'].default_value=(*col,1);p.inputs['Emission Strength'].default_value=power;return m
def tube(pts,r,m,cyclic=False):
    cu=bpy.data.curves.new('tube','CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=4;sp=cu.splines.new('NURBS');sp.points.add(len(pts)-1)
    for p,q in zip(sp.points,pts): p.co=(*q,1)
    sp.use_endpoint_u=not cyclic;sp.use_cyclic_u=cyclic;sp.order_u=min(4,len(pts));cu.materials.append(m);o=bpy.data.objects.new('tube',cu);bpy.context.scene.collection.objects.link(o);return o
def oxide():
    """Red oxide floor of an old Kerala house, polished by many feet."""
    m,t,p,v=setup('oxide',.3);big=N(t,v,3.,7,.6,.6);med=N(t,v,26,7,.62);fine=N(t,v,380,4,.7);c=ramp(t,big,(.28,(.145,.022,.014)),(.52,(.205,.034,.020)),(.76,(.265,.052,.030)))
    c=mx(t,.55,c,ramp(t,med,(.3,(.70,.68,.66)),(.7,(1.1,1.1,1.1))),'MULTIPLY');t.links.new(c,p.inputs['Base Color']);rough(t,p,med,.20,.42);bump(t,p,(big,.2,.004),(fine,.25,.0003));return m
# Where things may stand: not where the opened page comes to lie (x -.34 to 0, y -.24 to .24) and not where the radio stands (computer x -.24 to -.01, y .06 to .27; phone x .14 to .35, y .27 to .44).
AWAY=(.55,.80);FLAT=[] # flowers so low that the page may come to lie on them
SLIDE=[] # (object, how far left it goes): big things make room while the turning page hides them
def press(sheet_,p):
    """The turned page presses the loose flowers under it flat; bigger things have moved aside by then."""
    for o,x,dx in SLIDE: o.location.x=x-dx*seg(p,*AWAY)
    for o,V in FLAT:
        W=V+np.array(o.location[:]);k=np.where((W[:,0]>-.343)&(W[:,0]<0)&(abs(W[:,1])<.241))[0]
        if not len(k): continue
        q=W[k];row=sheet_[np.clip(np.round((q[:,1]/H_+.5)*NT).astype(int),0,NT)];x0,x1,z0,z1=row[:,:-1,0],row[:,1:,0],row[:,:-1,2],row[:,1:,2];x=q[:,:1];hit=(x0-x)*(x1-x)<=0;u=np.clip((x-x0)/np.where(abs(x1-x0)<1e-9,1e-9,x1-x0),0,1);z=np.where(hit,z0+(z1-z0)*u,9.).min(1)
        N_=V.copy();N_[k,2]=np.minimum(q[:,2],np.maximum(z-.0007,.0001));setv(o,N_)
# ---------- Onam
def onam(portrait):
    x,y,R=(.008,.368,.116) if portrait else (-.378,.162,.128);rng=np.random.default_rng(3)
    C=dict(yellow=flesh('yellow',(.78,.42,.006),(.92,.60,.02)),orange=flesh('orange',(.74,.16,.004),(.88,.27,.01)),white=flesh('white',(.70,.68,.58),(.86,.85,.78)),red=flesh('red',(.42,.008,.010),(.62,.022,.018)),violet=flesh('violet',(.22,.020,.26),(.40,.05,.42)),green=flesh('green',(.030,.12,.012),(.085,.24,.030)))
    def colour(r,a):
        k=abs(np.cos(4*a));s=abs(np.cos(8*a))
        if r<.10: return 'red'
        if r<.20: return 'yellow'
        if r<.25+.20*k**1.5: return 'orange'
        if r<.50: return 'white'
        if r<.575: return 'violet'
        if r<.62+.13*s: return 'yellow'
        if r<.80: return 'red'
        if r<.90: return 'white' if int((a%(2*np.pi))/(2*np.pi)*32)%2 else 'orange'
        return 'green'
    bag={k:[] for k in C};n=9000 if not portrait else 5600;size=.0082 if not portrait else .0088
    shapes=[petal_shape(size*l,size*w,c) for l,w,c in ((1,.55,.25),(.85,.6,.45),(1.1,.45,.1))]
    for i in range(n):
        r=np.sqrt((i+.5)/n);a=i*2.39996323+rng.normal(0,.02);rr=r+rng.normal(0,.006);k=colour(max(0,rr),a);V,F=shapes[i%3];s=.75+.5*rng.random();
        if k=='green': V=V*np.array([.95,.45,1]);
        h=.0022+.0045*(1-r**3)*rng.random()+.0015;q=(V-[size*.5,0,0])*s@turn(rng.normal(0,.42),rng.normal(0,.34),rng.random()*6.283).T+np.array([rr*R*np.cos(a),rr*R*np.sin(a),h]);q[:,2]=np.maximum(q[:,2],.0004);bag[k].append((q,F))
    for i in range(46): # petals that fell beside it
        a=rng.random()*6.283;r=R*(1.03+abs(rng.normal(0,.13)));k=('yellow','orange','red','white')[i%4];V,F=shapes[i%3];q=(V-[size*.5,0,0])@turn(rng.normal(0,.2),rng.normal(0,.2),rng.random()*6.283).T+np.array([r*np.cos(a),r*np.sin(a),.0012]);q[:,2]=np.maximum(q[:,2],.0004)
        if portrait and y+q[:,1].min()<.246 or not portrait and x+q[:,0].max()>-.246: continue
        bag[k].append((q,F))
    for k,b in bag.items(): V,F=merge(b);o=mesh('petals',V,F,C[k]);o.location=(x,y,0);FLAT.append((o,V))
    put(marigold(R*.085,C['orange'],5),(x,y,.012))
    if not portrait: # flowers left over, in the other corner
        for i,(dx,dy,r,k) in enumerate(((.440,.245,.021,'orange'),(.482,.215,.019,'yellow'),(.455,.196,.016,'orange'),(.500,.262,.018,'yellow'))): put(marigold(r,C[k],i+9),(dx,dy,r*.55),(rng.normal(0,.3),rng.normal(0,.3),i))
        for i,(dx,dy,a) in enumerate(((.415,.222,2.6),(.468,.268,1.2),(.492,.188,-.5))): put(leaf(.052,.022,leaf_mat((.030,.115,.020),(.09,.22,.055),8.,.45),.3,.1,i),(dx,dy,.003),(0,-.05,a))
# ---------- Vishu
def konna(path,m,bud,stem,seed,n=34,R=.0105):
    """A hanging bunch of golden shower flowers, laid along a path."""
    rng=np.random.default_rng(seed);P=np.array(path,float);t=np.linspace(0,1,len(P));at=lambda u:np.array([np.interp(u,t,P[:,i]) for i in range(3)]);tube(P,.0010,stem);A=[];B=[];bm=mesh_ico()
    for i in range(n):
        u=(i+.5)/n;s=1-.45*u;c=at(u);a=i*2.4+rng.normal(0,.3);d=unit(np.array([np.cos(a),np.sin(a),.55+.5*rng.random()]));off=c+d*R*1.25*s;tube([c,(c+off)/2+[0,0,.001],off],.00035,stem)
        if u>.80: B.append((bm[0]*np.array([1,1,1.25])*.0030*(1.25-u*.6)+off+[0,0,.001],bm[1]));continue
        z=d;x_=unit(np.cross(z,[.3,.2,1]));M=np.stack([x_,np.cross(z,x_),z],1)
        for k in range(5): V,F=petal_shape(R*s*(.95+.15*rng.random()),R*s*.80,.32,blunt=.95);A.append((V@turn(rng.normal(0,.12),rng.normal(-.12,.14),k*1.2566+rng.normal(0,.08)).T@M.T+off,F))
        for k in range(6): e=turn(0,-1.0+rng.normal(0,.2),k*1.05)@np.array([R*s*.42,0,0]);B.append((bm[0]*.0006+(M@e)+off,bm[1]))
    for q in (A,B):
        V,F=merge(q);V[:,2]=np.maximum(V[:,2],.0006);mesh('konna',V,F,m if q is A else bud)
def blob(name,L,W,m,pinch=0.,lump=0.,seed=0,bend=0.):
    P,F=ball(120,60);u=P[:,0];w=1-pinch*u;V=np.stack([u*L/2,P[:,1]*W/2*w,P[:,2]*W/2*w],-1);V[:,1]+=bend*L*u*u
    if lump: V=V*(1+lump*np.array([MN.fractal(Vector(q*2.2)+Vector((seed*3.,0,0)),1.,2.,3) for q in P]))[:,None]
    return mesh(name,V,F,m)
def flame(x,y,z,h=.017):
    o=lathe('flame',[(.0001,0),(.0020,.0016),(.0030,.0045),(.0026,.0085),(.0013,.0130),(.0001,.017)],light('flame',(1.,.50,.10),9.),32);put(o,(x,y,z),sc=h/.017);l=bpy.data.lights.new('fl','POINT');l.energy=.035;l.color=(1,.55,.2);l.shadow_soft_size=.004;q=bpy.data.objects.new('fl',l);bpy.context.scene.collection.objects.link(q);q.location=(x,y,z+h*1.6)
def diya(x,y,m,k=1.,a=0.):
    """A low brass oil lamp with one wick."""
    old=set(bpy.data.objects);V=[];F=[];n=72;prof=[(.0001,.001),(.55,.001),(.62,.004),(.80,.010),(1.,.0165),(1.04,.0175),(.99,.0178),(.78,.0120),(.5,.0070),(.0001,.0062)];R=.027
    for r,z in prof:
        for i in range(n): b=2*np.pi*i/n;s=1+.52*max(0,np.cos(b))**9*r;V.append((r*R*s*np.cos(b),r*R*s*np.sin(b),z))
    for j in range(len(prof)-1):
        for i in range(n): F.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    mesh('diya',V,F,m);om,_,_=mat('oil',Base_Color=(.42,.25,.03,1),Roughness=.05);lathe('oil',[(.0205,.0118),(.0001,.0118)],om,60);wm,_,_=mat('wick',Base_Color=(.55,.5,.4,1),Roughness=.9);tube([(.004,.002,.0125),(.018,0,.0128),(.034,0,.0165),(.040,0,.0190)],.0013,wm);flame(.0405,0,.0188)
    e=bpy.data.objects.new('g',None);bpy.context.scene.collection.objects.link(e)
    for o in set(bpy.data.objects)-old:
        if o is not e: o.parent=e
    return put(e,(x,y,0),(0,0,a),k)
def coin(m,seed,R=.0085):
    return lathe('coin',[(.0001,.0010),(R*.52,.0010),(R*.56,.0014),(R*.62,.0010),(R*.86,.0010),(R*.90,.0016),(R*.98,.0016),(R,.0012),(R,.0002),(.0001,.0001)],m,64)
def vishu(portrait):
    x,y,k=(.004,.374,1.04) if portrait else (-.385,.205,.90);old=set(bpy.data.objects);rng=np.random.default_rng(5)
    bell=metal('bell metal',(.62,.36,.12),.18,.40);gold=metal('gold',(.92,.58,.14),.12,.26,200.);R=.090
    lathe('uruli',[(.0001,.0004),(R*.55,.0006),(R*.80,.006),(R*.93,.018),(R*.97,.029),(R*1.10,.0315),(R*1.115,.0335),(R*1.10,.0350),(R*.955,.0335),(R*.90,.019),(R*.76,.0085),(R*.5,.0042),(.0001,.0040)],bell,160)
    rice,t,p=mat('rice',Base_Color=(.80,.74,.60,1),Roughness=.6);p.inputs['Subsurface Weight'].default_value=.3;p.inputs['Subsurface Scale'].default_value=.001;bm=mesh_ico();G=[]
    for i in range(5200):
        r=R*.90*np.sqrt(rng.random());a=rng.random()*6.283;G.append((bm[0]*np.array([.0032,.0011,.0010])@turn(rng.normal(0,.5),rng.normal(0,.35),rng.random()*6.283).T+[r*np.cos(a),r*np.sin(a),.0175+.0035*(1-(r/R)**2)+rng.normal(0,.0008)],bm[1]))
    V,F=merge(G);mesh('rice',V,F,rice);lathe('bed',[(R*.89,.0165),(.0001,.0200)],rice,64)
    # golden cucumber, mangoes, half a coconut, betel leaves, coins
    m,t,p,v=setup('vellari',.32);s=node(t,'ShaderNodeSeparateXYZ',{0:v});an=node(t,'ShaderNodeMath',{0:s.outputs[1],1:s.outputs[2]},operation='ARCTAN2');mu=node(t,'ShaderNodeMath',{0:an.outputs[0]},operation='MULTIPLY');mu.inputs[1].default_value=5.;si=node(t,'ShaderNodeMath',{0:mu.outputs[0]},operation='SINE');n=N(t,v,60,5);c=mx(t,.75,ramp(t,n,(.3,(.78,.30,.006)),(.7,(.90,.47,.012))),ramp(t,node(t,'ShaderNodeMapRange',{0:si.outputs[0]},**{}).outputs[0],(.80,(1,1,1)),(.97,(1.05,1.35,2.6))),'MULTIPLY');t.links.new(c,p.inputs['Base Color']);p.inputs['Subsurface Weight'].default_value=.15;p.inputs['Subsurface Scale'].default_value=.003;p.inputs['Coat Weight'].default_value=.4
    put(blob('vellari',.098,.043,m,.06,.02,1,.04),(.004,-.010,.037),(0,0,.42))
    mg=flesh('mango',(.62,.20,.012),(.80,.46,.03),24.,.34,.2);put(blob('mango',.043,.031,mg,.16,.03,2,.10),(-.046,.030,.031),(.1,-.1,1.0));put(blob('mango',.040,.029,mg,.16,.03,3,.10),(-.054,-.010,.029),(0,.1,2.0))
    sh,t,p,v=setup('shell',.85);t.links.new(ramp(t,N(t,v,120,7,.7,0,(1,1,.15)),(.3,(.075,.036,.016)),(.7,(.20,.105,.050))),p.inputs['Base Color']);fl_,t,p=mat('kernel',Base_Color=(.84,.83,.78,1),Roughness=.35);p.inputs['Subsurface Weight'].default_value=.3;p.inputs['Subsurface Scale'].default_value=.002
    c=(.034,.043,.020);put(lathe('shell',[(.0001,-.002),(.014,.001),(.0235,.012),(.0255,.0215),(.0235,.0220)],sh,90),c,(.28,-.10,0));put(lathe('kernel',[(.0237,.0218),(.0185,.0216),(.0165,.013),(.010,.006),(.0001,.004)],fl_,90),c,(.28,-.10,0))
    bl=leaf_mat((.035,.15,.022),(.12,.30,.07),7.,.32)
    for i,(a,r) in enumerate(((-.55,.040),(-1.05,.045),(-1.55,.047),(-.1,.044))): put(leaf(.060,.044,bl,.25,0,i,.12),(r*np.cos(a),r*np.sin(a),.0265+i*.0012),(0,-.16,a))
    for i in range(11): a=-.15+rng.normal(0,.35);r=.056+rng.normal(0,.010);put(coin(gold,i),(r*np.cos(a),r*np.sin(a),.0325+.0010*(i%4)),(rng.normal(0,.12),rng.normal(0,.12),i))
    ko=flesh('konna',(.86,.50,.004),(.95,.68,.02),90.,.5,.35);bud=flesh('bud',(.62,.44,.02),(.80,.60,.05),90.);st,_,_=mat('stem',Base_Color=(.22,.26,.05,1),Roughness=.6)
    konna([(-.030,.062,.036),(-.066,.052,.042),(-.096,.026,.036),(-.112,-.012,.012),(-.110,-.056,.005)],ko,bud,st,2,46);konna([(-.020,-.052,.034),(.014,-.080,.040),(.052,-.098,.022),(.094,-.098,.006)],ko,bud,st,3,40)
    e=bpy.data.objects.new('g',None);bpy.context.scene.collection.objects.link(e)
    for o in set(bpy.data.objects)-old:
        if o.parent is None and o is not e: o.parent=e
    put(e,(x,y,0),(0,0,0),k)
    if not portrait:
        SLIDE.append((e,x,.060))
        diya(.462,.245,bell,1.15,-2.2);konna([(.560,.120,.004),(.515,.128,.007),(.470,.150,.007),(.435,.182,.005)],ko,bud,st,7,40,.0112)
        for i,(a,b) in enumerate(((.408,.262),(.402,.236),(.420,.244))): put(coin(gold,i,.0095),(a,b,.0002+.0014*(i==2)),(.05*(i==2),0,i))
# ---------- Eid
def dates(x,y,k):
    old=set(bpy.data.objects);br=metal('bowl',(.80,.50,.18),.14,.30);lathe('bowl',[(.0001,.002),(.020,.002),(.022,.0045),(.036,.014),(.0445,.0265),(.0458,.0270),(.0450,.0280),(.0425,.0262),(.033,.0145),(.0001,.0075)],br,140)
    m,t,p,v=setup('date',.30);n=N(t,v,130,6,.65,.4,(.25,1,1));t.links.new(ramp(t,n,(.3,(.040,.011,.005)),(.7,(.155,.050,.018))),p.inputs['Base Color']);bump(t,p,(n,.8,.0012));p.inputs['Coat Weight'].default_value=.45;p.inputs['Coat Roughness'].default_value=.15
    rng=np.random.default_rng(4);k0=0
    for z,num,r in ((.0175,8,.024),(.0265,7,.022),(.0350,4,.012)):
        for i in range(num): a=6.283*i/num+z*90;put(blob('date',.029,.0145,m,.05,.05,k0),(r*np.cos(a),r*np.sin(a),z+rng.normal(0,.001)),(rng.normal(0,.3),rng.normal(0,.22),a+1.57+rng.normal(0,.5)));k0+=1
    e=bpy.data.objects.new('g',None);bpy.context.scene.collection.objects.link(e)
    for o in set(bpy.data.objects)-old:
        if o is not e and o.parent is None: o.parent=e
    put(e,(x,y,0),(0,0,0),k)
def flat(name,pts,h,m,bevel=.0006):
    n=len(pts);V=[(*p,0) for p in pts]+[(*p,h) for p in pts];F=[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)];o=mesh(name,V,F,m,smooth=False);b=o.modifiers.new('b','BEVEL');b.width=bevel;b.segments=3;return o
def crescent(R,q=.80,off=.36,n=60):
    # two circles; the inner one is moved to the right
    r=R*q;d=R*off;x=(d*d+R*R-r*r)/(2*d);a=math.acos(x/R);b=math.atan2(math.sqrt(R*R-x*x),x-d)
    return [(R*np.cos(t),R*np.sin(t)) for t in np.linspace(a,2*np.pi-a,n)]+[(d+r*np.cos(t),r*np.sin(t)) for t in np.linspace(2*np.pi-b,b,n)[1:-1]]
star_pts=lambda R,q=.40,n=5,a0=np.pi/2:[((R if i%2==0 else R*q)*np.cos(a0+np.pi*i/n),(R if i%2==0 else R*q)*np.sin(a0+np.pi*i/n)) for i in range(2*n)]
def eid(portrait):
    x,y,k,a=(.062,.322,1.02,.25) if portrait else (-.350,.105,1.08,.32);old=set(bpy.data.objects);br=metal('brass',(.86,.55,.19),.16,.34);S=6;ang=lambda i:np.pi/S+2*np.pi*i/S
    def ring(r0,z0,r1,z1): # one six-sided storey
        V=[(r*np.cos(ang(i)),r*np.sin(ang(i)),z) for r,z in ((r0,z0),(r1,z1)) for i in range(S)];return V,[(i,(i+1)%S,S+(i+1)%S,S+i) for i in range(S)]
    def hexa(prof,m):
        V=[(max(r,1e-4)*np.cos(ang(i)),max(r,1e-4)*np.sin(ang(i)),z) for r,z in prof for i in range(S)];F=[(j*S+i,j*S+(i+1)%S,(j+1)*S+(i+1)%S,(j+1)*S+i) for j in range(len(prof)-1) for i in range(S)];o=mesh('hexa',V,F,m,smooth=False);b=o.modifiers.new('b','BEVEL');b.width=.0009;b.segments=3;return o
    hexa([(0,0),(.041,0),(.041,.005),(.036,.009),(.036,.013),(0,.013)],br);hexa([(0,.076),(.037,.076),(.043,.079),(.043,.083),(.037,.086),(0,.086)],br)
    lathe('dome',[(.036,.085),(.0365,.090),(.034,.098),(.027,.108),(.016,.116),(.008,.121),(.0045,.126),(.0055,.129),(.0045,.132),(.0015,.134),(.0001,.134)],br,120,0)
    r=.0345
    for i in range(S):
        c=np.array([r*np.cos(ang(i)),r*np.sin(ang(i))]);tube([(*c,.012),(*c,.045),(*c,.078)],.0021,br)
        d=np.array([r*np.cos(ang(i+1)),r*np.sin(ang(i+1))]);col=((.80,.20,.008),(.004,.22,.15),(.50,.006,.012))[i%3];g,t,p=mat('pane',Base_Color=(*col,1),Roughness=.12);p.inputs['Emission Color'].default_value=(*col,1);p.inputs['Emission Strength'].default_value=.55;p.inputs['Coat Weight'].default_value=.6
        q=lambda u,z:(*(c*(1-u)+d*u),z);mesh('pane',[q(.03,.013),q(.97,.013),q(.97,.076),q(.03,.076)],[(0,1,2,3)],g,smooth=False)
        nrm=unit(np.array([*(c+d),0]));P=lambda u,z:np.array(q(u,z))+nrm*.0009;arch=[P(.5-.36*np.cos(b)*(1),.050+.020*np.sin(b)**.8) for b in np.linspace(0,np.pi,15)];tube([P(.14,.016),P(.14,.034),*arch,P(.86,.034),P(.86,.016)],.0010,br)
        for w in range(4): b=w*np.pi/4;tube([P(.5-.24*np.cos(b),.043-.0125*np.sin(b)),P(.5,.043),P(.5+.24*np.cos(b),.043+.0125*np.sin(b))],.00075,br)
        lit=light('lit',(1.,.75,.35),5.);o=flat('st',star_pts(.0050,.5,8),.0006,lit,.0001);M=np.eye(4);M[:3,0]=unit(np.array([*(d-c),0]));M[:3,1]=(0,0,1);M[:3,2]=nrm;M[:3,3]=P(.5,.043)+nrm*.0007;o.matrix_world=Matrix(M.tolist())
    tube([(.0085*np.cos(b),0,.1395+.0085*np.sin(b)) for b in np.linspace(0,2*np.pi,17)[:-1]],.0011,br,True)
    l=bpy.data.lights.new('in','POINT');l.energy=.16;l.color=(1,.60,.25);l.shadow_soft_size=.02;q=bpy.data.objects.new('in',l);bpy.context.scene.collection.objects.link(q);q.location=(.055,-.045,.03)
    e=bpy.data.objects.new('g',None);bpy.context.scene.collection.objects.link(e)
    for o in set(bpy.data.objects)-old:
        if o is not e and o.parent is None: o.parent=e
    put(e,(x,y,0),(0,0,a),k);gold=metal('gilt',(.92,.62,.20),.14,.28,140.)
    if portrait: dates(-.055,.350,1.0);return
    SLIDE.append((e,x,.066));dates(.450,.232,1.10);cord,_,_=mat('cord',Base_Color=(.62,.50,.28,1),Roughness=.8)
    P=np.array([(.360,.110),(.405,.140),(.450,.120),(.485,.075),(.535,.060),(.580,.090)]);tube([(*p,.0012) for p in P],.0008,cord)
    for i,(p,b) in enumerate(zip([(.386,.112),(.434,.108),(.474,.068),(.514,.046)],(.3,-.4,.7,.2))): put(flat('hang',crescent(.021) if i%2==0 else star_pts(.018,.42),.0026,gold),(*p,.0004),(0,0,b))
# ---------- Christmas
def pine(path,seed,L=.021,n=420):
    rng=np.random.default_rng(seed);P=np.array(path,float);t=np.linspace(0,1,len(P));at=lambda u:np.array([np.interp(u,t,P[:,i]) for i in range(3)]);wood,_,_=mat('twig',Base_Color=(.10,.055,.028,1),Roughness=.85);g=flesh('needle',(.012,.060,.018),(.035,.135,.035),40.,.42,.05);tube(P,.0017,wood);A=[]
    for i in range(n):
        u=i/n;c=at(u);d=unit(at(min(1,u+.03))-at(max(0,u-.03)));a=rng.random()*6.283;s=unit(np.cross(d,[0,0,1]));w=np.cross(s,d);v=unit(d*.85+(s*np.cos(a)+w*np.sin(a))*(.75+.3*rng.random()));l=L*(.8+.4*rng.random())*(1-.45*max(0,u-.75)/.25);b=unit(np.cross(v,[.1,.2,1]))*.00062;h=np.cross(v,b)
        e=c+v*l;m_=c+v*l*.55+np.array([0,0,.0004]);V=np.array([c+b,c+h,c-b,m_+b,m_+h,m_-b,e]);V[:,2]=np.maximum(V[:,2],.0005);A.append((V,[(0,1,4,3),(1,2,5,4),(2,0,3,5),(3,4,6,6),(4,5,6,6),(5,3,6,6)]))
    V,F=merge(A);mesh('pine',V,[tuple(dict.fromkeys(f)) for f in F.tolist()],g)
def bauble(x,y,R,col,seed):
    m,t,p,v=setup('bauble',.12);p.inputs['Metallic'].default_value=.85;p.inputs['Base Color'].default_value=(*col,1);p.inputs['Coat Weight'].default_value=1;cap=metal('cap',(.85,.62,.25));o=lathe('b',[(max(1e-4,R*np.sin(b)),R-R*np.cos(b)) for b in np.linspace(0,np.pi,48)],m,96);c=lathe('c',[(R*.24,2*R*.965),(R*.24,2*R*1.09),(.0001,2*R*1.10)],cap,40);l=tube([(R*.13*np.cos(b),0,2*R*1.13+R*.13*np.sin(b)) for b in np.linspace(0,6.283,13)[:-1]],R*.03,cap,True);e=bpy.data.objects.new('g',None);bpy.context.scene.collection.objects.link(e)
    for q in (o,c,l): q.parent=e;q.location=(0,0,-R)
    put(e,(x,y,R),(1.15,.2,seed*1.9))
def christmas(portrait):
    x,y,R,a0=(.002,.372,.120,.14) if portrait else (-.378,.205,.122,.60);H=.26*R;old=set(bpy.data.objects)
    m,t,p,v=setup('star paper',.55);n=N(t,v,240,5);t.links.new(ramp(t,n,(.3,(.40,.004,.004)),(.7,(.54,.008,.007))),p.inputs['Base Color']);p.inputs['Emission Color'].default_value=(.9,.03,.012,1);p.inputs['Emission Strength'].default_value=.10
    lit=light('cut',(1.,.66,.24),2.6);gilt=metal('gilt',(.92,.64,.22),.2,.4,120.);top=np.array([0,0,H+.010]);C=[np.array([(R if i%2==0 else R*.42)*np.cos(a0+np.pi/2+np.pi*i/5),(R if i%2==0 else R*.42)*np.sin(a0+np.pi/2+np.pi*i/5),.010]) for i in range(10)]
    low=[c*np.array([1,1,0])+[0,0,.0015] for c in C];V=[top,*C,*low];F=[(0,i+1,(i+1)%10+1) for i in range(10)]+[(i+1,i+11,(i+1)%10+11,(i+1)%10+1) for i in range(10)];o=mesh('star',V,F,m,smooth=False);o.location=(x,y,0);A=[];G=[]
    for i in range(10): # each side of an arm: a fine row of windows cut in the paper
        b,c=(C[i],C[(i+1)%10]) if i%2==0 else (C[(i+1)%10],C[i]);n_=unit(np.cross(b-top,c-top));n_=n_*np.sign(n_[2]);ax=unit(b-top);sd=np.cross(n_,ax);sd=sd*np.sign(sd@(c-top))
        def at(u,w): return top+(b-top)*u*(1-w)+(c-top)*u*w if False else top+(b-top)*u+((c-top)-(b-top)*.42)*w
        def shape(cen,L,W,k=22): q=[cen+n_*.0006+ax*L*np.cos(z)+sd*W*np.sin(z) for z in np.linspace(0,6.283,k,endpoint=False)];return np.array(q),[tuple(range(k))]
        for u,w,L,W in ((.24,.26,.034,.030),(.40,.24,.046,.034),(.56,.20,.050,.028),(.70,.145,.044,.021),(.82,.09,.034,.013),(.40,.60,.026,.026),(.26,.62,.020,.020),(.52,.47,.018,.018)):
            q=shape(at(u,w),L*R,W*R);A.append(q);G.append(shape(at(u,w)-n_*.0003,L*R+.0010*R/.15,W*R+.0010*R/.15))
    for q,mm in ((A,lit),(G,gilt)): V=np.concatenate([v for v,_ in q]);F=[tuple(int(z)+22*i for z in f[0]) for i,(_,f) in enumerate(q)];o=mesh('cut',V,F,mm,smooth=False);o.location=(x,y,0)
    T=[np.array([x,y,0])];up=np.array([0,0,.0004])
    for i in range(10): tube([T[0]+top+up,T[0]+C[i]+up],.0009*R/.15,gilt);tube([T[0]+C[i]+up,T[0]+C[(i+1)%10]+up],.0011*R/.15,gilt)
    l=bpy.data.lights.new('in','POINT');l.energy=.05;l.color=(1,.35,.12);l.shadow_soft_size=.05;q=bpy.data.objects.new('in',l);bpy.context.scene.collection.objects.link(q);q.location=(x,y,H+.05)
    if portrait: return
    e=bpy.data.objects.new('g',None);bpy.context.scene.collection.objects.link(e)
    for o in set(bpy.data.objects)-old:
        if o is not e and o.parent is None: o.parent=e
    SLIDE.append((e,0.,.088));pine([(.590,.300,.008),(.530,.270,.012),(.475,.235,.013),(.425,.190,.007)],2,.025,620);pine([(.530,.270,.012),(.500,.215,.012),(.490,.160,.007)],3,.023,430);pine([(.500,.255,.012),(.450,.265,.012),(.400,.272,.007)],4,.022,400)
    bauble(.440,.212,.0215,(.62,.012,.014),1);bauble(.487,.190,.0170,(.78,.47,.10),2);bauble(.415,.247,.0150,(.80,.80,.78),3)
# ---------- New Year
def confetti(spots,seed,bad):
    rng=np.random.default_rng(seed);cols=[metal('foil gold',(.95,.66,.20),.12,.3),metal('foil silver',(.80,.80,.82),.12,.3),flesh('paper red',(.55,.01,.02),(.70,.02,.03)),flesh('paper teal',(.01,.30,.32),(.02,.42,.42)),flesh('paper white',(.75,.74,.70),(.85,.84,.80))];bag=[[] for _ in cols]
    for cx,cy,sx,sy,n in spots:
        for i in range(n):
            px,py=cx+rng.normal(0,sx),cy+rng.normal(0,sy)
            if bad(px,py): continue
            k=int(rng.choice(5,p=[.42,.16,.16,.14,.12]));a,b=(.0032,.0032) if rng.random()<.5 else (.0052,.0018);g=np.linspace(-1,1,4);V=np.array([(a*u,b*v,.0016*u*u*rng.random()) for u in g for v in (-1,1)])@turn(rng.normal(0,.28),rng.normal(0,.28),rng.random()*6.283).T+[px,py,.0012];V[:,2]=np.maximum(V[:,2],.0004);bag[k].append((V,[(2*j,2*j+1,2*j+3,2*j+2) for j in range(3)]))
    for m,b in zip(cols,bag):
        if b: V,F=merge(b);FLAT.append((mesh('confetti',V,F,m),V))
def streamer(x,y,a,L,m,R=.010,turns=4.5,w=.0055):
    n=160;V=[];d=np.array([np.cos(a),np.sin(a)]);q=np.array([-d[1],d[0]])
    for i in range(n+1):
        t=i/n;b=t*turns*6.283;r=R*(1-.35*t);c=np.array([x,y])+d*L*t+q*.012*np.sin(t*5)
        for s in (-1,1): V.append((*(c+d*(s*w/2+r*.25*np.sin(b))+q*r*np.cos(b)*.9),max(.0006,r+r*np.sin(b)+.0006)))
    mesh('streamer',V,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n)],m)
def letters(txt,x,y,size,m,h=.0030):
    """Thick gold letters that lie on the table; low enough for the page to cover them."""
    cu=bpy.data.curves.new('txt','FONT');cu.font=bpy.data.fonts.load(os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../static/fonts/anek-latin.woff2')));cu.body=txt;cu.size=size;cu.align_x='CENTER';cu.align_y='CENTER';cu.offset=size*.012;cu.extrude=h;cu.bevel_depth=size*.012;cu.bevel_resolution=3;cu.resolution_u=10;cu.space_character=1.06
    o=bpy.data.objects.new('txt',cu);bpy.context.scene.collection.objects.link(o);bpy.context.view_layer.update();me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(o);q=bpy.data.objects.new('txt',me);bpy.context.scene.collection.objects.link(q);me.materials.clear();me.materials.append(m)
    V=np.array([v.co[:] for v in me.vertices]);V[:,2]-=V[:,2].min()-.0003;setv(q,V);q.location=(x,y,0);FLAT.append((q,V));print('LETTERS',txt,np.ptp(V,0));return q
def sparkler(x,y,a,L=.17):
    """A burning sparkler."""
    d=np.array([np.cos(a),np.sin(a),0]);w=metal('wire',(.45,.43,.40));tube([(x,y,.0015),*[tuple(np.array([x,y,.0015])+d*L*k+[0,0,.004*k]) for k in (.3,.6,1)]],.0007,w);g,t,p=mat('powder',Base_Color=(.12,.12,.13,1),Roughness=.95);tube([tuple(np.array([x,y,.0030])+d*L*k+[0,0,.004*k]) for k in (.42,.7,.97)],.0017,g)
    e=np.array([x,y,.0085])+d*L;rng=np.random.default_rng(3);hot=light('hot',(1.,.80,.42),16.);tip=light('tip',(1.,.62,.22),9.);bm=mesh_ico();mesh('core',bm[0]*.0030+e,bm[1],hot)
    for i in range(80):
        v=unit(rng.normal(0,1,3)*[1,1,.55]+[0,0,.25]);l=.010+.030*rng.random()**1.4;b=e+v*l;b[2]=max(b[2],.0012);tube([tuple(e+v*l*.12),tuple(e+v*l*.6+[0,0,.001]),tuple(b)],.00022,hot if i%2 else tip)
        if i%3==0:
            for k in range(5): z=b+unit(rng.normal(0,1,3))*.0055;z[2]=max(z[2],.0008);tube([tuple(b),tuple(z)],.00016,tip)
    l=bpy.data.lights.new('sp','POINT');l.energy=.22;l.color=(1,.66,.30);l.shadow_soft_size=.006;q=bpy.data.objects.new('sp',l);bpy.context.scene.collection.objects.link(q);q.location=e+[0,0,.022]
def newyear(year,portrait):
    gold=metal('letter gold',(1.,.64,.15),.22,.40,90.);b=gold.node_tree.nodes['Principled BSDF'];b.inputs['Metallic'].default_value=.55;x,y,k=(-.006,.340,1.12) if portrait else (-.350,.168,.92)
    letters('HAPPY NEW YEAR',x,y+.062*k,.0335*k,gold,.0022);letters(str(year),x,y,.110*k,gold);cover=lambda a,c:abs(a-x)<.120*k and -.044*k<c-y<.080*k and rng_.random()<.86;rng_=np.random.default_rng(1);red=flesh('ribbon red',(.50,.008,.016),(.66,.016,.024));foil=metal('ribbon gold',(.95,.66,.20),.14,.3)
    paper=lambda a,b:(-.004<a<.344 and abs(b)<.244)
    if portrait: confetti([(x,y,.080,.055,330)],4,lambda a,b:paper(a,b) or b<.262 or a>.138 or cover(a,b));streamer(-.150,.452,-.12,.095,red,.008);streamer(.040,.448,.10,.080,foil,.007);return
    confetti([(x,y,.080,.065,380),(.455,.215,.050,.050,120)],4,lambda a,b:cover(a,b) or paper(a,b) or -.246<a<0 or .29<a<.352 and b<.25 or np.hypot(a+.15,b+.05)<.06)
    streamer(-.440,.282,.0,.120,red,.0080);streamer(.385,.268,-.22,.120,foil,.0085);streamer(.520,.180,-1.9,.110,red,.0085);sparkler(.545,.105,2.42)
FEST={'onam':(oxide,onam),'vishu':(TABLES['pori'][0],vishu),'eid':(TABLES['vase'][0],eid),'christmas':(bench,christmas)}
midnight=boards('midnight',(.004,.009,.026),(.008,.018,.050),(.015,.032,.080),.15,.0014,False,(.22,.46),.05)
FEST['newyear']=(midnight,none) # for swatch.py
FEST.update({f'newyear{q}':(midnight,lambda portrait,q=q:newyear(q,portrait)) for q in range(2027,2100)})
TABLES.update(FEST)
