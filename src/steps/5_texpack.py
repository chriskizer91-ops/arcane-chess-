"""Swap the piece textures for the new material atlas (4x2 swatches). Writes the texture files and patches the game's texture settings."""
import sys,re,numpy as np
from PIL import Image
from scipy import ndimage as ndi
src,dst,outdirs=sys.argv[1],sys.argv[2],sys.argv[3:]
import os
A=Image.open(os.environ.get('ATLAS','../art/material-atlas/Arcane-Chess-Material-Atlas.webp')).convert('RGB'); W,H=A.size; sw=W//4; inset=10
names=['p-ivory','p-gold','p-cloth-w','p-stone','p-obsidian','p-violet','p-cloth-b','p-stone-b']
tiles={}
for i,n in enumerate(names):
    c,r=i%4,i//4; t=A.crop((c*sw+inset,r*sw+inset,(c+1)*sw-inset,(r+1)*sw-inset)).resize((1024,1024),Image.LANCZOS); tiles[n]=t
    for d in outdirs: t.save(f'{d}/{n}.jpg',quality=92)
def mean(n): a=np.asarray(tiles[n]).astype(float)/255; return [round(float(v),4) for v in a.reshape(-1,3).mean(0)]
def height(n,gain):
    a=np.asarray(tiles[n].resize((512,512),Image.LANCZOS)).astype(float)/255; l=a.mean(-1); hp=l-ndi.gaussian_filter(l,6,mode='mirror')
    return np.clip(0.5+hp*gain,0,1)
def pack(ns,gains,sign):
    ch=[height(n,g*s) for n,g,s in zip(ns,gains,sign)]
    return Image.fromarray((np.stack(ch,-1)*255).astype(np.uint8))
hw=pack(['p-ivory','p-gold','p-cloth-w'],[5,6,5],[1,1,1]); hb=pack(['p-obsidian','p-violet','p-cloth-b'],[3,6,3],[-1,1,1])   # veins: grooves on white, slight grooves on black
for d in outdirs: hw.save(f'{d}/h-w.jpg',quality=90); hb.save(f'{d}/h-b.jpg',quality=90)
s=open(src,encoding='utf-8').read()
def rep(old,new_):
    global s
    assert s.count(old)==1,(s.count(old),old[:70]); s=s.replace(old,new_)
def vec(n): return 'new T.Vector3(%s,%s,%s)'%tuple(mean(n))
i=s.index("TXSET={1:{a:['p-ivory','p-gold','p-cloth-w','p-stone']"); j=s.index("const TXON=",i)
s=s[:i]+("TXSET={1:{a:['p-ivory','p-gold','p-cloth-w','p-stone'],h:'h-w',m:[%s,%s,%s,%s],str:[1,.3,1,.8],bump:[.0010,.0005,.0007,.003]},\n"
  "  [-1]:{a:['p-obsidian','p-violet','p-cloth-b','p-stone-b'],h:'h-b',m:[%s,%s,%s,%s],str:[1,.3,1,.8],bump:[.0008,.0005,.0005,.003]}};\n")%tuple(vec(n) for n in names)+s[j:]
rep("vec3 ratio=clamp(a/max(mean,vec3(.004)),0.0,3.0);","vec3 ratio=clamp(a/max(mean,vec3(.022)),0.0,16.0);")
# stone colours the textures are multiplied onto: polished white marble / black marble
rep("1:{main:[.87,.775,.62,0,.36,0],","1:{main:[.90,.875,.83,0,.24,0],")
rep("cloth:[.86,.765,.61,0,.46,2],","cloth:[.90,.885,.86,0,.28,2],")
rep("[-1]:{main:[.045,.026,.075,.35,.16,0],","[-1]:{main:[.030,.020,.050,.3,.16,0],")
rep("cloth:[.07,.028,.15,.1,.4,2]","cloth:[.034,.022,.058,.2,.24,2]")
rep("uRep:{value:new T.Vector2(3.2,2.3)","uRep:{value:new T.Vector2(2.4,2.3)")
open(dst,'w',encoding='utf-8').write(s); print('ok means',{n:mean(n) for n in names})
