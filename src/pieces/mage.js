// ---- small vector helpers (arrays [x,y,z])
function mage_n(a){const l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l];}
function mage_x(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
function mage_d(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
function mage_ma(a,b,k){return [a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];}
function mage_rz(p,a){const c=Math.cos(a),s=Math.sin(a);return [p[0]*c-p[1]*s,p[0]*s+p[1]*c,p[2]];}
// euler angles that turn local z onto zAxis and local y towards yAxis
function mage_rot(zAxis,yAxis){const z=mage_n(zAxis),x=mage_n(mage_x(yAxis,z)),y=mage_x(z,x);
  const e=new T.Euler().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(x[0],x[1],x[2]),new T.Vector3(y[0],y[1],y[2]),new T.Vector3(z[0],z[1],z[2])));return [e.x,e.y,e.z];}
// surface from a point function f(u,v) with u,v in 0..1; wrap closes it in u with a smooth seam
function mage_grid(nu,nv,f,wrap,ctr,inv){
  const pos=[],idx=[],m=[0,0,0];
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const p=f(i/nu,j/nv);pos.push(p[0],p[1],p[2]);m[0]+=p[0];m[1]+=p[1];m[2]+=p[2];}
  // face the surface away from its inside (ctr, or the middle of the surface) so it is lit from the outside
  const o=ctr||m.map(v=>v/((nu+1)*(nv+1)));let out=0;const sg=inv?-1:1;
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=3*(i*(nv+1)+j),b=a+3,c=a+3*(nv+1),A=[pos[a],pos[a+1],pos[a+2]];
    out+=mage_d(mage_x([pos[b]-A[0],pos[b+1]-A[1],pos[b+2]-A[2]],[pos[c]-A[0],pos[c+1]-A[1],pos[c+2]-A[2]]),mage_ma(A,o,-1));}
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+1,c=a+nv+1,d=c+1;if(out*sg>=0)idx.push(a,b,c,b,d,c);else idx.push(a,c,b,b,c,d);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  if(wrap){const N=g.attributes.normal;for(let j=0;j<=nv;j++){const a=j,b=nu*(nv+1)+j,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z)||1;N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l);}}
  return g;
}
// flat raised band along a path that lies on a surface. nf(p,i) = surface normal there; edges sink into the surface
function mage_ribbon(pts,nf,w,t,closed,sink){
  const U=[-1,-.7,0,.7,1],H=[-(sink||.004),t,t*1.15,t,-(sink||.004)],K=5,n=pts.length,pos=[],idx=[];
  for(let i=0;i<n;i++){const p=pts[i],a=pts[closed?(i-1+n)%n:Math.max(0,i-1)],b=pts[closed?(i+1)%n:Math.min(n-1,i+1)];
    const dA=mage_n(mage_ma(p,a,-1)),dB=mage_n(mage_ma(b,p,-1)),first=!closed&&i===0,last=!closed&&i===n-1;
    const tg=mage_n(first?dB:last?dA:[dA[0]+dB[0],dA[1]+dB[1],dA[2]+dB[2]]),m=first||last?1:1/Math.max(.5,mage_d(tg,dA));
    const B=mage_n(mage_x(tg,nf(p,i))),N=mage_x(B,tg);
    for(let k=0;k<K;k++){const q=mage_ma(mage_ma(p,B,U[k]*w*.5*m),N,H[k]);pos.push(q[0],q[1],q[2]);}}
  const m=closed?n:n-1;
  for(let i=0;i<m;i++)for(let k=0;k<K-1;k++){const a=i*K+k,b=a+1,c=((i+1)%n)*K+k,d=c+1;idx.push(a,b,c,b,d,c);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
// hanging cloth panel: rows = [[y,halfWidth],...] top to bottom, zf(x,y) = depth
function mage_panel(rows,zf,nx){
  return mage_grid(rows.length-1,nx,(u,v)=>{const r=rows[Math.round(u*(rows.length-1))],x=(v*2-1)*r[1];return [x,r[0],zf(x,r[0])];},false,[0,.4,0]);
}
// four-pointed ornament star (tall diamond with short side barbs)
function mage_star(h,w,d){return plate([[0,h],[w*.24,h*.2],[w,0],[w*.24,-h*.2],[0,-h*.85],[-w*.24,-h*.2],[-w,0],[-w*.24,h*.2]],d,d*.45);}
function mage_dia(w,h,d){return plate([[0,h],[w,0],[0,-h],[-w,0]],d,d*.45);}
// curled ornament leaf (for the fleur ornaments), lies in the xy plane, grows from the origin to the right and up
function mage_curl(s){const g=ttube([[0,0,0],[.013*s,.004*s,0],[.025*s,.022*s,0],[.027*s,.046*s,0]],.0056*s,.0016*s,8,5);g.scale(1,1,.55);return g;}
// almond leaf growing along +y from the origin, flat in z
function mage_leaf(len,wid){const g=lth([[0,0],[.3,.1],[.5,.38],[.42,.62],[.2,.86],[0,1]],6);g.scale(wid*2,len,wid*.8);return g;}
// wide sleeve: ring stations along the arm. keys = [{c,t,ru,rv,dv}] (centre, ring-plane normal, radii, drop); returns P(s,angle,offset)
function mage_sleeve(keys,ref){
  const curve=new T.CatmullRomCurve3(keys.map(k=>new T.Vector3(k.c[0],k.c[1],k.c[2]))),m=keys.length-1;
  return (s,a,off)=>{
    const x=Math.min(m-1e-6,Math.max(0,s*m)),i=Math.floor(x),f0=x-i,f=f0*f0*(3-2*f0),A=keys[i],B=keys[i+1],L=(p,q)=>p+(q-p)*f;
    const cp=curve.getPoint(Math.min(1,Math.max(0,s))),c=[cp.x,cp.y,cp.z],t=mage_n([L(A.t[0],B.t[0]),L(A.t[1],B.t[1]),L(A.t[2],B.t[2])]);
    const u=mage_n(mage_ma(ref,t,-mage_d(ref,t))),v=mage_x(t,u),sn=Math.sin(a),k=1-.5*s*s*Math.pow(Math.max(0,-sn),2);
    return mage_ma(mage_ma(c,u,(L(A.ru,B.ru)+off)*Math.cos(a)*k),v,(L(A.rv,B.rv)+off)*sn+L(A.dv,B.dv));};
}
function mage(side,arcane){
  const pal=PAL[side],add=mkAdd(pal),root=new T.Group(),body=jt(root,'body',0,0,0);
  // place a flat part at p with its face along the normal nz and its top towards up (optionally rolled in the surface)
  const put=(par,geo,pn,p,nz,up,roll,scl)=>{nz=mage_n(nz);const x=mage_n(mage_x(up,nz));let y=mage_x(nz,x);
    if(roll){const c=Math.cos(roll),s=Math.sin(roll);y=[y[0]*c-x[0]*s,y[1]*c-x[1]*s,y[2]*c-x[2]*s];}
    return add(par,geo,pn,p,mage_rot(nz,y),scl||null);};
  // ================= robe: three layered tiers of cloth over a round plinth =================
  const liningC=pal.main.map((v,i)=>i<3?v*.6:v),lining=()=>liningC;
  const SZ=.95,WY=.62;
  const R0=y=>{const u=Math.min(1,Math.max(0,1-y/WY));return .09+.112*u+.014*u*u*u*u;};
  const fold=(th,y)=>{const u=Math.max(0,1-y/WY),s=Math.sin(th),m=1-Math.exp(-s*s/.16);return 1+.075*Math.pow(u,1.3)*m*(.6*Math.cos(9*th)+.4*Math.cos(5*th+1.3));};
  const tau=y=>Math.pow(Math.min(1,Math.max(0,(.6-y)/.22)),.8);
  const hemB=th=>.11+.10*Math.pow(1-Math.abs(Math.sin(th)),1.3);
  const hemC=th=>{const s=Math.abs(Math.sin(th));return Math.min(.604,.30+.28*Math.pow(1-s,1.5)+.4*Math.exp(-s*s/.02));};
  const OFF=[0,.013,.027],HEM=[()=>0,hemB,hemC];
  const tierR=(k,th,y)=>(R0(y)+OFF[k]*tau(y)+(k?.007*Math.exp(-Math.max(0,y-HEM[k](th))/.03):0))*fold(th,y);
  const P=(r,th,y)=>[Math.sin(th)*r,y,Math.cos(th)*r*SZ];
  const outer=(th,y)=>tierR(y>=hemC(th)?2:y>=hemB(th)?1:0,th,y);
  const outerS=(th,y)=>Math.max(outer(th,y-.016),outer(th,y),outer(th,y+.016));
  const radial=p=>[p[0],.2*Math.hypot(p[0],p[2]),p[2]];
  add(body,lth([[0,0],[.222,0],[.229,.004],[.231,.012],[.227,.02],[.214,.025],[.19,.023]],56),'trim',[0,0,0],[0,0,0],[1,1,SZ]);
  add(body,mage_grid(96,9,(u,v)=>{const th=u*TAU,y=.016+v*.3;return P(tierR(0,th,y),th,y);},true),'main');
  for(const k of [1,2]){
    add(body,mage_grid(96,12,(u,v)=>{const th=u*TAU,h=HEM[k](th);
      if(v===0)return P(tierR(k,th,h+.004)-.012,th,h+.004);
      const w=(v*12-1)/11,y=h+(.612-h)*Math.pow(w,1.4);return P(tierR(k,th,y),th,y);},true),'main');
    const hp=[];for(let i=0;i<96;i++){const th=i/96*TAU,h=HEM[k](th),r=tierR(k,th,h),sl=(HEM[k](th+.02)-HEM[k](th-.02))/(.04*r),y=h+.0085*Math.min(3,Math.hypot(1,sl));hp.push(P(tierR(k,th,y),th,y));}
    add(body,mage_ribbon(hp,radial,.02,.0055,true),'trim');
  }
  // scalloped gold line and stars round the bottom of the under skirt
  {const sp=[];for(let i=0;i<96;i++){const th=i/96*TAU,y=.03+.016*Math.pow(1-Math.abs(Math.sin(4*th)),1.6);sp.push(P(tierR(0,th,y),th,y));}
   add(body,mage_ribbon(sp,radial,.0075,.0035,true),'trim');
   const st=mage_star(.03,.012,.005),stB=mage_star(.046,.015,.006),cu=mage_curl(.9);
   for(let k=0;k<8;k++){const th=k/8*TAU,big=k%4===0,y=big?.092:.074,r=tierR(0,th,y)+.003,dr=(tierR(0,th,y+.01)-tierR(0,th,y-.01))/.02;
     const nz=[Math.sin(th),-dr,Math.cos(th)],up=[Math.sin(th)*dr,1,Math.cos(th)*dr],p=P(r,th,y);
     put(body,big?stB:st,'trim',p,nz,up);
     if(big)for(const s of [-1,1])put(body,cu,'trim',[p[0],p[1]-.036,p[2]],nz,up,0,[s,1,1]);}
   for(const th of [.21,-.21,PI+.21,PI-.21]){const lp=[],top=hemB(th)+.004;for(let i=0;i<=8;i++){const y=.02+(top-.02)*i/8;lp.push(P(tierR(0,th,y),th,y));}
     add(body,mage_ribbon(lp,radial,.009,.004,false),'trim');}}
  // front and back tabard with a gold border and a tall fleur ornament
  {const TAB=[[.6,.04],[.52,.043],[.44,.046],[.36,.049],[.28,.052],[.215,.054],[.19,.03],[.165,.003]];
   const Rt=y=>R0(y)+OFF[1]*tau(y)+.02,zf=(x,y)=>SZ*Math.sqrt(Math.max(Rt(y)*Rt(y)-x*x,1e-4));
   const nrm=p=>[p[0]/Rt(p[1]),.19,Math.sqrt(Math.max(.01,1-p[0]*p[0]/(Rt(p[1])*Rt(p[1]))))],up=[0,1,-.19];
   const bp=[];for(const s of [-1,1]){const rows=s<0?TAB:TAB.slice().reverse();for(const [y,w] of rows){const x=s*Math.max(0,w-.0055),yy=y+(w<.01?.006:0);if(s>0&&w<.01)continue;bp.push([x,yy,zf(x,yy)]);}}
   const stem=mage_dia(.0095,.1,.005),tipD=mage_dia(.0135,.032,.006),cu=mage_curl(1);
   for(const ry of [0,PI]){const tb=jt(body,ry?'tabardB':'tabardF',0,0,0);tb.rotation.y=ry;
     add(tb,mage_panel(TAB,zf,8),'cloth');
     add(tb,mage_ribbon(bp,nrm,.011,.005,false,.016),'trim');
     const at=(x,y)=>[x,y,zf(x,y)+.003];
     put(tb,stem,'trim',at(0,.33),nrm(at(0,.33)),up);put(tb,tipD,'trim',at(0,.425),nrm(at(0,.425)),up);
     for(const [y,sc] of [[.245,1.5],[.3,1.2],[.356,.9]])for(const s of [-1,1])put(tb,cu,'trim',at(0,y),nrm(at(0,y)),up,0,[s*sc,sc,1]);}}
  if(arcane){ // living vines with leaves climbing the robe
    const leaf=mage_leaf(.052,.013);
    [.95,-.95,PI-.95,PI+.95].forEach((th0,q)=>{const sg=q%2?-1:1,pts=[],info=[];
      for(let i=0;i<=24;i++){const t=i/24,y=.045+t*.5,th=th0+sg*(.3*Math.sin(t*7+q*1.3)-.12*t),r=outerS(th,y)+.004;pts.push(P(r,th,y));info.push([th,y]);}
      add(body,ttube(pts,.009,.006,72,5),'green');
      for(let i=1;i<24;i+=2){const [th,y]=info[i],p=P(outerS(th,y)+.007,th,y),sd=(i>>1)%2?1:-1;
        put(body,leaf,'green',p,[Math.sin(th),.25,Math.cos(th)],[0,1,0],sd*.95+sg*.1,[1,.8+.25*((i*7)%5)/4,1]);
        if(i%4===1)put(body,leaf,'green',p,[Math.sin(th),.25,Math.cos(th)],[0,1,0],-sd*.75,[.8,.75,1]);}});
  }
  // ================= torso: gathered chest, wrapped sash, shoulder cape, cowl =================
  const torso=jt(body,'torso',0,.59,0);
  {const cp=prof([[.091,-.02],[.093,.06],[.097,.12],[.086,.165],[.06,.2],[.04,.235]]);
   add(torso,mage_grid(40,9,(u,v)=>{const th=u*TAU,y=-.02+v*.255,r=cp(y)*(1+.022*Math.cos(18*th)*Math.max(0,1-Math.abs(y-.07)/.07));return [Math.sin(th)*r,y,Math.cos(th)*r*.88];},true),'main');
   // sash: three wrapped bands, a knot and two hanging tails
   const band=[[.09,-.015],[.1,-.014],[.1045,-.006],[.1055,0],[.1045,.006],[.1,.014],[.09,.015]];
   [[.008,.05,1.01],[.03,-.07,1.035],[.052,.045,1]].forEach(([y,rz,k])=>add(torso,lth(band,44),'trim',[0,y,0],[0,0,rz],[k,1,k*.9]));
   add(torso,ell(.024,.021,.016,14,9),'trim',[-.028,.03,.096]);
   add(torso,tor(.012,.0065,6,14).rotateY(.3),'trim',[-.05,.04,.092],[0,0,.5]);
   add(torso,chunk(.032,.15,.011,.004),'trim',[-.03,-.055,.118],[-.3,0,.03]);
   add(torso,chunk(.026,.1,.01,.004),'trim',[-.052,-.03,.107],[-.26,-.2,-.12]);
   // gold placket on the chest
   for(const s of [-1,1])add(torso,ttube([[s*.015,.062,.086],[s*.015,.1,.088],[s*.014,.14,.082]],.0035,.0035,6,5),'trim');
   add(torso,mage_star(.016,.007,.004),'trim',[0,.092,.089]);}
  // shoulder cape
  const capeE=th=>{const c=Math.cos(th),s=Math.sin(th);return [.168*s,.108+.012*Math.pow(Math.max(0,c),8)-.042*Math.pow(Math.max(0,(-c-.55)/.45),1.1),(c>0?.128:.135)*c];};
  const capeP=(th,t)=>{const c=Math.cos(th),s=Math.sin(th),e=capeE(th),a=(1-t)*(1-t),b=2*t*(1-t),d=t*t;
    return [a*.05*s+b*e[0]*.97+d*e[0],a*.213+b*.209+d*e[1],a*.045*c+b*e[2]*.97+d*e[2]];};
  const capeN=p=>[p[0]/.168,.12,p[2]/.13];
  add(torso,mage_grid(72,11,(u,v)=>{const th=u*TAU;if(v===1){const e=capeE(th);return [e[0]*.93,e[1]+.005,e[2]*.93];}return capeP(th,v*1.1);},true),'cloth');
  {const hp=[],op=[];for(let i=0;i<72;i++){const th=i/72*TAU;hp.push(capeP(th,.94));op.push(capeP(th,.78+.035*Math.cos(8*th)));}
   add(torso,mage_ribbon(hp,capeN,.017,.005,true),'trim');
   add(torso,mage_ribbon(op,capeN,.0055,.003,true),'trim');
   const st=mage_star(.017,.0075,.004);
   for(let k=1;k<8;k++){const th=k/8*TAU,p=capeP(th,.7),q=capeP(th,.6);put(torso,st,'trim',mage_ma(p,mage_n(capeN(p)),.002),capeN(p),mage_ma(q,p,-1));}}
  // cowl collar lying on the cape: a V with a gold edge in front, a hanging fold at the back
  const colE=th=>{const c=Math.cos(th),s=Math.sin(th);return [.112*s,c>0?.207-.03*Math.pow(c,2.4):.207-.06*Math.pow(-c,.9),c>0?.117*c:.13*c];};
  add(torso,mage_grid(56,9,(u,v)=>{const th=u*TAU,c=Math.cos(th),s=Math.sin(th),e=colE(th),p0=[.05*s,.243,.05*c-.004],pc=[e[0]*.97,.243-(.207-e[1])*.2,e[2]*.97];
    const t=Math.min(1,v*9/8),a=(1-t)*(1-t),b=2*t*(1-t),d=t*t,w=v===1?.93:1+.025*Math.sin(t*PI*3-.4)*Math.sin(t*PI);
    return [(a*p0[0]+b*pc[0]+d*e[0])*w,a*p0[1]+b*pc[1]+d*e[1]+(v===1?.004:0),(a*p0[2]+b*pc[2]+d*e[2])*w];},true),'main');
  for(const s of [-1,1]){const e=[];for(let i=0;i<=14;i++){const p=colE(s*(-.04+i/14*1.9));e.push([p[0]*1.01,p[1]-.001,p[2]*1.01]);}add(torso,ttube(e,.0075,.003,20,6),'trim');}
  // diamond clasp
  {const D=[[0,.034],[.027,0],[0,-.034],[-.027,0]],cl=jt(torso,'clasp',0,.168,.123);cl.rotation.x=-.42;
   add(cl,plate(D,.006,.002),'main');add(cl,rim(D,.0075,.01),'trim');add(cl,mage_star(.019,.012,.005),'trim',[0,0,.005]);}
  // ================= head: narrow mask face, hood, mitre =================
  const head=jt(torso,'head',0,.175,0);head.scale.setScalar(1.08);
  add(head,cyl(.024,.03,.11,16),'main',[0,.03,.002]);
  add(head,lth([[0,.058],[.012,.06],[.024,.068],[.034,.085],[.042,.11],[.047,.14],[.049,.17],[.047,.2],[.04,.225],[0,.24]],32),'main',[0,0,.012],[0,0,0],[1,1,1.12]);
  add(head,ell(.0055,.032,.006,8,8),'main',[0,.118,.063],[-.06,0,0]);
  eyes(head,side,.153,.0625,.0195,.0088);
  // hood falling from under the mitre to the shoulders, open round the face
  {const vp=(u,v,o=0)=>{const ta=1.05-.6*v*v,th=ta+u*(TAU-2*ta),c=Math.cos(th),s=Math.sin(th),bk=(1-c)/2;
     const rx=(.057+.01*v+.055*Math.pow(v,2.5-1.1*(1-c)/2)+o)*(1+.025*v*Math.cos(7*th)),rz=(c>0?.05+.05*v*v:.062+.02*v+.045*v*v)+o;
     return [rx*s,.2-v*(.2+.045*bk),.004+rz*c];};
   add(head,mage_grid(44,12,vp,false),'main');add(head,mage_grid(44,8,(u,v)=>vp(u,v,-.004),false,null,true),lining);
   for(const u of [0,1]){const e=[];for(let i=0;i<=10;i++){const p=vp(u,i/10);e.push([p[0]*.97,p[1],p[2]+.002]);}add(head,ttube(e,.0055,.0085,14,7),'main');}}
  // mitre: two leaning panels closing in a point, gold seams, ornamented band with a front gable
  {const my=t=>.2+.205*t,mw=t=>.068*(1+.3*t)*Math.pow(Math.max(0,1-Math.pow(t,2.2)),.8),mf=t=>.062-.079*t,mb=t=>-.056+.03*t;
   add(head,mage_grid(44,14,(u,v)=>{const a=u*TAU,c=Math.cos(a);return [mw(v)*Math.sin(a),my(v),(mf(v)+mb(v))/2+(mf(v)-mb(v))/2*Math.sign(c)*Math.pow(Math.abs(c),.85)];},true),'main');
   for(const s of [-1,1]){const e=[];for(let i=0;i<=12;i++){const t=i/12;e.push([s*(mw(t)+.0005),my(t)+(i===12?.004:0),(mf(t)+mb(t))/2]);}add(head,ttube(e,.0052,.0036,24,6),'trim');}
   {const e=[],f=[];for(let i=0;i<=8;i++){const t=i/8*.97;e.push([0,my(t),mb(t)-.0005]);const t2=.5+i/8*.5;f.push([0,my(t2),mf(t2)+.0012]);}
    add(head,ttube(e,.003,.003,12,5),'trim');add(head,ttube(f,.0034,.0034,10,5),'dark');}
   add(head,lth([[.062,.168],[.0715,.168],[.0738,.172],[.0738,.178],[.0715,.181],[.0715,.199],[.0738,.202],[.0738,.208],[.0715,.212],[.062,.212]],52),'trim',[0,0,.003],[0,0,0],[1,1,.86]);
   const gab=(th,v)=>{const top=.21+.046*Math.pow(Math.max(0,1-Math.abs(th)/.62),1.15),y=.196+(top-.196)*v,r=.0732;return [Math.sin(th)*r,y,.003+Math.cos(th)*r*.86-.36*Math.max(0,y-.212)];};
   add(head,mage_grid(16,3,(u,v)=>gab((u*2-1)*.62,v),false,[0,.2,0]),'trim');
   {const e=[];for(let i=0;i<=16;i++){const p=gab((i/16*2-1)*.62,1);e.push([p[0],p[1],p[2]+.001]);}add(head,ttube(e,.0042,.0042,24,5),'trim');}
   add(head,mage_star(.014,.007,.004),'trim',[0,.222,.0685],[-.25,0,0]);
   for(let k=0;k<14;k++){const a=(k+.5)/14*TAU;if(Math.abs(Math.sin(a/2))<.2)continue;add(head,ell(.0085,.0036,.0034,8,4),'trim',[Math.sin(a)*.0722,.19,.003+Math.cos(a)*.0722*.86],[0,a,k%2?.5:-.5],null,'YXZ');}
   if(arcane){ // leaf wreath round the band and a floating gem
     const wp=[],leaf=mage_leaf(.034,.0095);for(let i=0;i<=50;i++){const a=i/48*TAU;wp.push([Math.sin(a)*.077,.213+.004*Math.sin(3*a),.003+Math.cos(a)*.077*.86]);}
     add(head,ttube(wp,.0042,.0042,60,5),'green');
     for(let k=0;k<16;k++){const a=k/16*TAU,p=[Math.sin(a)*.079,.214,.003+Math.cos(a)*.079*.86];put(head,leaf,'green',p,[Math.sin(a),.5,Math.cos(a)],[Math.cos(a),k%2?.75:-.35,-Math.sin(a)]);}
     glowPart(head,new T.OctahedronGeometry(.021,0),GLOW.green,[0,.462,-.02],[0,.5,0],[1,1.4,1]);}
  }
  // ================= arms in wide hanging sleeves =================
  const mkArm=(name,x,keys,ref,E,H,vineA)=>{
    const s=Math.sign(x),a=jt(torso,name,x,.135,0),L=p=>mage_rz(p,-s*.12);a.rotation.z=s*.12;
    const S=mage_sleeve(keys.map(k=>({c:L(k.c),t:L(mage_n(k.t)),ru:k.ru,rv:k.rv,dv:k.dv})),L(mage_n(ref)));
    add(a,mage_grid(28,14,(u,v)=>S(v,u*TAU,0),true),'main');
    add(a,mage_grid(28,8,(u,v)=>S(.35+v*.64,u*TAU,-.004),true,null,true),lining);
    add(a,mage_grid(28,2,(u,v)=>S(1-v*.07,u*TAU,-.011*v),true),'main');
    const nf=(sv)=>(p,i)=>mage_ma(S(sv,i/28*TAU,.02),p,-1);
    const b1=[],b2=[];for(let i=0;i<28;i++){b1.push(S(.955,i/28*TAU,.001));b2.push(S(.855,i/28*TAU,.001));}
    add(a,mage_ribbon(b1,nf(.955),.021,.005,true),'trim');add(a,mage_ribbon(b2,nf(.855),.006,.003,true),'trim');
    const e=L(E),h=L(H),w=mage_ma(h,mage_n(mage_ma(h,e,-1)),-.012);
    add(a,ttube([e,[(e[0]+w[0])/2,(e[1]+w[1])/2,(e[2]+w[2])/2],w],.026,.021,5,10),'main');
    if(arcane){const vp=[],leaf=mage_leaf(.042,.011);for(let i=0;i<=14;i++){const sv=.3+i/14*.63,an=vineA+.8*Math.sin(sv*9);vp.push([sv,an]);}
      add(a,ttube(vp.map(([sv,an])=>S(sv,an,.004)),.008,.0055,36,5),'green');
      for(let i=1;i<14;i+=2){const [sv,an]=vp[i],p=S(sv,an,.006);put(a,leaf,'green',p,mage_ma(S(sv,an,.03),p,-1),mage_ma(S(sv+.04,an,.006),p,-1),(i>>1)%2?1:-1);}}
    const hj=jt(a,'hand'+name.slice(3),h[0],h[1],h[2]);hj.rotation.z=-s*.12;
    return {a,h:hj};};
  // right arm: elbow bent, fist forward at sash height holding the staff upright
  const Ra=mkArm('armR',.115,[{c:[-.01,.01,0],t:[0,-1,0],ru:.05,rv:.05,dv:0},{c:[.045,-.1,-.005],t:[.2,-.55,.6],ru:.052,rv:.062,dv:-.012},
    {c:[.062,-.09,.035],t:[.28,0,.9],ru:.05,rv:.1,dv:-.062},{c:[.076,-.076,.068],t:[.3,.05,.95],ru:.048,rv:.125,dv:-.092}],[.95,0,-.32],[.05,-.11,0],[.085,-.07,.1],.4);
  // left arm: reaching down and out, open hand
  const La=mkArm('armL',-.115,[{c:[.01,.01,0],t:[0,-1,0],ru:.05,rv:.05,dv:0},{c:[-.055,-.125,0],t:[-.3,-.9,.2],ru:.058,rv:.062,dv:-.008},
    {c:[-.1,-.21,.03],t:[-.75,-.35,.55],ru:.066,rv:.115,dv:-.07}],[.59,0,.81],[-.055,-.125,0],[-.1,-.27,.05],1.7);
  // right fist wrapped round the shaft
  add(Ra.h,ell(.027,.035,.025,14,10),'main',[-.003,-.012,-.019]);
  for(let f=0;f<4;f++){const y=-.012+(f-1.5)*.0175,p=[];for(let i=0;i<=6;i++){const an=-1.85+i/6*3.6;p.push([Math.sin(an)*.0205,y,Math.cos(an)*.0205]);}
    add(Ra.h,ttube(p,.0096,.0096,10,6),'main');}
  add(Ra.h,ttube([[-.024,.004,-.014],[-.029,.019,.006],[-.016,.025,.026],[.004,.022,.03]],.0105,.0088,8,6),'main');
  // left hand, relaxed with the fingers a little curled
  La.h.rotation.set(-.35,0,.12-.3);La.h.scale.setScalar(1.22);
  add(La.h,ell(.0155,.032,.027,12,8),'main',[0,-.014,0]);
  for(let f=0;f<4;f++){const z=(f-1.5)*.0128,l=f===0||f===3?.9:1;add(La.h,ttube([[0,-.034,z],[.002,-.034-.026*l,z],[.012,-.034-.046*l,z*.9]],.0084,.0068,7,6),'main');}
  add(La.h,ttube([[.003,-.004,.021],[.008,-.028,.035],[.013,-.05,.033]],.0094,.0074,6,6),'main');
  // ================= staff: ivory shaft, gold fittings, twisted cage round a glowing orb =================
  const g=grip(null,Ra.h,PI),up=[PI,0,0],G0=.643,sy=h=>h-G0;
  add(g,cyl(.0115,.0115,.66,14),'main',[0,-sy(.52),0]);
  add(g,lth([[0,.168],[.0155,.168],[.0175,.173],[.0175,.212],[.0205,.215],[.0205,.226],[.016,.23],[.011,.236]].map(([r,h])=>[r,sy(h)]),16),'trim',[0,0,0],up);
  for(const h of [.752,.769])add(g,lth([[.011,h-.008],[.0155,h-.006],[.0172,h],[.0155,h+.006],[.011,h+.008]].map(([r,hh])=>[r,sy(hh)]),16),'trim',[0,0,0],up);
  add(g,lth([[.011,.826],[.017,.83],[.0195,.838],[.017,.846],[.013,.85],[.0125,.86],[.019,.866],[.026,.874],[.0275,.882],[.023,.889],[.015,.894],[.01,.899]].map(([r,h])=>[r,sy(h)]),20),'trim',[0,0,0],up);
  const orbH=.948;
  for(let k=0;k<6;k++){const p=[];for(let i=0;i<=10;i++){const t=i/10,r=.014+.041*Math.pow(Math.sin(PI*t),.75),an=k/6*TAU+1.5*t;p.push([Math.sin(an)*r,sy(.887+.118*t),Math.cos(an)*r]);}
    add(g,ttube(p,.0054,.0042,22,6),'trim',[0,0,0],up);}
  add(g,lth([[.008,.998],[.015,1.002],[.0175,1.009],[.015,1.017],[.009,1.024],[.0055,1.034],[.0028,1.048],[0,1.054]].map(([r,h])=>[r,sy(h)]),14),'trim',[0,0,0],up);
  const orb=glowPart(g,arcane?new T.OctahedronGeometry(.043,0).scale(.9,1.12,.9):new T.SphereGeometry(.037,20,14),arcane?GLOW.green:GLOW.gold,[0,-sy(orbH),0]);
  jt(g,'tip',0,-sy(orbH),0);
  const c=finish(root,side,{arch:'mage',h:1.17});c.userData.orb=orb;return c;
}
