"""Bake the paintings onto the model: for every part and every view (front, back, left, right, top) cut the piece of painting
that part shows, repair what other parts hide, and pack everything into one picture (atlas) the game samples."""
import sys; sys.path.insert(0,"/home/claude/work/q")
from shape import *
import pickle, base64, io
low=pickle.load(open('/home/claude/work/q/low.pkl','rb')); names=list(low)
def img(p): return np.asarray(Image.open(R+p).convert('RGB'))
A_=img('Queen-01A-Original-Front-and-Back.png'); B_=img('Queen-01B-Original-Left-and-Right-Profiles.png'); T_=img('Queen-05-Gown-Pattern-and-Overhead.png')
def fr(a,second,shift):
    o=a[:,768:][:,::-1] if second else a[:,:768]
    if second: o=np.roll(np.roll(o,shift[1],0),shift[2],1)
    return np.ascontiguousarray(o)
IM=dict(F=fr(A_,0,None),B=fr(A_,1,vb),L=fr(B_,0,None),R=fr(B_,1,vr))
# top view registration: the hem circle in sheet 05 against the hem width in the front view
mt=mask(Image.fromarray(T_))[0]; mt[:,:900]=False; ys_,xs_=np.where(mt); tx0,tx1,ty0,ty1=xs_.min(),xs_.max()+1,ys_.min(),ys_.max()+1
hemF=np.where(Fc[960])[0]; hemS=np.where(Sc[960])[0]
KT=(tx1-tx0)/(hemF[-1]-hemF[0]+1); TCX=(tx0+tx1)/2-((hemF[0]+hemF[-1]+1)/2-CXF)*KT; TCY=ty1-(CXS-hemS[0])*KT
IM['T']=T_
print('top view scale',round(KT,3),'centre',round(TCX,1),round(TCY,1),'hem',tx1-tx0,ty1-ty0)
def proj(V,view):
    X,Y,Z=V[:,0]/S,V[:,1]/S,V[:,2]/S
    if view in 'FB': return np.stack([X+CXF,GY-Y],1), (Z if view=='F' else -Z)
    if view in 'LR': return np.stack([CXS-Z,GY-Y],1), (X if view=='L' else -X)
    return np.stack([TCX+X*KT,TCY+Z*KT],1), Y
ID={}
for view in 'FBLRT':
    shape=IM[view].shape[:2]; tris=[]; dep=[]; pid=[]
    for k,n in enumerate(names):
        V,Fa=low[n]; uv,d=proj(V,view); tris.append(uv[Fa]); dep.append(d[Fa].mean(1)); pid.append(np.full(len(Fa),k+1))
    tris=np.concatenate(tris); dep=np.concatenate(dep); pid=np.concatenate(pid); o=np.argsort(dep)
    m=np.zeros(shape,np.uint8); P16=np.round(tris*16).astype(np.int32)
    for i in o: cv2.fillConvexPoly(m,P16[i],int(pid[i]),lineType=cv2.LINE_8,shift=4)
    ID[view]=m
def nearest_fill(im,valid):
    if valid.sum()<20: return im
    idx=ndi.distance_transform_edt(~valid,return_distances=False,return_indices=True); out=im[idx[0],idx[1]]
    sm=cv2.GaussianBlur(out,(0,0),2.5); w=ndi.gaussian_filter((~valid).astype(np.float32),1.5)[...,None]; w=np.clip(w*1.2,0,1)*(~valid)[...,None]
    return (out*(1-w)+sm*w).astype(np.uint8)
PAD=6; crops=[]; meta={n:{} for n in names}
for k,n in enumerate(names):
    V,Fa=low[n]
    for view in 'FBLRT':
        uv,_=proj(V,view); x0,y0=np.floor(uv.min(0)).astype(int)-PAD; x1,y1=np.ceil(uv.max(0)).astype(int)+PAD
        Hh,Ww=IM[view].shape[:2]; x0,y0,x1,y1=max(x0,0),max(y0,0),min(x1,Ww),min(y1,Hh)
        im=IM[view][y0:y1,x0:x1]; valid=ndi.binary_erosion(ID[view][y0:y1,x0:x1]==k+1,iterations=2)
        # only trust painting pixels that are really the figure (not grey backdrop)
        bgd=np.abs(im.astype(np.int32)-128).max(-1)<24; valid&=~bgd
        crops.append((n,view,nearest_fill(im,valid),x0,y0))
# shelf packing
crops.sort(key=lambda c:-c[2].shape[0]); AW=2048; x=y=rowh=0; place=[]
for n,view,im,x0,y0 in crops:
    h,w=im.shape[:2]
    if x+w>AW: x=0; y+=rowh; rowh=0
    place.append((n,view,im,x0,y0,x,y)); x+=w; rowh=max(rowh,h)
AH=int(2**np.ceil(np.log2(y+rowh)))
atlas=np.full((AH,AW,3),128,np.uint8)
for n,view,im,x0,y0,ax,ay in place:
    h,w=im.shape[:2]; atlas[ay:ay+h,ax:ax+w]=im
    meta[n][view]=[int(ax-x0),int(ay-y0),int(ax+2),int(ay+2),int(ax+w-2),int(ay+h-2)]          # offset (atlas = sheet + off), then the rectangle to stay inside
Image.fromarray(atlas).save('/home/claude/work/site/queen_atlas.webp',quality=88,method=6)
Image.fromarray(atlas).save('/home/claude/work/q/atlas_preview.jpg',quality=80)
info=dict(AW=AW,AH=AH,S=S,CXF=CXF,CXS=CXS,GY=GY,KT=float(KT),TCX=float(TCX),TCY=float(TCY),parts=meta)
open('/home/claude/work/site/queen_bake.js','w').write('window.QUEEN_BAKE='+json.dumps(info)+';')
import os; print('atlas',AW,AH,round(os.path.getsize('/home/claude/work/site/queen_atlas.webp')/1e3),'KB')
