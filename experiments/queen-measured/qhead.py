import sys,math
from playwright.sync_api import sync_playwright
from PIL import Image
page=sys.argv[1]; out=sys.argv[2]
views=[(0,0,3.6,.93),(.8,.1,3.6,.93),(math.pi/2,0,3.6,.93),(math.pi,0,3.6,.93),(.6,.8,3.6,.93)]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',chromium_sandbox=True,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files'])
    pg=b.new_context(viewport={'width':700,'height':900}).new_page()
    pg.goto('file:///home/claude/work/site/'+page); pg.wait_for_timeout(2500); ims=[]
    for i,v in enumerate(views):
        pg.evaluate(f"view({v[0]},{v[1]},{v[2]},{v[3]})"); pg.wait_for_timeout(400); f=f'/tmp/qh_{i}.png'; pg.locator('#c').screenshot(path=f); ims.append(Image.open(f).convert('RGB').crop((100,200,600,700)))
    b.close()
S=Image.new('RGB',(5*340,340))
for i,im in enumerate(ims): S.paste(im.resize((340,340),Image.LANCZOS),(i*340,0))
S.save(out,quality=90)
