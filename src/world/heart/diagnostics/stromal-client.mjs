// Local fixed-pose study only. No product import or render loop.
import * as T from 'three';
import {beatSignals,deformPoint} from '../beat.ts';
const vs=`varying vec2 chart;varying vec3 vertexN;void main(){chart=uv;vertexN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const fs=`precision highp float;
uniform sampler2D mediumMap,fluidMap;uniform vec3 ex,ey,nw,viewDir;uniform float chartMm;
varying vec2 chart;varying vec3 vertexN;
vec3 attenuation(vec4 m,float distanceScale){
 // Artistic optical lengths and dissimilar absorption among channels.
 float fat=clamp(m.x,0.,1.);float stroma=m.y;float blood=m.z;float perf=m.w;
 vec3 muscle=vec3(.142,.017,.024);vec3 lipid=vec3(.88,.585,.242);
 vec3 absorb=vec3(.91,.42,.49)*exp(-vec3(3.1,2.4,1.25)*fat);
 vec3 through=exp(-vec3(2.8,2.5,2.2)*fat*distanceScale);
 vec3 c=muscle*through+lipid*(1.-through)*(vec3(1.)-.42*absorb);
 vec3 coverScatter=vec3(.58,.365,.237);
 c=mix(c,coverScatter,.42*stroma);
 c*=exp(-vec3(.86,3.8,3.23)*(blood*.92+2.9*perf)*distanceScale);
 return c+vec3(.036,.0018,.0039)*blood;
}
void main(){
 vec4 m=texture2D(mediumMap,chart),s=texture2D(fluidMap,chart);
 vec3 n=normalize(nw-ex*s.x-ey*s.y);
 float edge=1.-smoothstep(6.5,9.3,length((chart-vec2(.5))*chartMm));
 n=normalize(mix(normalize(vertexN),n,edge));vec3 V=normalize(viewDir);
 vec3 K=normalize(vec3(.42,.59,.69)),U=normalize(cross(vec3(0.,1.,0.),K)),B=cross(K,U);
 float NV=clamp(dot(n,V),.01,1.),NL=dot(n,K);
 vec2 li=vec2(dot(K,ex),dot(K,ey));vec2 vi=vec2(dot(V,ex),dot(V,ey));
 // Approximate lateral diffusion: samples are independently absorbed columns
 // with view/light-dependent offsets; this is not full ray-traced BSSRDF.
 vec3 local=attenuation(m,1.);float path=1./max(.65,.62+.38*NV);
 vec2 skew=(.36*li-.19*vi)/chartMm,ortho=vec2(-li.y,li.x)*.18/chartMm;
 vec3 transported=(attenuation(texture2D(mediumMap,chart+skew),path)*.34+
   attenuation(texture2D(mediumMap,chart-skew*.7),path)*.28+
   attenuation(texture2D(mediumMap,chart+ortho),path)*.19+
   attenuation(texture2D(mediumMap,chart-ortho),path)*.19);
 float penetration=.24+.37*m.x+.12*m.y;float wrap=(NL+.34)/1.34;
 vec3 diffuse=local*(.145+.90*max(NL,0.))*(1.-penetration)+
  transported*(.17+.98*max(wrap,0.))*penetration;
 // One dielectric interface. Analytically softened rectangular emitter in
 // reflection space; the diffuse source above has the identical direction.
 vec3 refl=reflect(-V,n);float projected=dot(refl,K),r=s.z;
 vec2 p=vec2(dot(refl,U),dot(refl,B))/max(.05,projected);
 vec2 size=vec2(.37,.17);vec2 sigma=vec2(.036)+r*r*1.45;
 vec2 a=(abs(p)-size)/sigma;
 float lamp=(1.-smoothstep(-1.6,1.6,a.x))*(1.-smoothstep(-1.6,1.6,a.y))*smoothstep(.0,.30,projected);
 float fres=.023+.977*pow(1.-NV,5.);
 vec3 wet=vec3(1.,.972,.926)*fres*(.22+lamp*12.5/(1.+r*r*7.));
 gl_FragColor=vec4(diffuse*(1.-fres)+wet,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const load=async path=>{const r=await fetch('/__stromal/'+path);if(!r.ok)throw Error(path);return r.arrayBuffer();};
window.proof=async(d,mode)=>{
 const R=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
 R.setPixelRatio(1);R.setSize(552,408,false);R.toneMapping=T.NoToneMapping;R.outputColorSpace=T.SRGBColorSpace;
 const S=new T.Scene();S.background=new T.Color(0x201719);
 const [buf,a,b,cfg]=await Promise.all([load('mesh'),load('volume'),load('interface'),fetch('/config/showcase.json').then(r=>r.json())]);
 const dv=new DataView(buf),n=dv.getUint32(0,true),nf=dv.getUint32(4,true),g=new T.BufferGeometry();
 for(const [name,index,k] of [['position',8,3],['normal',8+12*n,3],['uv',8+24*n,2]])g.setAttribute(name,new T.BufferAttribute(new Float32Array(buf,index,k*n),k));
 g.setIndex(new T.BufferAttribute(new Uint32Array(buf,8+32*n,3*nf),1));
 const tex=arr=>{const t=new T.DataTexture(new Uint16Array(arr),d.numericFieldSize,d.numericFieldSize,T.RGBAFormat,T.HalfFloatType);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;};
 const view=new T.Vector3(...(mode==='front'?[0,0,1]:[.78,.29,.62])).normalize();
 const uniforms={mediumMap:tex(a),fluidMap:tex(b),viewDir:view,chartMm:d.streamFieldResolutionMm*(d.numericFieldSize-1)};
 for(const [i,name] of ['ex','ey','nw'].entries())uniforms[name]=new T.Vector3(...d.chartBasis.map(row=>row[i]));
 const m=new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:Object.fromEntries(Object.entries(uniforms).map(([k,value])=>[k,{value}]))});
 S.add(new T.Mesh(g,m));const center=new T.Vector3(...d.centerRestMm),cam=new T.OrthographicCamera(-552/96,552/96,408/96,-408/96,.1,100);
 cam.position.copy(center).addScaledVector(view,46);cam.lookAt(center);cam.updateProjectionMatrix();S.updateMatrixWorld();cam.updateMatrixWorld();
 const sig=beatSignals(18/30,cfg.heart.beat);if(deformPoint(center,cfg.heart.beat,sig).distanceTo(center)>1e-6)throw Error('Pose is not rest');
 const gl=R.getContext();R.debug.onShaderError=(gl,p,vs,fs)=>{throw Error(gl.getProgramInfoLog(p)+' / '+gl.getShaderInfoLog(vs)+' / '+gl.getShaderInfoLog(fs));};
 await R.compileAsync(S,cam);R.render(S,cam);
 const r={mode,width:552,height:408,referenceScale:'48 px per authored tangent-plane mm before foreshortening; not a medical calibration or reference-pixel correspondence',fieldWidthMm:11.5,pose:'frame 18 rest',anchor:center.toArray(),view:view.toArray(),triangles:nf,visibleMeshCount:1,drawCalls:R.info.render.calls,glError:gl.getError(),png:R.domElement.toDataURL('image/png').split(',')[1]};g.dispose();m.dispose();uniforms.mediumMap.dispose();uniforms.fluidMap.dispose();R.dispose();return r;
};
