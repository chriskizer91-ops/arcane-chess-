import sys,time; import os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from stage import Stage
from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..','_shots','')+(sys.argv[1] if len(sys.argv)>1 else 'a')
with Stage(412,915,mobile=True,rules=2) as st:
    st.js("DBG.newGame()"); st.pg.wait_for_timeout(900); st.run(2.5)
    a=st.shot(); 
    st.look(60,rad=5.2,phi=1.0,theta=0,y=.45); st.run(1.5); b=st.shot()
    st.look(59,rad=2.6,phi=1.15,theta=.5,y=.5); st.run(1.5); c=st.shot()
    st.look(4,rad=5.2,phi=1.0,theta=3.14159,y=.45); st.run(1.5); d=st.shot()
    st.sheet([a,b,c,d],OUT+'_view.jpg',cols=4)
    print('errors',st.errors[:3])
