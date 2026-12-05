import sys
src,dst=sys.argv[1],sys.argv[2]
s=open(src,encoding='utf-8').read()
def rep(old,new_,n=1):
    global s
    assert s.count(old)==n,(s.count(old),old[:70]); s=s.replace(old,new_)
# rim light: surfaces whose stored normals face inward (the knight's horse cloth) were getting the full rim colour everywhere
rep("clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.0,1.0)","clamp(abs(dot(normalize(vNormal),normalize(vViewPosition))),0.0,1.0)",2)
# glow slider
rep("const S={tips:saved.tips!==false,","const S={glow:saved.glow==null?1:saved.glow,tips:saved.tips!==false,")
rep("JSON.stringify({tips:S.tips,","JSON.stringify({glow:S.glow,tips:S.tips,")
rep("    bloomP.strength=.5+bloomPulse*.35;","    bloomP.strength=(.5+bloomPulse*.35)*S.glow;")
rep("""        <button class="btn" id="bTips">Reminders: on</button>
      </div>""","""        <button class="btn" id="bTips">Reminders: on</button>
      </div>
      <label class="sld"><span>Glow <b id="glowV">100%</b></span><input type="range" id="rGlow" min="0" max="150" step="5" value="100"></label>""")
rep("/* reminders */","""/* slider */
.sld{display:grid;gap:8px;font:700 13px Cinzel,serif;color:var(--gold2);letter-spacing:.04em}
.sld span{display:flex;justify-content:space-between}.sld b{color:var(--dim);font-weight:700}
.sld input{width:100%;height:32px;accent-color:#e2b75a}
/* reminders */""")
rep("\n// ---- menu (one drawer","""
{const r=$('#rGlow'),v=$('#glowV'),show=()=>{r.value=Math.round(S.glow*100);v.textContent=Math.round(S.glow*100)+'%';};show();
 r.oninput=()=>{S.glow=r.value/100;v.textContent=r.value+'%';};r.onchange=()=>persist();}
// ---- menu (one drawer""")
open(dst,'w',encoding='utf-8').write(s); print('ok')
