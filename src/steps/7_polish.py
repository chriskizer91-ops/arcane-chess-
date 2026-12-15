"""7_polish.py SRC DST : second pass. Keeps the brightest moments readable, makes the marble veins show,
tidies the debris and marker gems. (Movement changes are in 8_motion.py.)"""
import sys
src,dst=sys.argv[1],sys.argv[2]
s=open(src,encoding='utf-8').read()
def rep(old,new_,n=1):
    global s
    assert s.count(old)==n,(s.count(old),old[:70]); s=s.replace(old,new_)

# ---------------------------------------------------------------- glow that does not white out the scene
# only things that are truly brighter than white bloom now (eyes, gems, spell effects), with a soft knee,
# and very hot pixels are capped before they are blurred so a spell cannot fill the whole screen with white
rep("bloomP=new T.UnrealBloomPass(new T.Vector2(w,h),.5,.45,.93);composer.addPass(bloomP);",
    """bloomP=new T.UnrealBloomPass(new T.Vector2(w,h),.5,.45,.98);composer.addPass(bloomP);
    bloomP.highPassUniforms.smoothWidth.value=.35;
    {const hp=bloomP.materialHighPassFilter;hp.fragmentShader=hp.fragmentShader.replace(/(vec4 texel\\s*=\\s*texture2D\\(\\s*tDiffuse\\s*,\\s*vUv\\s*\\);)/,'$1 texel.rgb=min(texel.rgb,vec3(1.9));');hp.needsUpdate=true;}""")
# the swell of glow when a blow lands was doubling the glow at the very moment the effects are brightest
rep("bloomP.strength=(.5+bloomPulse*.35)*S.glow;","bloomP.strength=(.5+bloomPulse*.12)*S.glow;")
# beams: a coloured column with a thin core instead of a solid white bar
rep("outer.material.opacity=a*.45;inner.material.opacity=a*.9;","outer.material.opacity=a*.34;inner.material.opacity=a*.5;")
rep("inner.scale.set(s*.35,H,s*.35);","inner.scale.set(s*.26,H,s*.26);")
# flashes and effect lights follow the Glow slider and start lower
rep("function flash(col,a){if(calm())a*=.35;","function flash(col,a){a*=.55*Math.min(1.2,S.glow);if(calm())a*=.35;")
rep("l.userData={life:0,max:dur||.5,peak:int*(calm()?.6:1)};","l.userData={life:0,max:dur||.5,peak:int*.5*(calm()?.6:1)};")

# ---------------------------------------------------------------- marble that reads as marble
# veins were one pixel wide and a few percent darker than the stone. Larger pattern, more contrast,
# and the pattern is shifted so its mirror line no longer runs down the middle of every piece.
rep("str:[1,.3,1,.8],bump:[.0010,.0005,.0007,.003]}","str:[4,.3,3,.8],rep:1.15,bump:[.0010,.0005,.0007,.003]}")
rep("str:[1,.3,1,.8],bump:[.0008,.0005,.0005,.003]}","str:[2.6,.3,2.2,.8],rep:1.45,bump:[.0008,.0005,.0005,.003]}")
rep("uRep:{value:new T.Vector2(2.4,2.3)}","uRep:{value:new T.Vector2(X.rep,2.3)}")
rep("vec3 p=vOP*uRep.x,q=vOP*uRep.y;","vec3 p=vOP*uRep.x+vec3(.31,.17,.43),q=vOP*uRep.y;")
# light squares a touch deeper so the white army stands out against them
rep("m.map=texVariant('b-light',i);m.color.setRGB(.8,.72,.98);","m.map=texVariant('b-light',i);m.color.setRGB(.66,.6,.86);")

# ---------------------------------------------------------------- debris: chips of stone, not boxes
rep("rockGeo=new T.BoxGeometry(1,1,1);","rockGeo=(()=>{const g=new T.DodecahedronGeometry(.62,0),a=g.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),k=1+.28*Math.sin(x*9.1+y*5.3+z*7.7);a.setXYZ(i,x*k,y*k*.7,z*k);}g.computeVertexNormals();return g;})();")
rep("const s=(o.size||.07)*(.5+rnd());m.scale.setScalar(s);","const s=(o.size||.07)*(.35+rnd()*.75);m.scale.set(s*(.7+rnd()*.6),s*(.6+rnd()*.5),s*(.7+rnd()*.6));")
rep("if(k>.7)s.m.scale.setScalar(s.s*(1-(k-.7)/.3));","if(k>.7){if(!s.s0)s.s0=s.m.scale.clone();s.m.scale.copy(s.s0).multiplyScalar(1-(k-.7)/.3);}")

# ---------------------------------------------------------------- marker gems over the arcane pieces
# they are there so the arcane pieces can be found from the far view; smaller now, and they fade out in close-ups
rep("const gy=HGT[t]+.22,gem=new T.Mesh(GG.gem,gemMats[t]);gem.position.y=gy;gem.scale.setScalar(t===AQ?1.3:1);root.add(gem);",
    "const gy=HGT[t]+.2,gs=t===AQ?.85:.7,gem=new T.Mesh(GG.gem,gemMats[t]);gem.position.y=gy;gem.scale.setScalar(gs);root.add(gem);c.gs=gs;")
rep("const spr=new T.Sprite(glowMats[t]);spr.scale.setScalar(t===AQ?1.3:.9);spr.position.y=gy;root.add(spr);\n    c.gem=gem;",
    "const spr=new T.Sprite(glowMats[t]);spr.scale.setScalar(t===AQ?.9:.7);spr.position.y=gy;root.add(spr);\n    c.gem=gem;")
rep("c.spr.position.y=c.gem.position.y;c.spr.material.opacity=.75+.25*Math.sin(t*3);}",
    "c.spr.position.y=c.gem.position.y;const far=1-ease(Math.min(1,cam.cw));c.gem.visible=c.spr.visible=far>.02;c.gem.scale.setScalar((c.gs||1)*far);c.spr.material.opacity=(.75+.25*Math.sin(t*3))*far;}")

# ---------------------------------------------------------------- speckled cloth
# folds of capes and gowns showed a dotted pattern from a distance: shadow self-speckle plus fine surface grain
# that is smaller than a pixel when seen from far away. Shadows start a hair further off the surface, and the
# grain fades out with distance.
rep("sun.shadow.bias=-.0008;","sun.shadow.bias=-.0028;")
rep("normal=bumpTri(-vViewPosition,normal,hgt*dot(uBump,MW),faceDirection);","normal=bumpTri(-vViewPosition,normal,hgt*dot(uBump,MW)*smoothstep(7.0,2.5,length(vViewPosition)),faceDirection);")

# ---------------------------------------------------------------- checkmate shot: keep both figures inside a tall screen
rep("cineTo(p.clone().lerp(ap,.3).addScaledVector(nn,2.7).add(new T.Vector3(0,1.9,0)),up(p.clone().lerp(ap,.3),.55),900,.16);",
    "{const far=Math.min(3,ap.distanceTo(p)),mid=p.clone().addScaledVector(dd,far*.45);cineTo(mid.clone().addScaledVector(nn,2.6+far*.55).add(new T.Vector3(0,1.9,0)),up(mid,.55),900,.1);}")
open(dst,'w',encoding='utf-8').write(s); print('ok')
