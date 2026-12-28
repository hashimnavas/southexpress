# usage: python film.py FRAMES OUTNAME WIDTH HEIGHT FPS [MASKS]
# Puts the frames on the paper's colour with soft shadows and makes an mp4 and a poster.
# MASKS (from goldmask.py, red = gold, blue = silver) keep the bright faces golden.
import sys,glob,os,subprocess
import numpy as np
from PIL import Image
src,out,w,h,fps=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),sys.argv[5];masks=sys.argv[6] if len(sys.argv)>6 else None
PAPER=np.array([212,207,199],np.float32)/255
step=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
F=sorted(glob.glob(src+'/f*.png'));p=None
for n,f in enumerate(F):
    a=np.asarray(Image.open(f).convert('RGBA')).astype(np.float32)/255;H,W=a.shape[:2];A=a[...,3:];c=a[...,:3]
    if p is None:
        x=np.minimum(np.arange(W),np.arange(W)[::-1]);y=np.minimum(np.arange(H),np.arange(H)[::-1]);e=step(0,W*.1,np.minimum(x[None],y[:,None]))[...,None]
    if masks:
        m=np.asarray(Image.open(masks+'/'+os.path.basename(f)).convert('RGBA')).astype(np.float32)/255;O=m[...,3:];gold=O*(m[...,:1]>m[...,2:3])
        lo=c.min(-1,keepdims=True);k=step(.25,.95,lo)*gold
        # a soft band of light crosses the faces that the lamp burned out
        u=((np.arange(W)[None]/W+np.arange(H)[:,None]/W*.8-n/len(F)*2)%1)[...,None];band=.80+.22*np.exp(-((u-.5)/.13)**2)+.05*np.cos(np.arange(H)[:,None,None]/H*9)
        c=c*(1-k*(1-np.array([1,.86,.50],np.float32)*band))
        k=step(.5,1,lo)*(O-gold);c=c*(1-.1*k)
    else: O=np.clip((A-.9)/.09,0,1)*step(.02,.1,c.max(-1,keepdims=True))
    sh=np.clip(A-O,0,1)*(1-O)*.5*e
    q=PAPER*(1-sh);q=q*(1-O)+c*O
    im=Image.fromarray((np.clip(q,0,1)*255+.5).astype(np.uint8)).resize((w,h),Image.LANCZOS)
    if p is None: p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{w}x{h}','-r',fps,'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv','-c:v','libx264','-preset','slow','-crf','20','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',out+'.mp4'],stdin=subprocess.PIPE)
    if n==4: im.save(out+'.jpg',quality=88)
    p.stdin.write(im.tobytes())
p.stdin.close();p.wait();print(len(F),os.path.getsize(out+'.mp4'),os.path.getsize(out+'.jpg'))
