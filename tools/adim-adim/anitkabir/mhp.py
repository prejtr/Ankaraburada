import json,struct,gzip,os,numpy as np
D=os.environ.get('MHDATA','/tmp/claude-0/s/220863451414/scratchpad/ara/x/package/assets')
def pack(f):
    b=gzip.decompress(open(f'{D}/{f}','rb').read()); n=struct.unpack('<I',b[4:8])[0]; h=json.loads(b[8:8+n]); o=8+n; o+=(-o)%4
    T=dict(Uint32Array='<u4',Uint16Array='<u2',Uint8Array='u1',Float32Array='<f4',Int16Array='<i2'); return h['meta'],{a['name']:np.frombuffer(b,T[a['type']],a['length'],o+a['offset']) for a in h['arrays']}
