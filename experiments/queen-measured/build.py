import sys; sys.path.insert(0,"/home/claude/work/q")
from shape import *
t0=time.time()
# ---- sceptre from sheet 04 (alone, front + side), scaled onto its place in sheet 01 ----
M4=fm('Queen-04-Sceptre-and-Hands.png'); lab,k=ndi.label(M4.sum(0)>0)
sp=[(np.where(lab==i)[0][0],np.where(lab==i)[0][-1]+1) for i in range(1,k+1)]; sp=[s for s in sp if s[1]-s[0]>20][:2]
def prof(span):
    sub=M4[:,span[0]:span[1]]; ys=np.where(sub.sum(1)>0)[0]; sub=sub[ys[0]:ys[-1]+1]
    return np.array([sub[r].sum()/2 for r in range(sub.shape[0])],float)     # half-width by row
pf,ps=prof(sp[0]),prof(sp[1])
Y0,Y1=258.0,483.0; k4=(Y1-Y0)/len(pf)
def sceptre_field(cx=269.5,cw=289.0):
    t=(G[...,0]-Y0)/(Y1-Y0); ins=(t>=0)&(t<=1)
    rx=np.interp(t*len(pf),np.arange(len(pf)),pf)*k4*P.get('scW',1.0); rw=np.interp(t*len(ps),np.arange(len(ps)),ps)*k4*P.get('scW',1.0)
    rx=np.maximum(rx,.5); rw=np.maximum(rw,.5)
    rho=np.sqrt(((G[...,1]-cx)/rx)**2+((G[...,2]-cw)/rw)**2); f=(1-rho)*np.minimum(rx,rw)
    return np.where(ins,f,NEG).astype(np.float32)
P.update(json.load(open('/home/claude/work/q/params.json')) if len(sys.argv)>1 and sys.argv[1]=='p' else {})
parts={}
def rowmask(fn,y0,y1):          # fn(y) -> list of (a,b) pixel intervals
    m=np.zeros((H,Wd),bool)
    for y in range(y0,y1):
        for a,b in fn(y):
            a,b=int(round(a)),int(round(b))
            if b>a: m[y,max(a,0):b]=True
    return m
LtY=tab(Lt,YS); RtY=tab(Rt,YS); FtY=tab(Ft,YS)
def fleft(y,m=Fc):
    r=np.where(m[y])[0]; return r[0] if len(r) else None
def fright(y,m=Fc):
    r=np.where(m[y])[0]; return r[-1]+1 if len(r) else None
def puff(y,c,r,yc=347.5,ry=49.5):
    t=1-((y-yc)/ry)**2; return (c-r*np.sqrt(t),c+r*np.sqrt(t)) if t>0 else None
OV=14
# --- left arm (hangs at her left side): outline from the front painting, depth from the side painting ---
def armL_F(y):
    rr=runs(Fc[y])
    if not rr or rr[-1][1]<=RtY[y]: return []
    a,b_=rr[-1]
    return [(a,b_)] if a>RtY[y]-OV else [(RtY[y]-OV,b_)]
def armL_S(y):
    if y<397:
        p=puff(y,387.5,52.5); return [p] if p else []
    if y<415: return [(360,410)]
    if y<520:
        t=(y-415)/105; c=385+(360-385)*t; h=23+(15-23)*t; return [(c-h,c+h)]
    t=np.clip((y-520)/95,0,1); c=352+(342-352)*t; h=20-11*t**2; return [(c-h,c+h)]
FL=rowmask(armL_F,296,640); SL=rowmask(armL_S,296,640)
parts['armL']=ell_field(FL,SL,296,524,False); parts['handL']=ell_field(FL,SL,516,640,False)
# --- right arm: sleeve puff, then the forearm coming forward to the fist ---
def armR_F(y):
    l=fleft(y)
    if l is None or l>=LtY[y]: return []
    if y<397:
        p=puff(y,296.5,41.5); 
        if not p: return []
        return [(max(l,p[0]-2),LtY[y]+OV)]
    out=[]
    for a,b_ in runs(Fc[y]):
        if a<=384<b_: out.append((max(a,284),LtY[y]+OV))
        elif b_<=384 and b_>288: out.append((max(a,284),b_))
    return out
def armR_S(y):
    if y<397:
        p=puff(y,387.5,52.5); return [p] if p else []
    return [(302,398)]
FR=rowmask(armR_F,296,462); SR=rowmask(armR_S,296,462)
parts['armR']=ell_field(FR,SR,296,462,False)
# --- fist: exact in both views ---
def fist_F(y):
    l=fleft(y); return [(l,293)] if l is not None and l<293 else []
def fist_S(y):
    l=fleft(y,Sc); return [(l,315)] if l is not None and l<315 else []
parts['handR']=ell_field(rowmask(fist_F,393,446),rowmask(fist_S,393,446),393,446,False)
# --- sceptre: its own profile (sheet 04), replaced by the exact outline wherever the paintings show it clear of everything else ---
def sc_axis(m,cut,y0,y1):
    c=[]
    for y in range(y0,y1):
        r=np.where(m[y,:cut])[0]
        if len(r): c.append((r[0]+r[-1]+1)/2)
    return float(np.median(c))
axF=sc_axis(Fc,294,262,296); axS=sc_axis(Sc,318,262,330)
def scp(pr,ax):
    def f(y):
        t=(y-Y0)/(Y1-Y0)
        if t<0 or t>1: return []
        h=float(np.interp(t*len(pr),np.arange(len(pr)),pr))*k4
        l=fleft(int(y),Fc if ax<280 else Sc)
        if l is not None: h=min(h,ax-l)
        return [(ax-h,ax+h)] if h>0.5 else []
    return f
Fsc=rowmask(scp(pf,axF),258,484); Ssc=rowmask(scp(ps,axS),258,484)
for y in range(258,297):  Fsc[y]=Fc[y]&(XX[y]<294)
for y in range(463,486):
    Fsc[y]=False
    for a,b in runs(Fc[y]):
        if b<=384 and not(a<=384<b): Fsc[y,a:b]=True
for y in list(range(258,392))+list(range(447,486)): Ssc[y]=Sc[y]&(XX[y]<FtY[y])&(XX[y]<axS+ (axS-(fleft(y,Sc) or axS))+3)
parts['grip']=ell_field(Fsc,Ssc,258,486,False)
print('axes',axF,axS)
# smoother gown: blur the outline tables along the height a little (keeps the outline, removes ripples)
def ysmooth(m,y0,sig):
    g=ndi.gaussian_filter1d(m.astype(np.float32),sig,axis=0)>0.5; o=m.copy(); o[y0:]=g[y0:]; return o
Fb=ysmooth(Fcore,470,3.0); Sb=ysmooth(Score,470,3.0)
# hair top: a flat-ish cap that sits inside the crown band
def yc(w): return 157+(w-325)*0.287
Fh=Fcore.copy(); Fh|=Fc&(YY>=150)&(YY<172)&(XX>=329)&(XX<=443)
Sh=Sc&(YY>=(yc(XX)-3))
Sh&=~((YY>=250)&(YY<484)&(XX<FtY[:,None]))
Fb=ysmooth(Fcore,470,6.0); Sb=ysmooth(Score,470,6.0)
for y in range(948,H): Fb[y]=Fcore[y]; Sb[y]=Score[y]          # keep the gold base rim crisp
parts['body']=ell_field(Fb,Sb,441,H)
# ---- torso: front outline from the painting, back cut where the hair begins ----
TbY=tab([(250,378),(285,415),(300,432),(330,438),(400,436),(449,440),(506,452)],YS)
St=Score.copy()
for y in range(250,449): St[y,int(TbY[y]):]=False
torso=ell_field(Fcore,St,294,449)
neck=ecyl(246,304,385,15,356,17)
# ---- collar: two standing wings on a ring, their top edge read from the front painting ----
hwH=tab([(150,56),(172,60),(200,73),(230,76),(262,72),(300,66),(350,64),(400,58),(415,46),(445,44),(455,48),(470,38),(495,16),(506,4)],YS)
Fcol=Fc&(YY>=250)&(YY<302)&(XX>=294)&(np.abs(XX-385)>(hwH[:,None]-6))
ytop=np.full(Wd,999.0)
for x in range(294,480):
    r=np.where(Fcol[:,x])[0]
    if len(r): ytop[x]=r[0]
ytop=np.minimum(ytop,ytop[::-1][np.clip(np.arange(Wd)-(Wd-1-770),0,Wd-1)]) if False else ytop
rxc=np.array([ (np.abs(np.where(Fcol[y])[0]-385).max() if Fcol[y].any() else 0) for y in range(H)],float); rxc=ndi.gaussian_filter1d(np.where(rxc>0,rxc,rxc[rxc>0].mean()),2)
gy,gx,gw=G[...,0],G[...,1],G[...,2]
rX=rxc[np.clip(gy.astype(int),0,H-1)]; rhoC=np.sqrt(((gx-385)/rX)**2+((gw-372)/(rX*0.72))**2)
col=np.minimum(6.0-np.abs(rhoC-0.93)*rX, gy-ytop[np.clip(gx.astype(int),0,Wd-1)])
col=np.where((gy>=250)&(gy<305),col,NEG).astype(np.float32)
parts['torso']=np.maximum.reduce([torso,neck,col])
# ---- head: a face egg whose profile is the side painting, and hair as its own mass with an opening for the face ----
fe=np.array([ (np.where(Sc[y])[0][0] if Sc[y].any() else 0) for y in range(H)],float)
hwF=tab([(168,16),(185,30),(200,34),(215,34),(230,31),(243,24),(252,14),(259,5)],YS); dpF=tab([(168,66),(200,84),(230,80),(259,52)],YS)
def face_F(y): return [(385-hwF[y],385+hwF[y])]
def face_S(y): return [(fe[y],fe[y]+dpF[y])]
face=ell_field(rowmask(face_F,170,259),rowmask(face_S,170,259),170,259,False)
Fhair=np.zeros_like(Fc); Shair=np.zeros_like(Sc)
for y in range(150,507):
    a,b_=385-hwH[y],385+hwH[y]
    if y<262: Fhair[y]=Fh[y]&(XX[y]>=a)&(XX[y]<=b_); Shair[y]=Sh[y]
    else:
        Fhair[y,int(a):int(b_)]=True; r=np.where(Sc[y])[0]
        if len(r) and r[-1]+1>TbY[y]-14: Shair[y,int(TbY[y]-14):r[-1]+1]=True
hair=ell_field(Fhair,Shair,150,507,False)
yi=np.clip(gy.astype(int),0,H-1)
wo=tab([(186,0),(190,5),(200,18),(215,27),(232,31),(246,42),(262,62)],YS)
opening=(gy>=188)&(gy<262)&(np.abs(gx-385)<wo[yi])&(gw<fe[yi]+dpF[yi]*np.where(gy>240,0.75,0.5))
hair=np.where(opening,NEG,hair)
parts['head']=np.maximum(face,hair)
# crown: a band that follows the tilted ring, and nine spikes measured from the front and side paintings
CX,CW,RX,RW=386.0,383.0,59.0,55.0
rho=np.sqrt(((G[...,1]-CX)/RX)**2+((G[...,2]-CW)/RW)**2)
cr=np.minimum(7.0-np.abs(rho-1)*57,11.5-np.abs(G[...,0]-yc(G[...,2]))).astype(np.float32)
from scipy.signal import find_peaks
def spikes(M,x0,x1):
    cols=np.arange(x0,x1); top=np.array([ (np.where(M[:,c])[0][0] if M[:,c].any() else 400) for c in cols],float)
    ts=ndi.gaussian_filter1d(top,1.2); pk,_=find_peaks(-ts,prominence=6); out=[]
    for p in pk:
        l=p
        while l>0 and ts[l-1]>=ts[l]: l-=1
        r_=p
        while r_<len(ts)-1 and ts[r_+1]>=ts[r_]: r_+=1
        base=int(min(max(ts[l],ts[r_])+3,205)); reg=np.zeros_like(M); reg[:base,cols[l]:cols[r_]+1]=M[:base,cols[l]:cols[r_]+1]
        out.append(dict(x=int(cols[p]),top=float(top[p]),reg=reg))
    return out
FS=spikes(Fcrown,300,470); SS=spikes(Scrown,300,470)
FS.sort(key=lambda s:s['top']); SS.sort(key=lambda s:s['top'])
print('front spikes',[(s['x'],s['top']) for s in FS]); print('side spikes',[(s['x'],s['top']) for s in SS])
iy=yg.astype(int)
def s2(reg,axis_g): 
    d=ndi.gaussian_filter(sdf(reg),0.6); return d[iy][:,axis_g.astype(int)]
pairs=[(FS[0],SS[0])]
for k in range(1,len(SS)):
    for f_ in FS[2*k-1:2*k+1] if 2*k<len(FS) else FS[1:3]: pairs.append((f_,SS[k]))
for f_,s_ in pairs:
    a=s2(f_['reg'],xg); c=s2(s_['reg'],wg); cr=np.maximum(cr,np.minimum(a[:,:,None],c[:,None,:]).astype(np.float32))
parts['crown']=cr
print('fields',round(time.time()-t0,1),'s')
TG=dict(body=24000,torso=11000,head=11000,crown=11000,armL=5000,handL=2200,armR=5000,handR=1600,grip=3200)
full={k:mesh_of(f,smooth=4) for k,f in parts.items()}
print('full-detail score',scores(list(full.values())),sum(len(m.faces) for m in full.values()),'triangles')
meshes={k:mesh_of(parts[k],target=TG[k],smooth=4) for k in parts}
print('meshes',round(time.time()-t0,1),'s',{k:len(m.faces) for k,m in meshes.items()})
print(scores(list(meshes.values()),'/home/claude/work/q/score.png'))
import pickle; pickle.dump({k:(np.asarray(m.vertices,np.float32),np.asarray(m.faces,np.int32)) for k,m in meshes.items()},open('/home/claude/work/q/raw.pkl','wb'))
# ---- export for the browser ----
import base64
out={}
for k,m in meshes.items():
    v=np.asarray(m.vertices,np.float32); f=np.asarray(m.faces)
    mn,mx=v.min(0),v.max(0); q=np.round((v-mn)/(mx-mn)*65535).astype(np.uint16)
    idx=f.astype(np.uint16 if len(v)<65536 else np.uint32)
    out[k]=dict(p=base64.b64encode(q.tobytes()).decode(),i=base64.b64encode(idx.tobytes()).decode(),mn=[float(x) for x in mn],mx=[float(x) for x in mx],w=4 if len(v)>=65536 else 2)
open('/home/claude/work/site/queen_mesh.js','w').write('window.QUEEN_MESH='+json.dumps(out)+';')
pickle.dump({k:(np.asarray(m.vertices,np.float32),np.asarray(m.faces,np.int32)) for k,m in meshes.items()},open('/home/claude/work/q/low.pkl','wb'))
print('exported',round(sum(len(v['p'])+len(v['i']) for v in out.values())/1e6,2),'MB')
