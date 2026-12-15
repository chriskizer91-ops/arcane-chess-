#!/usr/bin/env python3
"""single.py INDEX TEXDIR OUT : pack the game into one .html file that needs nothing else
(3D library and textures are placed inside it), so it can be opened straight from a phone's files."""
import sys,os,re,base64
HERE=os.path.dirname(os.path.abspath(__file__))
idx,tex,out=sys.argv[1:4]
s=open(idx,encoding='utf-8').read()
def inline(m):
    code=open(os.path.join(HERE,'vendor',os.path.basename(m.group(1))),encoding='utf-8').read()
    assert '</script' not in code.lower(); return '<script>'+code+'</script>'
s,n=re.subn(r'<script src="https://[^"]+/([^"/]+\.js)"></script>',inline,s); assert n==9,n
data=',\n'.join('"%s":"data:image/jpeg;base64,%s"'%(f[:-4],base64.b64encode(open(os.path.join(tex,f),'rb').read()).decode()) for f in sorted(os.listdir(tex)) if f.endswith('.jpg'))
a="    if(asked[name])return;asked[name]=1;\n"; assert s.count(a)==1
s=s.replace(a,a+"    if(window.TEXDATA&&TEXDATA[name]){const im=new Image();im.onload=()=>{imgs[name]=im;const l=subs[name]||[];subs[name]=[];l.forEach(f=>{try{f(im);}catch(e){}});};im.src=TEXDATA[name];return;}\n")
a="const TX=(()=>{"; assert s.count(a)==1
s=s.replace(a,"window.TEXDATA={\n"+data+"\n};\n"+a)
open(out,'w',encoding='utf-8').write(s); print('single file ->',out,round(len(s)/1e6,2),'MB')
