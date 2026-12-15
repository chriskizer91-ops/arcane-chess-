import sys,time; import os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from stage import Stage
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..','_shots','')+(sys.argv[1] if len(sys.argv)>1 else 'a')
only=sys.argv[2].split(',') if len(sys.argv)>2 else ['fire','frost','blink','summon','mate','check']
t0=time.time()
def film(st,name,sec,every=.3,start=.2):
    fr=st.film(sec,every=every,start=start)
    st.sheet(fr,f'{OUT}_{name}.jpg',cols=6,scale=.5,labels=[f'{start+every*(i+1):.1f}s' for i in range(len(fr))])
    st.until_idle(); print(name,'errors',st.errors[:3],round(time.time()-t0),'s',flush=True)
with Stage(412,915,mobile=True) as st:
    base={60:6,4:-6,59:5,3:-5,57:2,1:-2,58:8,2:-8,56:7,0:-7,52:1,51:1,53:1,12:-1,11:-1,13:-1,36:1,27:-1}
    if 'fire' in only:
        st.setup(base); print(st.move(27,27,1)); film(st,'fire',3.6)
    if 'frost' in only:
        st.setup(base); print(st.move(3,3,2)); film(st,'frost',2.4,every=.2)
    if 'blink' in only:
        st.setup(base); print(st.move(57,41,3)); film(st,'blink',2.4,every=.2)
    if 'summon' in only:
        st.setup(base,caps=[1,0]); print(st.move(36,27))
        for i in range(40):
            st.run(.25)
            if st.js("!!DBG.S.placing"): break
        st.page_shot(OUT+'_summon_choose.png')
        print('placing options',st.js("DBG.S.placing&&DBG.S.placing.options"))
        st.js("(()=>{const D=DBG,{u,res}=D.S.placing,sq=61;D.S.placing=null;D.G.relocateAQ(u,sq);D.S.hide=sq;D.render();res();})()")
        film(st,'summon',4.2,every=.3,start=.1)
        st.page_shot(OUT+'_summon_after.png'); print('aq on board',st.js("Array.from(DBG.G.board).indexOf(9)"))
    if 'check' in only:
        st.setup({60:6,4:-6,59:5,12:-1}); print(st.move(59,31)); film(st,'check',3,every=.25)
    if 'mate' in only:
        st.setup({18:6,0:-6,49:5,63:-4,62:-2,55:-1}); print(st.move(49,9)); film(st,'mate',5.4,every=.3)
        st.run(1.5); st.page_shot(OUT+'_mate_end.png'); print('over',st.js("JSON.stringify(DBG.S.over)"))
