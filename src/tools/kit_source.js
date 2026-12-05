function createModelKit(T,K){
const {P,N,B,R,Q,KG,AR,AB,AQ,glowTex}=K;
const PI=Math.PI,TAU=PI*2;
const V=(x,y,z)=>new T.Vector3(x,y,z);
// ---------- geometry helpers ----------
const lth=(pts,seg=30,ps=0,pl=TAU)=>new T.LatheGeometry(pts.map(p=>new T.Vector2(Math.max(0,p[0]),p[1])),seg,ps,pl);
function ell(rx,ry,rz,w=16,h=10){const g=new T.SphereGeometry(1,w,h);g.scale(rx,ry,rz);return g;}
function hemi(rx,ry,rz,w=24,h=8){const g=new T.SphereGeometry(1,w,h,0,TAU,0,PI/2);g.scale(rx,ry,rz);return g;}
const tor=(R,r,rs=5,ts=32,arc=TAU)=>new T.TorusGeometry(R,r,rs,ts,arc);
function ringY(R,r,y=0,ts=32,rs=5){ts=Math.min(ts,40);const g=tor(R,r,rs,ts);g.rotateX(PI/2);g.translate(0,y,0);return g;}
const cyl=(r1,r2,h,s=16)=>new T.CylinderGeometry(r1,r2,h,s);
function ttube(pts,r0,r1=r0,seg=24,rad=7){
  const c=new T.CatmullRomCurve3(pts.map(p=>V(p[0],p[1],p[2])));
  const g=new T.TubeGeometry(c,seg,1,rad,false),A=g.attributes.position,v=V(0,0,0);
  for(let i=0;i<=seg;i++){const ctr=c.getPointAt(i/seg),rr=r0+(r1-r0)*(i/seg);
    for(let j=0;j<=rad;j++){const k=i*(rad+1)+j;v.set(A.getX(k),A.getY(k),A.getZ(k)).sub(ctr).multiplyScalar(rr).add(ctr);A.setXYZ(k,v.x,v.y,v.z);}}
  g.computeVertexNormals();return g;
}
function chunk(w,h,d,ch=.018,cut=.28){
  const x=w/2-ch,y=h/2-ch,c=Math.min(x,y)*cut,s=new T.Shape();
  s.moveTo(-x+c,-y);s.lineTo(x-c,-y);s.lineTo(x,-y+c);s.lineTo(x,y-c);s.lineTo(x-c,y);s.lineTo(-x+c,y);s.lineTo(-x,y-c);s.lineTo(-x,-y+c);s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:Math.max(.001,d-2*ch),bevelEnabled:true,bevelThickness:ch,bevelSize:ch,bevelSegments:1,curveSegments:1});
  g.translate(0,0,-(d-2*ch)/2);g.computeVertexNormals();return g;
}
function plate(pts,d,bev=.004){const s=new T.Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:bev>0,bevelThickness:bev,bevelSize:bev,bevelSegments:1,curveSegments:2});g.translate(0,0,-d/2);g.computeVertexNormals();return g;}
function rim(pts,t,d){ // gold frame following a closed polygon outline
  const s=new T.Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();
  const cx=pts.reduce((a,p)=>a+p[0],0)/pts.length,cy=pts.reduce((a,p)=>a+p[1],0)/pts.length;
  const h=new T.Path();[...pts].reverse().forEach(([x,y],i)=>{const dx=x-cx,dy=y-cy,l=Math.hypot(dx,dy)||1,k=Math.max(0,(l-t)/l);const px=cx+dx*k,py=cy+dy*k;i?h.lineTo(px,py):h.moveTo(px,py);});h.closePath();s.holes.push(h);
  const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:.003,bevelSize:.003,bevelSegments:1});g.translate(0,0,-d/2);g.computeVertexNormals();return g;
}
function star4(r,thin=.3,d=.01){const s=new T.Shape();for(let i=0;i<8;i++){const a=i*PI/4+PI/2,rr=i%2?r*thin:r;i?s.lineTo(Math.cos(a)*rr,Math.sin(a)*rr):s.moveTo(Math.cos(a)*rr,Math.sin(a)*rr);}s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:d*.6,bevelSize:d*.6,bevelSegments:1});g.translate(0,0,-d/2);g.computeVertexNormals();return g;}
function fleur(r,d=.008){ // stylised fleur / arrow ornament
  const s=new T.Shape();s.moveTo(0,r);s.quadraticCurveTo(r*.35,r*.35,r*.12,0);s.quadraticCurveTo(r*.55,-r*.15,r*.5,-r*.55);s.quadraticCurveTo(r*.25,-r*.3,r*.06,-r*.35);
  s.lineTo(r*.05,-r);s.lineTo(-r*.05,-r);s.lineTo(-r*.06,-r*.35);s.quadraticCurveTo(-r*.25,-r*.3,-r*.5,-r*.55);s.quadraticCurveTo(-r*.55,-r*.15,-r*.12,0);s.quadraticCurveTo(-r*.35,r*.35,0,r);
  const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:d*.5,bevelSize:d*.4,bevelSegments:1,curveSegments:3});g.translate(0,0,-d/2);g.computeVertexNormals();return g;}
function tower(r,d=.008){ // little rook emblem
  const w=r*.55,s=new T.Shape();s.moveTo(-w,-r);s.lineTo(w,-r);s.lineTo(w*.8,r*.45);s.lineTo(w,r*.45);s.lineTo(w,r);s.lineTo(w*.5,r);s.lineTo(w*.5,r*.75);s.lineTo(w*.17,r*.75);s.lineTo(w*.17,r);s.lineTo(-w*.17,r);s.lineTo(-w*.17,r*.75);s.lineTo(-w*.5,r*.75);s.lineTo(-w*.5,r);s.lineTo(-w,r);s.lineTo(-w,r*.45);s.lineTo(-w*.8,r*.45);s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:d*.4,bevelSize:d*.3,bevelSegments:1});g.translate(0,0,-d/2);g.computeVertexNormals();return g;}
function bentPanel(pts,zf,curve=1.2){const sh=new T.Shape();pts.forEach(([x,y],i)=>i?sh.lineTo(x,y):sh.moveTo(x,y));sh.closePath();
  const g=new T.ShapeGeometry(sh,6),A=g.attributes.position;
  // subdivide so the bend is smooth
  const tg=new T.BufferGeometry();const pos=[];const idx=g.index.array;
  for(let i=0;i<idx.length;i+=3){const v=[0,1,2].map(k=>[A.getX(idx[i+k]),A.getY(idx[i+k])]);const m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
    const [a,b,c]=v,ab=m(a,b),bc=m(b,c),ca=m(c,a);for(const t of [[a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]])for(const q of t)pos.push(q[0],q[1],zf(q[1])-q[0]*q[0]*curve);}
  tg.setAttribute('position',new T.Float32BufferAttribute(pos,3));tg.computeVertexNormals();return tg;}
function panelEdge(pts,zf,off=.004,curve=1.2){const out=[];const n=pts.length;for(let i=0;i<=n;i++){const a=pts[i%n],b=pts[(i+1)%n];for(let k=0;k<4;k++){const t=k/4,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;out.push([x,y,zf(y)-x*x*curve+off]);}}return out;}
// profile lookup for garments shaped by lathe profiles
function prof(pts){const a=pts.filter(p=>p[0]>0).sort((p,q)=>p[1]-q[1]);return y=>{if(y<=a[0][1])return a[0][0];for(let i=0;i<a.length-1;i++){const [r0,y0]=a[i],[r1,y1]=a[i+1];if(y>=y0&&y<=y1){const t=(y-y0)/((y1-y0)||1);return r0+(r1-r0)*t;}}return a[a.length-1][0];};}
const sp=(rf,th,y,off=.004)=>{const r=rf(y)+off;return [Math.sin(th)*r,y,Math.cos(th)*r];};
function onSurf(par,add,geo,pn,rf,th,y,off=.006,s=1){const [x,yy,z]=sp(rf,th,y,off),sl=(rf(y+.01)-rf(y-.01))/.02;return add(par,geo,pn,[x,yy,z],[-Math.atan(sl),th,0],[s,s,s],'YXZ');}
function surfLine(rf,pts,off=.006){return pts.map(([th,y])=>sp(rf,th,y,off));}

// ---------- palettes (colour rgb, metalness, roughness) ----------
const PAL={
  1:{main:[.86,.8,.68,0,.32,0],trim:[1,.7,.28,1,.2,1],cloth:[.84,.77,.63,0,.5,2],dark:[.28,.22,.16,0,.6,-1],hair:[.84,.77,.64,0,.42,0],green:[.3,.62,.12,0,.45,-1],stone:[.85,.78,.64,0,.42,3]},
  [-1]:{main:[.045,.026,.075,.35,.14,0],trim:[.58,.34,.95,1,.18,1],cloth:[.07,.028,.15,.1,.4,2],dark:[.012,.006,.024,0,.5,-1],hair:[.07,.035,.12,.3,.22,0],green:[.05,.36,.18,.2,.3,-1],stone:[.06,.035,.1,.3,.2,3]}
};
const DUMMY=new T.MeshBasicMaterial();
// per-side surface sets: albedo detail for main/trim/cloth/stone, heights packed main/trim/cloth in RGB (stone uses its own albedo)
const TXSET={1:{a:['p-ivory','p-gold','p-cloth-w','p-stone'],h:'h-w',m:[new T.Vector3(0.9698,0.8732,0.667),new T.Vector3(0.6562,0.4553,0.0723),new T.Vector3(0.862,0.7658,0.5938),new T.Vector3(0.8607,0.7722,0.6479)],str:[.75,.45,.95,.85],bump:[.0016,.0012,.0026,.0045]},
  [-1]:{a:['p-obsidian','p-violet','p-cloth-b','p-stone'],h:'h-b',m:[new T.Vector3(0.0442,0.0165,0.0593),new T.Vector3(0.3203,0.1981,0.4471),new T.Vector3(0.1843,0.0773,0.2918),new T.Vector3(0.8607,0.7722,0.6479)],str:[.85,.45,.95,.7],bump:[.0022,.0012,.0026,.0045]}};
const TXON={value:0};
{let left=0;const names=new Set();for(const sd of [1,-1]){TXSET[sd].a.forEach(n=>names.add(n));names.add(TXSET[sd].h);}
 left=names.size;for(const n of names)TX.on(n,()=>{if(--left===0)TXON.value=1;});}
const TRI_PARS=`attribute float mt;varying vec3 vOP;varying vec3 vON;varying float vMT;`;
const TRI_FRAG_PARS=`varying vec3 vOP;varying vec3 vON;varying float vMT;uniform float uTexOn;
uniform sampler2D tA0;uniform sampler2D tA1;uniform sampler2D tA2;uniform sampler2D tA3;uniform sampler2D tH;
uniform vec3 uM0;uniform vec3 uM1;uniform vec3 uM2;uniform vec3 uM3;uniform vec4 uStr;uniform vec4 uBump;uniform vec2 uRep;
vec3 bumpTri(vec3 sp,vec3 sn,float h,float fd){vec3 sx=dFdx(sp),sy=dFdy(sp);vec3 r1=cross(sy,sn),r2=cross(sn,sx);float det=dot(sx,r1)*fd;
  vec2 dh=vec2(dFdx(h),dFdy(h));return normalize(abs(det)*sn-sign(det)*(dh.x*r1+dh.y*r2));}`;
const TRI_FRAG=`float hgt=0.0;vec4 MW=vec4(0.0);
if(uTexOn>0.5&&vMT>-0.5){
  MW=vec4(1.0-step(.5,abs(vMT)),1.0-step(.5,abs(vMT-1.0)),1.0-step(.5,abs(vMT-2.0)),1.0-step(.5,abs(vMT-3.0)));
  vec3 tw=pow(abs(normalize(vON)),vec3(4.0));tw/=dot(tw,vec3(1.0));
  vec3 p=vOP*uRep.x,q=vOP*uRep.y;
  #define TRI(t,u) (texture2D(t,(u).zy)*tw.x+texture2D(t,(u).xz)*tw.y+texture2D(t,(u).xy)*tw.z)
  vec3 a=TRI(tA0,p).rgb*MW.x+TRI(tA1,p).rgb*MW.y+TRI(tA2,p).rgb*MW.z;vec3 st=TRI(tA3,q).rgb;a+=st*MW.w;
  vec3 mean=uM0*MW.x+uM1*MW.y+uM2*MW.z+uM3*MW.w;
  vec3 ratio=clamp(a/max(mean,vec3(.004)),0.0,3.0);
  diffuseColor.rgb*=mix(vec3(1.0),ratio,dot(uStr,MW));
  vec3 hh=TRI(tH,p).rgb;hgt=dot(hh,MW.xyz)+dot(st,vec3(.33))*MW.w;
}`;
function uber(side){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:0,side:T.DoubleSide,envMapIntensity:side>0?.6:1.1,emissive:side>0?0x000000:0x05020a});
  m.extensions={derivatives:true};
  const X=TXSET[side],mir={mirror:1};
  const TU={uTexOn:TXON,tA0:{value:TX.get(X.a[0],mir)},tA1:{value:TX.get(X.a[1],mir)},tA2:{value:TX.get(X.a[2],mir)},tA3:{value:TX.get(X.a[3],mir)},tH:{value:TX.get(X.h,mir)},
    uM0:{value:X.m[0]},uM1:{value:X.m[1]},uM2:{value:X.m[2]},uM3:{value:X.m[3]},uStr:{value:new T.Vector4(...X.str)},uBump:{value:new T.Vector4(...X.bump)},uRep:{value:new T.Vector2(3.2,2.3)}};
  m.userData.TU=TU;
  const rimC=side>0?0x4a3a28:0x6a3cc8,pow=side>0?'3.0':'2.6';
  m.onBeforeCompile=sh=>{
    sh.uniforms.uRim={value:new T.Color(rimC)};Object.assign(sh.uniforms,TU);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 mr;\nvarying vec2 vMR;\n'+TRI_PARS).replace('#include <begin_vertex>','#include <begin_vertex>\nvMR=mr;vOP=position;vON=normal;vMT=mt;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vMR;\nuniform vec3 uRim;\n'+TRI_FRAG_PARS)
      .replace('#include <color_fragment>','#include <color_fragment>\n'+TRI_FRAG)
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=vMR.x;roughnessFactor=clamp(vMR.y+(0.5-hgt)*0.18*dot(MW,vec4(1.0)),0.04,1.0);')
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(uTexOn>0.5&&vMT>-0.5)normal=bumpTri(-vViewPosition,normal,hgt*dot(uBump,MW),faceDirection);')
      .replace('#include <dithering_fragment>',`float rimF=pow(1.0-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.0,1.0),${pow});gl_FragColor.rgb+=uRim*rimF*(1.0-vMR.x*.6);\n#include <dithering_fragment>`);
  };
  m.customProgramCacheKey=()=>'uber'+side;
  return m;
}
const UBER={1:uber(1),[-1]:uber(-1)};
const EYE={1:new T.MeshBasicMaterial({color:new T.Color(2.6,1.7,.3),toneMapped:false}),[-1]:new T.MeshBasicMaterial({color:new T.Color(2,.9,3),toneMapped:false})};
const GLOW={
  lava:new T.MeshBasicMaterial({color:new T.Color(3,1.1,.15),toneMapped:false}),
  green:new T.MeshBasicMaterial({color:new T.Color(.4,2.6,.8),toneMapped:false}),
  void:new T.MeshBasicMaterial({color:new T.Color(1.6,.5,3),toneMapped:false}),
  gold:new T.MeshBasicMaterial({color:new T.Color(2.4,1.8,.9),toneMapped:false})
};
// starfield texture for the Arcane Queen's hem
const voidTex=(()=>{const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'rgba(120,40,220,0)');g.addColorStop(.35,'rgba(110,30,210,.85)');g.addColorStop(1,'rgba(40,0,90,1)');x.fillStyle=g;x.fillRect(0,0,512,256);
  for(let i=0;i<14;i++){x.strokeStyle=`rgba(230,120,255,${.15+Math.random()*.25})`;x.lineWidth=2+Math.random()*6;x.beginPath();let px=Math.random()*512,py=80+Math.random()*170;x.moveTo(px,py);for(let k=0;k<5;k++){px+=40+Math.random()*50;py+=(Math.random()-.5)*60;x.quadraticCurveTo(px-20,py-30,px,py);}x.stroke();}
  for(let i=0;i<260;i++){const y=60+Math.random()*196,r=Math.random()<.08?2.2:Math.random()*1.2+.3;x.fillStyle=`rgba(255,240,255,${.5+Math.random()*.5})`;x.beginPath();x.arc(Math.random()*512,y,r,0,7);x.fill();}
  const t=new T.CanvasTexture(c);t.wrapS=T.RepeatWrapping;
  // the painted void nebula replaces the sketch: mirrored so it wraps the hem without a seam, faded out towards the waist
  if(typeof TX!=='undefined')TX.on('a-void',im=>{x.clearRect(0,0,512,256);x.drawImage(im,0,0,1024,512,0,0,256,256);x.save();x.translate(512,0);x.scale(-1,1);x.drawImage(im,0,0,1024,512,0,0,256,256);x.restore();
    for(let i=0;i<120;i++){const y=70+Math.random()*186;x.fillStyle=`rgba(255,240,255,${.4+Math.random()*.5})`;x.beginPath();x.arc(Math.random()*512,y,Math.random()<.1?1.8:Math.random()*.9+.3,0,7);x.fill();}
    x.globalCompositeOperation='destination-in';const m=x.createLinearGradient(0,0,0,256);m.addColorStop(0,'rgba(0,0,0,0)');m.addColorStop(.3,'rgba(0,0,0,.9)');m.addColorStop(1,'rgba(0,0,0,1)');x.fillStyle=m;x.fillRect(0,0,512,256);x.globalCompositeOperation='source-over';t.needsUpdate=true;});
  return t;})();
const voidMat=new T.MeshBasicMaterial({map:voidTex,color:new T.Color(1.7,1.4,1.9),transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide});
const swirlTex=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#4a0f9a';x.fillRect(0,0,256,256);
  for(let i=0;i<5;i++){x.strokeStyle=`rgba(255,170,255,${.5-i*.07})`;x.lineWidth=10-i;x.beginPath();for(let a=0;a<9;a+=.1){const r=a*13;const px=128+Math.cos(a+i*1.25)*r,py=128+Math.sin(a+i*1.25)*r;a?x.lineTo(px,py):x.moveTo(px,py);}x.stroke();}
  return new T.CanvasTexture(c);})();
const orbMatVoid=new T.MeshBasicMaterial({map:swirlTex,color:new T.Color(1.8,1.3,2.2),toneMapped:false});

// ---------- rig building ----------
function jt(par,name,x,y,z){const g=new T.Group();g.name=name;g.position.set(x,y,z);par.add(g);return g;}
function mkAdd(pal){
  return (par,geo,pn,pos=[0,0,0],rot=[0,0,0],scl=null,order)=>{
    const m=new T.Mesh(geo,DUMMY);m.userData.paint=typeof pn==='function'?pn:pal[pn];
    m.position.set(pos[0],pos[1],pos[2]);if(order)m.rotation.order=order;m.rotation.set(rot[0],rot[1],rot[2]);
    if(scl)m.scale.set(scl[0],scl[1],scl[2]);par.add(m);return m;};
}
const _v=new T.Vector3(),_n=new T.Vector3(),_m3=new T.Matrix3();
function bake(root,mat){
  let tris=0;
  root.traverse(g=>{
    if(g.isMesh)return;
    const parts=g.children.filter(o=>o.isMesh&&o.userData.paint);if(!parts.length)return;
    const pos=[],nor=[],col=[],mr=[],mt=[],idx=[];let off=0;
    for(const m of parts){
      m.updateMatrix();const geo=m.geometry.index?m.geometry:m.geometry;if(!geo.attributes.normal)geo.computeVertexNormals();
      const A=geo.attributes.position,Nn=geo.attributes.normal,n=A.count,p=m.userData.paint;_m3.getNormalMatrix(m.matrix);
      for(let i=0;i<n;i++){
        _v.fromBufferAttribute(A,i);const lv=_v.clone();_v.applyMatrix4(m.matrix);pos.push(_v.x,_v.y,_v.z);
        _n.fromBufferAttribute(Nn,i).applyMatrix3(_m3).normalize();nor.push(_n.x,_n.y,_n.z);
        const c=typeof p==='function'?p(_v,lv):p;col.push(c[0],c[1],c[2]);mr.push(c[3],c[4]);mt.push(c[5]??-1);
      }
      if(geo.index){const ia=geo.index.array;for(let i=0;i<ia.length;i++)idx.push(ia[i]+off);}else for(let i=0;i<n;i++)idx.push(off+i);
      off+=n;
    }
    parts.forEach(m=>g.remove(m));
    const bg=new T.BufferGeometry();
    bg.setAttribute('position',new T.Float32BufferAttribute(pos,3));bg.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
    bg.setAttribute('color',new T.Float32BufferAttribute(col,3));bg.setAttribute('mr',new T.Float32BufferAttribute(mr,2));bg.setAttribute('mt',new T.Float32BufferAttribute(mt,1));
    bg.setIndex(idx);bg.computeBoundingSphere();tris+=idx.length/3;
    const mesh=new T.Mesh(bg,mat);mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.baked=1;g.add(mesh);
  });
  return tris;
}
function eyes(par,side,y,z,dx=.026,r=.011){for(const s of [-1,1]){const e=new T.Mesh(new T.SphereGeometry(r,10,8),EYE[side]);e.position.set(s*dx,y,z);e.scale.set(1.3,.75,.6);par.add(e);}}
function glowPart(par,geo,mat,pos=[0,0,0],rot=[0,0,0],scl){const m=new T.Mesh(geo,mat);m.position.set(...pos);m.rotation.set(...rot);if(scl)m.scale.set(...scl);par.add(m);return m;}

// statue head: smooth face with a nose ridge, cheek planes and glowing eyes
function face(add,head,side,o={}){
  const s=o.s||1;
  add(head,ell(.07*s,.088*s,.075*s,18,13),'main',[0,.075*s,0]);
  add(head,ell(.011*s,.03*s,.014*s,8,8),'main',[0,.07*s,.071*s],[-.15,0,0]);
  add(head,ell(.05*s,.03*s,.045*s,16,10),'main',[0,.025*s,.022*s]);
  eyes(head,side,.085*s,.064*s,.025*s,.0105*s);
}
// arm with elbow and a closed hand; returns {arm,hand}
function arm(add,torso,name,x,y,o={}){
  const a=jt(torso,name,x,y,0),s=Math.sign(x);
  a.rotation.z=s*(o.splay??.12);
  const L1=o.l1||.13,L2=o.l2||.12,r=o.r||.033,pn=o.pn||'main';
  add(a,ttube([[0,0,0],[0,-L1*.5,.004],[0,-L1,0]],r,r*.9,6,9),pn);
  add(a,ell(r*.95,r*.95,r*.95,9,6),pn,[0,-L1,0]);
  add(a,ttube([[0,-L1,0],[0,-L1-L2*.5,.006],[0,-L1-L2,.004]],r*.9,r*.78,6,9),pn);
  const h=jt(a,'hand'+name.slice(3),0,-L1-L2-.025,.004);
  add(h,ell(.026,.034,.022,10,7),'main',[0,-.004,0]);
  add(h,ell(.03,.018,.026,9,6),'main',[0,-.022,.004]);
  add(h,ttube([[s*-.018,.006,.012],[s*-.026,-.012,.02],[s*-.018,-.026,.022]],.009,.008,6,6),'main');
  return {a,h};
}
function grip(c,hand,rest){const g=jt(hand,'grip',0,-.012,0);g.rotation.x=rest;return g;}

// ===================== PAWN: spear soldier =====================
/* function pawn(...) lives in pieces/pawn.js */

// ===================== KNIGHT: rider on a caparisoned warhorse =====================
/* function knight(...) lives in pieces/knight.js */

// ===================== BISHOP / ARCANE BISHOP: robed mage =====================
/* function mage(...) lives in pieces/mage.js */

// ===================== ROOK / ARCANE ROOK: stone golem =====================
// faceted rock forms: an icosphere with per-corner jitter, flat shaded
function rock(rx,ry,rz,det=1,j=.12){
  const g=new T.IcosahedronGeometry(1,det),A=g.attributes.position;
  const h=(x,y,z)=>{const s=Math.sin(Math.round(x*97)*12.9898+Math.round(y*97)*78.233+Math.round(z*97)*37.719)*43758.5453;return s-Math.floor(s);};
  for(let i=0;i<A.count;i++){const x=A.getX(i),y=A.getY(i),z=A.getZ(i),k=1+(h(x,y,z)-.5)*j;A.setXYZ(i,x*k*rx,y*k*ry,z*k*rz);}
  g.computeVertexNormals();return g;
}
/* function golem(...) lives in pieces/golem.js */

// ===================== QUEEN / KING / ARCANE QUEEN: royals =====================
function hairBack(add,head,n,len,wid,pn='hair'){
  add(head,ell(.08,.07,.08,22,12),pn,[0,.11,-.008]);
  for(let k=0;k<n;k++){const t=k/(n-1)-.5,x=t*wid,z=-.05-Math.abs(t)*.02;
    const pts=[];for(let i=0;i<=6;i++){const u=i/6;pts.push([x*(1+u*.6)+Math.sin(u*9+k)*.018,.14-u*len,z-.03-u*.06+Math.cos(u*7+k)*.01]);}
    add(head,ttube(pts,.026,.01,12,6),pn);}
}
function crown(add,head,o){
  const g=jt(head,'crown',0,o.y,0);
  add(g,lth([[o.r,0],[o.r*1.03,.03],[o.r*1.02,.045],[o.r*.96,.045],[o.r*.95,0]],36),'trim');
  for(let k=0;k<o.n;k++){const a=k/o.n*TAU,hgt=o.h*(k===0&&o.big?1.15:1)*(o.alt?(k%2?.7:1):1);
    add(g,new T.ConeGeometry(o.w,hgt,6),'trim',[Math.sin(a)*o.r,.04+hgt/2,Math.cos(a)*o.r],[0,a,0]);
    add(g,ell(.008,.008,.008,6,4),'trim',[Math.sin(a)*o.r*1.03,.022,Math.cos(a)*o.r*1.03]);}
  return g;
}
/* function royal(...) lives in pieces/royal.js */
let rndSeed=7;function rnd(){rndSeed=(rndSeed*16807)%2147483647;return rndSeed/2147483647;}

function finish(root,side,o){
  const tris=bake(root,UBER[side]);
  root.userData.tris=tris;root.userData.arch=o.arch;root.userData.h=o.h;
  return root;
}
const BUILD={[P]:s=>pawn(s),[N]:s=>knight(s),[B]:s=>mage(s,false),[AB]:s=>mage(s,true),[R]:s=>golem(s,false),[AR]:s=>golem(s,true),[Q]:s=>royal(s,'queen'),[KG]:s=>royal(s,'king'),[AQ]:s=>royal(s,'void')};
const cache={};
function template(t,side){const k=t+'_'+side;if(!cache[k]){rndSeed=7+t;cache[k]=BUILD[t](side);}return cache[k];}
return {template,UBER,EYE,GLOW,TXON};
}

