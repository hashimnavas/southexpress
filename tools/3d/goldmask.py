import bpy,math,sys,re,base64,os,time,random
from mathutils import Vector
PK='/tmp/gold/pk/package/hdri/'
W,H,SPP,N,OUT=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),sys.argv[5]
FR=[int(x) for x in sys.argv[6].split(',')] if len(sys.argv)>6 else range(N)
bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene
s.render.engine='CYCLES';c=s.cycles;c.samples=SPP;c.use_adaptive_sampling=True;c.adaptive_threshold=.03;c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.max_bounces=6;c.sample_clamp_indirect=6
s.render.use_persistent_data=True;s.render.resolution_x=W;s.render.resolution_y=H;s.render.film_transparent=True
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=.35
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
f='/tmp/gold/studio.exr'
if not os.path.exists(f):
    t=open(PK+'studio.exr.js').read();open(f,'wb').write(base64.b64decode(re.search(r'base64,([A-Za-z0-9+/=]+)',t)[1]))
w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;n=w.node_tree;n.nodes.clear()
o=n.nodes.new('ShaderNodeOutputWorld');b=n.nodes.new('ShaderNodeBackground');e=n.nodes.new('ShaderNodeTexEnvironment');m=n.nodes.new('ShaderNodeMapping');t=n.nodes.new('ShaderNodeTexCoord')
e.image=bpy.data.images.load(f);b.inputs[1].default_value=.9
for a,z in((t.outputs['Generated'],m.inputs[0]),(m.outputs[0],e.inputs[0]),(e.outputs[0],b.inputs[0]),(b.outputs[0],o.inputs[0])): n.links.new(a,z)
def metal(name,col,rough):
    m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;p=t.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value=(*col,1);p.inputs['Metallic'].default_value=1
    tc=t.nodes.new('ShaderNodeTexCoord');a=t.nodes.new('ShaderNodeTexNoise');a.inputs['Scale'].default_value=7;a.inputs['Detail'].default_value=5
    r=t.nodes.new('ShaderNodeMapRange');r.inputs[3].default_value=rough*.8;r.inputs[4].default_value=rough*1.35
    bu=t.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.05;bu.inputs['Distance'].default_value=.02
    for x,y in((tc.outputs['Object'],a.inputs[0]),(a.outputs[0],r.inputs[0]),(r.outputs[0],p.inputs['Roughness']),(a.outputs[0],bu.inputs['Height']),(bu.outputs[0],p.inputs['Normal'])): t.links.new(x,y)
    return m
G=metal('gold',(1.0,.62,.17),.17);S=metal('silver',(.62,.63,.65),.24)
DG=metal('dark',(.16,.075,.012),.35);DS=metal('darks',(.09,.09,.1),.35)
font=bpy.data.fonts.load('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')
def text(body,size,parent,loc,mt,rot=(0,0,0)):
    cu=bpy.data.curves.new('t','FONT');cu.body=body;cu.font=font;cu.size=size;cu.extrude=.012;cu.bevel_depth=.004;cu.align_x='CENTER';cu.align_y='CENTER'
    o=bpy.data.objects.new('t',cu);s.collection.objects.link(o);cu.materials.append(mt);o.parent=parent;o.location=loc;o.rotation_euler=rot;return o
def bar(loc,rot,mt,D=None,l1='SOUTH EXPRESS',l2='999.9'):
    L,Wd,Ht=2.3,1.1,.46;a=.13;D=DS if mt is S else DG
    V=[(-L/2,-Wd/2,0),(L/2,-Wd/2,0),(L/2,Wd/2,0),(-L/2,Wd/2,0),(-L/2+a,-Wd/2+a,Ht),(L/2-a,-Wd/2+a,Ht),(L/2-a,Wd/2-a,Ht),(-L/2+a,Wd/2-a,Ht)]
    # sunken stamped panel on top
    i=.12;q=[(x*(1-i/abs(x)) if x else x, y*(1-i/abs(y)),Ht) for x,y,_ in V[4:]];d=[(x*.985,y*.97,Ht-.035) for x,y,_ in q]
    V+=q+d
    F=[(3,2,1,0),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]+[(4+k,4+(k+1)%4,8+(k+1)%4,8+k) for k in range(4)]+[(8+k,8+(k+1)%4,12+(k+1)%4,12+k) for k in range(4)]+[(12,13,14,15)]
    me=bpy.data.meshes.new('b');me.from_pydata(V,[],F);me.update();me.polygons.foreach_set('use_smooth',[True]*len(F))
    o=bpy.data.objects.new('b',me);s.collection.objects.link(o);me.materials.append(mt)
    bv=o.modifiers.new('v','BEVEL');bv.width=.035;bv.segments=5;bv.harden_normals=True
    o.location=loc;o.rotation_euler=rot
    text(l1,.165,o,(0,.13,Ht-.03),D);text(l2,.27,o,(0,-.14,Ht-.03),D);return o
def coin(loc,rot,mt,r=.42,h=.075,txt='SE'):
    P=[(0,h-.02),(r*.8,h-.02),(r*.84,h),(r*.97,h),(r,h-.02),(r,.02),(r*.97,0),(0,0)];K=120;V=[];F=[]
    for k in range(K):
        A=2*math.pi*k/K
        for j,(x,z) in enumerate(P):
            x2=x-(.008 if j in(4,5) and k%2 else 0);V.append((x2*math.cos(A),x2*math.sin(A),z))
    J=len(P)
    for k in range(K):
        for j in range(J-1): F.append((k*J+j,k*J+j+1,((k+1)%K)*J+j+1,((k+1)%K)*J+j)[::-1])
    me=bpy.data.meshes.new('c');me.from_pydata(V,[],F);me.validate();me.update()
    o=bpy.data.objects.new('c',me);s.collection.objects.link(o);me.materials.append(mt)
    o.location=loc;o.rotation_euler=rot;text(txt,r*.8,o,(0,0,h-.02),mt);return o
random.seed(4);Ht=.46
bar((-.62,.1,0),(0,0,.05),G);bar((-.55,1.35,0),(0,0,-.03),G);bar((-.6,.7,Ht+.004),(0,0,.1),G)
bar((2.05,.95,0),(0,0,-.32),S,l2='SILVER 999')
z=0
for k in range(6): coin((1.02+random.uniform(-.03,.03),-.62+random.uniform(-.03,.03),z),(0,0,random.uniform(-.5,.5)),G);z+=.077
z=0
for k in range(3): coin((2.0+random.uniform(-.03,.03),-.55+random.uniform(-.03,.03),z),(0,0,random.uniform(-.4,.4)),S);z+=.077
coin((-.42,-1.05,0),(0,0,.2),G);coin((.66-.02,-1.42,0),(0,0,-.3),G)
spin=bpy.data.objects.new('spin',None);s.collection.objects.link(spin);spin.location=(1.02,-.62,z*0+.077*6+.62)
k=coin((0,0,0),(math.pi/2,0,0),G,.5,.08);k.parent=spin;k.location=(0,.04,0)
k2=text('SE',.4,k,(0,0,.0),G,(math.pi,0,0))
me=bpy.data.meshes.new('p');me.from_pydata([(-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0)],[],[(0,1,2,3)]);p=bpy.data.objects.new('p',me);s.collection.objects.link(p);p.is_shadow_catcher=True
def area(loc,size,e,look):
    l=bpy.data.lights.new('a','AREA');l.energy=e;l.size=size;l.size_y=size*.25;l.shape='RECTANGLE';o=bpy.data.objects.new('a',l);s.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler();return o
key=area((-4,-3,5),3,330,(0,0,0));sw=area((0,0,4),2.5,300,(0,0,0))
cd=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cd);s.collection.objects.link(co);s.camera=co;cd.lens=62
co.location=(.7,-7.6,4.3);co.rotation_euler=(Vector((.62,.18,.22))-co.location).to_track_quat('-Z','Y').to_euler()

for mt,col in((G,(1,0,0)),(S,(0,0,1)),(DG,(1,0,0)),(DS,(0,0,1))):
    t=mt.node_tree;em=t.nodes.new('ShaderNodeEmission');em.inputs[0].default_value=(*col,1);out=[n for n in t.nodes if n.type=='OUTPUT_MATERIAL'][0];t.links.new(em.outputs[0],out.inputs[0])
p.hide_render=True;b.inputs[1].default_value=0;key.hide_render=sw.hide_render=True;c.use_denoising=False;c.max_bounces=0;s.view_settings.view_transform='Standard';s.view_settings.look='None';s.view_settings.exposure=0
for i in FR:
    u=i/N;A=2*math.pi*u;t0=time.time()
    m.inputs['Rotation'].default_value[2]=.9+.35*math.sin(A)
    sw.location=(4.2*math.cos(A),2.2*math.sin(A)-.4,3.6);sw.rotation_euler=(Vector((.6,.2,.3))-sw.location).to_track_quat('-Z','Y').to_euler()
    spin.rotation_euler=(0,0,A)   # one full turn per loop
    s.render.filepath=f'{OUT}/f{i:03d}.png';bpy.ops.render.render(write_still=True);print('FRAME',i,round(time.time()-t0,1),flush=True)
