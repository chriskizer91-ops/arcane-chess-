"""Queen shape from the paintings: every part is built so that its outline, seen from the front and from the side,
is the outline measured off the sheets (Queen-01A / 01B). Output: meshes per joint + outline scores."""
import numpy as np, cv2, json, sys, time
from PIL import Image
from scipy import ndimage as ndi
from skimage import measure
import trimesh, fast_simplification
sys.path.insert(0,"/home/claude/work/q")
from masks import mask
R='/home/claude/qref/'
GY=971.0; CXF=384.0; CXS=383.5; S=1.15/918.0          # ground row, centre columns (front sheet / left sheet), world units per pixel
def fm(p): return mask(Image.open(R+p))[0]
A=fm('Queen-01A-Original-Front-and-Back.png'); B=fm('Queen-01B-Original-Left-and-Right-Profiles.png')
def sdf(m): return ndi.distance_transform_edt(m)-ndi.distance_transform_edt(~m)
def iou(a,b): return (a&b).sum()/max(1,(a|b).sum())
def best_shift(a,b,rng=4):
    best=(0,0,0)
    for dy in range(-2,3):
        for dx in range(-rng,rng+1):
            v=iou(a,np.roll(np.roll(b,dy,0),dx,1))
            if v>best[0]: best=(v,dy,dx)
    return best
H,Wd=A.shape
front=np.zeros_like(A); front[:,:768]=A[:,:768]
back=np.zeros_like(A); back[:,:768]=A[:,768:][:,::-1]          # mirrored back view, in the front view's frame (approx.)
left=np.zeros_like(B); left[:,:768]=B[:,:768]
right=np.zeros_like(B); right[:,:768]=B[:,768:][:,::-1]
vb=best_shift(front,back); back=np.roll(np.roll(back,vb[1],0),vb[2],1)
vr=best_shift(left,right); right=np.roll(np.roll(right,vr[1],0),vr[2],1)
def consensus(a,b):
    s=ndi.gaussian_filter((sdf(a)+sdf(b))/2,1.0); return s>0
Fc=consensus(front,front); Sc=consensus(left,right)          # the FRONT painting is the master outline; the side is the average of left and right
if __name__=='__main__': print('front~back %.1f%%  left~right %.1f%%  | consensus vs front %.1f back %.1f left %.1f right %.1f'%(vb[0]*100,vr[0]*100,iou(Fc,front)*100,iou(Fc,back)*100,iou(Sc,left)*100,iou(Sc,right)*100))

def tab(pairs,ys):
    p=np.array(pairs,float); return np.interp(ys,p[:,0],p[:,1])
def runs(row):
    d=np.diff(np.concatenate([[0],row.astype(np.int8),[0]])); return list(zip(np.where(d==1)[0],np.where(d==-1)[0]))
YS=np.arange(H)
# ---------------- part masks ----------------
P=dict(crownLineA=148.0,crownLineB=52/127.0)
def crown_cut(xs): return P['crownLineA']+np.clip(xs-318,0,None)*P['crownLineB']
XX=np.arange(Wd)[None,:].repeat(H,0); YY=YS[:,None].repeat(Wd,1)
# crown
Fcrown=Fc&(YY<172); Fcrown|=Fc&(YY>=172)&(YY<202)&(XX>=327)&(XX<=445)
Scrown=Sc&(YY<crown_cut(XX))
# core
Fcore=Fc&(YY>=148)
Fcore&=~((YY>=250)&(YY<296)&(XX<294))
Lt=[(296,330),(320,338),(360,338),(400,345),(440,348),(455,340),(462,322),(470,0)]
Rt=[(296,438),(320,432),(360,431),(400,428),(440,424),(455,432),(470,462),(500,478),(540,486),(580,492),(620,503),(640,2000)]
_L=tab(Lt,YS); _R=tab(Rt,YS)
for y in range(296,640):          # cut the arms off the body only where they touch it; where the painting shows a gap, the gap decides
    rr=runs(Fc[y]); core=[r for r in rr if r[0]<=384<r[1]]
    if not core: continue
    a,b=core[0]
    if y<470 and a<_L[y] and not any(r[1]<=a for r in rr if r[1]>288): Fcore[y,:int(_L[y])]=False
    elif y<470: Fcore[y,:a]=False
    if b>_R[y] and rr[-1]==core[0]: Fcore[y,int(_R[y]):]=False
    else: Fcore[y,b:]=False
for y in range(455,H):          # keep only the piece of each row that holds the centre line (drops the sceptre tip)
    for a,b in runs(Fcore[y]):
        if not (a<=384<b): Fcore[y,a:b]=False
Score=Sc&(YY>=crown_cut(XX))
Ft=[(250,0),(258,322),(300,322),(325,318),(345,302),(380,304),(400,312),(430,306),(455,300),(483,292),(484,0)]
Score&=~((YY>=250)&(YY<484)&(XX<tab(Ft,YS)[:,None]))

# ---------------- voxel grid (sheet pixels) ----------------
ST=2
xg=np.arange(170,600,ST)+ST/2; wg=np.arange(190,580,ST)+ST/2; yg=np.arange(44,978,ST)+ST/2
NEG=-4.0
def ell_field(Fm,Sm,y0,y1,limit=True):
    f=np.full((len(yg),len(xg),len(wg)),NEG,np.float32)
    for iy,y in enumerate(yg):
        r=int(y)
        if r<y0 or r>=y1: continue
        fi=runs(Fm[r]); si=runs(Sm[r])
        if not fi or not si: continue
        fw=max(b-a for a,b in fi); sw=max(b-a for a,b in si)
        sl=np.full((len(xg),len(wg)),NEG,np.float32)
        for a,b in fi:
            cx,rx=(a+b)/2,(b-a)/2
            for c,d in si:
                cw,rw=(c+d)/2,(d-c)/2
                if limit:
                    if (b-a)<fw*0.6: rw=min(rw,max(2.5*rx,10))
                    if (d-c)<sw*0.6: rx=min(rx,max(2.5*rw,10))
                rho=np.sqrt(((xg[:,None]-cx)/rx)**2+((wg[None,:]-cw)/rw)**2)
                sl=np.maximum(sl,(1-rho)*min(rx,rw))
        f[iy]=sl
    return f
G=np.stack(np.meshgrid(yg,xg,wg,indexing='ij'),-1)          # (y,x,w)
def ellipsoid(c,r):
    q=np.sqrt((((G-np.array(c))/np.array(r))**2).sum(-1)); return ((1-q)*min(r)).astype(np.float32)
def capsule(p0,p1,r0,r1):
    p0=np.array(p0,float); p1=np.array(p1,float); d=p1-p0; t=np.clip(((G-p0)*d).sum(-1)/(d*d).sum(),0,1)
    q=G-(p0+t[...,None]*d); return ((r0+(r1-r0)*t)-np.sqrt((q*q).sum(-1))).astype(np.float32)
def ecyl(y0,y1,cx,rx,cw,rw):
    rho=np.sqrt(((G[...,1]-cx)/rx)**2+((G[...,2]-cw)/rw)**2); f=(1-rho)*min(rx,rw)
    return np.minimum(f,np.minimum(G[...,0]-y0,y1-G[...,0])).astype(np.float32)
def and2d(Fm,Sm):
    sf=ndi.gaussian_filter(sdf(Fm),0.7); ss=ndi.gaussian_filter(sdf(Sm),0.7)
    iy=yg.astype(int); a=sf[iy][:,xg.astype(int)]; b=ss[iy][:,wg.astype(int)]
    return np.minimum(a[:,:,None],b[:,None,:]).astype(np.float32)
def mesh_of(f,target=None,smooth=0):
    f=np.pad(f,1,constant_values=NEG)
    v,fa,_,_=measure.marching_cubes(f,0.0)
    v=(v-1)*ST
    m=trimesh.Trimesh(v,fa,process=False)
    if smooth: trimesh.smoothing.filter_taubin(m,lamb=0.5,nu=-0.53,iterations=smooth)
    v=np.asarray(m.vertices); ys=yg[0]+v[:,0]; xs=xg[0]+v[:,1]; ws=wg[0]+v[:,2]
    V=np.stack([(xs-CXF)*S,(GY-ys)*S,(CXS-ws)*S],1)
    m=trimesh.Trimesh(V,fa,process=False)
    if m.volume<0: m.invert()
    if target and len(m.faces)>target:
        p,fc=fast_simplification.simplify(np.asarray(m.vertices,np.float32),np.asarray(m.faces),target_count=target,agg=4)
        m=trimesh.Trimesh(p,fc,process=False)
    return m
# ---------------- silhouette of meshes (orthographic) and scores ----------------
def sil(meshes,view,size=(H,Wd)):
    img=np.zeros(size,np.uint8)
    for m in meshes:
        V=np.asarray(m.vertices)
        if view in('front','back'): u=V[:,0]/S+CXF
        else: u=CXS-V[:,2]/S
        y=GY-V[:,1]/S
        pts=np.round(np.stack([u,y],1)[np.asarray(m.faces)]*16).astype(np.int32)
        for t in pts: cv2.fillConvexPoly(img,t,255,lineType=cv2.LINE_8,shift=4)
    return img>0
def scores(meshes,out=None):
    res={}; tiles=[]; big=[]
    for nm,ref,v in [('front',front,'front'),('back',back,'back'),('left',left,'left'),('right',right,'left')]:
        m=sil(meshes,v); val,dy,dx=best_shift(ref,m,3); res[nm]=round(val*100,2)
        if out:
            mm=np.roll(np.roll(m,dy,0),dx,1); t=np.zeros(ref.shape+(3,),np.uint8); t[ref&mm]=(235,235,235); t[ref&~mm]=(230,60,60); t[~ref&mm]=(60,120,240)
            tiles.append(t[30:990,150:620]); big.append(t)
    if out:
        Image.fromarray(np.concatenate(tiles,1)).save(out)
        for nm,t in zip(res,big): Image.fromarray(t[40:660,170:600]).resize((860,1240),Image.NEAREST).save(out.replace('.png','_'+nm+'_up.png'))
    return res
