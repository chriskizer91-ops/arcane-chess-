// Material that paints the model with the queen's own paintings (front, back, left, right, top), blended by which way each bit of surface faces.
window.queenMaterial=function(T,atlas,bake,part,opts){
  opts=opts||{};
  const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.5,metalness:0,envMapIntensity:opts.env==null?1:opts.env});
  const P=bake.parts[part],V=['F','B','L','R','T'];
  m.onBeforeCompile=sh=>{
    sh.uniforms.uAtlas={value:atlas};sh.uniforms.uASize={value:new T.Vector2(bake.AW,bake.AH)};
    sh.uniforms.uP={value:new T.Vector4(bake.S,bake.CXF,bake.CXS,bake.GY)};sh.uniforms.uT={value:new T.Vector3(bake.KT,bake.TCX,bake.TCY)};
    sh.uniforms.uPivot={value:opts.pivot||new T.Vector3()};
    V.forEach((v,i)=>{sh.uniforms['uOff'+i]={value:new T.Vector2(P[v][0],P[v][1])};sh.uniforms['uRect'+i]={value:new T.Vector4(P[v][2],P[v][3],P[v][4],P[v][5])};});
    sh.vertexShader='uniform vec3 uPivot;varying vec3 vRP;varying vec3 vRN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRP=position+uPivot;vRN=normal;');
    let u='uniform sampler2D uAtlas;uniform vec2 uASize;uniform vec4 uP;uniform vec3 uT;varying vec3 vRP;varying vec3 vRN;\n';
    V.forEach((v,i)=>{u+=`uniform vec2 uOff${i};uniform vec4 uRect${i};\n`;});
    u+='vec3 qS(vec2 px,vec2 off,vec4 rc){px=clamp(px+off,rc.xy,rc.zw);return texture2D(uAtlas,vec2(px.x/uASize.x,1.-px.y/uASize.y)).rgb;}\n';
    sh.fragmentShader=u+sh.fragmentShader.replace('#include <map_fragment>',`
      vec3 qn=normalize(vRN);vec3 qp=vRP/uP.x;
      vec2 pf=vec2(qp.x+uP.y,uP.w-qp.y),ps=vec2(uP.z-qp.z,uP.w-qp.y),pt=vec2(uT.y+qp.x*uT.x,uT.z+qp.z*uT.x);
      float wF=pow(max(qn.z,0.),8.),wB=pow(max(-qn.z,0.),8.),wL=pow(max(qn.x,0.),8.),wR=pow(max(-qn.x,0.),8.),wT=smoothstep(.72,.96,qn.y)*4.;
      float ws=wF+wB+wL+wR+wT+1e-4;
      vec3 qc=(qS(pf,uOff0,uRect0)*wF+qS(pf,uOff1,uRect1)*wB+qS(ps,uOff2,uRect2)*wL+qS(ps,uOff3,uRect3)*wR+qS(pt,uOff4,uRect4)*wT+vec3(.86,.8,.68)*1e-4)/ws;
      float qg=smoothstep(.2,.38,qc.r-qc.b);
      diffuseColor.rgb=pow(qc,vec3(2.2));`)
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=qg*.8;')
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.5,.34,qg);');
  };
  return m;
};
window.queenDecode=function(T,d){
  const b64=(a,w)=>{const b=atob(a),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return w===4?new Uint32Array(u.buffer):new Uint16Array(u.buffer);};
  const q=b64(d.p,2),p=new Float32Array(q.length);for(let i=0;i<q.length;i++){const a=i%3;p[i]=d.mn[a]+q[i]/65535*(d.mx[a]-d.mn[a]);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(new T.BufferAttribute(b64(d.i,d.w),1));g.computeVertexNormals();return g;
};
