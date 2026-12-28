from scene import *
from drinks import *
from tables import TABLES
from skinlib import real_skin,Hair,under_uv
BIG=1.38 # the glass is a little larger than life, so it reads well on a phone
class Show:
    def __init__(s,samples,w,h,portrait=False,table='wood',drink='chai',more=()):
        s.sc=reset(samples,w,h);s.portrait=portrait;s.TEA=np.array([.026,-.335,0.]) if portrait else np.array([-.150,-.050,0.])
        world('park',.85,2.2);s.sc.view_settings.exposure=.32;s.sun=sun((math.radians(46),math.radians(-30),math.radians(12)),3.0,math.radians(3.2),(1,.87,.70))
        s.wood=TABLES[table][0]();s.pm=paper_mat();s.cl=cloth()
        mesh('table',[(-2,-2,0),(2,-2,0),(2,2,0),(-2,2,0)],[(0,1,2,3)],s.wood)
        # pages underneath, each slightly out of line
        rng=np.random.default_rng(2);n=9
        for i in range(n):
            z=H0*(i+1)/n;t=np.linspace(-.5,.5,NT+1);x=np.linspace(0,W_,NS+1);dx,dy=(rng.normal(0,.0009,2) if i<n-1 else (0,0));xx,yy=np.meshgrid(x*(1+dx/W_),t*H_+dy)
            zz=z+(wave(xx,yy)+.0014+.0016*np.exp(-((yy/H_)/.022)**2)) 
            mesh(f'p{i}',np.stack([xx,yy,zz],-1).reshape(-1,3),grid_faces(NT,NS),s.pm)
        s.cover=mesh('cover',sheet(0)[0].reshape(-1,3),grid_faces(NT,NS),s.pm)
        s.tea=bpy.data.objects.new('cup',None);s.sc.collection.objects.link(s.tea);s.tea.scale=(BIG,)*3;s.cups={}
        for k in (drink,*more): g=drink_glass(k);g.parent=s.tea;s.cups[k]=[o for o in g.children_recursive]
        s.pour(drink);TABLES[table][1](portrait);s.L=Arm('L');s.R=Arm('R');sL,sR=real_skin(s.L,'L',3),real_skin(s.R,'R',5)
        for h in (s.L,s.R):
            j=h.J['lowerarm01'][0];ax=unit(j);d=h.V@ax;k=ss((d-.135)/.03)[:,None]*.55;h.V=h.V*(1-k)+np.outer(d,ax)*k
        s.lo=mesh('L',s.L.V,s.L.F,sL[0],sL[1],sub=3);s.ro=mesh('R',s.R.V,s.R.F[:,::-1],sR[0],sR[1][:,::-1],sub=3);under_uv(s.lo,sL[3]);under_uv(s.ro,sR[3][:,::-1]);s.lh=Hair(s.L,'lh',sL[2],sL[1]);s.rh=Hair(s.R,'rh',sR[2],sR[1]);s.rh.sgn=-1
        s.ls=Sleeve('ls',s.cl,1);s.rs=Sleeve('rs',s.cl,5)
        s.cam=camera((0,-.3,1),(0,0,0),35)
    def pour(s,k):
        s.now=k
        for n,os_ in s.cups.items():
            for o in os_: o.hide_render=not(n==k and getattr(s,'cupvis',True))
    def box(s,pad=10):
        'The part of the picture that the glass and its shadow touch, in pixels: x, y, w, h. None when it is out of view.'
        if not s.cupvis: return None
        bpy.context.view_layer.update();d=np.array(s.sun.matrix_world.to_3x3()@Vector((0,0,-1)));T_=np.array(s.tea.matrix_world);P=[]
        for z in (0,.047,.094):
            for a in np.linspace(0,2*np.pi,16,endpoint=False):
                q=(T_@np.array([.036*np.cos(a),.036*np.sin(a),z,1]))[:3];P.append(q);P.append(q+d*max(0,(q[2]-.002)/-d[2]))
        c=(np.array(P)-s.M[:3,3])@s.M[:3,:3];w,h=s.sc.render.resolution_x,s.sc.render.resolution_y;X=(s.f*c[:,0]/-c[:,2]*.5+.5)*w;Y=(.5-s.f*s.a*c[:,1]/-c[:,2]*.5)*h
        x0,x1,y0,y1=max(0,int(X.min())-pad),min(w,int(X.max())+pad),max(0,int(Y.min())-pad),min(h,int(Y.max())+pad);x0-=x0%2;y0-=y0%2
        return None if x1-x0<12 or y1-y0<12 else (x0,y0,(x1-x0)//2*2,(y1-y0)//2*2)
    def crop(s,b,path):
        r=s.sc.render;w,h=r.resolution_x,r.resolution_y;x,y,bw,bh=b;r.use_border=r.use_crop_to_border=True;r.border_min_x=(x+.01)/w;r.border_max_x=(x+bw+.01)/w;r.border_max_y=1-(y-.01)/h;r.border_min_y=1-(y+bh-.01)/h;s.go(path);r.use_border=r.use_crop_to_border=False
    def view(s,u):
        k=seg(u,.70,1.0);a=s.sc.render.resolution_x/s.sc.render.resolution_y
        if s.portrait:
            loc0,look0,l0=np.array([.135,-.56,.90]),np.array([.135,-.085,0]),0
            wide=.60;endw=.352;end=np.array([W_/2,.06])
        else:
            loc0,look0,l0=np.array([.045,-.52,.74]),np.array([.045,-.012,0]),0
            wide=.0;endw=.70;end=np.array([0,.045])
        lens=35. if not s.portrait else 64.
        f=lens/36*1.0;D=endw*f
        loc1=np.array([end[0],end[1]-.0005,D]);look1=np.array([end[0],end[1],0])
        s.cam.data.lens=lens;loc=mix(loc0,loc1,k);look=mix(look0,look1,k)
        if s.portrait:
            q=seg(u,.50,.66)*(1-k);loc=loc+np.array([-.115,-.02,.24])*q;look=look+np.array([-.115,.03,0])*q
        s.cam.location=loc
        d=unit(look-loc);x=np.array([1.,0,0]);x=unit(x-d*(x@d));yu=np.cross(x,d);M=np.eye(4);M[:3,0]=x;M[:3,1]=yu;M[:3,2]=-d;M[:3,3]=loc
        s.cam.matrix_world=Matrix(M.tolist());s.M=M;s.f=2*f;s.a=a;return M
    def left(s,u):
        """Left hand: reach, wrap round the glass, lift it away."""
        gk=seg(u,.155,.215);inn=seg(u,.03,.165);up=seg(u,.225,.33);out=seg(u,.27,.47)
        pt=s.portrait;Y=unit(np.array([.10,.99,-.02] if pt else [.50,.86,-.02]));Z=np.array([-.99,.10,.10] if pt else [-.86,.50,.10]);M=frame('L',Y,Z)
        P=blend({**OPEN,'11':(30,-34,28),'12':(-8,),'13':(16,)},GRIP,gk);elbow_w=np.array([-.42,-.62,.10])
        tea=s.TEA+np.array([-.16*out,-.46*out,.115*up+.03*out] if pt else [-.50*out,-.22*out,.115*up+.03*out]);tilt=.10*up
        c=np.array([.012,.082,-.046]) # where the glass axis sits in the hand
        at=s.TEA+(tea-s.TEA)+np.array([0,0,.050])
        away=(1-inn);at=at+np.array([-.07,-.50,.10] if pt else [-.34,-.42,.10])*away+np.array([-.028,-.02,0])*(1-gk)*inn
        if up>0: M=rot((0,1,0),-tilt)@M
        w=at-M@c
        s.place(s.L,s.lo,s.ls,s.lh,M,w,P,(s.TEA+np.array([-.10,-.62,.06])+np.array([-.05*away-.14*out,-.50*away-.46*out,0])) if pt else np.array([-.36,-.62,.06])+np.array([-.36*away-.42*out,-.36*away-.1*out,0]))
        s.tea.location=tea;s.tea.rotation_euler=(0,-tilt,0);vis=u<.5
        for o in (s.lo,s.ls.o,s.lh.o): o.hide_render=not vis
        s.cupvis=vis;s.pour(s.now)
    def right(s,u):
        """Right hand: pinch the lower outer corner and carry the page over."""
        p=seg(u,.485,.775)*1.0;V,th=sheet(p);setv(s.cover,V.reshape(-1,3))
        j=int(.20*NT);e=V[j,NS];a=th[j,NS]/np.pi
        inn=seg(u,.30,.455);gk=seg(u,.435,.485);rel=seg(u,.765,.82);out=seg(u,.79,.95)
        pt=s.portrait;Y=mix([-.40,.78,-.50],[-.45,.88,-.12],ss(a*1.6)) if pt else mix([-.62,.62,-.52],[-.62,.80,-.12],ss(a*1.6));back=math.radians(mix(112,176,a))
        Z=np.array([math.sin(back),0,-math.cos(back)]);M=frame('R',Y,Z)
        P=blend(blend(REACH,PINCH,gk),REACH,rel);s.R.pose({**P,'elbow':(0,-1,0)});c=(s.R.tip(1)+s.R.tip(2))/2
        at=e+np.array([.004,0,.002])+(np.array([.10,-.50,.13]) if pt else np.array([.34,-.40,.13]))*(1-inn)+np.array([.02,-.01,.035])*(1-gk)*inn+np.array([.02,-.02,.05])*rel+(np.array([.25,-.70,.10]) if pt else np.array([.62,-.55,.10]))*out
        w=at-M@c;w[2]=max(w[2],.036)
        s.place(s.R,s.ro,s.rs,s.rh,M,w,P,(mix([.36,-.78,.16],[.20,-.80,.22],a)+np.array([.06,-.5,0])*(1-inn) if pt else mix([.50,-.60,.16],[.36,-.70,.22],a)+np.array([.3,-.4,0])*(1-inn))+np.array([.5,-.4,0])*out)
        vis=.29<u<.97
        for o in (s.ro,s.rs.o,s.rh.o): o.hide_render=not vis
        s.p=p
    def place(s,arm,o,sl,hr,M,w,P,elbow):
        d=unit(elbow-w);loc=M.T@d;v=arm.pose({**P,'elbow':loc});v=v@M.T+w;setv(o,v);hr.set(v,M@unit(np.array([0,1.,0]))*1.0);sl.set(w,d,np.array([0,0,1.]))
    def at(s,u): s.left(u);s.right(u);s.view(u)
    def bare(s,u,glass):
        "The scene with no hands: the page turns by itself, and the glass stands still or is not there."
        s.at(u if u>.4 else 0);s.view(u)
        for o in (s.lo,s.ls.o,s.lh.o,s.ro,s.rs.o,s.rh.o): o.hide_render=True
        s.tea.location=s.TEA;s.tea.rotation_euler=(0,0,0);s.cupvis=glass;s.pour(s.now)
    def mask(s,path,white=None):
        white=white or (lambda o,m:m==s.pm)
        if not hasattr(s,'bw'):
            s.bw=[]
            for c in (0,1):
                m=bpy.data.materials.new('m%d'%c);m.use_nodes=True;t=m.node_tree;t.nodes.clear();e=t.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=(c,c,c,1);o=t.nodes.new('ShaderNodeOutputMaterial');t.links.new(e.outputs[0],o.inputs[0]);s.bw.append(m)
        obs=[o for o in s.sc.objects if o.type=='MESH' and o.material_slots];keep=[(o,o.material_slots[0].material) for o in obs];c=s.sc.cycles;r=s.sc.render;v=s.sc.view_settings;old=(c.samples,c.use_denoising,r.resolution_percentage,v.view_transform,v.look,v.exposure)
        for o,m in keep: o.material_slots[0].material=s.bw[int(bool(white(o,m)))]
        c.samples=12;c.use_denoising=False;r.resolution_percentage=50;v.look='None';v.view_transform='Raw';v.exposure=0;s.go(path)
        for o,m in keep: o.material_slots[0].material=m
        c.samples,c.use_denoising,r.resolution_percentage,v.view_transform,v.look,v.exposure=old
    def go(s,path): s.sc.render.filepath=path;s.sc.render.image_settings.file_format='PNG';bpy.ops.render.render(write_still=True)
