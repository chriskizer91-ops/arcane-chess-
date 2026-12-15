#!/usr/bin/env python3
"""splice.py SRC DST [--bench]  : put pieces/*.js builder functions into the game source."""
import sys,re,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
HERE=os.path.dirname(os.path.abspath(__file__))
src,dst=sys.argv[1],sys.argv[2]; stage='--stage' in sys.argv; bench='--bench' in sys.argv or stage
VEN=os.environ.get('VENDOR','vendor/')
s=open(src,encoding='utf-8').read()
for n in BUILDERS:
    code=open(os.environ.get('PIECES_DIR',HERE+'/pieces')+f'/{n}.js',encoding='utf-8').read().strip()
    assert re.search(r'^function '+n+r'\(',code,flags=re.M),f'pieces/{n}.js must define function {n}(...)'
    a,b=kit_span(s); kit=s[a:b]; i,j=find_fn(kit,n); s=s[:a]+kit[:i]+code+kit[j:]+s[b:]
if bench:
    s=re.sub(r'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',VEN+'three.min.js',s)
    s=re.sub(r'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/(shaders|postprocessing)/',VEN,s)
    s=s.replace('return {template,UBER,EYE,GLOW,TXON};','return {template,UBER,EYE,GLOW,TXON,cache};')
    k="\napplyGfx();\nloop();\nnewGame();\n"; assert k in s
    hook=r'''
window.DBG={cam,S,G,renderer,scene,camera,pObjs,T,KIT,playMove,loop,render,refreshLegal,newGame,fxSummon,mateScene,ATTACK,poseTo,chars,tweens,W3,cOf,get po(){return pObjs}};
if(location.hash.startsWith('#bench')){
  const bs=new T.Scene();bs.background=new T.Color(0x8d8d93);
  {const es=new T.Scene();es.add(new T.Mesh(new T.SphereGeometry(50,24,12),new T.MeshBasicMaterial({color:0x55555a,side:T.BackSide})));
   const pn=(c,x,y,z,w,h)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c,c,c),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);es.add(m);};
   pn(2.2,18,24,16,22,10);pn(1.1,-24,14,-18,18,10);pn(1.4,0,40,0,16,16);pn(.6,-10,6,24,20,14);
   try{const pm=new T.PMREMGenerator(renderer);bs.environment=pm.fromScene(es,.03).texture;pm.dispose();}catch(e){}}
  bs.add(new T.HemisphereLight(0xffffff,0x77706a,.3));
  const k1=new T.DirectionalLight(0xfff4e6,.8);k1.position.set(2.2,3,3);bs.add(k1);
  const k2=new T.DirectionalLight(0xdfe8ff,.25);k2.position.set(-3,1.5,1.2);bs.add(k2);
  const k3=new T.DirectionalLight(0xffffff,.35);k3.position.set(0,2.2,-3);bs.add(k3);
  const bc=new T.PerspectiveCamera(30,1,.02,60);let cur=null,V=[0,.1,3,.5],dirty=3;
  const draw=()=>{const w=view.clientWidth,h=view.clientHeight;bc.aspect=w/h;bc.updateProjectionMatrix();
    bc.position.set(Math.sin(V[0])*Math.cos(V[1])*V[2],V[3]+Math.sin(V[1])*V[2],Math.cos(V[0])*Math.cos(V[1])*V[2]);bc.lookAt(0,V[3],0);if(dirty>0){dirty--;renderer.render(bs,bc);}requestAnimationFrame(draw);};
  renderer.setPixelRatio(1);renderer.setSize(view.clientWidth,view.clientHeight,false);
  document.querySelectorAll('.hud,.evalbar,.vhint,#loading').forEach(e=>e.style.display='none');
  window.BENCH={ready:()=>KIT.TXON.value===1,
    load(t,side){if(cur)bs.remove(cur);delete KIT.cache[t+'_'+side];const t0=performance.now();cur=KIT.template(t,side).clone();const ms=performance.now()-t0;bs.add(cur);dirty=3;cur.updateMatrixWorld(true);
      const box=new T.Box3().setFromObject(cur),joints={};cur.traverse(o=>{if(!o.isMesh&&o.name){const p=o.getWorldPosition(new T.Vector3());joints[o.name]=[+p.x.toFixed(3),+p.y.toFixed(3),+p.z.toFixed(3)];}});
      let tris=0,glow=0;cur.traverse(m=>{if(m.isMesh&&m.geometry){const g=m.geometry,n=(g.index?g.index.count:g.attributes.position.count)/3;if(m.userData.baked)tris+=n;else glow+=n;}});
      return {tris:Math.round(tris),extraTris:Math.round(glow),buildMs:Math.round(ms),joints,min:box.min.toArray().map(v=>+v.toFixed(3)),max:box.max.toArray().map(v=>+v.toFixed(3)),h:cur.userData.h,arch:cur.userData.arch};},
    view(theta,phi,dist,ty){V=[theta,phi,dist,ty];dirty=3;}};
  draw();
}else{
applyGfx();
loop();
newGame();
}
'''
    s=s.replace(k,hook)
if stage:
    # stage mode: the test drives the clock; frames are only drawn when asked for
    a="function loop(){\n  requestAnimationFrame(loop);\n  const dt=Math.min(.05,clock.getDelta());"; assert a in s
    s=s.replace(a,"function loop(fix){\n  if(!window.STAGE)requestAnimationFrame(loop);\n  const dt=window.STAGE?(fix||0):Math.min(.05,clock.getDelta());")
    a="  if(composer){\n    gradeP.uniforms.uTime.value=time;"; assert a in s
    s=s.replace(a,"  if(window.STAGE&&!window.STAGE.draw)return;\n"+a)
    s=s.replace("window.DBG={","window.STAGE=location.hash.includes('stage')?{draw:false}:null;\nwindow.DBG={")
    s=s.replace("\napplyGfx();\nloop();\nnewGame();\n}","\napplyGfx();\nloop();\nnewGame();\n}\nDBG.run=async(sec,dt=1/30)=>{for(let t=0;t<sec;t+=dt){loop(dt);await new Promise(r=>setTimeout(r,0));}};\nDBG.shot=(q=.88)=>{STAGE.draw=true;loop(0);STAGE.draw=false;return renderer.domElement.toDataURL('image/jpeg',q);};")
open(dst,'w',encoding='utf-8').write(s); print('spliced ->',dst,len(s))
