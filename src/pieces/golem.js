// ---------- golem helpers ----------
function golem_rng(seed){let s=(seed*7919+13)%2147483647;return ()=>{s=(s*16807)%2147483647;return s/2147483647;};}
// A chiselled stone block: a convex many-sided solid with softened edges.
// c = centre, r = half sizes, o = {seed, k (0 round .. 1 boxy), j (how irregular), rot, ax (reach of +x,-x,+y,-y,+z,-z faces), det}
function golem_blk(c,r,o){
  o=o||{};const R=golem_rng(o.seed||1),k=o.k==null?.25:o.k,j=o.j==null?.34:o.j,ax=o.ax||[1,1,1,1,1,1],pl=[];
  const nf=o.nf==null?2:o.nf,tl=o.tl==null?.26:o.tl;
  for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){
    const m=Math.abs(x)+Math.abs(y)+Math.abs(z);if(!m)continue;
    if(m===1){ // a main face, broken into a few shallow facets that meet in ridges
      const D=x>0?ax[0]:x<0?ax[1]:y>0?ax[2]:y<0?ax[3]:z>0?ax[4]:ax[5],u=x?[0,1,0]:[1,0,0],v=z?[0,1,0]:[0,0,1];
      const f0=R()*TAU,ou=(R()-.5)*.4,ov=(R()-.5)*.4;
      for(let q=0;q<nf;q++){const f=f0+(q+(R()-.5)*.5)*TAU/nf,t=nf>1?tl*(.55+R()*.9):0,cu=Math.cos(f)*t,cv=Math.sin(f)*t;
        let nx=x+u[0]*cu+v[0]*cv,ny=y+u[1]*cu+v[1]*cv,nz=z+u[2]*cu+v[2]*cv;const l=Math.hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l;
        pl.push([nx,ny,nz,nx*(x*D+u[0]*ou+v[0]*ov)+ny*(y*D+u[1]*ou+v[1]*ov)+nz*(z*D+u[2]*ou+v[2]*ov)]);}
      continue;}
    const jj=j*1.6;let nx=x+(R()-.5)*jj,ny=y+(R()-.5)*jj,nz=z+(R()-.5)*jj;const l=Math.hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l;
    const sx=(nx>0?ax[0]:ax[1])*Math.abs(nx),sy=(ny>0?ax[2]:ax[3])*Math.abs(ny),sz=(nz>0?ax[4]:ax[5])*Math.abs(nz);
    const E=Math.hypot(sx,sy,sz),B=sx+sy+sz,kk=k*(.65+R()*.7);
    pl.push([nx,ny,nz,E+(B-E)*Math.min(1,kk)]);
  }
  const rot=o.rot||[0,0,0],e=new T.Matrix4().makeRotationFromEuler(new T.Euler(rot[0],rot[1],rot[2])).elements;
  return {c,r,rot,pl,bev:o.bev,det:o.det==null?3:o.det,M:[e[0],e[1],e[2],e[4],e[5],e[6],e[8],e[9],e[10]],rad:Math.max(r[0],r[1],r[2])*1.9};
}
// the same block seen in its own frame (for trims that are added with the block's own position and rotation)
function golem_own(B){return [{c:[0,0,0],r:B.r,rot:[0,0,0],pl:B.pl,det:B.det,bev:B.bev,M:[1,0,0,0,1,0,0,0,1],rad:B.rad}];}
function golem_U(pl,x,y,z){let s=0;for(let i=0;i<pl.length;i++){const p=pl[i],v=(p[0]*x+p[1]*y+p[2]*z)/p[3];if(v>0){const a=v*v,b=a*a,c=b*b,q=c*b*a*a*c;s+=q*q;}}return s;}
function golem_G(B,x,y,z){const c=B.c,M=B.M,r=B.r;x-=c[0];y-=c[1];z-=c[2];if(x*x+y*y+z*z>B.rad*B.rad)return 9;
  return golem_U(B.pl,(M[0]*x+M[1]*y+M[2]*z)/r[0],(M[3]*x+M[4]*y+M[5]*z)/r[1],(M[6]*x+M[7]*y+M[8]*z)/r[2]);}
// outward direction of the block surface near a point (in the frame the block sits in)
function golem_N(B,x,y,z){const c=B.c,M=B.M,r=B.r,pl=B.pl;x-=c[0];y-=c[1];z-=c[2];
  const qx=(M[0]*x+M[1]*y+M[2]*z)/r[0],qy=(M[3]*x+M[4]*y+M[5]*z)/r[1],qz=(M[6]*x+M[7]*y+M[8]*z)/r[2];let gx=0,gy=0,gz=0,mv=0,mi=0;
  for(let i=0;i<pl.length;i++){const p=pl[i],v=(p[0]*qx+p[1]*qy+p[2]*qz)/p[3];if(v>mv){mv=v;mi=i;}if(v>0){const a=v*v,b=a*a,c=b*b,q=c*c*b*a*a,w=q*q/v/p[3];gx+=w*p[0];gy+=w*p[1];gz+=w*p[2];}}
  gx/=r[0];gy/=r[1];gz/=r[2];const nx=M[0]*gx+M[3]*gy+M[6]*gz,ny=M[1]*gx+M[4]*gy+M[7]*gz,nz=M[2]*gx+M[5]*gy+M[8]*gz,l=Math.hypot(nx,ny,nz)||1;return [nx/l,ny/l,nz/l,mi];}
// cut a flat many-cornered outline by plane number j (keeps the part with n.p <= d); every corner remembers which plane made the edge that leaves it
function golem_clip(poly,n,d,j){const out=[];
  for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=n[0]*a[0]+n[1]*a[1]+n[2]*a[2]-d,db=n[0]*b[0]+n[1]*b[1]+n[2]*b[2]-d;
    if(da<=0)out.push(a);if((da<0&&db>0)||(da>0&&db<0)){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,da<0?j:a[3]]);}}
  return out;}
// mesh of a block, in its own frame: one crisp flat plate per chiselled face, set in a little from the edges,
// joined to its neighbours by narrow bevel strips and corner pieces; a slightly smaller soft core fills any leftover gap
function golem_geo(B){
  const g0=new T.IcosahedronGeometry(1,B.det),A=g0.attributes.position,r=B.r,own=golem_own(B)[0],pl=B.pl,pos=[],nor=[],cs0=.972;
  for(let i=0;i<A.count;i++){const x=A.getX(i),y=A.getY(i),z=A.getZ(i),t=Math.pow(golem_U(pl,x,y,z),-1/60),px=x*t*r[0],py=y*t*r[1],pz=z*t*r[2];
    pos.push(px*cs0,py*cs0,pz*cs0);const n=golem_N(own,px,py,pz);nor.push(n[0],n[1],n[2]);}
  const bev=B.bev==null?.93:B.bev,ED={},CO={},NP=pl.length;
  const tri=(a,na,b,nb,c,nc)=>{ // make it face outward
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    const f=(uy*vz-uz*vy)*(na[0]+nb[0]+nc[0])+(uz*vx-ux*vz)*(na[1]+nb[1]+nc[1])+(ux*vy-uy*vx)*(na[2]+nb[2]+nc[2]);
    if(f<0){const q=b;b=c;c=q;const m=nb;nb=nc;nc=m;}
    pos.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);nor.push(na[0],na[1],na[2],nb[0],nb[1],nb[2],nc[0],nc[1],nc[2]);};
  for(let i=0;i<NP;i++){const n=pl[i],d=n[3];
    let ux,uy,uz;if(Math.abs(n[0])<.9){ux=0;uy=n[2];uz=-n[1];}else{ux=-n[2];uy=0;uz=n[0];}const ul=Math.hypot(ux,uy,uz);ux/=ul;uy/=ul;uz/=ul;
    const vx=n[1]*uz-n[2]*uy,vy=n[2]*ux-n[0]*uz,vz=n[0]*uy-n[1]*ux;let poly=[];
    for(const q of [[-3,-3],[3,-3],[3,3],[-3,3]])poly.push([n[0]*d+ux*q[0]+vx*q[1],n[1]*d+uy*q[0]+vy*q[1],n[2]*d+uz*q[0]+vz*q[1],-1]);
    for(let j=0;j<NP&&poly.length>2;j++){if(j===i)continue;const m=pl[j];if(n[0]*m[0]+n[1]*m[1]+n[2]*m[2]<.9995)poly=golem_clip(poly,m,m[3]*bev,j);}
    if(poly.length<3)continue;
    let Nx=n[0]/r[0],Ny=n[1]/r[1],Nz=n[2]/r[2];const nl=Math.hypot(Nx,Ny,Nz),N=[Nx/nl,Ny/nl,Nz/nl],K=poly.length;
    const P=poly.map(q=>[q[0]*r[0],q[1]*r[1],q[2]*r[2]]);
    for(let q=1;q<K-1;q++)tri(P[0],N,P[q],N,P[q+1],N);
    for(let q=0;q<K;q++){const j=poly[q][3],jp=poly[(q+K-1)%K][3];
      if(j>=0){const key=i<j?i*NP+j:j*NP+i;(ED[key]=ED[key]||[]).push([P[q],P[(q+1)%K],N]);}
      if(j>=0&&jp>=0&&j!==jp){const t=[i,j,jp].sort((x,y)=>x-y),key=(t[0]*NP+t[1])*NP+t[2];(CO[key]=CO[key]||[]).push([P[q],N]);}}
  }
  for(const k in ED){const e=ED[k];if(e.length!==2)continue;const a=e[0],b=e[1];tri(a[1],a[2],a[0],a[2],b[1],b[2]);tri(a[1],a[2],b[1],b[2],b[0],b[2]);}
  for(const k in CO){const c=CO[k];if(c.length===3)tri(c[0][0],c[0][1],c[1][0],c[1][1],c[2][0],c[2][1]);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));return g;
}
// where a ray leaves a group of blocks: [x,y,z,nx,ny,nz] or null
function golem_hit(S,ox,oy,oz,dx,dy,dz,tm){
  const ins=t=>{const x=ox+dx*t,y=oy+dy*t,z=oz+dz*t;for(let i=0;i<S.length;i++)if(golem_G(S[i],x,y,z)<1)return S[i];return null;};
  let t=tm,B=null;const st=.006;for(;t>0;t-=st){B=ins(t);if(B)break;}if(!B)return null;
  let lo=t,hi=t+st;for(let i=0;i<9;i++){const m=(lo+hi)/2,b=ins(m);if(b){lo=m;B=b;}else hi=m;}
  const x=ox+dx*lo,y=oy+dy*lo,z=oz+dz*lo,n=golem_N(B,x,y,z);return [x,y,z,n[0],n[1],n[2]];
}
// A flat band lying on the surface of a group of blocks. pts = [[angle round the upright axis, height],...]
function golem_strap(S,pts,w,t,o){
  o=o||{};const ax=o.c||[0,0],tm=o.tmax||.32,res=o.res||.013,closed=!!o.closed,w1=o.w1==null?w:o.w1,pointy=!!o.pointy;
  const prof=o.prof||[[1,-1],[1,.45],[.72,1],[0,1],[-.72,1],[-1,.45],[-1,-1]],sink=o.sink==null?.007:o.sink,sm=[];
  for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],m=Math.max(1,Math.ceil(Math.hypot((b[0]-a[0])*.11,b[1]-a[1])/res));
    for(let q=0;q<m;q++)sm.push([a[0]+(b[0]-a[0])*q/m,a[1]+(b[1]-a[1])*q/m]);}
  if(!closed)sm.push(pts[pts.length-1]);
  const C=sm.map(p=>golem_hit(S,ax[0],p[1],ax[1],Math.sin(p[0]),0,Math.cos(p[0]),tm)).filter(h=>h),N=C.length;if(N<2)return null;
  if(o.out)for(const h of C)o.out.push(h);
  const pos=[],idx=[],K=prof.length,sec=[];
  for(let i=0;i<N;i++){
    const h=C[i],a=C[closed?(i+N-1)%N:Math.max(0,i-1)],b=C[closed?(i+1)%N:Math.min(N-1,i+1)];
    const tx=b[0]-a[0],ty=b[1]-a[1],tz=b[2]-a[2];
    let bx=ty*h[5]-tz*h[4],by=tz*h[3]-tx*h[5],bz=tx*h[4]-ty*h[3];const bl=Math.hypot(bx,by,bz)||1;bx/=bl;by/=bl;bz/=bl;
    const u=i/(N-1);let hw=(w+(w1-w)*u)/2;if(pointy)hw*=Math.max(.1,Math.pow(Math.sin(PI*u),.45));
    const e=[];
    for(const sg of [1,-1]){const ex=h[0]+bx*hw*sg,ey=h[1]+by*hw*sg,ez=h[2]+bz*hw*sg,dl=Math.hypot(ex-ax[0],ez-ax[1])||1;
      const q=golem_hit(S,ax[0],ey,ax[1],(ex-ax[0])/dl,0,(ez-ax[1])/dl,tm);
      e.push(q&&Math.hypot(q[0]-ex,q[2]-ez)<.025?q:[ex,ey,ez,h[3],h[4],h[5]]);}
    let nx=e[0][3]+e[1][3]+2*h[3],ny=e[0][4]+e[1][4]+2*h[4],nz=e[0][5]+e[1][5]+2*h[5];const nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;
    const row=[];for(const pr of prof){const f=Math.abs(pr[0]),E=pr[0]>0?e[0]:e[1],hh=pr[1]<0?-sink:t*pr[1];
      row.push([h[0]+(E[0]-h[0])*f+nx*hh,h[1]+(E[1]-h[1])*f+ny*hh,h[2]+(E[2]-h[2])*f+nz*hh]);}
    row.n=[nx,ny,nz];sec.push(row);
  }
  for(let q=0;q<K-1;q++){const o0=pos.length/3;for(let i=0;i<N;i++){const s=sec[i];pos.push(s[q][0],s[q][1],s[q][2],s[q+1][0],s[q+1][1],s[q+1][2]);}
    const M=closed?N:N-1;for(let i=0;i<M;i++){const a=o0+i*2,b=o0+((i+1)%N)*2;idx.push(a,a+1,b,a+1,b+1,b);}}
  // make the faces look outward (matters for the glowing cracks)
  {const im=Math.floor(N/2),i1=Math.min(N-1,im+1),m=Math.floor((K-1)/2),A=sec[im][m],Bq=sec[im][m+1],Cq=sec[i1===im?im-1:i1][m],n=sec[im].n;
    const ux=Bq[0]-A[0],uy=Bq[1]-A[1],uz=Bq[2]-A[2],vx=Cq[0]-A[0],vy=Cq[1]-A[1],vz=Cq[2]-A[2];
    let d=(uy*vz-uz*vy)*n[0]+(uz*vx-ux*vz)*n[1]+(ux*vy-uy*vx)*n[2];if(i1===im)d=-d;
    if(d<0)for(let i=0;i<idx.length;i+=3){const q=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=q;}}
  if(!closed&&!pointy)for(const i of [0,N-1]){const o0=pos.length/3;for(const p of sec[i])pos.push(p[0],p[1],p[2]);for(let q=1;q<K-1;q++)idx.push(o0,o0+q,o0+q+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
// a jagged crack path in (angle,height)
function golem_crack(R,th,y,dth,dy,n){
  const p=[[th,y]],L=Math.hypot(dth*.1,dy)||1,ux=dth*.1/L,uy=dy/L,s=L/n;
  for(let i=0;i<n;i++){const a=(R()-.5)*1.25*s;th+=(ux*s-uy*a)/.1;y+=uy*s+ux*a;p.push([th,y]);}
  return p;
}
// part of a ring: a profile [[radius,height],...] swept from angle a0 to a1, with crisp edges
function golem_arc(prof,a0,a1,n,closedProf,caps){
  const pos=[],idx=[],K=prof.length,E=closedProf?K:K-1,full=Math.abs(a1-a0-TAU)<1e-6,M=full?n:n+1;
  for(let q=0;q<E;q++){const p=prof[q],p2=prof[(q+1)%K],o0=pos.length/3;
    for(let i=0;i<M;i++){const a=a0+(a1-a0)*i/n,s=Math.sin(a),c=Math.cos(a);pos.push(s*p[0],p[1],c*p[0],s*p2[0],p2[1],c*p2[0]);}
    for(let i=0;i<n;i++){const a=o0+i*2,b=o0+((i+1)%M)*2;idx.push(a,b,a+1,a+1,b,b+1);}}
  if(caps)for(const a of [a0,a1]){const o0=pos.length/3,s=Math.sin(a),c=Math.cos(a);for(const p of prof)pos.push(s*p[0],p[1],c*p[0]);for(let q=1;q<K-1;q++)idx.push(o0,o0+q,o0+q+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
// gold frame of even width inside a many-cornered outline
function golem_frame(pts,t,d){
  const n=pts.length,cx=pts.reduce((a,p)=>a+p[0],0)/n,cy=pts.reduce((a,p)=>a+p[1],0)/n,L=[];
  for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];let nx=-(b[1]-a[1]),ny=b[0]-a[0];const l=Math.hypot(nx,ny);nx/=l;ny/=l;
    if(nx*(cx-a[0])+ny*(cy-a[1])<0){nx=-nx;ny=-ny;}L.push([nx,ny,nx*a[0]+ny*a[1]+t]);}
  const inn=[];for(let i=0;i<n;i++){const A=L[(i+n-1)%n],B=L[i],det=A[0]*B[1]-A[1]*B[0];inn.push([(A[2]*B[1]-A[1]*B[2])/det,(A[0]*B[2]-A[2]*B[0])/det]);}
  const s=new T.Shape();pts.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));s.closePath();
  const h=new T.Path();inn.slice().reverse().forEach((p,i)=>i?h.lineTo(p[0],p[1]):h.moveTo(p[0],p[1]));h.closePath();s.holes.push(h);
  const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:.003,bevelSize:.003,bevelSegments:1});g.translate(0,0,-d/2);g.computeVertexNormals();return g;
}
// front of the tabard: two flat halves meeting in a raised centre ridge
function golem_ridge(w,top,sh,tip,z0,h){
  const A=[-w,top,z0],B=[-w,sh,z0],C=[0,tip,z0],M=[0,top,z0+h],Tp=[0,tip+.03,z0+h],m=p=>[-p[0],p[1],p[2]],pos=[];
  for(const t of [[A,B,Tp],[A,Tp,M],[B,C,Tp],[m(B),m(A),Tp],[Tp,m(A),M],[C,m(B),Tp]])for(const p of t)pos.push(p[0],p[1],p[2]);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g;}
function golem_quad(a,b,c,d){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([].concat(a,b,c,d),3));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();return g;}

function golem(side,arcane){
  const pal=PAL[side],add=mkAdd(pal),root=new T.Group(),body=jt(root,'body',0,0,0),SN='main',SB=pal[SN];
  const LIP=[[1,-1],[1,.6],[.9,1],[.72,1],[.64,.66],[0,.66],[-.64,.66],[-.72,1],[-.9,1],[-1,.6],[-1,-1]];
  // stone paint: darker in the seams where blocks meet; on the Arcane Rook the stone heats up near the cracks
  const stone=(hot,S,B)=>(p=>{let m=9;for(let i=0;i<S.length;i++){const b=S[i];if(b===B)continue;const g=golem_G(b,p.x,p.y,p.z);if(g<m)m=g;}
    const ao=m<1?0:Math.min(1,(Math.pow(m,.01667)-1)/.1),n=B?golem_N(B,p.x,p.y,p.z):[0,1,0,0],hs=Math.sin(n[3]*12.9898+B.c[1]*78.233+B.c[0]*37.7)*43758.5453;
    const sh=(.5+.5*ao)*(.76+.28*(.5+.5*(n[0]*.25+n[1]*.8+n[2]*.55)))*(1+(hs-Math.floor(hs)-.5)*.1);let c0=SB[0]*sh,c1=SB[1]*sh,c2=SB[2]*sh,g=0;
    if(arcane){let d2=1;for(let i=0;i<hot.length;i++){const h=hot[i],d=(h[0]-p.x)*(h[0]-p.x)+(h[1]-p.y)*(h[1]-p.y)+(h[2]-p.z)*(h[2]-p.z);if(d<d2)d2=d;}
      const f=Math.max(0,1-Math.sqrt(d2)/.03);g=f*f*(side>0?.3:.9);c0+=(1.25-c0)*g;c1+=(.42-c1)*g;c2+=(.06-c2)*g;}
    return [c0,c1,c2,SB[3]*(1-g),SB[4],SB[5]];});
  // every joint keeps the list of its own blocks; put() makes a block, remembers it and adds its mesh
  const kit=(par,hot)=>{const all=[];return {all,put:(c,r,o)=>{const B=golem_blk(c,r,o);all.push(B);add(par,golem_geo(B),stone(hot,all,B),B.c,B.rot);return B;}};};
  const gold=(par,S,pts,w,t,o,pos,rot)=>{const g=golem_strap(S,pts,w,t,o);if(g)add(par,g,'trim',pos,rot);};
  // glowing cracks: a main jagged line plus a side branch
  let crk=golem_rng(91);const EMB=()=>[1.5,.42,.04,0,.55,-1];
  const crack=(par,S,hot,th,y,dth,dy,n,wd)=>{if(!arcane)return;wd=wd||.0062;dth*=1.45;dy*=1.45;n+=2;
    const lay=(p,w)=>{let g=golem_strap(S,p,w,.0032,{pointy:1,sink:0,res:.02,prof:[[1,0],[0,1],[-1,0]],out:hot});if(g)glowPart(par,g,GLOW.lava);
      g=golem_strap(S,p,w*2.7,.0014,{pointy:1,sink:.001,res:.02,prof:[[1,-1],[.5,1],[-.5,1],[-1,-1]]});if(g)add(par,g,EMB);};
    const p=golem_crack(crk,th,y,dth,dy,n);lay(p,wd);
    const m=p[1+Math.floor(crk()*(n-1))],sg=crk()<.5?-1:1;lay(golem_crack(crk,m[0],m[1],dth*.3-sg*dy*4,dy*.3+sg*dth*.04,3),wd*.7);};

  // ================= legs: thigh, shin block, big flat foot with three toes =================
  for(const s of [-1,1]){
    const L=jt(body,s<0?'legL':'legR',s*.092,.27,0),hot=[],K=kit(L,hot),sd=s<0?10:20;
    const thigh=K.put([s*.03,-.055,0],[.094,.08,.1],{seed:sd+1,det:2});
    const shin=K.put([s*.038,-.15,.008],[.104,.075,.108],{seed:sd+2,k:.3});
    const foot=K.put([s*.04,-.228,.032],[.1,.14,.05],{seed:sd+3,k:.45,rot:[PI/2,0,0],ax:[1,1,1,1,.86,1],det:2});
    for(const dx of [-.062,0,.062])K.put([s*.04+dx,-.243,.136],[.036,.03,.046],{seed:sd+5+dx*100,k:.45,ax:[1,1,1,.9,1,1],det:2,nf:2});
    const SL=[thigh,shin];
    gold(L,SL,[[-PI,-.193],[PI,-.193]],.02,.008,{closed:1,c:[s*.036,.008]});
    gold(L,golem_own(foot),[[-PI,.035],[PI,.035]],.02,.008,{closed:1},foot.c,foot.rot);
    gold(L,SL,[[s*1.5,-.1],[s*.5,-.118],[-s*.25,-.085]],.014,.007,{c:[s*.036,.008]});
    crack(L,[thigh,shin,foot],hot,s*.9,-.16,s*.5,-.05,3);crack(L,[thigh,shin,foot],hot,PI+s*.5,-.15,s*.5,-.06,3);
    crack(L,[thigh,shin,foot],hot,s*.2,-.1,s*.5,-.085,4);crack(L,[thigh,shin,foot],hot,s*1.5,-.13,-.3,-.07,3);
    crack(L,[thigh,shin,foot],hot,PI-s*.4,-.09,s*.5,-.1,4);crack(L,[foot],hot,s*.5,-.2,-s*.5,-.03,3,.008);
  }

  // ================= torso =================
  const torso=jt(body,'torso',0,.27,0),hotT=[],KT=kit(torso,hotT),PT=arcane?stone(hotT,[],{c:[0,0,.1],r:[1,1,1],M:[1,0,0,0,1,0,0,0,1],pl:[[0,0,1,1]]}):SN;
  const pelvis=KT.put([0,.07,0],[.158,.085,.12],{seed:31,k:.5,det:2});
  const waist=KT.put([0,.14,0],[.152,.05,.12],{seed:32,k:.85,j:.1,det:2,nf:1});
  const abdo=KT.put([0,.2,.006],[.138,.115,.118],{seed:33,k:.4});
  const pecL=KT.put([-.08,.372,.055],[.1,.088,.1],{seed:34,k:.36,rot:[0,0,.1],det:2});
  const pecR=KT.put([.08,.372,.055],[.1,.088,.1],{seed:35,k:.36,rot:[0,0,-.1],det:2});
  const back=KT.put([0,.36,-.055],[.172,.105,.095],{seed:36,k:.4,det:2});
  const traps=KT.put([0,.438,-.005],[.14,.042,.1],{seed:37,k:.4,det:2});
  const ST=[pelvis,waist,abdo,pecL,pecR,back,traps];
  // hip plates (tassets) with a gold lower edge
  for(const s of [-1,1]){const B=KT.put([s*.116,.03,0],[.078,.09,.13],{seed:40+s,k:.4,rot:[0,0,s*.16]});ST.push(B);
    gold(torso,golem_own(B),[[-PI,-.056],[PI,-.056]],.018,.008,{closed:1},B.c,B.rot);}
  // belt and square buckle
  gold(torso,[pelvis,waist,abdo],[[-PI,.14],[PI,.14]],.058,.012,{closed:1,prof:LIP});
  {const bz=.134,q=[[-.05,-.042],[.05,-.042],[.05,.042],[-.05,.042]];
   add(torso,golem_frame(q,.015,.026),'trim',[0,.14,bz]);
   add(torso,golem_geo(golem_blk([0,0,0],[.04,.032,.014],{seed:5,k:.9,j:.05,det:2,tl:.25})),SN,[0,.14,bz+.004]);}
  // tabards front and back: stone slab with a gold border
  {const tb=[[-.068,.125],[.068,.125],[.068,-.048],[0,-.102],[-.068,-.048]];
   for(const z of [1,-1]){const ry=z<0?PI:0;
     add(torso,plate(tb,.022,.005),PT,[0,0,z*.126],[-.07,ry,0],null,'YXZ');
     add(torso,golem_ridge(.068,.125,-.048,-.102,.016,.008),PT,[0,0,z*.126],[-.07,ry,0],null,'YXZ');
     add(torso,golem_frame(tb,.013,.03),'trim',[0,0,z*.127],[-.07,ry,0],null,'YXZ');}}
  // gold collar ring round the neck, V on the chest and back, sternum and spine bars
  add(torso,golem_arc([[.084,.466],[.11,.466],[.117,.472],[.117,.488],[.11,.494],[.084,.494]],0,TAU,36,true),'trim');
  for(const b of [0,PI]){
    gold(torso,ST,[[b-1.05,.436],[b-.7,.432],[b,.362],[b+.7,.432],[b+1.05,.436]],.026,.01);
    gold(torso,ST,[[b,.37],[b,b?.17:.3]],.022,.01);}
  gold(torso,ST,[[-1.4,.335],[-.8,.287],[-.2,.29],[0,.304],[.2,.29],[.8,.287],[1.4,.335]],.02,.009);
  for(const s of [-1,1]){gold(torso,ST,[[s*.78,.288],[s*.66,.21],[s*.58,.168]],.017,.009);
    gold(torso,ST,[[PI+s*1.25,.37],[PI+s*.55,.27],[PI,.215]],.018,.009);}
  // cracks
  crack(torso,ST,hotT,-.2,.44,-.5,-.07,3);crack(torso,ST,hotT,.5,.36,.5,-.05,3);crack(torso,ST,hotT,-.9,.33,-.4,.06,3);crack(torso,ST,hotT,.1,.19,.3,-.05,2);
  crack(torso,ST,hotT,-1.7,.06,.25,-.07,3);crack(torso,ST,hotT,1.75,.05,-.2,-.07,3);crack(torso,ST,hotT,PI+.15,.3,.5,-.06,3);crack(torso,ST,hotT,PI-.3,.4,-.5,-.05,3);
  crack(torso,ST,hotT,-.75,.42,.45,-.1,4);crack(torso,ST,hotT,.85,.4,-.4,-.09,4);crack(torso,ST,hotT,.25,.26,-.25,-.09,3);
  crack(torso,ST,hotT,-.45,.25,.1,-.08,3);crack(torso,ST,hotT,-1.25,.07,.3,-.09,3);crack(torso,ST,hotT,1.15,.08,-.2,-.1,3);
  crack(torso,ST,hotT,-1.5,.3,.2,-.1,3);crack(torso,ST,hotT,1.6,.3,-.2,-.1,3);
  crack(torso,ST,hotT,PI-.8,.42,.5,-.12,4);crack(torso,ST,hotT,PI+.7,.4,-.35,-.14,4);crack(torso,ST,hotT,PI+.9,.09,-.3,-.1,3);crack(torso,ST,hotT,PI-1,.1,.3,-.1,3);

  // ================= head: castle turret with an eye slit =================
  const head=jt(torso,'head',0,.4,0);
  {const r=.088,a=.62,y0=.118,y1=.152,d=.02,ri=r-d,top=.172;
   add(head,golem_arc([[r,.02],[r,top]],a,TAU-a,36,false),SN);
   add(head,golem_arc([[r,.02],[r,y0]],-a,a,10,false),SN);add(head,golem_arc([[r,y1],[r,top]],-a,a,10,false),SN);
   add(head,golem_arc([[ri,y0],[ri,y1]],-a,a,10,false),'dark');
   add(head,golem_arc([[ri,y0],[r,y0]],-a,a,10,false),'dark');add(head,golem_arc([[ri,y1],[r,y1]],-a,a,10,false),'dark');
   for(const s of [-1,1]){const sn=Math.sin(s*a),cs=Math.cos(a);add(head,golem_quad([sn*ri,y0,cs*ri],[sn*r,y0,cs*r],[sn*r,y1,cs*r],[sn*ri,y1,cs*ri]),'dark');}
   eyes(head,side,(y0+y1)/2,ri+.002,.024,.0088);
   // crown: flare, wall, floor, six merlons
   add(head,golem_arc([[.082,.158],[.113,.176],[.121,.181],[.121,.212],[.118,.216],[.093,.216],[.093,.207],[0,.207]],0,TAU,48,false),SN);
   const MER=p=>{const f=Math.max(0,Math.min(1,(p.y-.222)/.024)),g=f*f;return [SB[0]+(1.5-SB[0])*g,SB[1]+(.42-SB[1])*g,SB[2]+(.04-SB[2])*g,SB[3]*(1-g),SB[4],SB[5]];};
   const mer=[[.093,.21],[.121,.21],[.121,.243],[.117,.248],[.097,.248],[.093,.243]];
   for(let q=0;q<6;q++){const c=q/6*TAU;add(head,golem_arc(mer,c-.33,c+.33,6,true,true),arcane?MER:SN);
     if(arcane){const R=golem_rng(60+q);
       glowPart(head,golem_geo(golem_blk([0,0,0],[.034,.011,.016],{seed:70+q,k:.3,j:.5,det:2})),GLOW.lava,[Math.sin(c)*.107,.252,Math.cos(c)*.107],[0,c,0]);
       for(let f=0;f<2;f++){const a2=c+(f-.5)*.3,h=.008+R()*.007;glowPart(head,new T.ConeGeometry(.0075,h,5),GLOW.lava,[Math.sin(a2)*.107,.258+h/2,Math.cos(a2)*.107]);}}}
   if(arcane)glowPart(head,golem_arc([[0,.209],[.092,.209]],0,TAU,20,false),GLOW.lava);
  }

  // ================= arms: pauldron, upper arm, forearm, big fist =================
  for(const s of [-1,1]){
    const A=jt(torso,s<0?'armL':'armR',s*.24,.33,0),hot=[],K=kit(A,hot),sd=s<0?100:200;A.rotation.z=s*.12;
    const paul=K.put([s*.002,.052,0],[.108,.058,.13],{seed:sd+1,k:.3,rot:[0,0,-s*.92],det:2});
    const upper=K.put([-s*.012,-.045,0],[.078,.1,.086],{seed:sd+2,det:2});
    const fore=K.put([-s*.01,-.2,.006],[.09,.09,.096],{seed:sd+3,k:.25,det:2});
    gold(A,golem_own(paul),[[-PI,.012],[PI,.012]],.03,.012,{closed:1},paul.c,paul.rot);
    const SA=[upper,fore];
    gold(A,SA,[[-PI,-.125],[PI,-.125]],.03,.011,{closed:1,c:[-s*.011,.003]});
    gold(A,SA,[[-PI,-.265],[PI,-.265]],.026,.011,{closed:1,c:[-s*.01,.006]});
    // fist: knuckles down, back of the hand outward, fingers curled in, thumb across the front
    const palm=K.put([-s*.008,-.322,.012],[.068,.062,.09],{seed:sd+4,k:.45});
    for(let f=0;f<4;f++){const z=.012+(f-1.5)*.0425;
      K.put([s*.034,-.362,z],[.037,.04,.0235],{seed:sd+10+f,k:.7,j:.15,det:2,nf:1});
      K.put([-s*.036,-.357,z],[.038,.036,.0235],{seed:sd+20+f,k:.7,j:.15,det:2,nf:1});}
    K.put([-s*.02,-.338,.106],[.05,.034,.028],{seed:sd+30,k:.6,rot:[0,0,s*.35],det:2,nf:1});
    crack(A,[paul,upper],hot,s*1.2,.07,-s*.6,-.04,3);crack(A,[paul,upper],hot,s*2.2,.04,s*.5,.05,3);crack(A,SA,hot,s*1.5,-.2,s*.5,-.05,3);crack(A,SA,hot,-s*.2,-.22,s*.5,.04,2);crack(A,SA,hot,s*.9,-.03,-s*.4,-.08,3);
    crack(A,SA,hot,s*1.9,-.15,-s*.5,-.09,4);crack(A,SA,hot,s*.3,-.16,s*.4,-.08,3);crack(A,SA,hot,PI-s*.6,-.05,s*.4,-.1,3);crack(A,SA,hot,PI+s*.5,-.17,-s*.4,-.07,3);
  }
  return finish(root,side,{arch:'golem',h:.88});
}
