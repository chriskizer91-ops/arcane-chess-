#!/usr/bin/env python3
"""ingame.py TAG : splice current pieces into the real game, run it in high graphics, take whole-board + close-up shots, report fps-ish and triangles."""
import sys,subprocess,json,os
from playwright.sync_api import sync_playwright
tag=sys.argv[1]; W='/home/claude/work'
subprocess.run([sys.executable,f'{W}/bench/splice.py',os.environ.get('BASE',f'{W}/build/index5.html'),f'{W}/site/t3.html','--bench'],check=True,capture_output=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',chromium_sandbox=True,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files'])
    ctx=b.new_context(viewport={'width':412,'height':915},is_mobile=True,has_touch=True)
    pg=ctx.new_page(); logs=[]
    pg.on('pageerror',lambda e:logs.append('PAGEERR '+str(e)[:300])); pg.on('console',lambda m:m.type=='error' and logs.append(m.text[:200]))
    pg.add_init_script("try{localStorage.setItem('arcaneChess3d',JSON.stringify({gv:2,gfx:'high',cine:false,sound:false,rules:2}))}catch(e){}")
    t0=pg.evaluate("Date.now()"); pg.goto(f'file://{W}/site/t3.html#nocard'); pg.wait_for_timeout(12000)
    tr=pg.evaluate("(()=>{let n=0;DBG.pObjs.forEach(o=>{if(!o)return;o.traverse(m=>{if(m.isMesh&&m.geometry){const g=m.geometry;n+=(g.index?g.index.count:g.attributes.position.count)/3;}});});return Math.round(n)})()")
    print('board triangles',tr,'errors',logs[:5])
    pg.screenshot(path=f'{W}/ig_{tag}_board.png')
    pg.add_style_tag(content='.hud,.evalbar,.vhint{display:none!important}')
    for name,sq,rad,phi,th,yo in json.loads(sys.argv[2]) if len(sys.argv)>2 else []:
        pg.evaluate(f"(()=>{{const o=DBG.pObjs[{sq}],c=DBG.cam;c.target.set(o.position.x,{yo},o.position.z);c.rad=c.tRad={rad};c.phi=c.tPhi={phi};c.theta=c.tTheta={th};}})()")
        pg.wait_for_timeout(3000); pg.screenshot(path=f'{W}/ig_{tag}_{name}.png')
    b.close()
