# Same arguments as gold.py, whose materials and camera it reuses.
import re
src=open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'gold.py')).read()
head,rest=src.split("random.seed(4)")
exec(head)
def mk(name,col,rough,bump=None,scale=40,strength=.15,coat=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;p=t.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=(*col,1);p.inputs['Roughness'].default_value=rough;p.inputs['Coat Weight'].default_value=coat
    tc=t.nodes.new('ShaderNodeTexCoord');a=t.nodes.new('ShaderNodeTexNoise');a.inputs['Scale'].default_value=scale;a.inputs['Detail'].default_value=6;bu=t.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=strength;bu.inputs['Distance'].default_value=.02
    t.links.new(tc.outputs['Object'],a.inputs[0]);t.links.new(a.outputs[0],bu.inputs['Height']);t.links.new(bu.outputs[0],p.inputs['Normal'])
    if bump:
        mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(14,14,.8);w2=t.nodes.new('ShaderNodeTexNoise');w2.inputs['Scale'].default_value=3;w2.inputs['Detail'].default_value=8;r=t.nodes.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.3;r.color_ramp.elements[1].position=.7;r.color_ramp.elements[0].color=(*bump,1);r.color_ramp.elements[1].color=(*col,1)
        t.links.new(tc.outputs['Object'],mp.inputs[0]);t.links.new(mp.outputs[0],w2.inputs[0]);t.links.new(w2.outputs[0],r.inputs[0]);t.links.new(r.outputs[0],p.inputs['Base Color'])
    return m
red=mk('red',(.30,.012,.014),.3,None,60,.12,.5);thread=mk('th',(.82,.76,.62),.6);wood=mk('wood',(.62,.36,.15),.38,(.36,.17,.06),30,.05,.3)
def add(op,mt,parent=None,**k):
    op(**k);o=bpy.context.object;o.data.materials.append(mt);o.parent=parent
    for q in o.data.polygons:q.use_smooth=True
    return o
R=.72;hub=bpy.data.objects.new('hub',None);s.collection.objects.link(hub);hub.location=(.75,-1.0,R)
tilt=bpy.data.objects.new('tilt',None);s.collection.objects.link(tilt);tilt.parent=hub
P=bpy.ops.mesh
add(P.primitive_uv_sphere_add,red,tilt,segments=128,ring_count=64,radius=R)
# the seam: a raised leather ridge, and six rows of stitches
import mathutils
g=add(P.primitive_torus_add,red,tilt,major_radius=R*.996,minor_radius=.022,major_segments=160,minor_segments=12)
for z,n in((-.10,84),(-.062,84),(-.026,84),(.026,84),(.062,84),(.10,84)):
    rr=math.sqrt(R*R-z*z)+(.014 if abs(z)<.05 else .004)
    me0=None
    for i in range(n):
        A=2*math.pi*(i+(.5 if abs(z)==.062 else 0))/n
        if me0 is None:
            o=add(P.primitive_uv_sphere_add,thread,tilt,segments=10,ring_count=6,radius=1);me0=o.data
        else:
            o=bpy.data.objects.new('s',me0);s.collection.objects.link(o);o.parent=tilt
        o.scale=(.011,.019,.009);o.location=(rr*math.cos(A),rr*math.sin(A),z);o.rotation_euler=(.35 if z>0 else -.35,0,A)
for k in(-1,0,1):
    st=add(P.primitive_cylinder_add,wood,None,vertices=64,radius=.105,depth=3.1,location=(-.95+k*.42,.55,1.55))
    bv=st.modifiers.new('b','BEVEL');bv.width=.03;bv.segments=4;bv.limit_method='ANGLE'
for k in(-.5,.5):
    x=-.95+k*.42
    add(P.primitive_cylinder_add,wood,None,vertices=32,radius=.042,depth=.4,location=(x,.55,3.13),rotation=(0,math.pi/2,0))
    add(P.primitive_uv_sphere_add,wood,None,segments=32,ring_count=16,radius=.06,location=(x,.55,3.13)).scale=(1.7,1,1)
tail=rest[rest.index("me=bpy.data.meshes.new('p')"):rest.index("for i in FR:")]
exec(tail)
cd.lens=60;co.location=(.3,-9.2,2.7);co.rotation_euler=(Vector((-.05,0,1.45))-co.location).to_track_quat('-Z','Y').to_euler()
key.data.energy=200;sw.data.energy=120;b.inputs[1].default_value=.42;s.view_settings.exposure=0
for i in FR:
    A=2*math.pi*i/N;tilt.rotation_euler=(A,0,0) ;hub.rotation_euler=(0,math.radians(74),math.radians(28))
    tilt.rotation_mode='XYZ';tilt.rotation_euler=(math.radians(9)*math.cos(A),math.radians(9)*math.sin(A),A/84*12)
    s.render.filepath=f'{OUT}/f{i:03d}.png';bpy.ops.render.render(write_still=True);print('FRAME',i,flush=True)
