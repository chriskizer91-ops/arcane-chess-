// one rounded scale of the scale mail: the lower part of a flattened ball (its top hides under the row above)
function pawn_scale(w,h,t){const g=new T.SphereGeometry(1,10,5,0,TAU,PI*.2,PI*.8);g.scale(w,h,t);return g;}
// rows of overlapping scales on a lathe-shaped surface with an oval cross-section (sz = depth/width)
function pawn_scales(add,par,rf,sz,geo,rows,n,rmax,skip){
  rows.forEach((y,k)=>{const r=rf(y),sl=(rf(y+.01)-rf(y-.01))/.02,q=Math.min(1.08,r/rmax);
    for(let i=0;i<n;i++){const th=(i+(k%2)*.5)/n*TAU,x=Math.sin(th)*r,z=Math.cos(th)*r*sz;
      if(skip&&skip(x,y,z))continue;
      const nx=Math.sin(th)*sz,nz=Math.cos(th),l=Math.hypot(nx,nz);
      add(par,geo,'main',[x+nx/l*.003,y,z+nz/l*.003],[Math.atan(sl)-.12,Math.atan2(nx,nz),0],[q,1,1],'YXZ');}});
}
// cloth panel: rows = [[y,halfWidth],...] from top to bottom, zf(x,y) gives the depth
function pawn_panel(rows,zf,nx){
  const pos=[],idx=[];
  for(const [y,w] of rows)for(let j=0;j<=nx;j++){const x=(j/nx*2-1)*w;pos.push(x,y,zf(x,y));}
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<nx;j++){const a=i*(nx+1)+j,b=a+1,c=a+nx+1,d=c+1;idx.push(a,c,b,b,c,d);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
// raised flat band that follows the two sides and the bottom of a panel (mitred at the bottom corners)
function pawn_border(rows,zf,bw,t,nx){
  const pos=[],idx=[],U=[-.12,.1,.5,.9,1.05],H=[-.006,t,t*1.15,t,-.001],K=U.length,last=rows.length-1;
  const strip=(pts,flip)=>{const o=pos.length/3,m=pts.length;for(const row of pts)for(const p of row)pos.push(p[0],p[1],p[2]);
    for(let i=0;i<m-1;i++)for(let k=0;k<K-1;k++){const a=o+i*K+k,b=a+1,c=a+K,d=c+1;if(flip)idx.push(a,b,c,b,d,c);else idx.push(a,c,b,b,c,d);}};
  const yb=rows[last][0],wb=rows[last][1];
  for(const s of [-1,1]){const pts=[];
    rows.forEach(([y,w],i)=>{const w0=i?rows[i-1][1]:w,w1=i<last?rows[i+1][1]:w,y0=i?rows[i-1][0]:y+.01,y1=i<last?rows[i+1][0]:y-.01;
      const k=Math.min(2.2,Math.hypot(w1-w0,y1-y0)/Math.abs(y1-y0)),row=[];
      for(let j=0;j<K;j++){const x=s*(w-U[j]*bw*k),yy=i===last?y+Math.max(0,U[j])*bw:y;row.push([x,yy,zf(x,yy)+H[j]]);}pts.push(row);});
    strip(pts,s<0);}
  const pts=[];for(let i=0;i<=nx;i++){const row=[];for(let j=0;j<K;j++){const u=Math.max(0,U[j]),x=(i/nx*2-1)*(wb-u*bw),y=yb+U[j]*bw;row.push([x,y,zf(x,Math.max(y,yb))+H[j]]);}pts.push(row);}
  strip(pts,false);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
// draped cowl: a cloth collar from the neck out over the shoulders, hanging in a V on the chest and a U on the back
function pawn_cowlEdge(th){const c=Math.cos(th),s=Math.sin(th);
  return [.131*s,.27-(c>0?.062*Math.pow(c,2.6):.062*Math.pow(-c,.8)),(c>0?.119:.116)*c];}
function pawn_cowl(n,m){
  const pos=[],idx=[];
  for(let i=0;i<=n;i++){const th=i/n*TAU,c=Math.cos(th),s=Math.sin(th),e=pawn_cowlEdge(th);
    const p0=[.05*s,.324,.046*c],pc=[e[0]*.96,.318-(.27-e[1])*.1,e[2]*.96];
    for(let j=0;j<=m;j++){const t=j/m,a=(1-t)*(1-t),b=2*t*(1-t),d=t*t,w=1+.045*Math.sin(t*PI*3.2-.4)*Math.sin(t*PI);pos.push((a*p0[0]+b*pc[0]+d*e[0])*w,a*p0[1]+b*pc[1]+d*e[1],(a*p0[2]+b*pc[2]+d*e[2])*w);}}
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+1,c=a+m+1,d=c+1;idx.push(a,b,c,b,d,c);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  const N=g.attributes.normal;for(let j=0;j<=m;j++){const a=j,b=n*(m+1)+j,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z)||1;N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l);}
  return g;
}
// leaf-shaped spear blade with crisp ridges
function pawn_blade(){const g=lth([[.009,0],[.012,.012],[.022,.03],[.031,.05],[.034,.064],[.032,.08],[.025,.105],[.015,.135],[.006,.16],[0,.172]],4).toNonIndexed();g.computeVertexNormals();return g;}
// arm with a scale-mail sleeve; pts = [elbow, hand] in the arm's own frame. returns {a,h}
function pawn_arm(add,torso,name,x,y,E,H,scale){
  const a=jt(torso,name,x,y,0),s=Math.sign(x);a.rotation.z=s*.12;
  add(a,ttube([[0,0,0],[E[0]*.5,E[1]*.5,E[2]*.5],E],.037,.035,5,12),'main');
  add(a,ell(.036,.036,.036,12,8),'main',E);
  const W=[E[0]+(H[0]-E[0])*.86,E[1]+(H[1]-E[1])*.86,E[2]+(H[2]-E[2])*.86];
  add(a,ttube([E,[(E[0]+W[0])/2,(E[1]+W[1])/2,(E[2]+W[2])/2],W],.035,.03,5,12),'main');
  // bell sleeve, gold cuff, three rows of scales
  const sl=[[.057,-.078],[.054,-.04],[.051,.004],[.043,.032]];
  add(a,lth([[.03,-.07],[.05,-.08],[.057,-.078],[.054,-.04],[.051,.004],[.043,.032],[.026,.048],[0,.052]],22),'main');
  add(a,lth([[.04,-.076],[.052,-.088],[.061,-.084],[.063,-.073],[.061,-.063],[.054,-.06]],24),'trim');
  pawn_scales(add,a,prof(sl),1,scale,[-.05,-.019,.012],8,.054,null);
  const h=jt(a,'hand'+name.slice(3),H[0],H[1],H[2]);h.rotation.z=-s*.12;
  return {a,h};
}
function pawn(side){
  const pal=PAL[side],add=mkAdd(pal),root=new T.Group(),body=jt(root,'body',0,0,0);
  const hip=.3,SZ=.85;
  // ---- short thick legs and big boots with gold cuffs and soles
  for(const s of [-1,1]){
    const L=jt(body,s<0?'legL':'legR',s*.08,hip,0);
    add(L,cyl(.048,.047,.2,16),'main',[0,-.11,0]);
    add(L,lth([[0,-.299],[.054,-.299],[.058,-.285],[.055,-.25],[.056,-.222],[.059,-.208],[.05,-.202],[0,-.202]],24),'main');
    add(L,lth([[.053,-.229],[.064,-.228],[.066,-.216],[.064,-.205],[.053,-.203]],24),'trim');
    add(L,ell(.058,.046,.09,18,10),'main',[0,-.256,.04]);
    add(L,ell(.062,.0085,.096,18,6),'trim',[0,-.2905,.038]);
  }
  const torso=jt(body,'torso',0,hip,0);
  // ---- bell-shaped scale skirt and chest (oval in cross-section)
  const BP=[[.135,-.14],[.15,-.12],[.152,-.09],[.142,-.02],[.122,.06],[.102,.11],[.104,.15],[.108,.2],[.1,.25],[.07,.285]],rfB=prof(BP);
  add(torso,lth([[0,-.112],[.09,-.118]].concat(BP,[[.03,.3],[0,.3]]),40),'main',[0,0,0],[0,0,0],[1,1,SZ]);
  // tabard: width by height, with the stepped hem
  const TAB=[[.262,.064],[.2,.07],[.13,.072],[.1,.072],[.06,.076],[.01,.081],[-.04,.087],[-.085,.092],[-.109,.058],[-.143,.058]];
  const tabW=y=>{for(let i=0;i<TAB.length-1;i++)if(y<=TAB[i][0]&&y>=TAB[i+1][0]){const t=(TAB[i][0]-y)/(TAB[i][0]-TAB[i+1][0]);return TAB[i][1]+(TAB[i+1][1]-TAB[i][1])*t;}return y>TAB[0][0]?TAB[0][1]:0;};
  const tabZ=(x,y)=>{const r=rfB(y),d=Math.min(1,Math.max(0,(.1-y)/.07));
    return SZ*Math.sqrt(Math.max(r*r-x*x,.0009))+.009+d*.013+.003*Math.cos(x*78)*d;};
  const scale=pawn_scale(.0275,.036,.0095),scaleS=pawn_scale(.0225,.03,.008);
  pawn_scales(add,torso,rfB,SZ,scale,[-.122,-.081,-.04,.001,.042,.08],18,.15,(x,y)=>Math.abs(x)<tabW(y-.012)-.03);
  pawn_scales(add,torso,rfB,SZ,scale,[.135,.176,.217],16,.125,(x)=>Math.abs(x)<.062);
  for(const back of [0,1]){const ry=[0,back?PI:0,0];
    add(torso,pawn_panel(TAB,tabZ,12),'cloth',[0,0,0],ry);
    add(torso,pawn_border(TAB,tabZ,.0135,.0055,10),'trim',[0,0,0],ry);}
  // ---- belt and buckle
  add(torso,lth([[.1,.088],[.112,.09],[.115,.098],[.115,.122],[.112,.13],[.1,.132]],40),'trim',[0,0,0],[0,0,0],[1,1,.9]);
  add(torso,rim([[-.027,-.022],[.027,-.022],[.032,-.017],[.032,.017],[.027,.022],[-.027,.022],[-.032,.017],[-.032,-.017]],.0085,.011),'trim',[0,.11,.108]);
  add(torso,plate([[-.0035,-.019],[.0035,-.019],[.0035,.019],[-.0035,.019]],.008,.002),'trim',[0,.11,.107],[0,0,PI/2]);
  // ---- cowl: neck roll, draped collar with gold edge, a soft inner fold
  add(torso,tor(.056,.027,8,28).rotateX(PI/2),'main',[0,.3,0],[0,0,0],[1,1,.92]);
  add(torso,pawn_cowl(48,10),'main');
  {const e=[];for(let i=-2;i<=50;i++){const p=pawn_cowlEdge(PI+i/48*TAU);e.push([p[0]*1.012,p[1]-.002,p[2]*1.012]);}
   add(torso,ttube(e,.0085,.0085,56,6),'trim');}
  // ---- head: smooth egg face, eyes on the surface, kettle helmet tipped back a little so the eyes show
  const head=jt(torso,'head',0,.3,0);head.scale.setScalar(1.03);
  {const fp=[];for(let i=0;i<=14;i++){const y=i/14*.172,k=y<.1?(y-.1)/.128:(y-.1)/.072;fp.push([.064*Math.pow(Math.max(0,1-k*k),y<.1?.8:.5),y-.004]);}
   add(head,lth(fp,28),'main',[0,0,0],[0,0,0],[1,1,1.06]);}
  eyes(head,side,.071,.0625,.023,.009);
  const helm=jt(head,'helm',0,.118,0);helm.rotation.x=-.12;
  add(helm,hemi(.077,.086,.077,32,10),'main');
  add(helm,lth([[.074,-.006],[.082,-.003],[.0845,.006],[.0845,.02],[.082,.028],[.075,.031]],40),'trim');
  add(helm,lth([[.078,.006],[.098,-.002],[.123,-.016],[.131,-.023],[.135,-.029],[.131,-.034],[.1,-.017],[.074,-.01]],44),'trim');
  for(let k=0;k<10;k++){const a=(k+.5)/10*TAU;add(helm,ell(.0085,.0085,.0065,8,5),'trim',[Math.sin(a)*.085,.013,Math.cos(a)*.085],[0,a,0]);}
  // ---- arms. right: elbow bent, fist forward holding the spear upright. left: hangs, carries the shield
  const R=pawn_arm(add,torso,'armR',.112,.235,[.012,-.118,-.006],[.042,-.068,.122],scaleS);
  const L=pawn_arm(add,torso,'armL',-.112,.235,[0,-.118,0],[0,-.262,.034],scaleS);
  // right fist wrapped round the shaft
  add(R.h,ell(.031,.037,.028,14,10),'main',[0,-.012,-.014]);
  for(let f=0;f<4;f++){const y=-.012+(f-1.5)*.0185,p=[];for(let i=0;i<=6;i++){const a=(-1.75+i/6*3.5);p.push([Math.sin(a)*.022,y,Math.cos(a)*.022]);}
    add(R.h,ttube(p,.0105,.0105,10,6),'main');}
  add(R.h,ttube([[-.026,.004,-.012],[-.031,.018,.01],[-.016,.024,.03],[.006,.02,.034]],.0115,.0095,8,6),'main');
  // left hand, relaxed
  add(L.h,ell(.017,.034,.03,12,8),'main',[0,-.016,0]);
  for(let f=0;f<4;f++){const z=(f-1.5)*.0135;add(L.h,ttube([[0,-.034,z],[.003,-.058,z],[.012,-.076,z*.9]],.0088,.0075,6,6),'main');}
  add(L.h,ttube([[.004,-.006,.024],[.01,-.03,.037],[.014,-.05,.034]],.0098,.008,6,6),'main');
  // ---- spear (extends along -y from the grip; grip rest flips it upright)
  const g=grip(null,R.h,PI),up=[PI,0,0];
  add(g,cyl(.0125,.0125,.8,12),'main',[0,.055,0]);
  add(g,lth([[0,-.455],[.019,-.455],[.021,-.45],[.021,-.412],[.024,-.41],[.024,-.4],[.019,-.397],[.012,-.392]],14),'trim',[0,0,0],up);
  add(g,lth([[.012,.325],[.019,.329],[.022,.338],[.019,.347],[.0145,.351],[.0145,.362],[.02,.366],[.024,.377],[.02,.388],[.014,.393],[.011,.41]],14),'trim',[0,0,0],up);
  add(g,pawn_blade(),'trim',[0,-.4,0],up,[1,1,.36]);
  const tip=jt(g,'tip',0,-.57,0);
  // ---- round shield on the left forearm: two gold straps with buckles, gold rim with studs, stepped boss
  for(const t of [.3,.78]){const p=[0,-.118-.117*t,.03*t];
    add(L.a,lth([[.03,-.013],[.0385,-.011],[.0395,0],[.0385,.011],[.03,.013]],20),'trim',p,[.25,0,0]);
    add(L.a,chunk(.022,.024,.012,.004),'trim',[0,p[1],p[2]+.037]);
}
  const sh=jt(L.a,'shield',-.05,-.2,.03);sh.rotation.set(0,-PI/2+.45,0);sh.scale.setScalar(.94);
  add(sh,chunk(.05,.1,.022,.005),'trim',[.009,.01,-.016]);
  const rx=[PI/2,0,0];
  add(sh,lth([[0,.03],[.03,.029],[.06,.024],[.09,.016],[.113,.007]],40),'main',[0,0,0],rx);
  add(sh,lth([[.113,-.009],[.06,-.006],[0,-.004]],24),'main',[0,0,0],rx);
  add(sh,lth([[.106,.008],[.109,.0145],[.118,.0155],[.127,.0135],[.1325,.007],[.134,-.001],[.131,-.009],[.122,-.012],[.108,-.009]],40),'trim',[0,0,0],rx);
  add(sh,lth([[.05,.022],[.051,.031],[.046,.035],[.039,.036],[.035,.044],[.026,.054],[.013,.061],[0,.063]],24),'trim',[0,0,0],rx);
  for(let k=0;k<12;k++){const a=(k+.5)/12*TAU;add(sh,ell(.0078,.0078,.006,8,5),'trim',[Math.cos(a)*.121,Math.sin(a)*.121,.0145]);}
  return finish(root,side,{arch:'soldier',h:.84});
}
