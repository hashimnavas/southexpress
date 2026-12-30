# The bare table from above, as a tile for the space around the page: python swatch.py <out folder> [tables]
from festivals import *
from PIL import Image
out=sys.argv[1];ONLY=sys.argv[2:];SIZE={'wood':(.68,.68),'rock':(.75,.75),'bench':(.74,.74),'concrete':(.95,.95),'vase':(.84,.84),'pori':(.72,.72),'vada':(.75,.75),'onam':(.8,.8),'newyear':(.75,.75)}
for k,(sx,sy) in SIZE.items():
    if ONLY and k not in ONLY: continue
    s=reset(20,1760,1760);world('park',.85,2.2);s.view_settings.exposure=.32;sun((math.radians(46),math.radians(-30),math.radians(12)),3.0,.05,(1,.87,.70))
    mesh('table',[(-2,-2,0),(2,-2,0),(2,2,0),(-2,2,0)],[(0,1,2,3)],TABLES[k][0]());c=camera((0,0,1),(0,0,0),35);c.rotation_euler=(0,0,0);c.data.type='ORTHO';c.data.ortho_scale=sx*1.1
    s.render.filepath='/tmp/sw.png';bpy.ops.render.render(write_still=True);a=np.asarray(Image.open('/tmp/sw.png').convert('RGB')).astype(np.float32);n,o=1600,160
    for ax in (0,1): # the end melts into the beginning, so the tile repeats without a seam
        a=np.moveaxis(a,ax,0);w=np.linspace(0,1,o)[:,None,None];h=a[:n].copy();h[:o]=a[:o]*w+a[n:n+o]*(1-w);a=np.moveaxis(h,0,ax)
    Image.fromarray(a.clip(0,255).astype(np.uint8)).resize((1200,1200),Image.LANCZOS).save(f'{out}/{k}.jpg',quality=48 if k=='rock' else 66,progressive=True);print(k,flush=True)
