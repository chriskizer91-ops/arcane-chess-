import sys,math
from playwright.sync_api import sync_playwright
from PIL import Image
page=sys.argv[1]; out=sys.argv[2]
views=[(0,0,11.4,.575),(.75,.1,11.4,.575),(math.pi/2,0,11.4,.575),(math.pi-.75,.1,11.4,.575),(math.pi,0,11.4,.575),(-math.pi/2,0,11.4,.575),(.5,.75,12,.5),(.45,.1,4.6,.95)]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',chromium_sandbox=True,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files'])
    pg=b.new_context(viewport={'width':700,'height':900}).new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)[:300])); pg.on('console',lambda m:m.type=='error' and errs.append(m.text[:300]))
    pg.goto('file:///home/claude/work/site/'+page); pg.wait_for_timeout(2500); ims=[]
    for i,v in enumerate(views):
        pg.evaluate(f"view({v[0]},{v[1]},{v[2]},{v[3]})"); pg.wait_for_timeout(500); f=f'/tmp/qs_{i}.png'; pg.locator('#c').screenshot(path=f); ims.append(Image.open(f).convert('RGB'))
    b.close(); print('errors',errs[:4])
S=Image.new('RGB',(4*420,2*540))
for i,im in enumerate(ims): S.paste(im.resize((420,540),Image.LANCZOS),((i%4)*420,(i//4)*540))
S.save(out,quality=90)
