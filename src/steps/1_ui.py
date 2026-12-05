import re,sys
src,dst=sys.argv[1],sys.argv[2]
s=open(src,encoding='utf-8').read()
a=s.index('<div class="app">'); b=s.index('<script>\n// ====')
old=s[a:b]
styles=''.join(re.findall(r'<style>.*?</style>\n?',old,flags=re.S))
def grab(pat):
    m=re.search(pat,old,flags=re.S); assert m,pat; return m.group(0)
spells=grab(r'<div class="spells" id="spells">.*?</div>')
rules=''.join(re.findall(r'      <p>.*?</p>\n',grab(r'<details class="rules">.*?</details>'),flags=re.S))
new=styles+r'''<style>
/* ===== UI v2: board fills the screen, HUD floats on it, everything else lives in one menu ===== */
html,body{height:100%;overflow:hidden;overscroll-behavior:none}
.app{position:fixed;inset:0;max-width:none;margin:0;padding:0}
.stage{position:absolute;inset:0;display:block}
.view{position:absolute;inset:0;width:auto;aspect-ratio:auto;border-radius:0;border:0;box-shadow:none}
.hud{position:absolute;left:0;right:0;z-index:15;pointer-events:none;transition:opacity .35s}
.hud>*{pointer-events:auto}
.view.cine .hud,.view.cine .evalbar{opacity:0;pointer-events:none}
.view.cine .hud>*{pointer-events:none}
.hud-top{top:0;display:flex;align-items:flex-start;gap:10px;padding:calc(10px + env(safe-area-inset-top)) calc(12px + env(safe-area-inset-right)) 26px calc(14px + env(safe-area-inset-left));
  background:linear-gradient(rgba(8,4,18,.82),rgba(8,4,18,.45) 60%,transparent)}
.turn{flex:1;pointer-events:none}
.status{font:700 clamp(18px,2.4vw,24px)/1.15 Cinzel,serif;text-shadow:0 2px 8px #000}
.sub{font-size:clamp(14px,1.6vw,17px);margin-top:2px;min-height:0;text-shadow:0 1px 4px #000;max-width:34ch}
.chip{display:grid;grid-template-columns:auto auto;gap:3px 7px;align-items:center;min-height:44px;padding:6px 10px;border-radius:12px;border:1px solid var(--line);background:rgba(20,12,40,.72);backdrop-filter:blur(6px);cursor:pointer;font:700 10px Cinzel,serif;color:var(--dim)}
.chip .pip{width:9px;height:9px}.chip .pips{gap:4px}
.chip.claimed{border-color:rgba(226,183,90,.6);color:var(--gold2)}
.ibtn{width:44px;height:44px;flex:none;border-radius:12px;border:1px solid rgba(226,183,90,.5);background:rgba(20,12,40,.72);backdrop-filter:blur(6px);cursor:pointer;display:grid;place-items:center;color:var(--gold2)}
.ibtn svg{width:22px;height:22px}
.ibtn:hover,.chip:hover{background:#2a1b52}
.hud-bot{bottom:0;display:flex;justify-content:center;padding:26px calc(10px + env(safe-area-inset-right)) calc(12px + env(safe-area-inset-bottom)) calc(10px + env(safe-area-inset-left));
  background:linear-gradient(transparent,rgba(8,4,18,.5) 45%,rgba(8,4,18,.85))}
.hud-bot .spells{width:min(100%,440px);gap:8px}
.spell{flex-direction:row;justify-content:center;gap:8px;min-height:54px;padding:6px 8px;border-radius:14px;background:rgba(24,14,48,.8);backdrop-filter:blur(6px);text-align:left}
.spell svg{width:24px;height:24px;flex:none}
.spell .tx{display:flex;flex-direction:column;line-height:1.15}
.spell b{font-size:13px}.spell small{font-size:12px}
.spell.spent{opacity:.35}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.evalbar{position:absolute;left:calc(6px + env(safe-area-inset-left));top:50%;translate:0 -50%;width:6px;height:min(38%,300px);z-index:14;border-radius:4px;transition:opacity .35s}
.evalbar .lbl{display:none}
.vhint{left:0;right:0;bottom:calc(84px + env(safe-area-inset-bottom));text-align:center;font-size:13px}
.skip{top:calc(66px + env(safe-area-inset-top));right:calc(12px + env(safe-area-inset-right))}
.banner.stay{bottom:calc(96px + env(safe-area-inset-bottom))}
/* menu */
.scrim{position:fixed;inset:0;z-index:40;background:rgba(5,2,12,.55);opacity:0;pointer-events:none;transition:opacity .25s}
.drawer{position:fixed;z-index:41;left:0;right:0;bottom:0;max-height:86dvh;display:flex;flex-direction:column;background:linear-gradient(#1b1136,#120a26);border-top:1px solid rgba(226,183,90,.45);border-radius:20px 20px 0 0;
  box-shadow:0 -20px 60px #000;transform:translateY(105%);transition:transform .32s cubic-bezier(.2,.9,.3,1);visibility:hidden}
body.menu .scrim{opacity:1;pointer-events:auto}
body.menu .drawer{transform:none;visibility:visible}
.dhead{display:flex;align-items:center;gap:10px;padding:12px 12px 8px 18px}
.dhead h1{flex:1;font-size:22px}
.tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:0 12px 10px;border-bottom:1px solid var(--line)}
.tabs button{min-height:44px;border:0;border-radius:10px;background:transparent;cursor:pointer;font:700 12px Cinzel,serif;color:var(--dim);letter-spacing:.03em}
.tabs button.on{background:#3a2770;color:var(--gold2)}
.dbody{overflow-y:auto;padding:16px 16px calc(20px + env(safe-area-inset-bottom));scrollbar-width:thin}
.pane{display:none;flex-direction:column;gap:18px}
.pane.on{display:flex}
.pane h2{font:700 13px Cinzel,serif;margin:0 0 8px;color:var(--gold2);letter-spacing:.04em}
.pane .seg{margin-bottom:12px}
.pane .moves{max-height:none}
.spellinfo{display:grid;gap:6px;margin:0;padding:0;list-style:none;font-size:16px}
.spellinfo b{font:700 13px Cinzel,serif}
@media(min-width:820px){
  .drawer{left:auto;top:0;bottom:0;width:400px;max-height:none;border-radius:0;border-top:0;border-left:1px solid rgba(226,183,90,.45);transform:translateX(105%);box-shadow:-20px 0 60px #000}
  .hud-top{padding-left:calc(26px + env(safe-area-inset-left));padding-top:16px;padding-right:18px}
  .hud-bot{padding-bottom:18px}
}
</style>
<div class="app">
<section class="stage" aria-label="3D chess board">
  <div class="view" id="view">
    <div class="loading" id="loading">Conjuring the board…</div>
    <div class="lb lbt" id="lbT"></div><div class="lb lbb" id="lbB"></div>
    <div class="flash" id="flash"></div>
    <div class="fxText" id="fxText"></div>
    <div class="evalbar" id="evalbar" title="Who is ahead (White's share)"><div class="fillw" id="evalfill"></div><div class="lbl" id="evallbl"></div></div>
    <div class="hud hud-top">
      <div class="turn" aria-live="polite"><div class="status" id="status">Your move</div><div class="sub" id="sub">White to move</div></div>
      <button class="chip" id="raceChip" type="button" title="Race for the Arcane Queen: first to 2 captures">
        <span>W</span><div class="pips" id="pipsW"></div><span>B</span><div class="pips" id="pipsB"></div>
      </button>
      <button class="ibtn" id="bMenu" type="button" aria-label="Menu" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
    </div>
    <button class="skip" id="bSkip" type="button" hidden>Skip ›</button>
    <div class="vhint" id="vhint">Drag to turn the board · pinch to zoom · tap a piece to move</div>
    <div class="hud hud-bot">
      <span class="sr" id="spellTitle">Your spellbook</span>
      '''+spells+r'''
      <span class="sr" id="spellHint"></span>
    </div>
    <div class="banner" id="banner" hidden></div>
    <div class="overlay" id="promo"><div class="obox"><h3>Promote to</h3><div class="ochoices" id="promoChoices"></div></div></div>
  </div>
</section>
<div class="scrim" id="scrim"></div>
<aside class="drawer" id="drawer" aria-label="Menu" aria-hidden="true">
  <div class="dhead"><h1>Arcane Chess</h1><button class="ibtn" id="bClose" type="button" aria-label="Close menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
  <div class="tabs" id="tabs"><button data-t="game" class="on">Game</button><button data-t="battle">Battle</button><button data-t="opts">Options</button><button data-t="rules">Rules</button></div>
  <div class="dbody">
    <div class="pane on" data-p="game">
      <div class="ctr">
        <button class="btn pri" id="bNew">New game</button>
        <button class="btn" id="bUndo">Undo</button>
        <button class="btn" id="bFlip">Flip view</button>
        <button class="btn wide" id="bReset">Reset view</button>
      </div>
      <div>
        <p class="lbl2">Mode</p>
        <div class="seg" id="segMode"><button data-v="ai">Vs computer</button><button data-v="pvp">Two players</button></div>
        <div id="aiOpts">
          <p class="lbl2">Play as</p>
          <div class="seg" id="segSide"><button data-v="1">White</button><button data-v="-1">Black</button></div>
          <p class="lbl2">Opponent</p>
          <div class="seg" id="segLevel" style="--n:4"><button data-v="0">Apprentice<span>~600</span></button><button data-v="1">Adept<span>~1000</span></button><button data-v="2">Sorcerer<span>~1400</span></button><button data-v="3">Archmage<span>max</span></button></div>
          <p class="lvdesc" id="lvdesc"></p>
        </div>
      </div>
    </div>
    <div class="pane" data-p="battle">
      <div><h2>The Arcane Queen</h2><p class="racenote" id="raceNote" style="margin:0"></p></div>
      <div><h2>Spells</h2>
        <ul class="spellinfo">
          <li><b class="k1">Fireball</b> destroys any enemy pawn.</li>
          <li><b class="k4">Frost</b> freezes an enemy piece for one turn.</li>
          <li><b class="k3">Blink</b> teleports one of your pieces up to 2 squares.</li>
        </ul>
        <div class="foe" id="foeSpells"></div>
      </div>
      <div><h2>Fallen pieces</h2><div class="capt" id="capW"></div><div class="capt" id="capB" style="margin-top:4px"></div></div>
      <div><h2>Moves</h2><div class="moves" id="moves"></div></div>
    </div>
    <div class="pane" data-p="opts">
      <div class="ctr">
        <button class="btn" id="bSound">Sound on</button>
        <button class="btn" id="bFx">Effects: epic</button>
        <button class="btn" id="bSpeed">Speed: normal</button>
        <button class="btn" id="bCine">Close-ups: on</button>
        <button class="btn wide" id="bGfx">Graphics: high</button>
      </div>
    </div>
    <div class="pane rules" data-p="rules">
'''+rules+r'''    </div>
  </div>
</aside>
</div>

'''
# wrap spell text so icon + words sit side by side
new=re.sub(r'<b>(Fireball|Frost|Blink)</b><small>Ready</small>',r'<span class="tx"><b>\1</b><small>Ready</small></span>',new)
s=s[:a]+new+s[b:]
# drop the old page header (title + tagline) – the title now lives in the menu
def rep(old,new_,cnt=1):
    global s
    assert s.count(old)>=1,old[:60]
    s=s.replace(old,new_,cnt)
# camera distance leaves room for the HUD strips
rep("function fitRad(){const a=view.clientWidth/Math.max(1,view.clientHeight);return 16.8/Math.min(1,a);}",
    "function fitRad(){const w=view.clientWidth,h=Math.max(1,view.clientHeight),hud=Math.min(170,h*.3);return 16.8*Math.max(1,h/Math.max(1,w),h/(h-hud));}")
# hide HUD during close-ups
rep("if(lbT.style.height!==bar){lbT.style.height=bar;lbB.style.height=bar;}",
    "if(lbT.style.height!==bar){lbT.style.height=bar;lbB.style.height=bar;view.classList.toggle('cine',cw>.02);}")
# refit on rotate / window resize
rep("new ResizeObserver(()=>{resize();}).observe(view);",
    "new ResizeObserver(()=>{resize();if(!S.busy)cam.tRad=fitRad();}).observe(view);")
# race chip state
rep("$('#pipsW').innerHTML=pips(I.caps[0]);","$('#raceChip').classList.toggle('claimed',!!I.aq);$('#pipsW').innerHTML=pips(I.caps[0]);")
# menu wiring
menu=r'''
// ---- menu (one drawer for everything that is not needed mid-move) ----
const MENU={open(tab){if(tab)MENU.tab(tab);document.body.classList.add('menu');$('#drawer').setAttribute('aria-hidden','false');$('#bMenu').setAttribute('aria-expanded','true');$('#vhint').style.opacity=0;},
  close(){document.body.classList.remove('menu');$('#drawer').setAttribute('aria-hidden','true');$('#bMenu').setAttribute('aria-expanded','false');},
  tab(t){document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));document.querySelectorAll('.pane').forEach(p=>p.classList.toggle('on',p.dataset.p===t));$('.dbody').scrollTop=0;}};
$('#bMenu').onclick=()=>{SND.init();MENU.open();};
$('#bClose').onclick=$('#scrim').onclick=()=>MENU.close();
$('#raceChip').onclick=()=>MENU.open('battle');
$('#tabs').onclick=e=>{const b=e.target.closest('button');if(b)MENU.tab(b.dataset.t);};
addEventListener('keydown',e=>{if(e.key==='Escape')MENU.close();});
for(const id of ['bNew','bUndo','bFlip','bReset'])$('#'+id).addEventListener('click',()=>MENU.close());
for(const id of ['segMode','segSide'])$('#'+id).addEventListener('click',e=>{if(e.target.closest('button'))MENU.close();});
renderer.domElement.addEventListener('pointerdown',()=>{$('#vhint').style.opacity=0;},{once:true});setTimeout(()=>{$('#vhint').style.opacity=0;},9000);

applyGfx();
loop();
newGame();
'''
rep("\napplyGfx();\nloop();\nnewGame();\n",menu)

# portrait screens look down more steeply so the board stands taller; fog no longer swallows a far camera
rep("function resetView(){","function fitPhi(){return view.clientWidth<view.clientHeight*.8?.52:.8;}\nfunction resetView(){")
rep("cam.tPhi=.8;cam.tRad=fitRad();}","cam.tPhi=fitPhi();cam.tRad=fitRad();}")
rep("cam.tPhi=.8;cam.tRad=fitRad();\n","cam.tPhi=fitPhi();cam.tRad=fitRad();\n")
rep("resize();if(!S.busy)cam.tRad=fitRad();","resize();if(!S.busy){cam.tRad=fitRad();cam.tPhi=fitPhi();}")
rep("const sp=Math.sin(cam.phi);","const sp=Math.sin(cam.phi);scene.fog.density=.03*16.8/Math.max(16.8,cam.rad);")
# old header
m=re.search(r'<header class="top">.*?</header>\s*<div class="main">\s*',s,flags=re.S)
if m: s=s[:m.start()]+s[m.end():]
open(dst,'w',encoding='utf-8').write(s)
print('ok',len(s))
