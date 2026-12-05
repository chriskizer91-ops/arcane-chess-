import sys
src,dst=sys.argv[1],sys.argv[2]
s=open(src,encoding='utf-8').read()
mesh=open('/home/claude/work/site/queen_mesh.js').read(); bake=open('/home/claude/work/site/queen_bake.js').read()
k='<script>\n// ===='; assert s.count(k)>=1
i=s.index(k); s=s[:i]+'<script>'+mesh+bake+'</script>\n'+s[i:]
open(dst,'w',encoding='utf-8').write(s); print('ok',len(s))
