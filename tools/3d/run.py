from anim import *
import json,time
kind,frames,spp,out,scale=sys.argv[-5:];N=100;port=kind=='tall';w,h=(648,1152) if port else (1440,810);w=int(w*float(scale));h=int(h*float(scale));os.makedirs(out,exist_ok=True)
S=Show(int(spp),w,h,port)
fr=range(N) if frames=='all' else [int(x) for x in frames.split(',')]
if frames=='all':
    J=[]
    for i in fr: S.at(i/(N-1));J.append(dict(m=[round(float(x),5) for x in S.M[:3].ravel()],f=round(S.f,4),p=round(S.p,5),t=[round(float(x),4) for x in (*S.tea.location,S.tea.rotation_euler[1])]))
    json.dump(J,open(f'{out}/cam.json','w'))
for i in fr:
    if os.path.exists(f'{out}/m{i:03d}.png'): continue
    t=time.time();S.at(i/(N-1));S.go(f'{out}/f{i:03d}.png');S.mask(f'{out}/m{i:03d}.png');print('FRAME',i,round(time.time()-t,1),flush=True)
