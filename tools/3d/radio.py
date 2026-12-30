# python radio.py wide|tall on|off <samples> <out.png>: the old radio alone, with its shadow, seen by the camera of the first picture.
from tables import *
kind,lit,spp,out=sys.argv[1:5];port=kind=='tall';w,h=(648,1152) if port else (1440,810)
sc=reset(int(spp),w*2,h*2);world('park',.85,2.2);sc.view_settings.exposure=.32;sun((math.radians(46),math.radians(-30),math.radians(12)),3.0,math.radians(3.2),(1,.87,.70));sc.render.film_transparent=True
tb,_,_=mat('table',Base_Color=(.10,.05,.03,1),Roughness=.5);fl=mesh('table',[(-2,-2,0),(2,-2,0),(2,2,0),(-2,2,0)],[(0,1,2,3)],tb);fl.is_shadow_catcher=True
X,Y,TURN=(.232,.318,-.10) if port else (-.116,.118,.16)
W,Hh,D0,D1=.164,.098,.074,.034 # width, height, depth at the foot and at the top: the front leans back
root=bpy.data.objects.new('radio',None);sc.collection.objects.link(root);root.location=(X,Y,.004);root.rotation_euler=(0,0,TURN)
def add(o,par=root): o.parent=par;return o
def bevel(o,r,n=4): b=o.modifiers.new('b','BEVEL');b.width=r;b.segments=n;b.limit_method='ANGLE';return o
def block(name,x,y,z,sx,sy,sz,m,par,r=.001,n=4):
    V=[(x+a*sx/2,y+b*sy/2,z+c*sz/2) for a in(-1,1) for b in(-1,1) for c in(-1,1)];F=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)];return bevel(add(mesh(name,V,F,m,smooth=True),par),r,n)
wd,t,p,v=setup('walnut',.3);a=N(t,v,9,7,.62,1.2,(1.6,14,14));b=N(t,v,30,8,.7,0,(1.2,30,30));c=ramp(t,mx(t,.45,a,b),(.30,(.085,.028,.009)),(.5,(.235,.092,.028)),(.72,(.40,.185,.066)));t.links.new(c,p.inputs['Base Color']);p.inputs['Coat Weight'].default_value=.7;p.inputs['Coat Roughness'].default_value=.12;bump(t,p,(b,.12,.0004))
br,_,_=mat('brass',Base_Color=(.80,.56,.24,1),Roughness=.24,Metallic=1.);bk,_,_=mat('knob',Base_Color=(.045,.016,.010,1),Roughness=.2);dk,_,_=mat('ink',Base_Color=(.03,.018,.012,1),Roughness=.6);rd,_,_=mat('needle',Base_Color=(.62,.02,.012,1),Roughness=.4);iv,_,_=mat('ivory',Base_Color=(.70,.60,.42,1),Roughness=.35)
cl,t,p,v=setup('grille',.85);w1=node(t,'ShaderNodeTexWave',{'Vector':v},Scale=260.,bands_direction='X').outputs[1];w2=node(t,'ShaderNodeTexWave',{'Vector':v},Scale=260.,bands_direction='Y').outputs[1];wv=node(t,'ShaderNodeMath',{0:w1,1:w2},operation='MULTIPLY').outputs[0];t.links.new(ramp(t,wv,(.1,(.16,.095,.040)),(.8,(.50,.36,.18))),p.inputs['Base Color']);bump(t,p,(wv,.6,.0005))
dl,t,p=mat('dial',Base_Color=(.78,.68,.46,1),Roughness=.3)
if lit=='on': p.inputs['Base Color'].default_value=(.90,.44,.09,1);p.inputs['Emission Color'].default_value=(1,.40,.06,1);p.inputs['Emission Strength'].default_value=.55
p.inputs['Coat Weight'].default_value=1
# cabinet: a wedge, rounded
f0,f1=-D0/2,-D0/2+(D0-D1);V=[(s*W/2,y,z) for s in(-1,1) for y,z in((f0,0),(f1,Hh),(D0/2,Hh),(D0/2,0))];bevel(add(mesh('cab',V,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],wd)),.011,8)
for x in(-.06,.06):
    for y in(-.024,.024): q=add(lathe('foot',[(.0001,-.004),(.006,-.004),(.0065,.003),(.0001,.003)],bk,32));q.location=(x,y,0)
# everything on the front is placed in the front's own plane: x right, y up, z out
L=math.hypot(Hh,f1-f0);fr=bpy.data.objects.new('front',None);sc.collection.objects.link(fr);fr.parent=root;fr.location=(0,(f0+f1)/2,Hh/2);fr.rotation_euler=(math.atan2(Hh,f1-f0),0,0)
def ring(x,y,sx,sy,m,r=.0011,cr=.006):
    cu=bpy.data.curves.new('ring','CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=4;sp=cu.splines.new('POLY');P=[]
    for (cx,cy),a0 in zip(((1,1),(-1,1),(-1,-1),(1,-1)),(0,90,180,270)):
        for k in range(9): a=math.radians(a0+k*11.25);P.append((x+cx*(sx/2-cr)+cr*math.cos(a),y+cy*(sy/2-cr)+cr*math.sin(a),.0006,1))
    sp.points.add(len(P)-1);sp.use_cyclic_u=True
    for q,c in zip(sp.points,P): q.co=c
    cu.materials.append(m);o=bpy.data.objects.new('ring',cu);sc.collection.objects.link(o);o.parent=fr
gx,gw,gh=-.0275,.086,.074;block('grille',gx,0,.0002,gw,gh,.0012,cl,fr,.0005);ring(gx,0,gw,gh,br)
for i in range(6): block('slat',gx,-.030+i*.012,.0018,gw-.004,.0026,.0024,wd,fr,.0009,3)
dx,dw,dh=.0475,.050,.040;dy=.017;block('dial',dx,dy,.0004,dw,dh,.0016,dl,fr,.0006);ring(dx,dy,dw,dh,br,.0012,.004)
def words(s,x,y,size,m,par=fr,z=.0014):
    cu=bpy.data.curves.new('t','FONT');cu.body=s;cu.size=size;cu.align_x='CENTER';cu.align_y='CENTER';cu.extrude=.00015;cu.materials.append(m);o=bpy.data.objects.new('t',cu);sc.collection.objects.link(o);o.parent=par;o.location=(x,y,z)
for row,(yy,ns) in enumerate(((dy+.010,('55','70','90','120','160')),(dy-.009,('88','94','98','104','108')))):
    block('line',dx,yy-.0045*(1 if row==0 else -1),.0014,dw-.008,.0005,.0003,dk,fr,.0001,1)
    for i,n in enumerate(ns): words(n,dx-.018+i*.009,yy,.0052,dk)
    for i in range(19): block('tick',dx-.0198+i*.0022,yy-.0058*(1 if row==0 else -1),.0014,.0004,.0024 if i%4==0 else .0013,.0003,dk,fr,.0001,1)
block('needle',dx+.0037,dy,.0022,.0009,dh-.005,.0006,rd,fr,.0002,2)
for x,R in((dx-.0125,.0098),(dx+.0125,.0098)):
    k=add(lathe('knob',[(R*1.12,0),(R*1.12,.0016),(R,.0022),(R*.97,.0085),(R*.86,.0100),(R*.5,.0104),(.0001,.0104)],bk,72),fr);k.location=(x,-.0225,0)
    k=add(lathe('cap',[(R*.62,.0102),(R*.60,.0111),(.0001,.0112)],br,64),fr);k.location=(x,-.0225,0);block('mark',x,-.0225+R*.80,.0102,.0010,.0030,.0010,iv,fr,.0003,2)
# camera of the first picture
lens=64. if port else 35.;loc,look=((.135,-.56,.90),(.135,-.085,0)) if port else ((.045,-.52,.74),(.045,-.012,0));camera(loc,look,lens)
sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA';sc.render.filepath=out
r=sc.render;x0,x1,y0,y1=(.46,.86,.10,.30) if port else (.21,.49,.05,.39);r.use_border=r.use_crop_to_border=True;r.border_min_x=x0;r.border_max_x=x1;r.border_min_y=1-y1;r.border_max_y=1-y0
bpy.ops.render.render(write_still=True);print('BOX',x0,y0,x1,y1)
