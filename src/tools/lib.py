import re
BUILDERS=['pawn','knight','mage','golem','royal']
def find_fn(s,name):
    m=re.search(r'^function '+name+r'\(',s,flags=re.M); assert m,name
    i=s.index('{',m.start()); d=0; j=i
    while True:
        c=s[j]
        if c=='{': d+=1
        elif c=='}':
            d-=1
            if d==0: break
        j+=1
    return m.start(),j+1
def kit_span(s):
    a=s.index('function createModelKit(T,K){'); b=s.index('const KIT=createModelKit(')
    return a,b
