import gzip,json,struct,numpy as np
P='/tmp/3d/pk/ara3d-data-1.4.0/package/assets/'
DT={'Uint32Array':'<u4','Uint8Array':'u1','Float32Array':'<f4','Uint16Array':'<u2','Int16Array':'<i2','Int32Array':'<i4','Int8Array':'i1'}
def load(n):
    d=gzip.decompress(open(P+n,'rb').read());L=struct.unpack('<I',d[4:8])[0];h=json.loads(d[8:8+L]);b0=8+L
    for pad in (0,):
        pass
    end=max(a['offset']+a['length']*np.dtype(DT[a['type']]).itemsize for a in h['arrays']);b0=len(d)-end
    return h,{a['name']:np.frombuffer(d,DT[a['type']],a['length'],b0+a['offset']) for a in h['arrays']},(8+L,b0)
