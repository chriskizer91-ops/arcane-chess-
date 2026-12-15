import sys,time; import os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from stage import Stage
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..','_shots','')+sys.argv[1]
moves={'pawn':(1,52,36,1.6),'queen':(5,59,35,2.6),'king':(6,60,52,1.4),'bishop':(3,61,34,3.0),'rook':(4,63,39,3.0),'knight':(2,62,45,1.6),'aq':(9,59,35,2.2),'ab':(8,61,34,3.0),'ar':(7,63,39,3.0)}
only=sys.argv[2].split(',') if len(sys.argv)>2 else list(moves)
with Stage(520,440,cine=False) as st:
    for n in only:
        t,f,to,sec=moves[n]
        pcs={f:t,4:-6}
        if t!=6: pcs[60]=6
        st.setup(pcs); st.js(f'window.TRK=DBG.po[{f}]'); st.look(f,rad=3.6,phi=1.08,theta=.45,y=.45); st.run(1.0)
        print(n,st.move(f,to),flush=True)
        fr=[]
        for i in range(15):
            st.run(sec/15,1/60); st.js('(()=>{const c=DBG.cam,p=TRK.position;c.target.set(p.x,.45,p.z);})()'); st.run(.0001); fr.append(st.shot())
        st.sheet([x.crop((110,30,410,410)) for x in fr],f'{OUT}_walk_{n}.jpg',cols=5)
        st.until_idle()
    print('errors',st.errors[:3])
