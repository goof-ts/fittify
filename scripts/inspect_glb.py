import sys,json,struct
import numpy as np
for p in sys.argv[1:]:
    d=open(p,'rb').read()
    magic,ver,length=struct.unpack('<4sII',d[:12])
    cl,ct=struct.unpack('<II',d[12:20])
    j=json.loads(d[20:20+cl])
    print('=====',p.split('/')[-1],magic,ver,length)
    print('asset',j.get('asset'),'ext',j.get('extensionsUsed'),j.get('extensionsRequired'))
    print('scenes',j['scenes'],'nodes',len(j['nodes']))
    for i,n in enumerate(j['nodes']):
        print(' node',i,{k:v for k,v in n.items()})
    for i,m in enumerate(j.get('meshes',[])):
        for pr in m['primitives']:
            a=j['accessors'][pr['attributes']['POSITION']]
            print(' mesh',i,m.get('name'),'mat',pr.get('material'),'min',a['min'],'max',a['max'],'count',a['count'])
    for i,m in enumerate(j.get('materials',[])):
        print(' material',i,json.dumps(m)[:300])
    print(' textures',len(j.get('textures',[])),'images',[ (x.get('mimeType'),x.get('name')) for x in j.get('images',[])])
