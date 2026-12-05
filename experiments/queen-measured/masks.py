import numpy as np, sys
from PIL import Image
from scipy import ndimage as ndi
R='/home/claude/qref/'
def mask(im,thr=22):
    a=np.asarray(im.convert('RGB')).astype(np.int32)
    bg=np.median(np.concatenate([a[:20,:20].reshape(-1,3),a[:20,-20:].reshape(-1,3),a[-20:,:20].reshape(-1,3)]),0)
    d=np.abs(a-bg).max(-1); m=d>thr
    m=ndi.binary_opening(m,iterations=1); m=ndi.binary_fill_holes(m)
    lab,k=ndi.label(m); sizes=ndi.sum(m,lab,range(1,k+1)); keep=np.isin(lab,[i+1 for i,s in enumerate(sizes) if s>400])
    return keep,bg
def views(path,n=2):
    im=Image.open(path); m,bg=mask(im); cols=m.sum(0)>0; lab,k=ndi.label(cols)
    spans=[(np.where(lab==i)[0][0],np.where(lab==i)[0][-1]+1) for i in range(1,k+1)]
    spans=sorted(sorted(spans,key=lambda s:s[0]-s[1])[:n])
    out=[]
    for x0,x1 in spans:
        sub=m[:,x0:x1]; ys=np.where(sub.sum(1)>0)[0]; out.append(dict(x0=x0,x1=x1,y0=ys[0],y1=ys[-1]+1,mask=sub[ys[0]:ys[-1]+1]))
    return im,out,bg
def iou_m(a,b):
    # same height assumed after resize; align by best horizontal shift on a common canvas anchored at left edges
    H=max(a.shape[0],b.shape[0]); W=max(a.shape[1],b.shape[1])+80
    A=np.zeros((H,W),bool); B=np.zeros((H,W),bool); A[H-a.shape[0]:,40:40+a.shape[1]]=a
    best=0
    for s in range(0,80):
        B[:]=False; B[H-b.shape[0]:,s:s+b.shape[1]]=b; v=(A&B).sum()/(A|B).sum(); best=max(best,v)
    return best
if __name__=='__main__':
    for f in ['Queen-01A-Original-Front-and-Back.png','Queen-01B-Original-Left-and-Right-Profiles.png','Queen-02A-Arms-Out-Front-and-Back.png','Queen-02B-Arms-Out-Left-and-Right-Profiles.png']:
        im,vs,bg=views(R+f); print(f,'bg',bg)
        for v in vs: print('   x',v['x0'],v['x1'],'y',v['y0'],v['y1'],'h',v['y1']-v['y0'],'w',v['x1']-v['x0'])
        a,b=vs[0]['mask'],vs[1]['mask'][:,::-1]
        print('   view A vs mirrored view B outline overlap: %.1f%%'%(100*iou_m(a,b)))
