"""8_motion.py SRC DST : movement with weight. Pieces rock back, lean into a move and settle when they stop;
shoulders and head counter-turn while walking; capes trail and swing through; standing pieces shift their weight."""
import sys
src,dst=sys.argv[1],sys.argv[2]
s=open(src,encoding='utf-8').read()
def rep(old,new_,n=1):
    global s
    assert s.count(old)==n,(s.count(old),old[:70]); s=s.replace(old,new_)

# how far each kind of piece leans, twists and sways
rep("function liveChar(c,dt){","const LEANS={soldier:.2,mage:.11,royal:.1,golem:.13,void:.26,rider:.05},TWISTS={soldier:.12,mage:.07,royal:.08,golem:.14,void:0,rider:0},SWAYS={soldier:.02,mage:.014,royal:.014,golem:.01,void:.03,rider:0};\nfunction liveChar(c,dt){")

# walking reports its speed (0..1); a small rock backwards starts every move
rep("  c.anim.mode='walk';let prev=0;const trailC=TRAIL[c.t];","  c.anim.mode='walk';c.anim.fv=-1.8;let prev=0;const trailC=TRAIL[c.t];")
rep("    c.anim.phase+=(e-prev)*dist*stride;prev=e;","    c.anim.phase+=(e-prev)*dist*stride;prev=e;c.anim.spd=leap?4*k*(1-k):Math.min(1,k/a,(1-k)/a);")
rep("  r.position.copy(to);r.position.y=0;c.anim.mode='idle';","  r.position.copy(to);r.position.y=0;c.anim.mode='idle';c.anim.spd=0;")

# two springs per piece: a stiff one for the body, a loose one for capes. They overshoot and settle by themselves.
rep("  const toward=(j,n,ax,v,kk=k)=>{if(j)j.rotation[ax]+=((v??R[n][ax])-j.rotation[ax])*kk;};",
"""  const toward=(j,n,ax,v,kk=k)=>{if(j)j.rotation[ax]+=((v??R[n][ax])-j.rotation[ax])*kk;};
  {const tg=A.mode==='walk'?(A.spd||0):0,h=Math.min(dt,.033);A.fv=(A.fv||0)+((tg-(A.fx||0))*95-(A.fv||0)*7.5)*h;A.fx=(A.fx||0)+A.fv*h;
   A.cv=(A.cv||0)+((tg-(A.cx||0))*42-(A.cv||0)*4.2)*h;A.cx=(A.cx||0)+A.cv*h;}
  const LEAN=LEANS[c.arch]||0,lean=LEAN*A.fx;""")
rep("""      else if(c.arch==='royal'||c.arch==='mage')c.body.rotation.z=s*.03;
    }
    return;""","""      else if(c.arch==='royal'||c.arch==='mage')c.body.rotation.z=s*.04;
      if(J.torso)toward(J.torso,'torso','y',R.torso.y+s*TWISTS[c.arch],.3);
    }
    c.body.rotation.x+=(R.body.x+lean-c.body.rotation.x)*Math.min(1,dt*12);
    if(J.head){J.head.rotation.x+=(R.head.x-lean*.6-J.head.rotation.x)*Math.min(1,dt*10);J.head.rotation.y+=(-s*TWISTS[c.arch]*.8-J.head.rotation.y)*.3;}
    if(J.cape)J.cape.rotation.x=R.cape.x+A.cx*.34+Math.sin(A.phase*2)*.03;
    return;""")

# standing: settle after a move, then slow weight shifts so nobody stands like a statue
rep("  c.body.rotation.x+=(R.body.x-c.body.rotation.x)*k;c.body.rotation.z+=(R.body.z-c.body.rotation.z)*k;",
"""  c.body.rotation.x+=(R.body.x+lean-c.body.rotation.x)*Math.min(1,dt*12);c.body.rotation.z+=(R.body.z+Math.sin(t*.55)*SWAYS[c.arch]-c.body.rotation.z)*k;
  if(J.torso&&c.arch!=='rider'&&!A.nervous)J.torso.rotation.y+=Math.sin(t*.43)*.035*k;
  if(J.grip)J.grip.rotation.z+=Math.sin(t*.9+1)*.02*k;
  if(J.hfl){const paw=Math.pow(Math.max(0,Math.sin(t*.37)),10);J.hfl.rotation.x-=.65*paw*k;if(J.hhead)J.hhead.rotation.x+=.22*paw*k;}""")
rep("  if(J.cape)J.cape.rotation.x=R.cape.x+Math.sin(t*1.7)*.04;","  if(J.cape)J.cape.rotation.x=R.cape.x+Math.sin(t*1.7)*.04+A.cx*.34;")
rep("    if(A.cheer)lx=-.35;","    if(A.cheer)lx=-.35;lx-=lean*.6;")
open(dst,'w',encoding='utf-8').write(s); print('ok')
