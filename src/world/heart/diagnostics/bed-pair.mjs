// Only the two authorized local poses. No full-size target, external service,
// image texture, second visible material, or vessel object exists in this proof.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';import {join,resolve} from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright-core';import {createServer} from 'vite';
const dir=resolve(process.argv[2]??''),mode=process.argv[3];assert(dir.startsWith('/tmp/')&&['front','oblique'].includes(mode));assert(!existsSync(join(dir,mode+'.png')));
const met=JSON.parse(readFileSync(join(dir,'measurements.json')));assert(met.unpairedEdges===0&&met.buriedJoinGapMm<1e-6&&met.minAxisClearanceMm>0&&met.primalMaxResidualMm<.008);
const sha=x=>createHash('sha256').update(x).digest('hex');assert.equal(sha(readFileSync(join(dir,'skin.bin'))),met.meshPayloadSHA256);
const cfg=JSON.parse(readFileSync('config/showcase.json'));for(const k of cfg.keys)assert.equal(sha(readFileSync(k.file)),k.sha256);
const W=552,H=408,field=W/48;
const src=`<!doctype html><meta charset=utf-8><canvas id=c></canvas><script type=module>
import * as T from '/node_modules/three/build/three.module.js';
import {beatSignals,deformPoint} from '/src/world/heart/beat.ts';
const cfg=await(await fetch('/config/showcase.json')).json();
function lightbox(){
 const a=new Uint16Array(256*128*4),d=new T.Vector3(),Y=new T.Vector3(0,1,0);
 const boxes=[[[.41,.84,.355],.78,.30,4.7],[[-.58,.44,.69],.54,.18,2.85],[[.83,-.21,.52],.13,.61,2.20]];
 const cs=boxes.map(([l,w,h,v])=>{const n=new T.Vector3(...l).normalize(),u=new T.Vector3().crossVectors(Y,n).normalize();return {n,u,b:new T.Vector3().crossVectors(n,u),w,h,v};});
 for(let y=0;y<128;y++)for(let x=0;x<256;x++){const la=((y+.5)/128-.5)*Math.PI,lo=((x+.5)/256-.5)*Math.PI*2;
  d.set(Math.cos(la)*Math.cos(lo),Math.sin(la),Math.cos(la)*Math.sin(lo));let v=.044+.055*Math.max(0,d.y);
  for(const s of cs){const z=d.dot(s.n);if(z<=0)continue;const u=d.dot(s.u)/(s.w*z),b=d.dot(s.b)/(s.h*z);v+=s.v*Math.exp(-1.5*(u**4+b**4));}
  const i=4*(y*256+x);for(let k=0;k<3;k++)a[i+k]=T.DataUtils.toHalfFloat(v*(1-.016*k));a[i+3]=T.DataUtils.toHalfFloat(1);}
 const e=new T.DataTexture(a,256,128,T.RGBAFormat,T.HalfFloatType);e.mapping=T.EquirectangularReflectionMapping;e.minFilter=e.magFilter=T.LinearFilter;e.needsUpdate=true;return e;}
window.proof=async(d,mode)=>{
 const R=new T.WebGLRenderer({canvas:c,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});R.setPixelRatio(1);R.setSize(${W},${H},false);
 R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.AgXToneMapping;R.toneMappingExposure=.97;
 const S=new T.Scene();S.background=new T.Color(0x171413);S.environment=lightbox();S.environmentIntensity=.96;
 const buf=await(await fetch('/__bed/geometry')).arrayBuffer(),dv=new DataView(buf),n=dv.getUint32(0,true),nf=dv.getUint32(4,true);
 const pos=new Float32Array(buf,8,3*n),no=new Float32Array(buf,8+12*n,3*n),mat0=new Float32Array(buf,8+24*n,3*n),mat1=new Float32Array(buf,8+36*n,2*n),idx=new Uint32Array(buf,8+44*n,3*nf);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(no,3));
 g.setAttribute('bedOptics',new T.BufferAttribute(mat0,3));g.setAttribute('stroma',new T.BufferAttribute(mat1,2));g.setIndex(new T.BufferAttribute(idx,1));
 const m=new T.MeshPhysicalMaterial({color:0xffffff,roughness:.43,metalness:0,clearcoat:.65,clearcoatRoughness:.23,ior:1.37,specularIntensity:.55,sheen:.12,sheenRoughness:.63,sheenColor:0xe6bca2});
 m.onBeforeCompile=s=>{
  s.vertexShader='attribute vec3 bedOptics;attribute vec2 stroma;varying vec3 vBed;varying vec2 vStroma;\\n'+s.vertexShader;
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\\n vBed=bedOptics;vStroma=stroma;');
  s.fragmentShader='varying vec3 vBed;varying vec2 vStroma;\\n'+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',\`#include <color_fragment>
     float lipid=clamp(vBed.x,0.,1.);float blood=clamp(vBed.y,0.,1.);float connective=clamp(vStroma.x,0.,1.);float stretch=clamp(vStroma.y,0.,1.);
     // Two diffuse optical paths under the same dielectric skin. These are
     // illustrative art coefficients, not measured clinical optical constants.
     float mass=0.035+1.85*lipid*lipid;vec3 deep=vec3(.183,.016,.026);
     vec3 lipidScatter=mix(vec3(.44,.200,.071),vec3(.69,.425,.188),.24+.56*connective);
     vec3 transmit=exp(-mass*vec3(2.28,1.67,1.21));vec3 tissue=deep*transmit+lipidScatter*(1.-transmit);
     tissue*=exp(-blood*vec3(1.11,4.32,3.54));tissue+=vec3(.035,.0018,.003)*blood;
     float interstitial=.035+.09*connective+.055*stretch;
     tissue=mix(tissue,vec3(.41,.236,.153),interstitial);
     diffuseColor.rgb=tissue;\`);
  s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\\n roughnessFactor=.22+.55*vBed.z+.065*vStroma.x;');
  s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>',\`#include <lights_physical_fragment>
       material.clearcoat=.50+.27*(1.-vStroma.y);material.clearcoatRoughness=.145+.12*vStroma.x+.025*vStroma.y;\`);
  s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',\`#include <lights_fragment_end>
      float gl=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),1.8);
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.23,.067,.039)*gl;\`);
 };
 const obj=new T.Mesh(g,m);S.add(obj);const center=new T.Vector3().fromArray(d.centerRestMm);
 const key=new T.DirectionalLight(0xfff0e2,1.52);key.position.copy(center).add(new T.Vector3(-17,23,18));key.target.position.copy(center);S.add(key,key.target);
 const fill=new T.DirectionalLight(0xd8dfea,.19);fill.position.copy(center).add(new T.Vector3(14,-2,9));fill.target.position.copy(center);S.add(fill,fill.target);
 S.add(new T.HemisphereLight(0xfff1e8,0x64565b,.15));
 const cam=new T.OrthographicCamera(-${field}/2,${field}/2,${H/96},-${H/96},.1,100);
 const view=new T.Vector3(...(mode==='front'?[0,0,1]:[.78,.29,.62])).normalize();cam.position.copy(center).addScaledVector(view,46);cam.lookAt(center);cam.updateProjectionMatrix();
 const sig=beatSignals(18/30,cfg.heart.beat),chk=deformPoint(center,cfg.heart.beat,sig);if(chk.distanceTo(center)>1e-6)throw Error('Non-rest proof would require posing all nodes first');
 R.render(S,cam);const res={pose:'frame 18 rest',anchor:center.toArray(),oneVisibleSurface:S.children.filter(a=>a.isMesh).length,mode,view:view.toArray(),width:${W},height:${H},fieldWidthMm:${field},targetMmPerPixel:1/48,sourceTriangles:nf,samples:'single WebGL draw with MSAA where supported',sameLightAndOptics:true,drawCalls:R.info.render.calls,png:c.toDataURL('image/png').split(',')[1]};g.dispose();m.dispose();S.environment.dispose();R.dispose();return res;};</script>`;
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,open:false,hmr:false},plugins:[{name:'private-coronary-bed',configureServer(s){s.middlewares.use('/__bed',(req,res)=>{if(req.url==='/page'){res.setHeader('content-type','text/html');res.end(src);}else if(req.url==='/geometry'){res.setHeader('content-type','application/octet-stream');res.end(readFileSync(join(dir,'skin.bin')));}else{res.statusCode=404;res.end();}});}}]});await server.listen();const origin='http://127.0.0.1:'+server.httpServer.address().port;
const browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME??'/opt/pplx-chromium/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']});
try{const p=await browser.newPage({viewport:{width:W,height:H},deviceScaleFactor:1}),errors=[];p.on('pageerror',x=>errors.push(String(x)));p.on('console',x=>{if(x.type()==='error'&&!x.text().includes('404'))errors.push(x.text());});
await p.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('data:')?r.continue():r.abort());await p.goto(origin+'/__bed/page');await p.waitForFunction(()=>typeof window.proof==='function',undefined,{timeout:30000});const st=performance.now();
const {png,...r}=await p.evaluate(([d,m])=>window.proof(d,m),[met,mode]);assert.deepEqual(errors,[]);const bytes=Buffer.from(png,'base64');writeFileSync(join(dir,mode+'.png'),bytes);Object.assign(r,{meshPayloadSHA256:met.meshPayloadSHA256,sha256:sha(bytes),revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),errors,seconds:(performance.now()-st)/1000});
writeFileSync(join(dir,mode+'.json'),JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify(r));}finally{await browser.close();await server.close();}
