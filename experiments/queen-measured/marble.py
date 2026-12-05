import sys,re
src,dst=sys.argv[1],sys.argv[2]
s=open(src,encoding='utf-8').read()
def rep(old,new_):
    global s
    assert s.count(old)==1,(s.count(old),old[:70]); s=s.replace(old,new_)
# marble for the existing pieces: stone-coloured parts get a polished finish and fine veins; trim is left alone
rep("uniform vec3 uM0;uniform vec3 uM1;uniform vec3 uM2;uniform vec3 uM3;uniform vec4 uStr;uniform vec4 uBump;uniform vec2 uRep;",
    """uniform vec3 uM0;uniform vec3 uM1;uniform vec3 uM2;uniform vec3 uM3;uniform vec4 uStr;uniform vec4 uBump;uniform vec2 uRep;uniform vec3 uVein;uniform vec4 uVK;
float qh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float qn3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(qh(i),qh(i+vec3(1,0,0)),f.x),mix(qh(i+vec3(0,1,0)),qh(i+vec3(1,1,0)),f.x),f.y),mix(mix(qh(i+vec3(0,0,1)),qh(i+vec3(1,0,1)),f.x),mix(qh(i+vec3(0,1,1)),qh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float qfbm(vec3 p){float a=.5,s=0.;for(int i=0;i<3;i++){s+=a*qn3(p);p=p*2.03+vec3(11.3,7.1,3.7);a*=.5;}return s/.875;}
float qV=0.,qMS=0.;""")
rep("  vec3 hh=TRI(tH,p).rgb;hgt=dot(hh,MW.xyz)+dot(st,vec3(.33))*MW.w;\n}`;",
    """  vec3 hh=TRI(tH,p).rgb;hgt=dot(hh,MW.xyz)+dot(st,vec3(.33))*MW.w;
}
if(vMT>-0.5&&abs(vMT-1.0)>.5&&vMR.x<.5){
  qMS=1.;vec3 vp=vOP*9.;vec3 vw=vp+1.5*vec3(qfbm(vp+3.1),qfbm(vp+17.7),qfbm(vp+9.2));float vn=qfbm(vw*1.25);
  qV=pow(1.-smoothstep(0.,.075,abs(vn-.5)*2.),2.);
  diffuseColor.rgb*=(.92+.16*qfbm(vp*.5+5.));diffuseColor.rgb=mix(diffuseColor.rgb,uVein,qV*uVK.x);totalEmissiveRadiance+=uVein*qV*uVK.z;
}`;""")
rep("metalnessFactor=vMR.x;roughnessFactor=clamp(vMR.y+(0.5-hgt)*0.18*dot(MW,vec4(1.0)),0.04,1.0);",
    "metalnessFactor=max(vMR.x,qV*uVK.y);roughnessFactor=clamp(vMR.y+(0.5-hgt)*0.18*dot(MW,vec4(1.0)),0.04,1.0);roughnessFactor=mix(roughnessFactor,uVK.w,qMS*.85);")
rep("uRep:{value:new T.Vector2(3.2,2.3)}};","uRep:{value:new T.Vector2(3.2,2.3)},uVein:{value:side>0?new T.Color(.80,.58,.22):new T.Color(.34,.16,.62)},uVK:{value:new T.Vector4(side>0?.5:.55,side>0?.6:.15,side>0?0:.12,.26)}};")
# whiter stone for the white side, quieter surface pattern so the veins read
rep("1:{main:[.87,.775,.62,0,.36,0],","1:{main:[.93,.895,.82,0,.3,0],")
rep("cloth:[.86,.765,.61,0,.46,2],","cloth:[.92,.885,.81,0,.32,2],")
rep("str:[.3,.18,.22,.6],bump:[.0007,.0005,.0007,.004]},","str:[.12,.18,.1,.4],bump:[.0004,.0005,.0004,.003]},")
open(dst,'w',encoding='utf-8').write(s); print('ok')
