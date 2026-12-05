// QUEEN / KING / ARCANE QUEEN. royal() only dispatches: each piece has its own builder below.
function royal(side,kind){return kind==='king'?royal_king(side):kind==='void'?royal_void(side):(window.QUEEN_MESH?royal_queenB(side):royal_queen(side));}

// ---------- small shared helpers (vectors are arrays [x,y,z]) ----------
function royal_n(a){const l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l];}
function royal_x(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
function royal_d(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
function royal_ma(a,b,k){return [a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];}
function royal_rz(p,a){const c=Math.cos(a),s=Math.sin(a);return [p[0]*c-p[1]*s,p[0]*s+p[1]*c,p[2]];}
// euler angles turning local z onto zAxis and local y towards yAxis
function royal_rot(zAxis,yAxis){const z=royal_n(zAxis),x=royal_n(royal_x(yAxis,z)),y=royal_x(z,x);
  const e=new T.Euler().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(x[0],x[1],x[2]),new T.Vector3(y[0],y[1],y[2]),new T.Vector3(z[0],z[1],z[2])));return [e.x,e.y,e.z];}
// sculpted surface from a point function f(u,v), u,v in 0..1. wrap = closed in u (seam normals are welded).
// The surface is wound to face away from ctr (default: its own middle); inv flips that.
function royal_grid(nu,nv,f,wrap,ctr,inv){
  const pos=[],idx=[],m=[0,0,0],W=nv+1;
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const p=f(i/nu,j/nv);pos.push(p[0],p[1],p[2]);m[0]+=p[0];m[1]+=p[1];m[2]+=p[2];}
  const o=ctr||m.map(v=>v/((nu+1)*W));let out=0;
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=3*(i*W+j),b=a+3,c=a+3*W;
    out+=royal_d(royal_x([pos[b]-pos[a],pos[b+1]-pos[a+1],pos[b+2]-pos[a+2]],[pos[c]-pos[a],pos[c+1]-pos[a+1],pos[c+2]-pos[a+2]]),[pos[a]-o[0],pos[a+1]-o[1],pos[a+2]-o[2]]);}
  const fwd=(out>=0)!==!!inv;
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*W+j,b=a+1,c=a+W,d=c+1;if(fwd)idx.push(a,b,c,b,d,c);else idx.push(a,c,b,b,c,d);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  if(wrap){const N=g.attributes.normal;for(let j=0;j<=nv;j++){const a=j,b=nu*W+j,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z)||1;N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l);}}
  return g;
}
// raised rounded band along a path lying on a surface; nf(p,i) = surface normal there. Its edges sink into the surface.
function royal_ribbon(pts,nf,w,t,closed,sink){
  const U=[-1,-.72,0,.72,1],sk=sink||.004,H=[-sk,t*.85,t,t*.85,-sk],K=5,n=pts.length,pos=[],idx=[];
  for(let i=0;i<n;i++){const p=pts[i],a=pts[closed?(i-1+n)%n:Math.max(0,i-1)],b=pts[closed?(i+1)%n:Math.min(n-1,i+1)];
    const dA=royal_n(royal_ma(p,a,-1)),dB=royal_n(royal_ma(b,p,-1)),first=!closed&&i===0,last=!closed&&i===n-1;
    const tg=royal_n(first?dB:last?dA:[dA[0]+dB[0],dA[1]+dB[1],dA[2]+dB[2]]),mi=first||last?1:1/Math.max(.5,royal_d(tg,dA));
    const B=royal_n(royal_x(tg,nf(p,i))),N=royal_x(B,tg);
    for(let k=0;k<K;k++){const q=royal_ma(royal_ma(p,B,U[k]*w*.5*mi),N,H[k]);pos.push(q[0],q[1],q[2]);}}
  const m=closed?n:n-1;
  for(let i=0;i<m;i++)for(let k=0;k<K-1;k++){const a=i*K+k,b=a+1,c=((i+1)%n)*K+k,d=c+1;idx.push(a,b,c,b,d,c);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
// four-pointed ornament star: long point up (up) and down (down), short side points (w), thickness d
function royal_star(up,down,w,d,bev){return plate([[0,up],[w*.22,up*.17],[w,0],[w*.22,-down*.17],[0,-down],[-w*.22,-down*.17],[-w,0],[-w*.22,up*.17]],d,bev===undefined?d*.45:bev);}

// ===================== QUEEN: gown with layered skirts, corset bodice, puffed sleeves, spiked crown, star sceptre =====================
function royal_queen(side){
  const pal=PAL[side],add=mkAdd(pal),root=new T.Group(),body=jt(root,'body',0,0,0);
  const cl=(v,a,b)=>Math.min(b,Math.max(a,v)),sm=t=>t*t*(3-2*t);
  // place a flat part at p, facing along nz, its top towards up
  const put=(par,geo,pn,p,nz,up,scl)=>add(par,geo,pn,p,royal_rot(nz,up),scl||null);
  // ================= skirt: underskirt + overskirt open front and back + hip drape =================
  const WY=.6;
  const R0=y=>{const u=cl(1-y/WY,0,1);return .064+.142*u+.01*u*u*u*u;};
  const dF=th=>Math.acos(Math.min(1,Math.abs(Math.cos(th))));          // angle away from the front/back axis, 0..PI/2
  const fold=(th,y)=>{const u=Math.max(0,1-y/WY),s=Math.sin(th),m=1-Math.exp(-s*s/.12);return 1+.15*u*m*(Math.pow(Math.abs(Math.sin(5.5*th)),.5)-.62+.22*Math.cos(4*th+1));};
  const tau=y=>Math.pow(cl((.6-y)/.2,0,1),.8);
  const hem1=th=>.035+.44*Math.pow(Math.max(0,1-dF(th)/.95),1.3);
  const hem2=th=>{const sn=Math.sin(th),d=dF(th-.4*sn*Math.abs(sn));return .2+.39*Math.pow(Math.cos(cl((d-.2)/1.37,0,1)*PI/2),1.3);}; // drape sweeps lowest a little behind each hip
  const OFF=[0,.014,.03],HEM=[()=>0,hem1,hem2];
  const tierR=(k,th,y)=>(R0(y)+OFF[k]*tau(y)+(k?.008*Math.exp(-Math.max(0,y-HEM[k](th))/.03):0))*fold(th,y);
  const P=(r,th,y)=>[Math.sin(th)*r,y,Math.cos(th)*r];
  const N3=th=>[Math.sin(th),.24,Math.cos(th)],U3=th=>[-.24*Math.sin(th),1,-.24*Math.cos(th)];
  const radial=p=>[p[0],.24*Math.hypot(p[0],p[2]),p[2]];
  add(body,lth([[0,0],[.25,0],[.258,.004],[.26,.012],[.256,.02],[.243,.026],[.21,.024]],64),'trim');
  add(body,royal_grid(128,8,(u,v)=>{const th=u*TAU,y=.016+v*.56;return P(tierR(0,th,y),th,y);},true),'cloth');
  for(const k of [1,2]){
    add(body,royal_grid(128,12,(u,v)=>{const th=u*TAU,h=HEM[k](th);
      if(v===0)return P(tierR(k,th,h+.004)-.011,th,h+.004);
      const w=(v*12-1)/11,y=h+(.592-h)*Math.pow(w,1.35);return P(tierR(k,th,y),th,y);},true),'main');
    const hp=[];for(let i=0;i<128;i++){const th=i/128*TAU,h=HEM[k](th),r=tierR(k,th,h),sl=(HEM[k](th+.02)-HEM[k](th-.02))/(.04*r),y=Math.min(.59,h+.0095*Math.min(3,Math.hypot(1,sl)));hp.push(P(tierR(k,th,y)+.001,th,y));}
    add(body,royal_ribbon(hp,radial,.023,.0075,true),'trim');
  }
  // ornaments: th0 = middle of the panel, k = which skirt layer they lie on
  const panel=(th0,k)=>{const pp=(a,y,off)=>{const th=th0+a/R0(y);return P(tierR(k,th,y)+(off||0),th,y);};
    return {pp,at:(geo,a,y,off)=>{const th=th0+a/R0(y);put(body,geo,'trim',pp(a,y,off||.003),N3(th),U3(th));},
      line:(pts,r0,r1,seg)=>add(body,ttube(pts.map(([a,y])=>pp(a,y,.004)),r0,r1,seg,6),'trim')};};
  for(const th0 of [0,PI]){ // centre panels: tall star, spike and a fleur of scrolls
    const C=panel(th0,0);
    C.at(royal_star(.085,.13,.036,.009),0,.375);
    C.at(royal_star(.045,.05,.019,.008),0,.232);
    C.line([[0,.27],[0,.17],[0,.062]],.0055,.0055,10);
    C.at(plate([[0,.02],[.011,0],[0,-.02],[-.011,0]],.006,.003),0,.062);
    for(const s of [-1,1]){
      C.line([[0,.072],[s*.03,.066],[s*.062,.085],[s*.079,.125],[s*.067,.16],[s*.046,.159],[s*.04,.136],[s*.052,.126]],.0098,.005,30);
      C.line([[0,.15],[s*.018,.157],[s*.034,.184],[s*.031,.211],[s*.017,.212],[s*.013,.197]],.0076,.004,18);
      C.line([[s*.1,.045],[s*.118,.055],[s*.125,.078],[s*.112,.09],[s*.103,.078]],.0065,.0036,14);
    }
  }
  for(const th0 of [1.24,-1.24,PI-1.24,PI+1.24]){ // overskirt: small star above a pair of scrolls
    const C=panel(th0,1);
    C.at(royal_star(.042,.05,.02,.009),0,.185,.004);
    for(const s of [-1,1])C.line([[0,.07],[s*.02,.068],[s*.041,.082],[s*.049,.108],[s*.039,.128],[s*.026,.123],[s*.025,.108]],.0072,.0038,18);
    C.line([[0,.145],[0,.1],[0,.07]],.0045,.0045,6);
  }
  for(const th0 of [PI/2,-PI/2]){const C=panel(th0,1);C.at(royal_star(.04,.046,.019,.009),0,.13,.004);} // one star on each side
  // ================= torso: corset bodice with a pointed waist =================
  const torso=jt(body,'torso',0,.565,0);
  const wrapA=th=>Math.atan2(Math.sin(th),Math.cos(th));
  const yb=th=>.02-.075*Math.pow(Math.max(0,1-dF(th)/.55),1.25);       // bottom edge of the bodice (V in front and at the back)
  const bp=prof([[.074,.02],[.0735,.05],[.079,.085],[.087,.12],[.088,.135],[.085,.16],[.076,.182],[.058,.2],[.03,.214]]);
  const Bq=(th,y,off)=>{const a=wrapA(th),bust=.15*(Math.exp(-(a-.45)*(a-.45)/.1)+Math.exp(-(a+.45)*(a+.45)/.1))*Math.exp(-(y-.122)*(y-.122)/.0011);
    const r=(y<.02?R0(.565+y)+OFF[2]*tau(.565+y)+.004:bp(y))*(1+bust)+(off||0),zs=1-.2*sm(cl((y-.04)/.06,0,1));return [Math.sin(th)*r,y,Math.cos(th)*r*zs];};
  const Bn=p=>[p[0],.02,p[2]*1.4];
  add(torso,royal_grid(64,18,(u,v)=>{const th=u*TAU,y0=yb(th);return Bq(th,y0+(.214-y0)*v,v===0?-.006:0);},true),'main');
  {const b1=[],b2=[];for(let i=0;i<96;i++){const th=i/96*TAU;b1.push(Bq(th,yb(th)+.009,.001));b2.push(Bq(th,yb(th)+.03,.001));}
   add(torso,royal_ribbon(b1,Bn,.018,.0065,true),'trim');add(torso,royal_ribbon(b2,Bn,.0065,.0035,true),'trim');}
  const bAt=(geo,th,y,off)=>{const p=Bq(th,y,off||.002),q=Bq(th,y+.01,off||.002),n=Bq(th,y,.03);put(torso,geo,'trim',p,royal_ma(n,p,-1),royal_ma(q,p,-1));};
  const bLine=(pts,r0,r1,seg)=>add(torso,ttube(pts.map(([th,y])=>Bq(th,y,.003)),r0,r1,seg,6),'trim');
  bAt(plate([[0,.024],[.014,0],[0,-.03],[-.014,0]],.008,.004),0,yb(0)+.012,.005);
  bAt(royal_star(.03,.036,.02,.007),PI,yb(PI)+.02,.004);
  bAt(royal_star(.05,.05,.0125,.006),0,.072);                         // corset spine
  bAt(royal_star(.017,.019,.011,.005),0,.172);                        // star on the chest
  for(const s of [-1,1]){
    bLine([[0,.136],[s*.2,.152],[s*.45,.161],[s*.72,.158],[s*.98,.172],[s*1.2,.192]],.0055,.0045,20); // sweetheart neckline
    bLine([[0,.088],[s*.22,.094],[s*.42,.108],[s*.47,.128],[s*.36,.138],[s*.27,.126]],.0052,.0028,18); // scroll under the bust
    bLine([[0,.04],[s*.28,.036],[s*.5,.052],[s*.52,.078],[s*.4,.086],[s*.33,.07]],.0048,.0026,18);     // scroll at the waist
    bLine([[s*.62,.0],[s*.78,.06],[s*.92,.11],[s*1.02,.15]],.004,.004,12);                              // side seam
  }
  // standing collar: low behind the neck, rising to a point beside each cheek, open in a V down to the neckline
  {const cA=2.72,cB=a=>{const th=PI+a,f=cl((Math.abs(a)-1.9)/(cA-1.9),0,1),r=.062+.031*f*f;return [Math.sin(th)*r,.196-.05*f*f,Math.cos(th)*r*.8];};
   const cT=a=>{const th=PI+a,pk=Math.exp(-Math.pow((Math.abs(a)-2.0)/.55,2)),r=.076+.02*pk,b=cB(a),e=Math.pow(sm(cl((cA-Math.abs(a))/.55,0,1)),.8);
     const t=[Math.sin(th)*r,.224+.05*pk,Math.cos(th)*r*.85-.005];return [b[0]+(t[0]-b[0])*e,b[1]+(t[1]-b[1])*e,b[2]+(t[2]-b[2])*e];};
   add(torso,royal_grid(56,6,(u,v)=>{const a=(u*2-1)*cA,b=cB(a),t=cT(a);return [b[0]+(t[0]-b[0])*v,b[1]+(t[1]-b[1])*v,b[2]+(t[2]-b[2])*v];},false,[0,.25,0]),'main');
   const e=[];for(let i=0;i<=56;i++)e.push(cT((i/56*2-1)*cA));add(torso,ttube(e,.007,.007,80,6),'trim');}
  // ================= head: smooth mask face, long wavy hair =================
  const head=jt(torso,'head',0,.215,0);head.scale.setScalar(1.16);
  add(head,cyl(.02,.024,.09,16),'main',[0,.012,0]);
  add(head,lth([[0,.042],[.012,.044],[.026,.054],[.038,.074],[.046,.098],[.049,.122],[.047,.146],[.039,.166],[.022,.179],[0,.183]],32),'main',[0,0,.004],[0,0,0],[1,1,1.08]);
  add(head,ell(.0055,.024,.007,8,8),'main',[0,.098,.054],[-.08,0,0]);
  eyes(head,side,.119,.0535,.0195,.0088);
  add(head,ell(.058,.062,.064,26,16),'hair',[0,.128,-.016]);
  for(const s of [-1,1]){ // locks parted in the middle, framing the face
    add(head,ttube([[s*.004,.187,.02],[s*.03,.176,.033],[s*.05,.151,.03],[s*.061,.113,.006],[s*.067,.07,-.02],[s*.07,.03,-.04]],.0135,.0095,20,8),'hair');
    add(head,ttube([[s*.006,.19,.004],[s*.036,.181,.016],[s*.058,.156,.014],[s*.068,.118,-.012],[s*.074,.075,-.032],[s*.078,.03,-.05]],.0135,.0095,20,8),'hair');
  }
  add(head,ell(.085,.155,.016,18,12),'hair',[0,-.03,-.072]);
  // one sculpted sheet of hair down the back, carved into wavy locks with scalloped ends
  {const NR=4,zb=y=>y>0?-.1+.052*Math.pow(y/.165,2):-.1-.01*Math.sin(PI*cl(-y/.2,0,1));
   const Hs=(a,v)=>{const ph=a*2.05,sw=Math.sin(v*12.5+a*1.2),rg=Math.cos(NR*PI*a+2.7*sw*Math.min(1,v*2.5)),L=(.37-.05*a*a)*(1+.06*rg),y=.186-v*L;
     const rc=.064*Math.sqrt(Math.max(.01,1-Math.pow((y-.128)/.066,2)))+.004,w=sm(cl((.11-y)/.1,0,1)),vv=cl((.06-y)/.3,0,1);
     const ax=Math.sin(ph)*rc,az=-.016-Math.cos(ph)*rc,bx=a*(.09+.03*vv)-.016*sw*v,bz=zb(y)+.06*Math.pow(Math.abs(a),3);
     const env=(.25+.75*sm(cl(v*3,0,1)))*(1-.8*Math.pow(v,6)),d=.014*rg*env,nx=Math.sin(ph)*(1-.5*w),nz=-Math.cos(ph)*(1-w)-w;
     return [ax+(bx-ax)*w+nx*d,y,az+(bz-az)*w+nz*d+.035*Math.pow(v,8)];};
   add(head,royal_grid(72,44,(u,v)=>Hs(u*2-1,v),false,[0,0,.05]),'hair');
   for(const s of [-1,1]){const e=[];for(let i=0;i<=12;i++)e.push(Hs(s,.16+i/12*.84));add(head,ttube(e,.013,.006,24,7),'hair');}}
  // ================= crown (own joint: it is knocked off on capture) =================
  {const cw=jt(head,'crown',0,.15,0),cz=-.016,cr=.0585;
   add(cw,lth([[.054,0],[.0595,.001],[.061,.007],[.0588,.012],[.0588,.028],[.062,.032],[.0605,.038],[.055,.037],[.054,0]],48),'trim',[0,0,cz]);
   for(let k=0;k<9;k++){const a=k/9*TAU,h=.05+.085*Math.pow((1+Math.cos(a))/2,1.5),q=(r,y)=>[Math.sin(a)*r,y,cz+Math.cos(a)*r];
     add(cw,ttube([q(cr,.028),q(cr+.09*h,.03+.5*h),q(cr+.3*h,.03+h)],.0115,.001,8,7),'trim');
     add(cw,ell(.011,.008,.007,8,6),'trim',q(cr+.002,.034),[0,a,0]);
     const b=a+TAU/18;add(cw,ell(.0055,.0055,.0045,8,5),'trim',[Math.sin(b)*.0615,.02,cz+Math.cos(b)*.0615],[0,b,0]);}
   add(cw,plate([[0,.019],[.011,0],[0,-.017],[-.011,0]],.006,.003),'trim',[0,.02,cz+.062]);}
  // ================= arms: puffed sleeve with gold stripes, cuff, slim forearm =================
  const puff=royal_grid(48,14,(u,v)=>{const ph=u*TAU,t=.03+v*(PI-.06),rr=1-.05*Math.pow(Math.abs(Math.cos(4*ph)),4)*Math.sin(t);return [.058*rr*Math.sin(t)*Math.sin(ph),.068*Math.cos(t),.058*rr*Math.sin(t)*Math.cos(ph)];},true,[0,0,0]);
  const mkArm=(name,s,E,H,wback)=>{
    const a=jt(torso,name,s*.105,.17,0),L=p=>royal_rz(p,-s*.12);a.rotation.z=s*.12;
    const pc=[s*.012,-.04,0];
    add(a,puff,'main',pc);
    for(let k=0;k<8;k++){const ph=k*PI/4,pts=[];for(let i=0;i<=8;i++){const t=.28+i/8*2.5;pts.push([pc[0]+.0555*Math.sin(t)*Math.sin(ph),pc[1]+.0665*Math.cos(t),.0555*Math.sin(t)*Math.cos(ph)]);}
      add(a,ttube(pts,.0056,.0056,14,5),'trim');}
    add(a,ell(.012,.006,.012,10,6),'trim',[pc[0],pc[1]+.066,0]);
    add(a,lth([[.026,-.126],[.0315,-.124],[.034,-.119],[.032,-.114],[.0315,-.102],[.0345,-.099],[.036,-.094],[.034,-.089],[.028,-.086]],28),'trim',[s*.005,-.014,0]);
    const e=L(E),h=L(H),dir=royal_n(royal_ma(h,e,-1)),w=royal_ma(h,dir,-wback),mid=p=>[(e[0]+p[0])/2,(e[1]+p[1])/2,(e[2]+p[2])/2];
    add(a,ttube([[s*.004,-.03,0],[(e[0]+s*.004)/2,(e[1]-.03)/2,e[2]/2],e],.027,.0235,6,12),'main');
    add(a,ell(.0238,.0238,.0238,12,8),'main',e);
    add(a,ttube([e,mid(w),w],.0245,.019,6,12),'main');
    const hj=jt(a,'hand'+name.slice(3),h[0],h[1],h[2]);hj.rotation.z=-s*.12;
    return {a,h:hj,w,dir};};
  const Ra=mkArm('armR',1,[.018,-.15,-.005],[.055,-.09,.1],.03);
  const La=mkArm('armL',-1,[-.018,-.15,-.005],[-.06,-.275,.035],.008);
  // bracelets
  for(const A of [Ra,La]){const c0=royal_ma(A.w,A.dir,-.022),c1=royal_ma(A.w,A.dir,-.008);add(A.a,ttube([c0,royal_ma(c0,A.dir,.007),c1],.023,.022,3,14),'trim');}
  {const c=royal_ma(La.w,La.dir,-.05),o=royal_n(royal_x(La.dir,[0,0,1]));put(La.a,royal_star(.03,.012,.011,.005),'trim',royal_ma(c,o,-.023),royal_ma([0,0,0],o,-1),royal_ma([0,0,0],La.dir,-1));}
  // right fist closed round the sceptre
  add(Ra.h,ell(.024,.031,.022,14,10),'main',[-.004,-.012,-.019]);
  for(let f=0;f<4;f++){const y=-.012+(f-1.5)*.0158,p=[];for(let i=0;i<=6;i++){const an=-1.85+i/6*3.6;p.push([Math.sin(an)*.0185,y,Math.cos(an)*.0185]);}
    add(Ra.h,ttube(p,.0086,.0086,10,6),'main');}
  add(Ra.h,ttube([[-.022,.004,-.014],[-.027,.017,.004],[-.015,.022,.022],[.003,.02,.026]],.0095,.008,8,6),'main');
  // left hand, open with the fingers slightly curled
  La.h.rotation.set(-.25,0,.12-.28);La.h.scale.setScalar(1.12);
  add(La.h,ell(.0145,.03,.025,12,8),'main',[0,-.014,0]);
  for(let f=0;f<4;f++){const z=(f-1.5)*.012,l=f===0||f===3?.88:1;add(La.h,ttube([[0,-.032,z],[.002,-.032-.026*l,z],[.011,-.032-.047*l,z*.9]],.0079,.0062,7,6),'main');}
  add(La.h,ttube([[.003,-.004,.02],[.008,-.027,.033],[.013,-.048,.031]],.0088,.007,6,6),'main');
  // ================= sceptre: ivory shaft, gold collars, four-pointed star =================
  const g=grip(null,Ra.h,PI),up=[PI,0,0],SH=.19;
  add(g,cyl(.0085,.0085,.19,14),'main',[0,-.03,0]);
  add(g,lth([[0,-.102],[.006,-.094],[.0125,-.083],[.0135,-.077],[.0105,-.071],[.0105,-.065],[.0145,-.062],[.0145,-.055],[.0085,-.052]],16),'trim',[0,0,0],up);
  for(const h of [.05,.066])add(g,lth([[.0085,h-.007],[.0125,h-.005],[.014,h],[.0125,h+.005],[.0085,h+.007]],16),'trim',[0,0,0],up);
  add(g,lth([[.0085,.1],[.013,.104],[.0155,.11],[.012,.116],[.0095,.121],[.0105,.127],[.0165,.132],[.0185,.138],[.0135,.144],[.006,.15]],16),'trim',[0,0,0],up);
  add(g,royal_star(.064,.046,.044,.008,.007),'trim',[0,-SH,0],up);
  glowPart(g,ell(.009,.009,.0135,12,8),GLOW.gold,[0,-SH,0]);
  jt(g,'tip',0,-SH,0);
  return finish(root,side,{arch:'royal',h:1.22});
}

// ===================== KING: long robe with a front panel, cloak with a V collar, chain of office, beard, cross crown, long sword =====================
function royal_king_dense(pts,step){const o=[];for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/step));for(let k=0;k<n;k++)o.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);}
  o.push(pts[pts.length-1]);return o;}
function royal_king_curve(pts,n){const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(p[0],p[1],0)),false,'centripetal'),o=[];for(let i=0;i<=n;i++){const p=c.getPoint(i/n);o.push([p.x,p.y]);}return o;}
// surface normal of a point function S(u,v), by differences
function royal_king_nrm(S,u,v,e){return royal_n(royal_x(royal_ma(S(u+e,v),S(u-e,v),-1),royal_ma(S(u,v+e),S(u,v-e),-1)));}
// faceted lozenge (flat shaded): corners up/down/±w, raised to d in the middle, d2 behind
function royal_king_gem(w,up,down,d,d2){
  const c=[[0,up,0],[w,0,0],[0,-down,0],[-w,0,0]],f=[0,0,d],b=[0,0,-(d2===undefined?d*.4:d2)],pos=[];
  for(let i=0;i<4;i++){const p=c[i],q=c[(i+1)%4];pos.push(q[0],q[1],q[2],p[0],p[1],p[2],f[0],f[1],f[2],p[0],p[1],p[2],q[0],q[1],q[2],b[0],b[1],b[2]);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g;
}
// tube swept along a curve; rad(t) -> [radius, droop]: the section is stretched towards ref by droop. The last rows turn back inside (cuff).
function royal_king_sweep(ctl,rad,ref,nu,nv){
  const c=new T.CatmullRomCurve3(ctl.map(p=>new T.Vector3(p[0],p[1],p[2])),false,'centripetal');
  const fr=t=>{const p=c.getPoint(t),g=c.getTangent(t),tn=[g.x,g.y,g.z],k=royal_d(ref,tn),D=royal_n([ref[0]-tn[0]*k,ref[1]-tn[1]*k,ref[2]-tn[2]*k]);return {p:[p.x,p.y,p.z],D,S:royal_x(tn,D)};};
  const pt=(t,ps,sc)=>{const f=fr(t),r=rad(t),e=(1+Math.cos(ps))/2,rho=r[0]*sc*(1+r[1]*e*e),a=Math.cos(ps)*rho,b=Math.sin(ps)*rho;return [f.p[0]+f.D[0]*a+f.S[0]*b,f.p[1]+f.D[1]*a+f.S[1]*b,f.p[2]+f.D[2]*a+f.S[2]*b];};
  const geo=royal_grid(nu,nv,(u,v)=>{const j=Math.round(v*nv),ps=u*TAU;return j<nv?pt(j/(nv-1),ps,1):pt(1,ps,.88);},true);
  const inner=royal_grid(nu,3,(u,v)=>{const j=Math.round(v*3),ps=u*TAU;return pt([1,.9,.75,.55][j],ps,[.885,.86,.8,.6][j]);},true,null,true);
  return {geo,inner,pt,fr};
}
function royal_king(side){
  const pal=PAL[side],add=mkAdd(pal),root=new T.Group(),body=jt(root,'body',0,0,0);
  const cl=(v,a,b)=>Math.min(b,Math.max(a,v)),sm=t=>t*t*(3-2*t),wrapA=th=>Math.atan2(Math.sin(th),Math.cos(th));
  // W: add a part whose geometry is written in piece space (y up from the board), whatever joint carries it.
  // With pos: the part is first placed at pos, facing nz, its top towards up.
  const W=(j,geo,pn,pos,nz,up,scl)=>{
    if(pos){const e=nz?royal_rot(nz,up||[0,1,0]):[0,0,0];geo.applyMatrix4(new T.Matrix4().compose(new T.Vector3(pos[0],pos[1],pos[2]),new T.Quaternion().setFromEuler(new T.Euler(e[0],e[1],e[2])),scl?new T.Vector3(scl[0],scl[1],scl[2]):new T.Vector3(1,1,1)));}
    j.updateWorldMatrix(true,false);geo.applyMatrix4(new T.Matrix4().copy(j.matrixWorld).invert());return add(j,geo,pn);};
  // raised band along a list of (u,v) on a surface S
  const rib=(j,S,out,uv,w,t,closed,off,pn)=>{const ns=[],ps=uv.map(q=>{const p=S(q[0],q[1]);let n=royal_king_nrm(S,q[0],q[1],.004);if(royal_d(n,out(p))<0)n=[-n[0],-n[1],-n[2]];ns.push(n);return royal_ma(p,n,off===undefined?.001:off);});
    return W(j,royal_ribbon(ps,(p,i)=>ns[i],w,t,closed),pn||'trim');};
  const radial=p=>[p[0],0,p[2]];
  const linC=[0,1,2].map(i=>pal.main[i]*.42+pal.dark[i]*.58).concat([pal.main[3],.6,0]),lin=()=>linC;   // shaded inside of cloak and sleeves
  // ================= robe: one surface from hem to neck (skirt on body, chest on torso) =================
  const RXp=prof([[.1,.6],[.103,.63],[.112,.67],[.12,.71],[.123,.75],[.118,.78],[.097,.805],[.06,.822],[.03,.832]]);
  const RX=y=>{if(y>=.6)return RXp(y);const u=1-y/.6;return .1+.062*u+.022*u*u*u*u;};
  const ZS=y=>y<.6?.76+.04*(1-y/.6):.76-.07*sm(cl((y-.6)/.15,0,1));
  const fold=(th,y)=>{const u=cl(1-y/.56,0,1),a=wrapA(th),m=1-Math.exp(-a*a/.5);return 1+.16*u*m*(Math.pow(Math.abs(Math.sin(3.5*th)),.7)-.6);};
  const Rb=(th,y,off)=>{const r=RX(y)*fold(th,y)+(off||0);return [Math.sin(th)*r,y,Math.cos(th)*r*ZS(y)];};
  const RbS=(th,y)=>Rb(th,y,0),pan=q=>[q[0]/RX(q[1]),q[1]];        // pan: (arc length from the front, height) -> (angle, height)
  W(body,royal_grid(96,22,(u,v)=>Rb(u*TAU,.6*Math.pow(v,1.15),0),true),'main');
  {const hp=[];for(let i=0;i<96;i++)hp.push([i/96*TAU,.021]);rib(body,RbS,radial,hp,.036,.009,true);}
  // front panel: gold outline round a raised strip that ends in a point
  {const aw=.04,yb=a=>.148+.052*Math.abs(a)/aw;
   W(body,royal_grid(8,26,(u,v)=>{const a=(u*2-1)*aw,y0=yb(a),y=y0+(.592-y0)*v;return Rb(a/RX(y),y,.0035);},false,[0,.35,0]),'main');
   rib(body,RbS,radial,royal_king_dense([[-aw,.592],[-aw,.2],[0,.148],[aw,.2],[aw,.592]],.012).map(pan),.012,.0065,false,.002);
   rib(body,RbS,radial,royal_king_dense([[0,.15],[0,.118]],.01).map(pan),.01,.006,false);
   for(const s of [-1,1])rib(body,RbS,radial,royal_king_curve([[0,.124],[s*.014,.11],[s*.034,.096],[s*.047,.077],[s*.054,.058],[s*.068,.051],[s*.125,.051],[s*.14,.042],[s*.158,.03]],44).map(pan),.0115,.0065,false);}
  // ================= torso =================
  const torso=jt(body,'torso',0,.56,0);
  W(torso,royal_grid(56,18,(u,v)=>{const y=.584+(.832-.584)*v;return Rb(u*TAU,y,v===0?-.004:0);},true),'main');
  W(torso,lth([[.03,.826],[.02,.836],[0,.838]],16),'main');
  {const ring=(y,w,t)=>{const p=[];for(let i=0;i<72;i++)p.push([i/72*TAU,y]);rib(torso,RbS,radial,p,w,t,true);};
   ring(.605,.038,.006);ring(.588,.009,.0095);ring(.622,.009,.0095);
   const bz=RX(.605)*ZS(.605);
   W(torso,plate([[0,.037],[.031,0],[0,-.037],[-.031,0]],.008,.003),'trim',[0,.605,bz+.005]);
   W(torso,royal_king_gem(.023,.028,.028,.012,0),'trim',[0,.605,bz+.011]);
   for(const s of [-1,1])rib(torso,RbS,radial,royal_king_dense([[s*.045,.628],[s*.045,.79]],.014).map(pan),.008,.005,false);
   rib(torso,RbS,radial,royal_king_dense([[-.05,.812],[0,.765],[.05,.812]],.01).map(pan),.007,.0045,false);}
  // cloak: section at height y -> [half width, z of the front edges, z of the middle of the back]
  const cSec=y=>{const k=cl((.785-y)/.145,0,1),lo=cl(1-y/.64,0,1);
    return [y>=.64?.135+.065*sm(k):.2+.012*lo,-.045+.065*sm(cl((.5-y)/.5,0,1)),y>=.64?-.088-.045*sm(k):-.133-.042*Math.pow(lo,.9)];};
  // V collar over the shoulders (cA) and the cloak's shoulder drape under it (cB); u=0 is the middle of the back
  const cA=(u,v)=>{const th=PI+u*(PI-.6),sn=Math.sin(th),cs=Math.cos(th),h=Math.pow(Math.sin(v*PI/2),.85),g=1-Math.cos(v*PI/2);
    const n=[sn*.05,.828,cs*.046-.004],r=[sn*.16,.772-.07*Math.max(0,1-Math.abs(u)/.6),cs*(cs>0?.105:.122)];
    return [n[0]+(r[0]-n[0])*h,n[1]+(r[1]-n[1])*g,n[2]+(r[2]-n[2])*h];};
  // the drape's rim follows the cloak's own section behind (so the cloak hangs from it without a step) and rises to the brooches in front
  const BA=1.703,cB=(u,v)=>{const a=u*BA,b=Math.abs(a),sg=a<0?-1:1,S=cSec(.62),h=Math.pow(Math.sin(v*PI/2),.8),g=1-Math.cos(v*PI/2);
    const q=(b<=1?b:2-b)*PI/2,x=-sg*S[0]*Math.pow(Math.sin(q),.75)*1.012,z=(S[1]+((b<=1?S[2]:.118)-S[1])*Math.pow(Math.max(0,Math.cos(q)),.75))*1.012;
    const r=[x,.62+.148*Math.pow(cl((b-1)/(BA-1),0,1),1.2),z],i=cA(cl(wrapA(Math.atan2(x,z)-PI)/(PI-.6),-1,1),.8);
    i[0]*=.93;i[2]*=.93;i[1]-=.02;
    const e=.85*sm(cl((b-BA+.25)/.25,0,1));r[0]+=(i[0]*1.07-r[0])*e;r[1]+=(i[1]-.014-r[1])*e;r[2]+=(i[2]*1.07-r[2])*e;   // the front edges close in to the brooches
    return [i[0]+(r[0]-i[0])*h,i[1]+(r[1]-i[1])*g,i[2]+(r[2]-i[2])*h];};
  const cOut=p=>[p[0],.3,p[2]];
  W(torso,royal_grid(80,14,(u,v)=>cB(u*2-1,v),false,[0,.6,0]),'main');
  W(torso,royal_grid(48,6,(u,v)=>{const p=cB((u*2-1)*.99,.25+.74*v);return [p[0]*.975,p[1]-.003,p[2]*.975];},false,[0,.6,0],true),lin);
  W(torso,royal_grid(72,10,(u,v)=>cA(u*2-1,v),false,[0,.7,0]),'main');
  {const e=[],e2=[];for(let i=0;i<=72;i++){const u=(i/72*2-1)*.985;e.push([u,.9]);e2.push([u,.72]);}
   rib(torso,cA,cOut,e,.02,.0075,false);rib(torso,cA,cOut,e2,.007,.004,false);
   for(const s of [-1,1]){const b=[];for(let i=0;i<=30;i++)b.push([s*(.95-(.95-1/BA)*i/30),.955]);rib(torso,cB,cOut,b,.017,.007,false);}}
  // brooches and the chain of office with its star
  for(const s of [-1,1]){const g=lth([[0,.013],[.008,.012],[.014,.008],[.0175,.003],[.0215,.001],[.0235,-.002],[.022,-.006],[0,-.006]],20);g.rotateX(PI/2);
    W(torso,g,'trim',[s*.089,.776,.092],[s*.3,.25,1]);}
  {const NL=11,cp=t=>{const a=2*t-1;return [a*.085,.77-.056*(1-a*a),.094+.004*(1-a*a)];};
   for(let i=0;i<NL;i++){const t=(i+.5)/NL,p=cp(t),tg=royal_n(royal_ma(cp(t+.01),cp(t-.01),-1));
     W(torso,tor(.0105,.0038,6,14),'trim',p,i%2?royal_x(tg,[0,0,1]):[0,0,1],tg,[1,1.32,1]);}
   W(torso,tor(.008,.0032,6,12),'trim',[0,.706,.098],[1,0,0],[0,1,0]);
   W(torso,royal_star(.032,.038,.024,.008),'trim',[0,.672,.097]);}
  // ================= cloak down the back (sways on the cape joint) =================
  const cape=jt(torso,'cape',0,.17,-.09);
  const cS=(a,v)=>{const y=.785*(1-v)+.004,S=cSec(y),s=Math.sin(a*PI/2),c=Math.cos(a*PI/2),x=S[0]*Math.sign(s)*Math.pow(Math.abs(s),.75),z=S[1]+(S[2]-S[1])*Math.pow(Math.max(0,c),.75);
    const w=Math.cos(a*PI*4.5+.6*Math.sin(v*5)),d=.032*sm(cl((v-.2)/.5,0,1))*Math.sign(w)*Math.pow(Math.abs(w),.75),l=Math.hypot(x,z+.03)||1;
    return [x+x/l*d,y,z+(z+.03)/l*d];};
  const capeOut=p=>[p[0],0,p[2]+.03];
  W(cape,royal_grid(72,30,(u,v)=>cS(u*2-1,v),false,[0,.4,0]),'main');
  W(cape,royal_grid(48,14,(u,v)=>{const p=cS((u*2-1)*.99,.2+.795*v),l=Math.hypot(p[0],p[2]+.03)||1;return [p[0]-p[0]/l*.005,p[1],p[2]-(p[2]+.03)/l*.005];},false,[0,.4,0],true),lin);
  {const e=[];for(let i=0;i<=22;i++)e.push([-.972,.2+.775*i/22]);for(let i=1;i<60;i++)e.push([-.972+1.944*i/60,.975]);for(let i=0;i<=22;i++)e.push([.972,.975-.775*i/22]);
   rib(cape,cS,capeOut,e,.024,.008,false);
   const e2=[];for(let i=0;i<=60;i++)e2.push([-.94+1.88*i/60,.94]);rib(cape,cS,capeOut,e2,.008,.005,false);}
  // ================= head: mask face, long hair, beard =================
  const head=jt(torso,'head',0,.185,0);head.scale.setScalar(1.14);
  add(head,cyl(.025,.027,.12,16),'main',[0,.06,0]);
  add(head,lth([[0,.098],[.014,.1],[.028,.108],[.038,.124],[.045,.145],[.048,.165],[.046,.185],[.039,.202],[.024,.213],[0,.217]],32),'main',[0,0,.004],[0,0,0],[1,1,1.08]);
  add(head,ell(.006,.022,.008,8,8),'main',[0,.135,.053],[-.08,0,0]);
  eyes(head,side,.153,.0515,.02,.009);
  add(head,ell(.057,.05,.059,24,14),'hair',[0,.168,-.006]);
  add(head,ell(.06,.06,.02,16,10),'hair',[0,.06,-.05]);
  const lock=x=>2*Math.pow(Math.abs(Math.cos(x/2)),.8)-1;           // rounded strands with sharp grooves between them
  {const Hs=(a,v)=>{const ph=a*2.25,q=1-a*a,yb=.045-.05*Math.pow(q,1.2),rg=lock(9*ph+2.8*Math.sin(v*7.5+a*3)*Math.min(1,v*2.5)),y=.2-v*(.2-yb)*(1+.05*rg*v);
     const w=sm(cl((.135-y)/.12,0,1)),r=.058+(.024+.03*q)*w+.017*rg*(.15+.85*sm(cl(v*3,0,1)));
     return [Math.sin(ph)*r,y,-Math.cos(ph)*r-.008];};
   add(head,royal_grid(96,32,(u,v)=>Hs(u*2-1,v),false,[0,.1,.03]),'hair');
   for(const s of [-1,1]){const e=[];for(let i=0;i<=10;i++)e.push(Hs(s,.1+i/10*.9));add(head,ttube(e,.013,.007,20,7),'hair');
     add(head,ttube([[s*.006,.196,.03],[s*.03,.192,.042],[s*.05,.17,.04],[s*.064,.14,.026],[s*.06,.11,.03],[s*.074,.085,.04],[s*.088,.062,.036],[s*.084,.04,.028]],.0155,.009,26,8),'hair');
     add(head,ttube([[s*.008,.198,.01],[s*.036,.196,.024],[s*.058,.176,.02],[s*.071,.142,.004],[s*.068,.112,.006],[s*.083,.086,.014],[s*.096,.062,.01],[s*.09,.04,.0]],.0155,.009,26,8),'hair');}}
  {const Bd=(a,v)=>{const ph=a*1.75,yT=.119+.042*Math.pow(Math.abs(a),1.5),y=yT+(.018-yT)*v;
     const R=.051*Math.pow(1-v,.5)*(1+.42*Math.sin(PI*v))*(1+.13*lock(9*ph+2.4*Math.sin(7*v+a))*sm(cl(v*4,0,1))*(1-.6*v*v));
     return [Math.sin(ph)*R,y,.004+.07*Math.pow(v,1.3)+Math.cos(ph)*R*1.05];};
   add(head,royal_grid(64,24,(u,v)=>Bd(u*2-1,v),false,[0,.08,0]),'hair');
   for(const s of [-1,1])add(head,ttube([[0,.124,.056],[s*.016,.121,.06],[s*.035,.111,.056],[s*.05,.102,.046],[s*.058,.11,.036]],.0098,.0045,14,7),'hair');}
  // ================= crown (own joint) =================
  {const cw=jt(head,'crown',0,.17,0),cz=-.006;
   add(cw,lth([[.054,.012],[.0605,.013],[.0625,.019],[.06,.024],[.06,.04],[.0625,.044],[.061,.05],[.055,.049],[.054,.012]],48),'trim',[0,0,cz]);
   add(cw,lth([[.057,.044],[.046,.055],[.022,.075],[.009,.092],[.0065,.1],[0,.101]],32),'trim',[0,0,cz]);
   for(let k=1;k<8;k++){const a=k/8*TAU,sn=Math.sin(a),cs=Math.cos(a);
     add(cw,royal_king_gem(.0165,.04,.02,.0065,.004),'trim',[sn*.0615,.05,cz+cs*.0615],royal_rot([sn,-.25,cs],[sn*.25,1,cs*.25]));}
   add(cw,plate([[0,.056],[.026,0],[0,-.034],[-.026,0]],.005,.002),'trim',[0,.05,cz+.063]);
   add(cw,royal_king_gem(.02,.048,.027,.009,0),'trim',[0,.05,cz+.066]);
   add(cw,plate([[-.0055,0],[.0055,0],[.004,.023],[.02,.0205],[.02,.0365],[.004,.034],[.0065,.055],[-.0065,.055],[-.004,.034],[-.02,.0365],[-.02,.0205],[-.004,.023]],.007,.002),'trim',[0,.097,cz]);}
  // ================= arms: wide sleeves with gold cuffs =================
  const mkArm=(name,s,rx,ctl,ref,rad,wrist,hand)=>{
    const a=jt(torso,name,s*.115,.185,0);a.rotation.set(rx,0,s*.12);
    const sw=royal_king_sweep(ctl,rad,ref,28,16);W(a,sw.geo,'main');W(a,sw.inner,lin);
    W(a,ell(.042,.042,.042,16,10),'main',ctl[0]);
    const c=[],f=sw.fr(.93),ns=[];for(let i=0;i<32;i++){const p=sw.pt(.93,i/32*TAU,1);c.push(p);ns.push(royal_n(royal_ma(p,f.p,-1)));}
    W(a,royal_ribbon(c.map((p,i)=>royal_ma(p,ns[i],.001)),(p,i)=>ns[i],.016,.007,true),'trim');
    const el=ctl[2];W(a,ttube([el,[(el[0]+wrist[0])/2,(el[1]+wrist[1])/2,(el[2]+wrist[2])/2],wrist],.027,.022,6,12),'main');W(a,ell(.022,.022,.022,12,8),'main',wrist);
    const h=jt(a,'hand'+name.slice(3),0,0,0);a.updateWorldMatrix(true,false);
    const lp=a.worldToLocal(new T.Vector3(hand[0],hand[1],hand[2]));h.position.copy(lp);h.quaternion.copy(a.quaternion).invert();
    return {a,h};};
  const Ra=mkArm('armR',1,-.32,[[.115,.745,0],[.136,.67,-.012],[.15,.6,-.012],[.159,.572,.035],[.165,.558,.07]],[0,-.86,-.51],t=>[.042+.017*t*t,.9*t*t],[.165,.537,.097],[.165,.53,.125]);
  const La=mkArm('armL',-1,0,[[-.115,.745,0],[-.134,.67,-.012],[-.148,.6,-.012],[-.156,.555,.006],[-.16,.525,.022]],[0,-.45,-.89],t=>[.042+.02*t*t,.6*t*t],[-.165,.474,.034],[-.166,.462,.035]);
  // right fist closed round the sword's handle
  {const k=1.2,h=Ra.h;
   add(h,ell(.024*k,.031*k,.022*k,14,10),'main',[-.004*k,-.012,-.019*k]);
   for(let f=0;f<4;f++){const y=-.012+(f-1.5)*.0158*k,p=[];for(let i=0;i<=6;i++){const an=-1.85+i/6*3.6;p.push([Math.sin(an)*.0185*k,y,Math.cos(an)*.0185*k]);}
     add(h,ttube(p,.0086*k,.0086*k,10,6),'main');}
   add(h,ttube([[-.022*k,-.012+.016*k,-.014*k],[-.027*k,-.012+.029*k,.004*k],[-.015*k,-.012+.034*k,.022*k],[.003*k,-.012+.032*k,.026*k]],.0095*k,.008*k,8,6),'main');}
  // left hand, open with the fingers slightly curled
  {const h=La.h;h.quaternion.multiply(new T.Quaternion().setFromEuler(new T.Euler(-.2,0,-.16)));h.scale.setScalar(1.32);
   add(h,ell(.0145,.03,.025,12,8),'main',[0,-.014,0]);
   for(let f=0;f<4;f++){const z=(f-1.5)*.012,l=f===0||f===3?.88:1;add(h,ttube([[0,-.032,z],[.002,-.032-.026*l,z],[.011,-.032-.047*l,z*.9]],.0079,.0062,7,6),'main');}
   add(h,ttube([[.003,-.004,.02],[.008,-.027,.033],[.013,-.048,.031]],.0088,.007,6,6),'main');}
  // ================= sword, point down on the board =================
  {const g=grip(null,Ra.h,0),TIP=-.51;
   const hp=[[0,.07]];for(let i=0;i<=22;i++){const y=.068-i*.006;hp.push([.0098+(i%2?.0017:0),y]);}hp.push([0,-.064]);
   add(g,lth(hp.reverse(),14),'main');
   add(g,lth([[.0095,.058],[.0135,.061],[.0145,.066],[.012,.071],[.008,.074]],14),'trim');
   add(g,ell(.019,.019,.019,16,12),'trim',[0,.088,0]);
   add(g,plate([[-.064,0],[-.057,.014],[-.046,.0085],[-.019,.0085],[0,.021],[.019,.0085],[.046,.0085],[.057,.014],[.064,0],[.057,-.014],[.046,-.0085],[.019,-.0085],[0,-.021],[-.019,-.0085],[-.046,-.0085],[-.057,-.014]],.012,.004),'trim',[0,-.072,0]);
   for(const s of [-1,1])add(g,royal_king_gem(.0135,.0165,.0165,.006,0),'trim',[0,-.072,s*.0095],[0,s>0?0:PI,0]);
   const ys=[-.08,-.2,-.33,-.45,-.485,TIP],ws=[.02,.019,.0175,.016,.0125,0],ts=[.0072,.007,.0065,.0058,.0045,0];
   for(const sx of [-1,1])for(const sz of [-1,1])add(g,royal_grid(1,5,(u,v)=>{const j=Math.round(v*5);return u<.5?[sx*ws[j],ys[j],0]:[0,ys[j],sz*ts[j]];},false,[0,-.3,0]),'main');
   add(g,plate([[-.0024,-.086],[.0024,-.086],[.0024,-.42],[0,-.44],[-.0024,-.42]],.0146,0),'trim');
   jt(g,'tip',0,TIP,0);}
  return finish(root,side,{arch:'royal',h:1.28});
}

// ===================== ARCANE QUEEN (kind 'void'): floating void sorceress - gown dissolving into a starry void, tall spiked crown with a floating gem, orb, ring of beads =====================
// grid surface with texture coordinates: f(u,v) -> [x,y,z,tu,tv] (used for the see-through starfield over the hem)
function royal_void_veil(nu,nv,f){
  const pos=[],uv=[],idx=[],W=nv+1;
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const p=f(i/nu,j/nv);pos.push(p[0],p[1],p[2]);uv.push(p[3],p[4]);}
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*W+j,b=a+1,c=a+W,d=c+1;idx.push(a,b,c,b,d,c);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
// open hand, palm up: fingers along +z, palm facing +y, thumb on the sx side. Returns [geometry,...]
function royal_void_hand(sx,k){
  const out=[],e=ell(.0235*k,.0105*k,.029*k,14,8);e.translate(0,0,.03*k);out.push(e);
  const w=ell(.017*k,.013*k,.016*k,12,8);w.translate(0,.001,.004*k);out.push(w);
  for(let f=0;f<4;f++){const x=(f-1.5)*.0122*k*sx,l=(f===0?.84:f===3?.9:f===1?1.04:1)*k,sp=1+.1*l;
    out.push(ttube([[x,.001,.046*k],[x*sp,.002*k,.046*k+.02*l],[x*sp*1.06,.009*k,.046*k+.037*l],[x*sp*1.08,.02*k,.046*k+.049*l]],.0074*k,.0056*k,9,7));
    const t=ell(.0056*k,.0056*k,.0056*k,7,5);t.translate(x*sp*1.08,.02*k,.046*k+.049*l);out.push(t);}
  out.push(ttube([[sx*.016*k,.001,.014*k],[sx*.031*k,.005*k,.03*k],[sx*.038*k,.013*k,.047*k],[sx*.037*k,.021*k,.06*k]],.0088*k,.0064*k,9,7));
  const t=ell(.0064*k,.0064*k,.0064*k,7,5);t.translate(sx*.037*k,.021*k,.06*k);out.push(t);
  return out;
}
function royal_void(side){
  const pal=PAL[side],add=mkAdd(pal),root=new T.Group(),body=jt(root,'body',0,0,0);
  const cl=(v,a,b)=>Math.min(b,Math.max(a,v)),sm=t=>t*t*(3-2*t);
  const put=(par,geo,pn,p,nz,up,scl)=>add(par,geo,pn,p,royal_rot(nz,up),scl||null);
  // W: add a part whose geometry is written in body space, whatever joint carries it (placed at pos, facing nz, top towards up)
  const W=(j,geo,pn,pos,nz,up,scl)=>{
    if(pos){const e=nz?royal_rot(nz,up||[0,1,0]):[0,0,0];geo.applyMatrix4(new T.Matrix4().compose(new T.Vector3(pos[0],pos[1],pos[2]),new T.Quaternion().setFromEuler(new T.Euler(e[0],e[1],e[2])),scl?new T.Vector3(scl[0],scl[1],scl[2]):new T.Vector3(1,1,1)));}
    j.updateWorldMatrix(true,false);geo.applyMatrix4(new T.Matrix4().copy(j.matrixWorld).invert());return add(j,geo,pn);};
  // ================= void fade: the gown's own colour runs into violet in rising tongues =================
  const VC=side>0?[.42,.12,.85,0,.3]:[.3,.05,.6,.1,.25],VL=side>0?[.86,.56,.95]:[.42,.16,.78];
  const tongue=th=>.235+.1*Math.pow(Math.abs(Math.sin(4*th+.4)),1.6)+.03*Math.sin(11*th+1.3);
  const voidPaint=base=>{const a=pal[base];return v=>{const k=sm(cl((tongue(Math.atan2(v.x,v.z))-v.y)/.15,0,1));
    const p=k<.45?a:VL,q=k<.45?VL:VC,t=k<.45?k/.45:(k-.45)/.55,c=[0,1,2].map(i=>p[i]+(q[i]-p[i])*t);   // through a pale lilac, so the edge glows instead of greying
    return [c[0],c[1],c[2],a[3]+(VC[3]-a[3])*k,a[4]+(VC[4]-a[4])*k,a[5]];};};
  // ================= skirt: underskirt + overskirt open front and back + hip drape (heights Y in pattern space, squeezed by SY) =================
  const WY=.6,SY=.52/.565,SR=.95;
  const R0=y=>{const u=cl(1-y/WY,0,1);return .064+.142*u+.01*u*u*u*u;};
  const dF=th=>Math.acos(Math.min(1,Math.abs(Math.cos(th))));
  const fold=(th,y)=>{const u=Math.max(0,1-y/WY),s=Math.sin(th),m=1-Math.exp(-s*s/.12);return 1+.15*u*m*(.35+.65*sm(cl(y/.16,0,1)))*(Math.pow(Math.abs(Math.sin(5.5*th)),.5)-.62+.22*Math.cos(4*th+1));};
  const tau=y=>Math.pow(cl((.6-y)/.2,0,1),.8);
  const hem1=th=>.035+.44*Math.pow(Math.max(0,1-dF(th)/.95),1.3);
  const hem2=th=>{const sn=Math.sin(th),d=dF(th-.4*sn*Math.abs(sn));return .2+.39*Math.pow(Math.cos(cl((d-.2)/1.37,0,1)*PI/2),1.3);};
  const OFF=[0,.014,.03],HEM=[()=>0,hem1,hem2];
  const tierR=(k,th,y)=>(R0(y)+OFF[k]*tau(y)+(k?.008*Math.exp(-Math.max(0,y-HEM[k](th))/.03):0))*fold(th,y);
  const P=(r,th,y)=>[Math.sin(th)*r*SR,y*SY,Math.cos(th)*r*SR];
  const N3=th=>[Math.sin(th),.24,Math.cos(th)],U3=th=>[-.24*Math.sin(th),1,-.24*Math.cos(th)];
  const radial=p=>[p[0],.24*Math.hypot(p[0],p[2]),p[2]];
  add(body,royal_grid(128,18,(u,v)=>{const th=u*TAU,y=v===0?.001:.006+(v*18-1)/17*.57;return P(tierR(0,th,y)-(v===0?.012:0),th,y);},true),voidPaint('cloth'));
  add(body,lth([[0,.02],[.12,.016],[.19,.006]],48),()=>[VC[0]*.35,VC[1]*.35,VC[2]*.35,0,.4,-1]);
  for(const k of [1,2]){
    add(body,royal_grid(128,16,(u,v)=>{const th=u*TAU,h=HEM[k](th);
      if(v===0)return P(tierR(k,th,h+.004)-.011,th,h+.004);
      const w=(v*16-1)/15,y=h+(.592-h)*Math.pow(w,1.25);return P(tierR(k,th,y),th,y);},true),voidPaint('main'));
    const hp=[];for(let i=0;i<128;i++){const th=i/128*TAU,h=HEM[k](th),r=tierR(k,th,h),sl=(HEM[k](th+.02)-HEM[k](th-.02))/(.04*r),y=Math.min(.59,h+.0095*Math.min(3,Math.hypot(1,sl)));hp.push(P(tierR(k,th,y)+.001,th,y));}
    add(body,royal_ribbon(hp,radial,.023,.0075,true),'trim');
  }
  // starfield: a see-through skin just outside each layer of the skirt, brightest at the hem
  {for(const k of [0,1,2]){const g=royal_void_veil(128,6,(u,v)=>{const th=u*TAU,VT=tongue(th)-.005,y0=Math.min(VT/SY,HEM[k](th)+(k?.012:.001)),y=y0+(VT/SY-y0)*v,p=P(tierR(k,th,y)+.0035,th,y);return [p[0],p[1],p[2],u,p[1]/VT];});
    glowPart(body,g,voidMat).renderOrder=2;}}
  const panel=(th0,k)=>{const pp=(a,y,off)=>{const th=th0+a/R0(y);return P(tierR(k,th,y)+(off||0),th,y);};
    return {pp,at:(geo,a,y,off)=>{const th=th0+a/R0(y);put(body,geo,'trim',pp(a,y,off||.003),N3(th),U3(th));},
      line:(pts,r0,r1,seg)=>add(body,ttube(pts.map(([a,y])=>pp(a,y,.004)),r0,r1,seg,6),'trim')};};
  for(const th0 of [0,PI]){
    const C=panel(th0,0);
    C.at(royal_star(.085,.13,.036,.009),0,.375);
    C.at(royal_star(.045,.05,.019,.008),0,.232);
    C.line([[0,.27],[0,.17],[0,.062]],.0055,.0055,10);
    C.at(plate([[0,.02],[.011,0],[0,-.02],[-.011,0]],.006,.003),0,.062);
    for(const s of [-1,1]){
      C.line([[0,.072],[s*.03,.066],[s*.062,.085],[s*.079,.125],[s*.067,.16],[s*.046,.159],[s*.04,.136],[s*.052,.126]],.0098,.005,30);
      C.line([[0,.15],[s*.018,.157],[s*.034,.184],[s*.031,.211],[s*.017,.212],[s*.013,.197]],.0076,.004,18);
      C.line([[s*.1,.045],[s*.118,.055],[s*.125,.078],[s*.112,.09],[s*.103,.078]],.0065,.0036,14);
    }
  }
  for(const th0 of [1.24,-1.24,PI-1.24,PI+1.24]){
    const C=panel(th0,1);
    C.at(royal_star(.042,.05,.02,.009),0,.185,.004);
    for(const s of [-1,1])C.line([[0,.07],[s*.02,.068],[s*.041,.082],[s*.049,.108],[s*.039,.128],[s*.026,.123],[s*.025,.108]],.0072,.0038,18);
    C.line([[0,.145],[0,.1],[0,.07]],.0045,.0045,6);
  }
  for(const th0 of [PI/2,-PI/2]){const C=panel(th0,1);C.at(royal_star(.04,.046,.019,.009),0,.13,.004);}
  // ring of void beads circling the hips
  {const RY=.452,RR=.172,ring=tor(RR,.0032,6,72);ring.rotateX(PI/2);glowPart(body,ring,GLOW.void,[0,RY,0]);
   for(let i=0;i<6;i++){const a=(i+.5)/6*TAU+.52;glowPart(body,new T.SphereGeometry(.0165,14,10),orbMatVoid,[Math.sin(a)*RR,RY,Math.cos(a)*RR],[0,a-PI/2,0]);}}
  // ================= torso: corset bodice with a pointed waist =================
  const TY=.52,torso=jt(body,'torso',0,TY,0);
  const wrapA=th=>Math.atan2(Math.sin(th),Math.cos(th));
  const yb=th=>.02-.075*Math.pow(Math.max(0,1-dF(th)/.55),1.25);
  const bp=prof([[.074,.02],[.0735,.05],[.079,.085],[.087,.12],[.088,.135],[.085,.16],[.076,.182],[.058,.2],[.03,.214]]);
  const Bq=(th,y,off)=>{const a=wrapA(th),bust=.15*(Math.exp(-(a-.45)*(a-.45)/.1)+Math.exp(-(a+.45)*(a+.45)/.1))*Math.exp(-(y-.122)*(y-.122)/.0011),Y=(TY+y)/SY;
    const r=(y<.02?SR*(R0(Y)+OFF[2]*tau(Y))+.006:bp(y))*(1+bust)+(off||0),zs=1-.2*sm(cl((y-.04)/.06,0,1));return [Math.sin(th)*r,y,Math.cos(th)*r*zs];};
  const Bn=p=>[p[0],.02,p[2]*1.4];
  add(torso,royal_grid(64,18,(u,v)=>{const th=u*TAU,y0=yb(th);return Bq(th,y0+(.214-y0)*v,v===0?-.006:0);},true),'main');
  {const b1=[],b2=[];for(let i=0;i<96;i++){const th=i/96*TAU;b1.push(Bq(th,yb(th)+.009,.001));b2.push(Bq(th,yb(th)+.03,.001));}
   add(torso,royal_ribbon(b1,Bn,.018,.0065,true),'trim');add(torso,royal_ribbon(b2,Bn,.0065,.0035,true),'trim');}
  const bAt=(geo,th,y,off)=>{const p=Bq(th,y,off||.002),q=Bq(th,y+.01,off||.002),n=Bq(th,y,.03);put(torso,geo,'trim',p,royal_ma(n,p,-1),royal_ma(q,p,-1));};
  const bLine=(pts,r0,r1,seg)=>add(torso,ttube(pts.map(([th,y])=>Bq(th,y,.003)),r0,r1,seg,6),'trim');
  bAt(plate([[0,.024],[.014,0],[0,-.03],[-.014,0]],.008,.004),0,yb(0)+.012,.005);
  bAt(royal_star(.03,.036,.02,.007),PI,yb(PI)+.02,.004);
  bAt(royal_star(.05,.05,.0125,.006),0,.072);
  bAt(royal_star(.017,.019,.011,.005),0,.172);
  for(const s of [-1,1]){
    bLine([[0,.136],[s*.2,.152],[s*.45,.161],[s*.72,.158],[s*.98,.172],[s*1.2,.192]],.0055,.0045,20);
    bLine([[0,.088],[s*.22,.094],[s*.42,.108],[s*.47,.128],[s*.36,.138],[s*.27,.126]],.0052,.0028,18);
    bLine([[0,.04],[s*.28,.036],[s*.5,.052],[s*.52,.078],[s*.4,.086],[s*.33,.07]],.0048,.0026,18);
    bLine([[s*.62,.0],[s*.78,.06],[s*.92,.11],[s*1.02,.15]],.004,.004,12);
  }
  // standing collar: low behind the neck, rising to a point beside each cheek
  {const cA=2.72,cB=a=>{const th=PI+a,f=cl((Math.abs(a)-1.9)/(cA-1.9),0,1),r=.062+.031*f*f;return [Math.sin(th)*r,.196-.05*f*f,Math.cos(th)*r*.8];};
   const cT=a=>{const th=PI+a,pk=Math.exp(-Math.pow((Math.abs(a)-2.0)/.55,2)),r=.076+.02*pk,b=cB(a),e=Math.pow(sm(cl((cA-Math.abs(a))/.55,0,1)),.8);
     const t=[Math.sin(th)*r,.224+.05*pk,Math.cos(th)*r*.85-.005];return [b[0]+(t[0]-b[0])*e,b[1]+(t[1]-b[1])*e,b[2]+(t[2]-b[2])*e];};
   add(torso,royal_grid(56,6,(u,v)=>{const a=(u*2-1)*cA,b=cB(a),t=cT(a);return [b[0]+(t[0]-b[0])*v,b[1]+(t[1]-b[1])*v,b[2]+(t[2]-b[2])*v];},false,[0,.25,0]),'main');
   const e=[];for(let i=0;i<=56;i++)e.push(cT((i/56*2-1)*cA));add(torso,ttube(e,.007,.007,80,6),'trim');}
  // ================= head: smooth mask face with violet eyes, long wavy hair =================
  const HS=1.16,head=jt(torso,'head',0,.21,0);head.scale.setScalar(HS);
  add(head,cyl(.02,.024,.09,16),'main',[0,.012,0]);
  add(head,lth([[0,.042],[.012,.044],[.026,.054],[.038,.074],[.046,.098],[.049,.122],[.047,.146],[.039,.166],[.022,.179],[0,.183]],32),'main',[0,0,.004],[0,0,0],[1,1,1.08]);
  add(head,ell(.0055,.024,.007,8,8),'main',[0,.098,.054],[-.08,0,0]);
  for(const s of [-1,1])glowPart(head,new T.SphereGeometry(.0088,12,8),GLOW.void,[s*.0196,.119,.0535],[0,0,0],[1.3,.75,.6]);
  add(head,ell(.058,.062,.064,26,16),'hair',[0,.128,-.016]);
  for(const s of [-1,1]){
    add(head,ttube([[s*.004,.187,.02],[s*.03,.176,.033],[s*.05,.151,.03],[s*.061,.113,.006],[s*.067,.07,-.02],[s*.07,.03,-.04]],.0135,.0095,20,8),'hair');
    add(head,ttube([[s*.006,.19,.004],[s*.036,.181,.016],[s*.058,.156,.014],[s*.068,.118,-.012],[s*.074,.075,-.032],[s*.078,.03,-.05]],.0135,.0095,20,8),'hair');
  }
  add(head,ell(.085,.155,.016,18,12),'hair',[0,-.03,-.072]);
  {const NR=4,zb=y=>y>0?-.1+.052*Math.pow(y/.165,2):-.1-.01*Math.sin(PI*cl(-y/.2,0,1));
   const Hs=(a,v)=>{const ph=a*2.05,sw=Math.sin(v*12.5+a*1.2),rg=Math.cos(NR*PI*a+2.7*sw*Math.min(1,v*2.5)),L=(.37-.05*a*a)*(1+.06*rg),y=.186-v*L;
     const rc=.064*Math.sqrt(Math.max(.01,1-Math.pow((y-.128)/.066,2)))+.004,w=sm(cl((.11-y)/.1,0,1)),vv=cl((.06-y)/.3,0,1);
     const ax=Math.sin(ph)*rc,az=-.016-Math.cos(ph)*rc,bx=a*(.09+.03*vv)-.016*sw*v,bz=zb(y)+.06*Math.pow(Math.abs(a),3);
     const env=(.25+.75*sm(cl(v*3,0,1)))*(1-.8*Math.pow(v,6)),d=.014*rg*env,nx=Math.sin(ph)*(1-.5*w),nz=-Math.cos(ph)*(1-w)-w;
     return [ax+(bx-ax)*w+nx*d,y,az+(bz-az)*w+nz*d+.035*Math.pow(v,8)];};
   add(head,royal_grid(72,44,(u,v)=>Hs(u*2-1,v),false,[0,0,.05]),'hair');
   for(const s of [-1,1]){const e=[];for(let i=0;i<=12;i++)e.push(Hs(s,.16+i/12*.84));add(head,ttube(e,.013,.006,24,7),'hair');}}
  // ================= crown (own joint): a fan of tall needles, tallest in front, with a void gem floating over the middle one =================
  {const cw=jt(head,'crown',0,.165/HS,0),cz=-.016,cr=.0585,dy=.008,NS=11;
   add(cw,lth([[.054,0],[.0595,.001],[.061,.007],[.0588,.012],[.0588,.028],[.062,.032],[.0605,.038],[.055,.037],[.054,0]],48),'trim',[0,dy,cz]);
   for(let k=0;k<NS;k++){const a=k/NS*TAU,f=(1+Math.cos(a))/2,h=k===0?.172:.1+.062*Math.pow(f,1.2),lean=k===0?.03:.3,q=(r,y)=>[Math.sin(a)*r,y+dy,cz+Math.cos(a)*r];
     add(cw,ttube([q(cr-.001,.014),q(cr+.002,.04),q(cr+lean*h*.45,.03+.5*h),q(cr+lean*h,.03+h)],k===0?.0128:.0108,.0007,12,8),'trim');
     add(cw,ell(.0125,.009,.008,10,6),'trim',q(cr+.002,.035),[0,a,0]);
     const b=a+TAU/(2*NS);add(cw,ttube([[Math.sin(b)*(cr+.002),.03+dy,cz+Math.cos(b)*(cr+.002)],[Math.sin(b)*(cr+.007),.058+dy,cz+Math.cos(b)*(cr+.007)]],.006,.0008,4,6),'trim');
     add(cw,ell(.0052,.0052,.0042,8,5),'trim',[Math.sin(b)*.0615,.02+dy,cz+Math.cos(b)*.0615],[0,b,0]);}
   add(cw,plate([[0,.026],[.0125,0],[0,-.02],[-.0125,0]],.007,.003),'trim',[0,.022+dy,cz+.062]);
   const gem=new T.OctahedronGeometry(1,0);gem.scale(.02,.029,.02);
   glowPart(cw,gem,GLOW.void,[0,.03+.172+dy+.04,cz+cr+.006]);}
  // ================= arms: puffed sleeve with gold stripes, cuff, slim forearm with bracelets, open hand held palm up =================
  const mkPuff=()=>royal_grid(48,14,(u,v)=>{const ph=u*TAU,t=.03+v*(PI-.06),rr=1-.05*Math.pow(Math.abs(Math.cos(4*ph)),4)*Math.sin(t);return [.058*rr*Math.sin(t)*Math.sin(ph),.068*Math.cos(t),.058*rr*Math.sin(t)*Math.cos(ph)];},true,[0,0,0]);
  const mkArm=(name,s,rx,H,up)=>{
    const a=jt(torso,name,s*.135,.16,0);a.rotation.set(rx,0,s*.6);
    const C=[s*.118,TY+.13,0],E=[s*.154,TY-.002,-.02],ax=royal_n([(C[0]-E[0])*.6,C[1]-E[1],(C[2]-E[2])*.6]),fz=royal_n(royal_x([1,0,0],ax));
    const Pf=(g,pn)=>W(a,g,pn,C,fz,ax);
    Pf(mkPuff(),'main');
    for(let k=0;k<8;k++){const ph=k*PI/4,pts=[];for(let i=0;i<=8;i++){const t=.28+i/8*2.5;pts.push([.0555*Math.sin(t)*Math.sin(ph),.0665*Math.cos(t),.0555*Math.sin(t)*Math.cos(ph)]);}
      Pf(ttube(pts,.0056,.0056,14,5),'trim');}
    {const g=ell(.012,.006,.012,10,6);g.translate(0,.066,0);Pf(g,'trim');}
    Pf(lth([[.026,-.1],[.0315,-.098],[.034,-.093],[.032,-.088],[.0315,-.076],[.0345,-.073],[.036,-.068],[.034,-.063],[.028,-.06]],28),'trim');
    const d=royal_n(royal_ma(H,E,-1)),w=royal_ma(H,d,-.006),mid=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2];
    W(a,ttube([C,mid(C,E),E],.027,.0235,6,12),'main');
    W(a,ell(.0238,.0238,.0238,12,8),'main',E);
    W(a,ttube([E,mid(E,w),w],.0245,.0175,6,12),'main');
    for(const [b0,b1,r] of [[.05,.03,.0215],[.062,.056,.0222],[.024,.018,.0196]]){const c0=royal_ma(w,d,-b0),c1=royal_ma(w,d,-b1);W(a,ttube([c0,mid(c0,c1),c1],r,r-.0008,3,14),'trim');}
    const n=royal_n(royal_ma(up,d,-royal_d(up,d)));
    {const o=royal_n(royal_x(n,d)),c=royal_ma(royal_ma(w,d,-.085),n,-.0235);W(a,royal_star(.03,.014,.011,.005),'trim',c,royal_ma([0,0,0],n,-1),d);}
    const hj=jt(a,'hand'+name.slice(3),0,0,0);a.updateWorldMatrix(true,false);
    hj.position.copy(a.worldToLocal(new T.Vector3(H[0],H[1],H[2])));hj.quaternion.copy(a.quaternion).invert();
    for(const g of royal_void_hand(s,1.36))W(hj,g,'main',H,d,n);
    return {a,h:hj,d,n};};
  const Ra=mkArm('armR',1,-.4,[.25,.488,.1],[-.12,1,.05]);
  const La=mkArm('armL',-1,-.5,[-.235,.535,.108],[.1,1,.02]);
  // void orb floating over the left palm; spells start from its middle (tip)
  {const o=royal_ma(royal_ma([0,0,0],La.d,.034),La.n,.094);
   glowPart(La.h,new T.SphereGeometry(.058,28,18),orbMatVoid,o,[0,-PI/2,0]);
   jt(La.h,'tip',o[0],o[1],o[2]);}
  const c=finish(root,side,{arch:'void',h:1.25});
  body.position.y=.12;
  return c;
}

// ===== baked queen: shape measured from the painted sheets, marble made in the shader, gold and folds taken from the paintings =====
function royal_qMat(side,part){
  const bake=window.QUEEN_BAKE,P=bake.parts[part],V=['F','B','L','R','T'],atlas=TX.get('queen-atlas');atlas.minFilter=T.LinearFilter;atlas.generateMipmaps=false;atlas.wrapS=atlas.wrapT=T.ClampToEdgeWrapping;
  const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.3,metalness:0,envMapIntensity:side>0?1.0:1.25});m.extensions={derivatives:true};
  const W=side>0;
  m.onBeforeCompile=sh=>{
    sh.uniforms.uAtlas={value:atlas};sh.uniforms.uASize={value:new T.Vector2(bake.AW,bake.AH)};
    sh.uniforms.uP={value:new T.Vector4(bake.S,bake.CXF,bake.CXS,bake.GY)};sh.uniforms.uT={value:new T.Vector3(bake.KT,bake.TCX,bake.TCY)};
    sh.uniforms.uStone={value:W?new T.Color(.93,.895,.82):new T.Color(.028,.022,.045)};sh.uniforms.uVein={value:W?new T.Color(.80,.58,.22):new T.Color(.34,.16,.62)};
    sh.uniforms.uTrim={value:W?new T.Color(1,.76,.33):new T.Color(.52,.30,.92)};sh.uniforms.uK={value:new T.Vector4(W?.5:.55,W?.6:.15,W?0:.12,0)};
    V.forEach((v,i)=>{sh.uniforms['uOff'+i]={value:new T.Vector2(P[v][0],P[v][1])};sh.uniforms['uRect'+i]={value:new T.Vector4(P[v][2],P[v][3],P[v][4],P[v][5])};});
    sh.vertexShader='attribute vec3 rp;attribute vec3 rn;varying vec3 vRP;varying vec3 vRN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRP=rp;vRN=rn;');
    let u='uniform sampler2D uAtlas;uniform vec2 uASize;uniform vec4 uP;uniform vec3 uT;uniform vec3 uStone;uniform vec3 uVein;uniform vec3 uTrim;uniform vec4 uK;varying vec3 vRP;varying vec3 vRN;\n';
    V.forEach((v,i)=>{u+=`uniform vec2 uOff${i};uniform vec4 uRect${i};\n`;});
    u+=`vec3 qS(vec2 px,vec2 off,vec4 rc){px=clamp(px+off,rc.xy,rc.zw);return texture2D(uAtlas,vec2(px.x/uASize.x,1.-px.y/uASize.y)).rgb;}
float qh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float qn3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(qh(i),qh(i+vec3(1,0,0)),f.x),mix(qh(i+vec3(0,1,0)),qh(i+vec3(1,1,0)),f.x),f.y),mix(mix(qh(i+vec3(0,0,1)),qh(i+vec3(1,0,1)),f.x),mix(qh(i+vec3(0,1,1)),qh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float qfbm(vec3 p){float a=.5,s=0.;for(int i=0;i<3;i++){s+=a*qn3(p);p=p*2.03+vec3(11.3,7.1,3.7);a*=.5;}return s/.875;}
float qG=0.,qV=0.;\n`;
    sh.fragmentShader=u+sh.fragmentShader.replace('#include <map_fragment>',`
      vec3 qn=normalize(vRN);vec3 qp=vRP/uP.x;
      vec2 pf=vec2(qp.x+uP.y,uP.w-qp.y),ps=vec2(uP.z-qp.z,uP.w-qp.y),pt=vec2(uT.y+qp.x*uT.x,uT.z+qp.z*uT.x);
      float wF=pow(max(qn.z,0.),2.)*2.,wB=pow(max(-qn.z,0.),2.)*2.,wL=pow(max(qn.x,0.),8.),wR=pow(max(-qn.x,0.),8.),wT=smoothstep(.72,.96,qn.y)*5.;
      float ws=wF+wB+wL+wR+wT+1e-4;
      vec3 qc=(qS(pf,uOff0,uRect0)*wF+qS(pf,uOff1,uRect1)*wB+qS(ps,uOff2,uRect2)*wL+qS(ps,uOff3,uRect3)*wR+qS(pt,uOff4,uRect4)*wT+vec3(.86,.8,.68)*1e-4)/ws;
      qG=smoothstep(.2,.38,qc.r-qc.b);float ql=dot(qc,vec3(.3,.59,.11));
      float sh1=clamp(ql/.83,.45,1.1),sh2=clamp(ql/.66,.55,1.3);
      vec3 vp=vRP*9.;vec3 vw=vp+1.5*vec3(qfbm(vp+3.1),qfbm(vp+17.7),qfbm(vp+9.2));float vn=qfbm(vw*1.25);
      qV=pow(1.-smoothstep(0.,.075,abs(vn-.5)*2.),2.)*(1.-qG);
      vec3 stone=uStone*(.92+.16*qfbm(vp*.5+5.))*mix(1.,sh1,.7);
      stone=mix(stone,uVein,qV*uK.x);
      diffuseColor.rgb=mix(stone,uTrim*sh2,qG);`)
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=max(qG*.82,qV*uK.y);')
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.26,.34,qG);')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),vN=normal;vec3 R1=cross(sy,vN),R2=cross(vN,sx);float fd=dot(sx,R1);
       float hh=qG*.005-qV*.0012;vec2 dH=vec2(dFdx(hh),dFdy(hh));vec3 gr=sign(fd)*(dH.x*R1+dH.y*R2);normal=normalize(abs(fd)*vN-gr);}`)
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uVein*qV*uK.z;');
  };
  return m;
}
function royal_qGeo(d,pivot,mirror){
  const b64=(a,w)=>{const b=atob(a),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return w===4?new Uint32Array(u.buffer):new Uint16Array(u.buffer);};
  const q=b64(d.p,2),n=q.length/3,rp=new Float32Array(q.length),pos=new Float32Array(q.length);
  for(let i=0;i<q.length;i++){const a=i%3;rp[i]=d.mn[a]+q[i]/65535*(d.mx[a]-d.mn[a]);}
  const idx=b64(d.i,d.w),g0=new T.BufferGeometry();g0.setAttribute('position',new T.BufferAttribute(rp,3));g0.setIndex(new T.BufferAttribute(idx,1));g0.computeVertexNormals();
  const rn=g0.attributes.normal.array,nor=new Float32Array(q.length),sx=mirror?-1:1;
  for(let i=0;i<n;i++){pos[i*3]=sx*(rp[i*3]-pivot[0]);pos[i*3+1]=rp[i*3+1]-pivot[1];pos[i*3+2]=rp[i*3+2]-pivot[2];nor[i*3]=sx*rn[i*3];nor[i*3+1]=rn[i*3+1];nor[i*3+2]=rn[i*3+2];}
  let ix=idx;if(mirror){ix=idx.slice();for(let i=0;i<ix.length;i+=3){const t=ix[i+1];ix[i+1]=ix[i+2];ix[i+2]=t;}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));
  g.setAttribute('rp',new T.BufferAttribute(rp,3));g.setAttribute('rn',new T.BufferAttribute(rn.slice(),3));g.setIndex(new T.BufferAttribute(ix,1));g.computeBoundingSphere();return g;
}
function royal_queenB(side){
  const D=window.QUEEN_MESH,root=new T.Group(),body=jt(root,'body',0,0,0);
  // pivots in piece space (measured off the sheets)
  const PV={body:[0,0,0],torso:[0,.655,.022],head:[0,.888,.03],crown:[0,1.005,.01],armR:[-.083,.822,-.004],handR:[-.124,.69,.09],grip:[-.143,.69,.1215],armL:[.085,.822,-.004],handL:[.157,.565,.032]};
  const rel=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const torso=jt(body,'torso',...PV.torso),head=jt(torso,'head',...rel(PV.head,PV.torso)),crown=jt(head,'crown',...rel(PV.crown,PV.head));
  // the arms hang in a mirrored frame: the game's "right arm" poses were made for an arm on the other side, the mirror keeps their sideways swings correct
  const mir=new T.Group();mir.scale.x=-1;torso.add(mir);
  const mrel=(a,b)=>[-(a[0]-b[0]),a[1]-b[1],a[2]-b[2]];
  const armR=jt(mir,'armR',...mrel(PV.armR,PV.torso)),handR=jt(armR,'handR',...mrel(PV.handR,PV.armR)),grip=jt(handR,'grip',...mrel(PV.grip,PV.handR)),tip=jt(grip,'tip',0,.149,0);
  const armL=jt(mir,'armL',...mrel(PV.armL,PV.torso)),handL=jt(armL,'handL',...mrel(PV.handL,PV.armL));
  const J={body,torso,head,crown,armR,handR,grip,armL,handL};let tris=0;
  for(const n in J){const mirror=/arm|hand|grip/.test(n),g=royal_qGeo(D[n],PV[n],mirror),m=new T.Mesh(g,royal_qMat(side,n));m.castShadow=true;m.receiveShadow=true;m.userData.baked=1;J[n].add(m);tris+=g.index.count/3;}
  eyes(head,side,.055,.046,.020,.0075);
  const r=finish(root,side,{arch:'royal',h:1.22});r.userData.tris=tris;return r;
}
