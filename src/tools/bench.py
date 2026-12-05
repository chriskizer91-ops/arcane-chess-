#!/usr/bin/env python3
"""bench.py PIECE [--tag NAME]
Builds the game with the current pieces/*.js, renders PIECE on a neutral turntable and writes
out/PIECE[-tag]/sheet.jpg (reference art on top, renders below) plus the individual PNG views and report.json.
PIECE: pawn knight bishop rook queen king arcane-rook arcane-bishop arcane-queen"""
import sys,os,json,subprocess,math
HERE=os.path.dirname(os.path.abspath(__file__)); SITE='/home/claude/work/site'
TYPES={'pawn':1,'knight':2,'bishop':3,'rook':4,'queen':5,'king':6,'arcane-rook':7,'arcane-bishop':8,'arcane-queen':9}
piece=sys.argv[1]; assert piece in TYPES,__doc__
tag=sys.argv[sys.argv.index('--tag')+1] if '--tag' in sys.argv else ''
out=f'{HERE}/out/{piece}{"-"+tag if tag else ""}'; os.makedirs(out,exist_ok=True)
r=subprocess.run([sys.executable,f'{HERE}/splice.py','/home/claude/work/build/index4.html',f'{SITE}/bench.html','--bench'],capture_output=True,text=True)
if r.returncode: print(r.stdout,r.stderr); sys.exit(1)
from playwright.sync_api import sync_playwright
from PIL import Image
base=json.load(open(f'{HERE}/baseline.json')) if os.path.exists(f'{HERE}/baseline.json') else {}
rep={'piece':piece,'errors':[]}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',chromium_sandbox=True,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files'])
    pg=b.new_context(viewport={'width':560,'height':560}).new_page()
    pg.on('pageerror',lambda e:rep['errors'].append('PAGE ERROR: '+str(e)[:600]))
    pg.on('console',lambda m:m.type=='error' and rep['errors'].append('console: '+m.text[:300]))
    pg.goto(f'file://{SITE}/bench.html#bench'); pg.wait_for_timeout(1500)
    if not pg.evaluate("typeof BENCH!=='undefined'"):
        print(json.dumps(rep,indent=1)); print('BENCH did not start - fix the errors above (usually a syntax/runtime error in your piece file).'); sys.exit(1)
    for _ in range(40):
        if pg.evaluate("BENCH.ready()"): break
        pg.wait_for_timeout(250)
    shots=[]
    def grab(name):
        pg.wait_for_timeout(350); f=f'{out}/{name}.png'; pg.locator('canvas.gl').screenshot(path=f); shots.append(f)
    for side,sn in [(1,'white'),(-1,'black')]:
        try: info=pg.evaluate(f"BENCH.load({TYPES[piece]},{side})")
        except Exception as e: rep['errors'].append('build failed: '+str(e)[:600]); break
        rep[sn]=info
        mn,mx=info['min'],info['max']; cy=(mn[1]+mx[1])/2; dim=max(mx[1]-mn[1],mx[0]-mn[0],mx[2]-mn[2]); dist=dim*1.95+0.2
        J=info['joints']; hy=J.get('head',[0,mx[1]*.85,0]); 
        if piece=='knight' and 'head' in J: pass
        views=[('front',0,.1,dist,cy),('threeq',.75,.14,dist,cy),('side',math.pi/2,.1,dist,cy),('back',math.pi,.1,dist,cy)] if side>0 else [('threeq',.75,.14,dist,cy),('backq',math.pi-.75,.14,dist,cy)]
        for n,th,ph,d,ty in views:
            pg.evaluate(f"BENCH.view({th},{ph},{d},{ty})"); grab(f'{sn}-{n}')
        hd=max(.55,dim*.62)
        pg.evaluate(f"BENCH.view(.55,.08,{hd},{hy[1]+.05})"); grab(f'{sn}-head')
        pg.evaluate(f"BENCH.view(-.5,.12,{hd*1.15},{cy})"); grab(f'{sn}-mid')
        if side>0:
            pg.evaluate(f"BENCH.view(.6,.25,{hd},{mn[1]+dim*.16})"); grab(f'{sn}-low')
    b.close()
# checks
w=rep.get('white'); notes=[]
if w and piece in base:
    B=base[piece]; miss=[j for j in B['joints'] if j not in w['joints']]
    if miss: notes.append('MISSING JOINTS (animation will break): '+', '.join(miss))
    moved=[f"{j} {B['joints'][j]}->{w['joints'][j]}" for j in B['joints'] if j in w['joints'] and max(abs(a-c) for a,c in zip(B['joints'][j],w['joints'][j]))>.06]
    if moved: notes.append('joints moved more than 0.06 from the original (check the animation still makes sense): '+'; '.join(moved))
    if abs(w['h']-B['h'])>.05: notes.append(f"userData.h changed {B['h']} -> {w['h']} (keep the piece height within 0.05 of the original)")
    if abs(w['max'][1]-B['max'][1])>.12: notes.append(f"top of model moved {B['max'][1]} -> {w['max'][1]}")
    if w['min'][1]<-.02: notes.append(f"model goes below the board (min y {w['min'][1]})")
    rep['baselineTris']=B['tris']
rep['notes']=notes
json.dump(rep,open(f'{out}/report.json','w'),indent=1)
# contact sheet
if shots:
    cell=400; cols=4; refs=sorted(os.listdir(f'{HERE}/refs/{piece}')) if os.path.isdir(f'{HERE}/refs/{piece}') else []
    rows=(len(shots)+cols-1)//cols; refh=0; rim=None
    if refs:
        rim=Image.open(f'{HERE}/refs/{piece}/{refs[0]}').convert('RGB'); k=cols*cell/rim.width; rim=rim.resize((cols*cell,int(rim.height*k)),Image.LANCZOS)
        if rim.height>900: t=(rim.height-900)//2; rim=rim.crop((0,t,rim.width,t+900))
        refh=rim.height
    S=Image.new('RGB',(cols*cell,refh+rows*cell),(30,30,30))
    if rim: S.paste(rim,(0,0))
    for i,f in enumerate(shots): S.paste(Image.open(f).convert('RGB').resize((cell,cell),Image.LANCZOS),((i%cols)*cell,refh+(i//cols)*cell))
    S.save(f'{out}/sheet.jpg',quality=88)
short={k:rep[k] for k in ('errors','notes') }
for sn in ('white','black'):
    if sn in rep: short[sn]={k:rep[sn][k] for k in ('tris','extraTris','buildMs','h','min','max')}
if 'baselineTris' in rep: short['originalTris']=rep['baselineTris']
print(json.dumps(short,indent=1)); print('sheet:',f'{out}/sheet.jpg' if shots else 'none','| views:',', '.join(os.path.basename(s) for s in shots))
