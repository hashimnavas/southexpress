# python radiocut.py <folder with wide-off.png ...> <static/radio>: softens the shadow at the edges and saves the radio's pictures.
import sys,numpy as np
from PIL import Image
src,out=sys.argv[1:3]
for k in('wide','tall'):
    for s in('off','on'):
        a=np.asarray(Image.open(f'{src}/{k}-{s}.png').convert('RGBA')).astype(np.float32);h,w=a.shape[:2];e=np.minimum(np.minimum(np.arange(w),np.arange(w)[::-1])[None]/(w*.10),np.minimum(np.arange(h),np.arange(h)[::-1])[:,None]/(h*.10)).clip(0,1);e=e*e*(3-2*e)
        # the radio itself is solid and keeps its full strength
        solid=a[...,3]>250;a[...,3]=np.where(solid,a[...,3],np.clip(a[...,3]-5,0,255)*e);Image.fromarray(a.round().astype(np.uint8)).save(f'{out}/{k}-{s}.webp',quality=86,method=6,alpha_quality=90)
