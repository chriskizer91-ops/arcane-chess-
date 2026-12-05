import sys
src,dst=sys.argv[1],sys.argv[2]
s=open(src,encoding='utf-8').read()
def rep(old,new_,cnt=1):
    global s
    assert s.count(old)>=1,old[:70]
    s=s.replace(old,new_) if cnt==0 else s.replace(old,new_,cnt)
# ---- engine: three rule sets (0 standard, 1 arcane pieces, 2 arcane pieces + spells) ----
rep("  function reset(){\n    const back=[AR,N,AB,Q,K,B,N,R];","  function reset(v){\n    v=v==null?2:v;const back=v?[AR,N,AB,Q,K,B,N,R]:[R,N,B,Q,K,B,N,R];")
rep("aq=0;frozen=-1;caps[0]=caps[1]=0;spells[0]=spells[1]=7;\n    recompute();repLen=0;keys();","aq=v?0:2;frozen=-1;caps[0]=caps[1]=0;spells[0]=spells[1]=v===2?7:0;\n    recompute();repLen=0;keys();")
# ---- settings ----
rep("const S={gfx:saved.gfx||(lowDefault?'low':'high'),","const S={rules:saved.rules??2,pr:2,gfx:(saved.gv===2&&saved.gfx)||(reduced?'low':'high'),")
rep("JSON.stringify({gfx:S.gfx,","JSON.stringify({gv:2,rules:S.rules,gfx:S.gfx,")
rep("  G.reset();if(W)","  G.reset(S.rules);document.body.dataset.rules=S.rules;if(W)")
rep("renderer.setPixelRatio(Math.min(hi?2:1.5,devicePixelRatio||1));\n  const sz=","renderer.setPixelRatio(Math.min(hi?S.pr:1.5,devicePixelRatio||1));\n  const sz=")
rep("Math.min(26,Math.max(7,","Math.min(Math.max(26,fitRad()*1.25),Math.max(7,",0)
# ---- UI ----
rep("        <p class=\"lbl2\">Mode</p>","""        <p class="lbl2">Rules</p>
        <div class="seg" id="segRules" style="--n:3"><button data-v="0">Standard<span>classic chess</span></button><button data-v="1">Arcane<span>magic pieces</span></button><button data-v="2">Epic<span>pieces + spells</span></button></div>
        <p class="lvdesc" id="rulesDesc" style="margin-bottom:14px"></p>
        <p class="lbl2">Mode</p>""")
rep('<div><h2>The Arcane Queen</h2>','<div class="aqsec"><h2>The Arcane Queen</h2>')
rep('<div><h2>Spells</h2>','<div class="spsec"><h2>Spells</h2>')
rep("/* menu */","""body[data-rules="0"] #raceChip,body[data-rules="0"] .aqsec,body[data-rules="0"] .hud-bot,body[data-rules="1"] .hud-bot,body[data-rules="0"] .spsec,body[data-rules="1"] .spsec{display:none}
body[data-rules="0"] .vhint,body[data-rules="1"] .vhint{bottom:calc(18px + env(safe-area-inset-bottom))}
/* menu */""")
rep("  document.querySelectorAll('#segMode button')","  document.querySelectorAll('#segRules button').forEach(b=>b.classList.toggle('on',+b.dataset.v===S.rules));\n  $('#rulesDesc').textContent=RULESET[S.rules];\n  document.querySelectorAll('#segMode button')")
rep("\n// ---- menu (one drawer","\nconst RULESET=['Plain chess. No arcane pieces, no Arcane Queen, no spells.','Arcane Rook and Arcane Bishop on the board, and the race to summon the Arcane Queen. No spells.','Everything: arcane pieces, the Arcane Queen race, and three one-use spells each.'];\n$('#segRules').onclick=e=>{const b=e.target.closest('button');if(!b||S.busy||+b.dataset.v===S.rules)return;S.rules=+b.dataset.v;persist();MENU.close();newGame();};\n// if high graphics runs slowly, lower the screen sharpness a step instead of the piece detail\n{let n=0,t0=0,rounds=0;const tick=t=>{if(rounds>=4||S.gfx!=='high')return;if(!t0)t0=t;n++;if(t-t0>=4000){const fps=n*1000/(t-t0);n=0;t0=t;rounds++;if(!document.hidden&&fps<24&&S.pr>1){S.pr=Math.max(1,S.pr-.5);renderer.setPixelRatio(Math.min(S.pr,devicePixelRatio||1));resize();}}requestAnimationFrame(tick);};setTimeout(()=>requestAnimationFrame(tick),4000);}\n// ---- menu (one drawer")
# rules text
rep('<div class="pane rules" data-p="rules">\n','<div class="pane rules" data-p="rules">\n      <p>Three ways to play, chosen in the Game tab: <em>Standard</em> is plain chess. <em>Arcane</em> adds the arcane pieces and the Arcane Queen. <em>Epic</em> adds the spells on top.</p>\n')
open(dst,'w',encoding='utf-8').write(s); print('ok',len(s))
