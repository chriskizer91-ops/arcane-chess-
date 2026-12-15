import sys,time; import os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from stage import Stage
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..','_shots','')+(sys.argv[1] if len(sys.argv)>1 else 'a')
names={1:'pawn',2:'knight',3:'bishop',4:'rook',5:'queen',6:'king',7:'arcane-rook',8:'arcane-bishop',9:'arcane-queen'}
tgt={1:27,2:19,3:27,4:28,5:28,6:28,7:28,8:27,9:28}
only=[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else list(names)
t0=time.time()
with Stage(480,400) as st:
    for t in only:
        pcs={36:t,tgt[t]:-1,4:-6}
        if t!=6: pcs[60]=6
        st.setup(pcs)
        print(names[t],st.move(36,tgt[t]),flush=True)
        fr=st.film(2.4,every=.12,start=.35)
        st.sheet(fr,f'{OUT}_{names[t]}.jpg',cols=5,labels=[f'{.35+.12*(i+1):.2f}s' for i in range(len(fr))])
        st.until_idle()
        print('  errors',st.errors[:3],round(time.time()-t0),'s',flush=True)
