import sys;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import bpy,math,base64,re,os,numpy as np
from mathutils import Matrix,Vector
PK='/tmp/3d/pk/'
def reset(samples=48,w=1280,h=720):
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene
    s.render.engine='CYCLES';c=s.cycles;c.device='CPU';c.samples=samples;c.use_adaptive_sampling=True;c.adaptive_threshold=.03
    c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.max_bounces=14;c.transmission_bounces=14;c.transparent_max_bounces=10;c.diffuse_bounces=3;c.glossy_bounces=4;c.caustics_refractive=False;c.caustics_reflective=False;c.sample_clamp_indirect=4
    s.render.use_persistent_data=True;s.render.resolution_x=w;s.render.resolution_y=h;s.render.resolution_percentage=100;s.view_settings.view_transform='AgX'
    try: s.view_settings.look='AgX - Medium High Contrast'
    except Exception as e: print(e)
    return s
def hdri(name):
    f=f'/tmp/{name}.exr'
    if not os.path.exists(f):
        t=open(PK+f'pmndrs-assets-1.7.0/package/hdri/{name}.exr.js').read();m=re.search(r'base64,([A-Za-z0-9+/=]+)',t);open(f,'wb').write(base64.b64decode(m[1]))
    return f
def world(name,strength,rotz):
    w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;n=w.node_tree;n.nodes.clear()
    o=n.nodes.new('ShaderNodeOutputWorld');b=n.nodes.new('ShaderNodeBackground');e=n.nodes.new('ShaderNodeTexEnvironment');m=n.nodes.new('ShaderNodeMapping');t=n.nodes.new('ShaderNodeTexCoord')
    e.image=bpy.data.images.load(hdri(name));b.inputs[1].default_value=strength;hs=n.nodes.new('ShaderNodeHueSaturation');hs.inputs['Saturation'].default_value=.35;tn=n.nodes.new('ShaderNodeMix');tn.data_type='RGBA';tn.blend_type='MULTIPLY';tn.inputs[0].default_value=1;tn.inputs[7].default_value=(1,.93,.84,1);m.inputs['Rotation'].default_value[2]=rotz
    n.links.new(t.outputs['Generated'],m.inputs[0]);n.links.new(m.outputs[0],e.inputs[0]);n.links.new(e.outputs[0],hs.inputs['Color']);n.links.new(hs.outputs[0],tn.inputs[6]);n.links.new(tn.outputs[2],b.inputs[0]);n.links.new(b.outputs[0],o.inputs[0])
def mat(name,**kw):
    m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF']
    for k,v in kw.items(): p.inputs[k.replace('_',' ')].default_value=v
    return m,m.node_tree,p
def node(t,typ,links={},**kw):
    n=t.nodes.new(typ)
    for k,v in kw.items():
        if hasattr(n,k): setattr(n,k,v)
        else: n.inputs[k.replace('_',' ')].default_value=v
    for k,v in links.items(): t.links.new(v,n.inputs[k])
    return n
def mesh(name,V,F,m=None,uv=None,smooth=True,sub=0):
    me=bpy.data.meshes.new(name);me.from_pydata([tuple(v) for v in V],[],[tuple(int(i) for i in f) for f in F]);me.update()
    if uv is not None:
        l=me.uv_layers.new(name='uv');l.data.foreach_set('uv',np.asarray(uv,np.float32).ravel())
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o)
    if m: me.materials.append(m)
    if sub: d=o.modifiers.new('s','SUBSURF');d.levels=0;d.render_levels=sub
    return o
def setv(o,V): o.data.vertices.foreach_set('co',np.asarray(V,np.float32).ravel());o.data.update()
def skin():
    m,t,p=mat('skin');L=t.links
    tex=node(t,'ShaderNodeTexImage');tex.image=bpy.data.images.load(PK+'ara3d-data-1.4.0/package/assets/textures/skin_middleage_asian_male_bare.jpg');tex.interpolation='Cubic'
    hs=node(t,'ShaderNodeHueSaturation',{'Color':tex.outputs[0]},Hue=.492,Saturation=1.12,Value=.62)
    tc=node(t,'ShaderNodeTexCoord');ob=tc.outputs['Object']
    mot=node(t,'ShaderNodeTexNoise',{'Vector':ob},Scale=55.,Detail=4.);mix=node(t,'ShaderNodeMix',{},data_type='RGBA',blend_type='SOFT_LIGHT');mix.inputs[0].default_value=.28;L.new(hs.outputs[0],mix.inputs[6]);L.new(mot.outputs['Color'],mix.inputs[7])
    L.new(mix.outputs[2],p.inputs['Base Color'])
    p.inputs['Subsurface Weight'].default_value=.25;p.inputs['Subsurface Radius'].default_value=(1,.35,.18);p.inputs['Subsurface Scale'].default_value=.004;p.inputs['Roughness'].default_value=.47;p.inputs['Specular IOR Level'].default_value=.42
    # fine skin cells, creases and tendons
    v=node(t,'ShaderNodeTexVoronoi',{'Vector':ob},Scale=1100.,feature='DISTANCE_TO_EDGE');w=node(t,'ShaderNodeTexNoise',{'Vector':ob},Scale=260.,Detail=6.,Roughness=.65)
    b1=node(t,'ShaderNodeBump',{'Height':v.outputs[0]},Strength=.16,Distance=.0004);b2=node(t,'ShaderNodeBump',{'Height':w.outputs[0],'Normal':b1.outputs[0]},Strength=.32,Distance=.0009)
    bt=node(t,'ShaderNodeRGBToBW',{'Color':tex.outputs[0]});b3=node(t,'ShaderNodeBump',{'Height':bt.outputs[0],'Normal':b2.outputs[0]},Strength=.5,Distance=.0016);L.new(b3.outputs[0],p.inputs['Normal'])
    return m
def camera(loc,look,lens,roll=0):
    c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);bpy.context.scene.collection.objects.link(o);bpy.context.scene.camera=o;c.lens=lens;c.sensor_width=36;c.sensor_fit='HORIZONTAL';c.clip_start=.01
    o.location=loc;o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler();return o
def sun(rot,e,ang,col):
    l=bpy.data.lights.new('sun','SUN');l.energy=e;l.angle=ang;l.color=col;o=bpy.data.objects.new('sun',l);bpy.context.scene.collection.objects.link(o);o.rotation_euler=rot;return o
