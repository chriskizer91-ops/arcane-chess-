// ---------- knight helpers ----------
// tube with a radius at every point: pts=[[x,y,z,r],...]. o.ref = side direction, o.sx = squash across ref, o.cap: 1 start, 2 end, 3 both (rounded)
function knight_limb(pts,seg,rad,o){
  o=o||{};const ref=o.ref||[1,0,0],sx=o.sx==null?1:o.sx,cap=o.cap==null?3:o.cap;
  const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(p[0],p[1],p[2])),false,'centripetal');
  const rc=new T.CatmullRomCurve3(pts.map((p,i)=>new T.Vector3(p[3],i,0)),false,'centripetal');
  const R=new T.Vector3(ref[0],ref[1],ref[2]),rings=[],CA=[[1,.02],[.87,.5],[.5,.87]];
  for(let i=0;i<=seg;i++){const t=i/seg,p=c.getPoint(t),tg=c.getTangent(t).normalize(),r=Math.max(.0004,rc.getPoint(t).x);
    if(i===0&&(cap&1))for(const [a,b] of CA)rings.push([p.clone().addScaledVector(tg,-r*a),tg,r*b]);
    rings.push([p,tg,r]);
    if(i===seg&&(cap&2))for(let k=2;k>=0;k--)rings.push([p.clone().addScaledVector(tg,r*CA[k][0]),tg,r*CA[k][1]]);}
  const pos=[],idx=[],n=new T.Vector3(),b=new T.Vector3();
  for(const [p,tg,r] of rings){n.copy(R).addScaledVector(tg,-tg.dot(R)).normalize();b.crossVectors(tg,n);
    for(let j=0;j<rad;j++){const a=j/rad*TAU,ca=Math.cos(a)*r*sx,sa=Math.sin(a)*r;pos.push(p.x+n.x*ca+b.x*sa,p.y+n.y*ca+b.y*sa,p.z+n.z*ca+b.z*sa);}}
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<rad;j++){const A=i*rad+j,B=i*rad+(j+1)%rad,C=A+rad,D=B+rad;idx.push(A,B,C,B,D,C);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
// surface from a function f(u,v) -> [x,y,z], u and v in 0..1; cu = closed in u
function knight_grid(nu,nv,f,cu){
  const pos=[],idx=[],m=cu?nu:nu+1;
  for(let i=0;i<m;i++)for(let j=0;j<=nv;j++){const p=f(i/nu,j/nv);pos.push(p[0],p[1],p[2]);}
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=((i+1)%m)*(nv+1)+j;idx.push(a,b,a+1,b,b+1,a+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
// raised band along a path: P = points, N = surface normals, w = half width, t = height
function knight_ribbon(P,N,w,t,closed){
  const m=P.length,U=[-1,-.62,0,.62,1],H=[-.004,t*.82,t,t*.82,-.004],pos=[],idx=[],a=new T.Vector3(),b=new T.Vector3(),nn=new T.Vector3();
  for(let i=0;i<m;i++){const p=P[i],q0=P[closed?(i+m-1)%m:Math.max(0,i-1)],q1=P[closed?(i+1)%m:Math.min(m-1,i+1)];
    a.set(q1[0]-q0[0],q1[1]-q0[1],q1[2]-q0[2]).normalize();nn.set(N[i][0],N[i][1],N[i][2]);b.crossVectors(a,nn).normalize();
    for(let k=0;k<5;k++)pos.push(p[0]+b.x*U[k]*w+nn.x*H[k],p[1]+b.y*U[k]*w+nn.y*H[k],p[2]+b.z*U[k]*w+nn.z*H[k]);}
  for(let i=0;i<(closed?m:m-1);i++)for(let k=0;k<4;k++){const A=i*5+k,C=((i+1)%m)*5+k;idx.push(A,C,A+1,A+1,C,C+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
// point and outward normal of a surface S(u,v); c = a point inside, used to pick the outward side
function knight_sn(S,u,v,c){
  const e=.002,p=S(u,v),a=S(u+e,v),b=S(u,v+e),ax=a[0]-p[0],ay=a[1]-p[1],az=a[2]-p[2],bx=b[0]-p[0],by=b[1]-p[1],bz=b[2]-p[2];
  let n=[ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx];const l=Math.hypot(n[0],n[1],n[2])||1;n=[n[0]/l,n[1]/l,n[2]/l];
  if(n[0]*(p[0]-c[0])+n[1]*(p[1]-c[1])+n[2]*(p[2]-c[2])<0)n=[-n[0],-n[1],-n[2]];
  return {p,n};
}
// band along a list of [u,v] on a surface
function knight_band(S,c,uv,w,t,lift,closed){
  const P=[],N=[];for(const [u,v] of uv){const q=knight_sn(S,u,v,c);P.push([q.p[0]+q.n[0]*lift,q.p[1]+q.n[1]*lift,q.p[2]+q.n[2]*lift]);N.push(q.n);}
  return knight_ribbon(P,N,w,t,closed);
}
// rotation that turns +z to n and +y as close to up as possible
function knight_rot(n,up,roll){
  const z=new T.Vector3(n[0],n[1],n[2]).normalize(),y=new T.Vector3(up[0],up[1],up[2]);y.addScaledVector(z,-y.dot(z)).normalize();
  const x=new T.Vector3().crossVectors(y,z),m=new T.Matrix4().makeBasis(x,y,z);if(roll)m.multiply(new T.Matrix4().makeRotationZ(roll));
  const e=new T.Euler().setFromRotationMatrix(m);return [e.x,e.y,e.z];
}
// faceted kite-shaped plate with a raised middle (chanfron, studs)
function knight_kite(top,bot,sd,bend,h){
  const Tp=[0,top,0],B=[0,-bot,0],Rr=[sd,0,-bend],L=[-sd,0,-bend],A=[0,0,h],pos=[];
  for(const t of [[A,Tp,L],[A,L,B],[A,B,Rr],[A,Rr,Tp]])for(const p of t)pos.push(p[0],p[1],p[2]);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g;
}
// little gold scroll (a curl with a stem); m = 1 or -1 mirrors it
function knight_scroll(m){const p=[[-m*.024,-.011,0],[-m*.012,-.0135,0]];
  for(let i=0;i<=16;i++){const a=-PI/2+i/16*7.4,r=.0135-.0095*i/16;p.push([m*Math.cos(a)*r,Math.sin(a)*r+.001,0]);}
  return ttube(p,.0042,.003,30,5);}
// ---- caparison (horse cloth), in world units. u = angle round the horse (0 = front), d = drop below the top
function knight_capTop(z){const k=Math.min(1,Math.max(0,(.14-z)/.22));return .567+.035*k*k*(3-2*k);}
function knight_capS(u,d){
  const e=2/2.7,cu=Math.cos(u),su=Math.sin(u),ex=Math.sign(su)*Math.pow(Math.abs(su),e),ez=Math.sign(cu)*Math.pow(Math.abs(cu),e);
  const dS=.08,q=Math.max(0,d-dS),rho=d<dS?Math.sqrt(Math.max(0,1-(1-d/dS)*(1-d/dS))):1,l=Math.hypot(ex,ez)||1;
  const au=Math.abs(Math.atan2(su,cu)),k=Math.min(1,Math.max(0,(au-1.33)/.07)),rear=k*k*(3-2*k);
  const out=q*.1+q*q*16*.0085*Math.cos(u*12)+rear*.007*Math.min(1,d/.05);
  const z0=.01+.28*ez*rho;
  return [.138*ex*rho+ex/l*out,knight_capTop(z0)-d,z0+ez/l*out];
}
function knight_capHem(u){
  const a=Math.atan2(Math.sin(u),Math.cos(u)),au=Math.abs(a),w=(c,b)=>Math.pow(Math.max(0,1-Math.abs(au-c)/b),1.3);
  return (au<1.36?.262:.236)-.05*w(0,.6)-.042*w(1.14,.3)+.02*w(1.4,.09)-.03*w(1.8,.36)-.036*w(2.55,.42)+.03*w(PI,.36);
}
function knight_capD(u){return knight_capTop(.01+.28*Math.sign(Math.cos(u))*Math.pow(Math.abs(Math.cos(u)),2/2.7))-knight_capHem(u);}
function knight_capAtY(u,y){let d=.1;for(let i=0;i<4;i++)d+=knight_capS(u,d)[1]-y;return d;}
// ---- helmet surface, relative to the neck joint. th = angle (0 = front), y = height
function knight_helmS(th,y){
  const y0=.066,r=y>=y0?.052*Math.sqrt(Math.max(0,1-Math.pow((y-y0)/.055,2))):.052-.017*Math.pow((y0-y)/y0,2.2);
  const a=Math.abs(Math.atan2(Math.sin(th),Math.cos(th))),B=.4*Math.exp(-Math.pow((y-.03)/.034,2)),k=r*(1+B*Math.exp(-a/.42));
  return [Math.sin(th)*k,y,Math.cos(th)*k*1.06];
}
// closed fist round the y axis; fz = side the fingers wrap towards
function knight_fist(add,par,fz,s){
  add(par,ell(.027,.031,.023,14,10),'main',[0,0,-fz*.012]);
  for(let f=0;f<4;f++){const y=(f-1.5)*.0155,p=[];for(let i=0;i<=6;i++){const a=-1.7+i/6*3.4;p.push([Math.sin(a)*.021,y,fz*Math.cos(a)*.021]);}
    add(par,ttube(p,.0092,.0092,10,6),'main');}
  add(par,ttube([[-s*.024,.012,-fz*.01],[-s*.03,.024,fz*.008],[-s*.016,.03,fz*.026],[.004*s,.027,fz*.03]],.0105,.009,8,6),'main');
}
// armoured arm built from world-space points; returns {a,h}
function knight_arm(add,torso,TO,name,J,E,Wp,H,rot){
  const a=jt(torso,name,J[0]-TO[0],J[1]-TO[1],J[2]-TO[2]),s=Math.sign(J[0]),c=Math.cos(-rot),sn=Math.sin(-rot);a.rotation.x=rot;
  const cv=p=>{const y=p[1]-J[1],z=p[2]-J[2];return [p[0]-J[0],y*c-z*sn,y*sn+z*c];};
  const e=cv(E),w=cv(Wp),hd=cv(H),mix=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t];
  add(a,knight_limb([[0,0,0,.034],mix([0,0,0],e,.5).concat(.033),e.concat(.03)],8,14,{cap:0}),'main');
  add(a,ell(.035,.035,.035,14,10),'main',e);
  add(a,ell(.014,.024,.024,12,8),'trim',[e[0]+s*.028,e[1],e[2]]);
  add(a,ell(.008,.008,.008,8,6),'trim',[e[0]+s*.041,e[1],e[2]]);
  add(a,knight_limb([e.concat(.029),mix(e,w,.5).concat(.029),w.concat(.026)],8,14,{cap:0}),'main');
  // gauntlet cuff flaring towards the elbow, with a gold rim
  const f=mix(e,w,.42),f2=mix(e,w,.5);
  add(a,knight_limb([f.concat(.039),mix(f,w,.5).concat(.035),w.concat(.029),mix(w,hd,.6).concat(.027)],8,16,{cap:2}),'main');
  add(a,knight_limb([mix(e,w,.37).concat(.04),f.concat(.043),f2.concat(.04)],4,16,{cap:3}),'trim');
  const h=jt(a,'hand'+name.slice(3),hd[0],hd[1],hd[2]);
  return {a,h};
}
// ===================== KNIGHT =====================
function knight(side){
  const pal=PAL[side],add=mkAdd(pal),root=new T.Group(),body=jt(root,'body',0,0,0);
  // every part below is written in world units; W() shifts it into its joint
  const W=(par,o)=>(geo,pn,pos,rot,scl,ord)=>add(par,geo,pn,pos?[pos[0]-o[0],pos[1]-o[1],pos[2]-o[2]]:[-o[0],-o[1],-o[2]],rot,scl,ord);
  const HB=[0,.48,-.2],NK=[0,.565,.205],HH=[0,.775,.265],TL=[0,.56,-.25],TO=[0,.62,-.01],HD=[0,.9,-.01];
  const hb=jt(body,'hbody',HB[0],HB[1],HB[2]),B=W(hb,HB);
  // ---------------- horse body (mostly under the cloth)
  B(ell(.112,.108,.25,24,14),'main',[0,.475,.01]);
  B(ell(.108,.1,.1,18,12),'main',[0,.455,.2]);
  B(ell(.114,.112,.11,18,12),'main',[0,.47,-.16]);
  // ---------------- legs: thick, with knees, fetlocks and big gold hooves
  for(const [n,x,z,fr] of [['hfl',-.062,.185,1],['hfr',.062,.185,1],['hbl',-.066,-.15,0],['hbr',.066,-.15,0]]){
    const L=jt(hb,n,x,-.07,z+.2);
    if(fr)add(L,knight_limb([[0,.03,0,.042],[0,-.08,.004,.038],[0,-.17,.01,.031],[0,-.205,.013,.033],[0,-.25,.007,.0245],[0,-.31,.004,.0235],[0,-.345,.008,.029],[0,-.374,.014,.026]],24,14,{cap:1}),'main',[0,0,0],[0,0,0],[1.13,1,1.13]);
    else add(L,knight_limb([[0,.04,.012,.052],[0,-.07,.002,.045],[0,-.16,-.022,.033],[0,-.2,-.03,.033],[0,-.25,-.022,.025],[0,-.31,-.012,.0235],[0,-.345,-.004,.029],[0,-.374,.004,.026]],24,14,{cap:1}),'main',[0,0,0],[0,0,0],[1.13,1,1.13]);
    add(L,lth([[0,-.41],[.041,-.41],[.045,-.404],[.044,-.394],[.037,-.375],[.03,-.364],[.022,-.36],[0,-.36]],24),'trim',[0,0,fr?.024:.014],[0,0,0],[1.1,1,1.25]);
  }
  // ---------------- caparison
  {const S=knight_capS,C=[0,.4,.01],NU=120,NV=16;
    B(knight_grid(NU,NV,(u,v)=>{const a=u*TAU;return S(a,knight_capD(a)*Math.pow(v,1.25));},true),'cloth');
    // gold hem
    const hem=[];for(let i=0;i<160;i++){const a=i/160*TAU;hem.push([a,knight_capD(a)-.0125]);}
    B(knight_band(S,C,hem,.0125,.0065,.0005,true),'trim');
    for(const s of [-1,1]){
      // seam between the front and the rear cloth
      const sm=[];for(let i=0;i<=14;i++){const a=s*1.4;sm.push([a,.05+(knight_capD(a)-.06)*i/14]);}
      B(knight_band(S,C,sm,.009,.006,.0005),'trim');
      // border round the tail opening
      const tb=[];for(let i=0;i<=14;i++){const a=s*2.78;tb.push([a,.035+(knight_capD(a)-.045)*i/14]);}
      B(knight_band(S,C,tb,.008,.0055,.0005),'trim');
      // breast collar and the lower strap, meeting at the chest boss
      const bc=[],ls=[];
      for(let i=0;i<=22;i++){const a=s*(.02+1.34*i/22);bc.push([a,knight_capAtY(a,.497+.07*Math.pow(i/22,1.6))]);}
      for(let i=0;i<=14;i++){const a=s*(.02+.95*i/14);ls.push([a,knight_capAtY(a,.49-.085*Math.pow(i/14,1.2))]);}
      B(knight_band(S,C,bc,.012,.007,.001),'trim');B(knight_band(S,C,ls,.009,.006,.001),'trim');
      // emblems: rook on the flank, small fleurs and scrolls above the hem
      const em=(geo,a,d,off,roll)=>{const q=knight_sn(S,a,d,C);B(geo,'trim',[q.p[0]+q.n[0]*off,q.p[1]+q.n[1]*off,q.p[2]+q.n[2]*off],knight_rot(q.n,[0,1,0],roll));};
      em(tower(.05,.009),s*1.83,knight_capAtY(s*1.83,.435),.003);
      for(const a of [.78,2.5]){const d=knight_capD(s*a)-.058;em(fleur(.027,.007),s*a,d,.003);
        for(const k of [-1,1])em(knight_scroll(k*s),s*(a+k*(a<1?.2:.13)),d+.006,.003);}
      for(const [a,k] of [[1.6,1],[1.8,-1],[2.02,1],[2.2,-1]]){const d=knight_capD(s*a)-.05;em(knight_scroll(k*s),s*a,d,.003);}
    }
    {const q=knight_sn(S,0,knight_capAtY(0,.375),C);B(fleur(.06,.01),'trim',[0,q.p[1],q.p[2]+.004],knight_rot(q.n,[0,1,0]));}
    {const q=knight_sn(S,0,knight_capAtY(0,.497),C);
      B(lth([[.034,0],[.036,.006],[.031,.012],[.026,.013],[.024,.018],[.014,.027],[0,.03]],24),'trim',[0,q.p[1],q.p[2]-.002],[PI/2,0,0]);}
  }
  // ---------------- saddle: seat, gold pommel and cantle
  B(ell(.082,.03,.115,20,10),'main',[0,.598,-.005]);
  B(tor(.06,.013,8,20,PI),'trim',[0,.6,-.105],[-.25,0,0]);
  B(ell(.03,.03,.022,12,8),'trim',[0,.618,.1]);
  // ---------------- neck: thick and arched
  const nk=jt(hb,'hneck',NK[0]-HB[0],NK[1]-HB[1],NK[2]-HB[2]),N=W(nk,NK);
  N(knight_limb([[0,.47,.19,.105],[0,.56,.192,.102],[0,.64,.203,.086],[0,.715,.228,.07],[0,.775,.255,.058],[0,.8,.268,.05]],18,22,{sx:.74}),'main');
  // mane: a crest ridge and wavy locks falling to both sides
  {const CR=[[.826,.238],[.775,.195],[.715,.157],[.64,.117],[.588,.094]],cr=t=>{const f=t*(CR.length-1),i=Math.min(CR.length-2,Math.floor(f)),k=f-i;return [CR[i][0]+(CR[i+1][0]-CR[i][0])*k,CR[i][1]+(CR[i+1][1]-CR[i][1])*k];};
    N(knight_limb(CR.map((p,i)=>[0,p[0]+.006,p[1]-.004,i===0?.016:.024]),14,8,{}),'hair');
    for(let k=0;k<8;k++)for(const s of [-1,1]){const t=(k+.35+(s>0?.3:0))/8.2,c=cr(t),y=c[0],z=c[1],ph=Math.sin(k*1.9+s),Ln=(.135+.04*ph)*(1-.4*t*t);
      N(knight_limb([[0,y+.008,z-.006,.014],[s*.034,y+.004,z+.006,.024],[s*.062,y-.32*Ln,z+.022+.012*ph,.026],[s*.068,y-.68*Ln,z-.002-.01*ph,.021],[s*.058,y-Ln,z+.022,.004]],14,8,{ref:[0,0,1],cap:2}),'hair');}
    // reins: from the bit rings, hanging in a loop and up to the rider's left hand
    N(knight_limb([[-.044,.619,.359,.006],[-.085,.585,.275,.006],[-.105,.6,.18,.006],[-.094,.7,.118,.006],[-.09,.728,.106,.006]],22,6,{ref:[0,1,0],cap:0}),'trim');
    N(knight_limb([[.044,.619,.359,.006],[.088,.585,.275,.006],[.1,.605,.18,.006],[.045,.685,.125,.006],[-.06,.722,.11,.006],[-.088,.728,.106,.006]],26,6,{ref:[0,1,0],cap:0}),'trim');
  }
  // ---------------- head: long face, round jowl, ears, gold chanfron and bridle, glowing eyes
  const hh=jt(nk,'hhead',HH[0]-NK[0],HH[1]-NK[1],HH[2]-NK[2]),H=W(hh,HH);hh.scale.setScalar(1.2);
  H(knight_limb([[0,.814,.236,.034],[0,.775,.262,.058],[0,.725,.29,.06],[0,.67,.325,.048],[0,.632,.352,.044],[0,.607,.366,.042]],18,22,{sx:.74}),'main');
  H(ell(.038,.056,.05,16,12),'main',[0,.72,.258],[.5,0,0]);
  for(const s of [-1,1]){
    H(lth([[0,0],[.016,.004],[.019,.02],[.015,.045],[.006,.066],[0,.071]],14),'main',[s*.03,.818,.238],[.2,0,-s*.25],[1.15,1.15,.72]);
    H(ell(.0065,.008,.006,8,6),'dark',[s*.016,.6025,.406],[-.5,0,0]);
    // bit ring, temple boss, cheek strap
    H(lth([[.015,0],[.016,.004],[.012,.008],[.006,.012],[0,.013]],16),'trim',[s*.032,.645,.343],[0,0,-s*PI/2]);
    H(lth([[.013,0],[.014,.004],[.01,.008],[.005,.011],[0,.012]],16),'trim',[s*.042,.778,.262],[0,0,-s*PI/2]);
    H(knight_limb([[s*.046,.778,.262,.0075],[s*.047,.73,.287,.0075],[s*.04,.68,.32,.0075],[s*.035,.645,.343,.0075]],10,8,{sx:.5,cap:0}),'trim');
    // eye: on the side of the face just under the chanfron, visible from the front and the side
    const n=[s*.867,.249,.433],e=new T.Mesh(new T.SphereGeometry(.0135,12,8),EYE[side]);
    e.position.set(s*.037-HH[0],.7435-HH[1],.323-HH[2]);e.rotation.set(...knight_rot(n,[0,1,-.6],s*.25));e.scale.set(1.25,.72,.5);hh.add(e);
  }
  H(tor(.049,.0065,6,28),'trim',[0,.655,.337],[1.05,0,0],[.78,1,1]);
  H(tor(.063,.0065,6,32),'trim',[0,.762,.27],[1.05,0,0],[.76,1,1]);
  H(knight_kite(.052,.1,.044,.022,.017),'trim',[0,.768,.335],[-.494,0,0]);
  H(knight_kite(.022,.032,.015,.004,.011),'main',[0,.774,.346],[-.494,0,0]);
  // ---------------- tail: a thick S-curve of locks
  const tl=jt(hb,'htail',TL[0]-HB[0],TL[1]-HB[1],TL[2]-HB[2]),Tl=W(tl,TL);
  {const TP=[[.58,-.225,.036],[.608,-.285,.05],[.572,-.343,.062],[.47,-.368,.067],[.35,-.35,.06],[.25,-.345,.043],[.16,-.375,.012]];
    Tl(knight_limb(TP.map(p=>[0,p[0],p[1],p[2]*.66]),26,12,{cap:3}),'hair');
    for(const [dx,dz,k,e] of [[-1,.3,.7,.03],[1,.3,.7,-.02],[-.6,-.75,.66,-.03],[.6,-.75,.66,.035]])
      Tl(knight_limb(TP.map((p,i)=>[dx*p[2]*.72+(i>4?dx*.012*(i-4):0),p[0]+(i===6?e:0),p[1]-dz*p[2]*.6,p[2]*k]),24,8,{cap:3}),'hair');
  }
  // ---------------- rider
  const torso=jt(hb,'torso',TO[0]-HB[0],TO[1]-HB[1],TO[2]-HB[2]),R=W(torso,TO);
  const SZ=.82;
  R(lth([[0,.578],[.076,.58],[.09,.598],[.086,.625],[.072,.652]],32),'main',[0,0,-.01],[0,0,0],[1,1,.92]);
  R(lth([[.066,.648],[.075,.65],[.077,.659],[.075,.668],[.066,.67]],32),'trim',[0,0,-.01],[0,0,0],[1,1,.88]);
  R(lth([[.064,.655],[.07,.69],[.08,.74],[.088,.79],[.086,.83],[.072,.862],[.048,.884],[.03,.896],[0,.9]],36),'main',[0,0,-.01],[0,0,0],[1,1,SZ]);
  R(tower(.04,.008),'trim',[0,.775,-.01+.088*SZ+.001]);
  R(chunk(.034,.03,.014,.005),'trim',[0,.659,-.01+.075*.88+.002]);
  // gorget with a gold edge
  R(lth([[.03,.912],[.04,.904],[.056,.888],[.066,.872],[.06,.868]],28),'main',[0,0,-.01]);
  R(lth([[.06,.876],[.068,.874],[.071,.867],[.066,.862],[.059,.864]],28),'trim',[0,0,-.01]);
  for(const s of [-1,1]){
    // two-tier pauldron with gold rims and studs
    const PD=[[0,.05],[.03,.046],[.05,.032],[.06,.01],[.064,-.006]],PR=[[.058,0],[.067,-.002],[.071,-.01],[.066,-.017],[.057,-.013]];
    R(lth(PD,24),'main',[s*.103,.852,-.01],[0,0,-s*.5],[1,1,1.08]);R(lth(PR,24),'trim',[s*.103,.852,-.01],[0,0,-s*.5],[1,1,1.08]);
    R(lth(PD,22),'main',[s*.122,.818,-.01],[0,0,-s*.85],[.8,.8,.9]);R(lth(PR,22),'trim',[s*.122,.818,-.01],[0,0,-s*.85],[.8,.8,.9]);
    for(const dz of [-.04,0,.04])R(ell(.006,.006,.006,8,6),'trim',[s*(.15-Math.abs(dz)*.25),.868,-.01+dz*1.05]);
    // leg: thigh, knee cop, greave, pointed sabaton in a gold stirrup
    R(knight_limb([[s*.05,.618,-.012,.046],[s*.112,.59,.025,.044],[s*.16,.525,.052,.038]],10,14,{cap:1}),'main');
    R(ell(.04,.042,.042,14,10),'main',[s*.162,.52,.055]);
    R(ell(.016,.028,.028,12,8),'trim',[s*.194,.52,.055]);R(ell(.008,.008,.008,8,6),'trim',[s*.209,.52,.055]);
    R(knight_limb([[s*.164,.515,.055,.036],[s*.177,.45,.046,.034],[s*.181,.395,.032,.028]],10,14,{cap:0}),'main');
    R(lth([[.03,-.012],[.037,-.01],[.039,0],[.037,.01],[.03,.012]],20),'trim',[s*.181,.402,.034]);
    R(ell(.03,.027,.036,14,10),'main',[s*.182,.372,.04]);
    R(knight_limb([[s*.182,.366,.04,.028],[s*.182,.36,.08,.025],[s*.182,.355,.118,.006]],10,12,{ref:[1,0,0],cap:2}),'main');
    R(tor(.036,.0055,6,18,PI),'trim',[s*.182,.35,.07]);
    R(chunk(.086,.012,.03,.004),'trim',[s*.182,.345,.07]);
  }
  // cape: a short mantle over a longer cape, both with a pointed hem and gold border
  {const cS=(u,t)=>{const s=u*2-1,w=.07+.085*t,x=s*w,y=.875-t*(.235+.05*(1-Math.abs(s)));return [x,y,-.09-Math.max(0,.8-y)*.42+x*x*2.2-.007*Math.cos(s*7.5)*t];};
    const mS=(u,t)=>{const s=u*2-1,w=.082+.04*t,x=s*w,y=.892-t*(.085+.06*(1-Math.abs(s))),k=1-Math.min(1,t/.35);return [x,y,-.104+.05*k*k-(.892-y)*.1+x*x*2.4];};
    const C=[0,.75,.6];
    for(const [S,nv,w] of [[cS,14,.0095],[mS,8,.0085]]){
      R(knight_grid(18,nv,S,false),'cloth');
      const p=[];for(let i=1;i<=12;i++)p.push([.05,i/12*.96]);for(let i=1;i<=18;i++)p.push([.05+.9*i/18,.96]);for(let i=11;i>=1;i--)p.push([.95,i/12*.96]);
      R(knight_band(S,C,p,w,.0055,.0005),'trim');}
  }
  // ---------------- helmet: smooth armet with a beaked visor, gold brow, crest and plume
  const head=jt(torso,'head',HD[0]-TO[0],HD[1]-TO[1],HD[2]-TO[2]);
  {const S=knight_helmS,C=[0,.06,0];
    add(head,knight_grid(48,22,(u,v)=>S(u*TAU,-.006+v*.127),true),'main');
    const brow=[],crest=[],rimB=[];
    for(let i=0;i<=40;i++){const th=-1.75+3.5*i/40;brow.push([th,.089-.022*Math.exp(-Math.abs(th)/.22)]);}
    add(head,knight_band(S,C,brow,.0075,.006,.0005),'trim');
    for(let i=0;i<=26;i++){const a=i/26*PI*.94+.03,y=.066+.0548*Math.cos(a);crest.push(a<PI/2?[0,y]:[PI,y]);}
    {const P=[],Nn=[];for(let i=0;i<=26;i++){const a=-.18+i/26*(PI*.5+.5),c=Math.cos(a),s=Math.sin(a),q=knight_sn(S,s>=0?0:PI,.066+.0535*c,C);
        if(c<0)break;P.push([0,q.p[1]+q.n[1]*.001,q.p[2]+q.n[2]*.001]);Nn.push([0,q.n[1],q.n[2]]);}
      const Q=[],Qn=[];for(let i=1;i<=18;i++){const q=knight_sn(S,PI,.118-i/18*.1,C);Q.push([0,q.p[1],q.p[2]-.001]);Qn.push([0,q.n[1],q.n[2]]);}
      add(head,knight_ribbon(P.reverse().concat(Q),Nn.reverse().concat(Qn),.0065,.0085),'trim');}
    for(let i=0;i<48;i++)rimB.push([i/48*TAU,.003]);
    add(head,knight_band(S,C,rimB,.0065,.0055,.0005,true),'trim');
    for(const s of [-1,1]){
      const b=S(s*PI/2,.06);add(head,lth([[.017,0],[.018,.004],[.014,.008],[.007,.012],[0,.013]],18),'trim',[b[0]-s*.002,b[1],b[2]],[0,0,-s*PI/2]);
      // glowing eye slits on the visor, just under the brow
      const q=knight_sn(S,s*.43,.066,C),e=new T.Mesh(new T.SphereGeometry(.0095,12,8),EYE[side]);
      e.position.set(q.p[0]+q.n[0]*.0015,q.p[1],q.p[2]+q.n[2]*.0015);e.rotation.set(...knight_rot(q.n,[0,1,0],s*.32));e.scale.set(1.45,.6,.5);head.add(e);
    }
    // plume: a fan of thick locks rising from the crown and sweeping back to a curl
    add(head,lth([[.016,.112],[.019,.118],[.017,.126],[.012,.132],[0,.134]],16),'trim',[0,0,-.004]);
    for(let k=-3;k<=3;k++){const a=k/3,q=a*a;
      add(head,knight_limb([[a*.006,.122,-.004,.011],[a*.024,.168-.012*q,-.012,.018],[a*.037,.196-.022*q,-.05-.004*q,.02],[a*.044,.184-.026*q,-.098,.018],[a*.047,.142-.02*q,-.132,.014],[a*.049,.108-.008*q,-.152+.01*q,.01],[a*.05,.112,-.176+.012*q,.003]],20,8,{ref:[1,0,0],sx:.8,cap:2}),'trim',[0,-.122*.32,.004*.32],[0,0,0],[1.32,1.32,1.32]);}
  }
  // ---------------- arms
  const Ra=knight_arm(add,torso,TO,'armR',[.1,.84,-.01],[.142,.73,-.04],[.152,.738,.07],[.152,.745,.105],-.6);
  const La=knight_arm(add,torso,TO,'armL',[-.1,.84,-.01],[-.142,.725,-.025],[-.1,.726,.075],[-.09,.73,.105],-.6);
  // left fist on the reins
  add(La.h,ell(.026,.025,.03,14,10),'main',[0,0,.004]);
  for(let f=0;f<4;f++)add(La.h,ell(.0095,.012,.011,8,6),'main',[(f-1.5)*.0135,-.012,.028]);
  add(La.h,ttube([[.02,.008,0],[.024,.004,.02],[.014,-.004,.032]],.0095,.008,6,6),'main');
  // ---------------- lance (runs along -y of the grip): butt, gold wrapped grip, vamplate, ivory shaft, gold collar and point
  const g=grip(null,Ra.h,-1.9),up=[PI,0,0];
  knight_fist(add,g,-1,1);
  add(g,lth([[0,-.105],[.012,-.103],[.017,-.093],[.013,-.082],[.0115,-.078],[.0115,.03],[.014,.032],[.031,.041],[.036,.05],[.03,.058],[.02,.06]],18),'trim',[0,0,0],up);
  for(let k=0;k<4;k++)add(g,tor(.0125,.0035,5,14).rotateX(PI/2),'trim',[0,.04+k*.012,0]);
  add(g,lth([[.022,.056],[.0285,.075],[.03,.1],[.0285,.15],[.024,.23],[.018,.32],[.0135,.39]],20),'main',[0,0,0],up);
  add(g,lth([[.013,.384],[.019,.388],[.021,.395],[.018,.402],[.0145,.405],[.0145,.412],[.019,.416],[.021,.423],[.017,.43],[.0165,.445],[.012,.48],[.006,.515],[0,.54]],18),'trim',[0,0,0],up);
  jt(g,'tip',0,-.54,0);
  return finish(root,side,{arch:'rider',h:1.15});
}
