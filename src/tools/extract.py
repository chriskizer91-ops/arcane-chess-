import sys; sys.path.insert(0,'/home/claude/work/bench')
from lib import *
s=open('/home/claude/work/build/index2.html',encoding='utf-8').read()
a,b=kit_span(s); kit=s[a:b]
ref=kit
for n in BUILDERS:
    i,j=find_fn(kit,n)
    # include the comment banner line just above the function
    open(f'/home/claude/work/bench/pieces/{n}.js','w').write(kit[i:j]+'\n')
    print(n,kit[i:j].count('\n')+1,'lines',len(kit[i:j]),'chars')
for n in BUILDERS:
    i,j=find_fn(ref,n); ref=ref[:i]+f'/* function {n}(...) lives in pieces/{n}.js */'+ref[j:]
open('/home/claude/work/bench/kit_source.js','w').write(ref); print('kit ref',ref.count('\n'),'lines',len(ref))
