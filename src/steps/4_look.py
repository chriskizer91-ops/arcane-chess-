import sys
src,dst=sys.argv[1],sys.argv[2]
s=open(src,encoding='utf-8').read()
def rep(old,new_):
    global s
    assert s.count(old)==1,(s.count(old),old[:70]); s=s.replace(old,new_)
# cleaner carved-ivory look: smoother ivory and plain cloth, brighter satin gold (closer to the concept sheets)
rep("1:{main:[.86,.8,.68,0,.32,0],trim:[1,.7,.28,1,.2,1],cloth:[.84,.77,.63,0,.5,2],","1:{main:[.87,.775,.62,0,.36,0],trim:[1,.76,.33,.8,.34,1],cloth:[.86,.765,.61,0,.46,2],")
rep("str:[.75,.45,.95,.85],bump:[.0016,.0012,.0026,.0045]},","str:[.3,.18,.22,.6],bump:[.0007,.0005,.0007,.004]},")
rep("[-1]:{main:[.045,.026,.075,.35,.14,0],trim:[.58,.34,.95,1,.18,1],","[-1]:{main:[.045,.026,.075,.35,.16,0],trim:[.62,.38,1,.85,.26,1],")
rep("str:[.85,.45,.95,.7],bump:[.0022,.0012,.0026,.0045]}};","str:[.5,.25,.4,.6],bump:[.0012,.0007,.0009,.004]}};")
rep("envMapIntensity:side>0?.6:1.1,","envMapIntensity:side>0?1.0:1.1,")
# lighting on the pieces: less violet in the sky light and reflections, so ivory stays cream and gold stays gold
rep("new T.HemisphereLight(0xc9b8ff,0x1a0f30,.5)","new T.HemisphereLight(0xece4f4,0x241a30,.46)")
rep("g.addColorStop(0,'#2a1a6a');g.addColorStop(.42,'#5a2a9a');g.addColorStop(.5,'#c86a8a');g.addColorStop(.56,'#2a1450');","g.addColorStop(0,'#34305e');g.addColorStop(.42,'#6a5c92');g.addColorStop(.5,'#d0aa8c');g.addColorStop(.56,'#2a2044');")
open(dst,'w',encoding='utf-8').write(s); print('ok')
