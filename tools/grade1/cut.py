# python3 cut.py <folder with the recordings> <static/grade1/s>: cuts each recording at its pauses into one MP3 per word. Needs numpy and ffmpeg.
import glob,json,os,subprocess,sys,wave
import numpy as np
src,out=sys.argv[1:3];os.makedirs(out,exist_ok=True);GAP=45
# The voice is a little quick for a beginner, and it said the long ഏ as short as എ.
pace=lambda name:.5 if name=='m-ee' else .85 if name.startswith('m-') or ML.get(name) else 1
ML={n:1 for f in glob.glob(src+'/ml*-*.json') for n,_ in json.load(open(f))['list']}
# GAP: hundredths of a second of silence between two words
for f in sorted(glob.glob(src+'/*.wav')):
    w=wave.open(f);sr=w.getframerate();a=np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768;info=json.load(open(f[:-3]+'json'));n=sr//100
    e=np.sqrt(np.array([np.mean(a[i:i+n]**2) for i in range(0,len(a)-n,n)]));parts=[];s=None;q=0
    for i,loud in enumerate(e>.006):
        if loud: s=i if s is None else s;q=i
        elif s is not None and i-q>GAP: parts.append((s,q+1));s=None
    if s is not None: parts.append((s,q+1))
    parts=[p for p in parts if p[1]-p[0]>=6]
    if info.get('parts',len(info['list']))!=len(parts): print(f'{f}: {len(parts)} parts for {len(info["list"])} words, skipped');continue
    for (s,q),(name,text) in zip(parts,info['list']):
        x=a[max(0,s*n-int(sr*.06)):q*n+int(sr*.12)].copy();k=int(sr*.02);x[:k]*=np.linspace(0,1,k);x[-k*3:]*=np.linspace(1,0,k*3)
        v=np.sqrt(np.mean(x**2));x*=min(.13/v,.95/np.abs(x).max()) # one loudness for all
        subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(sr),'-ac','1','-i','-','-af',f'atempo={pace(name)}','-b:a','64k',f'{out}/{name}.mp3'],input=(x*32767).astype(np.int16).tobytes(),check=True)
        print(f'{name} {(q-s)/100:.2f}s',end='  ')
    print()
