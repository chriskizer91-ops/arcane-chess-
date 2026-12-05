import sys
src,dst=sys.argv[1],sys.argv[2]
s=open(src,encoding='utf-8').read()
def rep(old,new_):
    global s
    assert s.count(old)==1,(s.count(old),old[:70])
    s=s.replace(old,new_)
# ---------- close-up camera: frame the fight itself, and widen the shot on tall screens ----------
rep("""  const w=view.clientWidth,k=w<480?1.85:w<700?1.45:1;""","""  const w=view.clientWidth,k=1.15/Math.min(1,w/Math.max(1,view.clientHeight));""")
rep("""  const m=p0.clone().lerp(p1,.5),d=p1.clone().sub(p0);d.y=0;if(d.lengthSq()<1e-4)d.set(0,0,1);d.normalize();""",
    """  // the fight happens on the victim's square: aim there (attacker stands just short of it), not at the midpoint of a long run-up
  const d=p1.clone().sub(p0);d.y=0;const far=d.length()>1.3;if(d.lengthSq()<1e-4)d.set(0,0,1);d.normalize();
  const m=(far?p1.clone().addScaledVector(d,-.8):p0.clone()).lerp(p1,.5);""")
# ---------- reminders ----------
rep("S={rules:saved.rules??2,","S={tips:saved.tips!==false,rules:saved.rules??2,")
rep("JSON.stringify({gv:2,","JSON.stringify({tips:S.tips,gv:2,")
rep("""  $('#status').innerHTML=esc(st)""","""  let tip='';
  if(S.tips&&!S.over&&!S.busy&&!S.thinking&&!S.placing&&!S.spell&&humanTurn()){
    const sp=S.sel>=0?abs(G.board[S.sel]):0;
    if(sp===AR)tip='Arcane Rook: moves like a rook, and can also step one square diagonally.';
    else if(sp===AB)tip='Arcane Bishop: moves like a bishop, and can also step one square straight.';
    else if(sp===AQ)tip='Arcane Queen: moves like a queen, and also jumps like a knight.';
    else if(S.rules>0&&!I.aq&&I.caps[si]===1)tip='One more capture and you summon the Arcane Queen.';
    else if(S.rules>0&&!I.aq&&I.caps[si?0:1]===1)tip='Careful: one more capture and your opponent summons the Arcane Queen.';
    else if(S.rules===2&&I.full<=2)tip='Spells work once each and use your whole turn.';
  }
  const tp=$('#tip');tp.textContent=tip;tp.classList.toggle('show',!!tip);
  $('#bTips').textContent='Reminders: '+(S.tips?'on':'off');$('#bTips').classList.toggle('on',S.tips);
  $('#status').innerHTML=esc(st)""")
rep("""    <button class="skip" id="bSkip" type="button" hidden>Skip ›</button>""","""    <div class="tip" id="tip" aria-live="polite"></div>
    <button class="skip" id="bSkip" type="button" hidden>Skip ›</button>""")
rep("""        <button class="btn wide" id="bGfx">Graphics: high</button>""","""        <button class="btn" id="bGfx">Graphics: high</button>
        <button class="btn" id="bTips">Reminders: on</button>""")
rep("""        <button class="btn wide" id="bReset">Reset view</button>""","""        <button class="btn" id="bReset">Reset view</button>
        <button class="btn wide" id="bHow">How to play</button>""")
# ---------- title card ----------
rep("/* menu */","""/* reminders */
.tip{position:absolute;z-index:14;left:50%;top:calc(74px + env(safe-area-inset-top));translate:-50% 0;width:max-content;max-width:min(92%,460px);padding:8px 14px;border-radius:12px;background:rgba(20,12,40,.82);border:1px solid var(--line);
  font-size:15px;line-height:1.3;text-align:center;color:var(--gold2);backdrop-filter:blur(6px);opacity:0;pointer-events:none;transition:opacity .3s}
.tip.show{opacity:1}
.view.cine .tip{opacity:0}
/* title card */
.card{position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;padding:calc(14px + env(safe-area-inset-top)) 14px calc(14px + env(safe-area-inset-bottom));background:rgba(6,3,14,.72);backdrop-filter:blur(3px)}
.card.show{display:flex}
.cbox{width:min(100%,480px);max-height:100%;overflow-y:auto;background:linear-gradient(#1d1238,#120a26);border:1px solid rgba(226,183,90,.55);border-radius:18px;padding:22px 20px 18px;box-shadow:0 20px 70px #000;scrollbar-width:thin}
.cbox h1{font-size:clamp(28px,7vw,38px);text-align:center;margin:0}
.cbox .tag{text-align:center;color:var(--dim);font-style:italic;margin:2px 0 16px;font-size:16px}
.cbox ul{list-style:none;margin:0 0 14px;padding:0;display:grid;gap:9px;font-size:16px;line-height:1.3;min-height:6em}
.cbox li{display:grid;grid-template-columns:22px 1fr;gap:8px;align-items:start}
.cbox li i{font-style:normal;text-align:center;font-variant-emoji:text}
.cbox li b{font:700 13px Cinzel,serif}
.cbox .seg{margin-bottom:14px}
.cbox .row{display:grid;grid-template-columns:1fr 1.4fr;gap:8px}
/* menu */""")
rep("""<div class="scrim" id="scrim"></div>""","""<div class="card" id="card" role="dialog" aria-label="How to play">
  <div class="cbox">
    <h1>Arcane Chess</h1>
    <p class="tag">Chess, with a few new rules. Pick how much magic you want.</p>
    <div class="seg" id="cardRules" style="--n:3"><button data-v="0">Standard<span>classic chess</span></button><button data-v="1">Arcane<span>magic pieces</span></button><button data-v="2">Epic<span>pieces + spells</span></button></div>
    <ul id="cardList"></ul>
    <div class="row"><button class="btn" id="cardTips">Reminders: on</button><button class="btn pri" id="cardGo" style="grid-column:auto">Begin</button></div>
  </div>
</div>
<div class="scrim" id="scrim"></div>""")
rep("\n// ---- menu (one drawer","""
// ---- title card: what is different from ordinary chess, for the chosen rules ----
const CARD={v:2,
  lines:[
   [['♟','<b>Standard</b> Chess exactly as you know it: castling, en passant, promotion. No magic.']],
   [['♜','<b class="k1">Arcane Rook</b> (the burning golem on the a-file) moves like a rook, and can also step one square diagonally.'],
    ['♝','<b class="k2">Arcane Bishop</b> (the green gem on the c-file) moves like a bishop, and can also step one square straight.'],
    ['♛','<b class="k3">Arcane Queen</b> The first side to capture 2 pieces summons her. She moves like a queen and jumps like a knight. There is only one.']],
   [['✦','<b>Spells</b> You each get three. Each works once and uses your whole turn.'],
    ['🔥','<b class="k1">Fireball</b> destroys any enemy pawn.'],
    ['❄','<b class="k4">Frost</b> freezes an enemy piece for one turn.'],
    ['✧','<b class="k3">Blink</b> teleports one of your pieces up to 2 squares.']]],
  draw(){document.querySelectorAll('#cardRules button').forEach(b=>b.classList.toggle('on',+b.dataset.v===CARD.v));
    const L=CARD.v===0?CARD.lines[0]:CARD.v===1?CARD.lines[1]:CARD.lines[1].concat(CARD.lines[2]);
    $('#cardList').innerHTML=L.map(([i,t])=>`<li><i>${i}</i><span>${t}</span></li>`).join('')+(CARD.v?'<li><i></i><span>Everything else is normal chess.</span></li>':'');
    $('#cardTips').textContent='Reminders: '+(S.tips?'on':'off');$('#cardTips').classList.toggle('on',S.tips);},
  show(){CARD.v=S.rules;CARD.draw();$('#card').classList.add('show');},
  hide(){$('#card').classList.remove('show');}};
$('#cardRules').onclick=e=>{const b=e.target.closest('button');if(b){CARD.v=+b.dataset.v;CARD.draw();}};
$('#cardTips').onclick=$('#bTips').onclick=()=>{S.tips=!S.tips;persist();CARD.draw();renderSide();};
$('#cardGo').onclick=()=>{SND.init();CARD.hide();if(CARD.v!==S.rules&&!S.busy){S.rules=CARD.v;persist();newGame();}};
$('#bHow').onclick=()=>{MENU.close();CARD.show();};
if(!location.hash.startsWith('#bench')&&!location.hash.startsWith('#nocard'))setTimeout(()=>CARD.show(),0);
// ---- menu (one drawer""")
rep("for(const id of ['bNew','bUndo','bFlip','bReset'])","for(const id of ['bNew','bUndo','bFlip','bReset'])")
open(dst,'w',encoding='utf-8').write(s); print('ok',len(s))
