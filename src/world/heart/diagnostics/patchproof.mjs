// Two private feasibility stills only. Production fixture and all detail fields
// are absent; retain the atlas rest topology, culling only off-patch triangles.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createServer} from 'vite';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const dir=resolve(process.argv[2]??'');
assert(dir.startsWith('/tmp/'));const data=JSON.parse(readFileSync(join(dir,'measurements.json')));
const mode=process.argv[3];assert(['first','counter'].includes(mode));assert(!existsSync(join(dir,mode+'.png')));
const W=536,H=400;
const pageSource=`<!doctype html><meta charset=utf-8><canvas id=c></canvas><script type=module>
import * as T from '/node_modules/three/build/three.module.js';import {RoomEnvironment} from '/node_modules/three/examples/jsm/environments/RoomEnvironment.js';
import {beatSignals,deformPoint} from '/src/world/heart/beat.ts';const cfg=await(await fetch('/config/showcase.json')).json();
window.proof=async(data,mode)=>{
const R=new T.WebGLRenderer({canvas:c,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});R.setSize(${W},${H},false);R.setPixelRatio(1);
R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.AgXToneMapping;R.toneMappingExposure=1.04;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
const S=new T.Scene();S.background=new T.Color(0x171413);const gen=new T.PMREMGenerator(R),room=new RoomEnvironment(),e=gen.fromScene(room,.06);
S.environment=e.texture;S.environmentIntensity=.23;
const anchor=new T.Vector3().fromArray(data.anchorRestMm),ctrRest=anchor.clone().add(new T.Vector3(-3.15,.20,-.35));
const bc=cfg.heart.beat,t=8/30,sig=beatSignals(t,bc);const center=deformPoint(ctrRest,bc,sig);
const k=new T.DirectionalLight(0xfff1dc,2.95),target=new T.Object3D();target.position.copy(center);k.target=target;
const keyDir=new T.Vector3(...(mode==='first'?[-.65,.63,.54]:[.86,-.28,.45])).normalize();k.position.copy(center).addScaledVector(keyDir,35);
k.castShadow=true;k.shadow.mapSize.set(1024,1024);Object.assign(k.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:3,far:65});
k.shadow.bias=-.000045;k.shadow.normalBias=.012;k.shadow.radius=1.4;k.shadow.camera.updateProjectionMatrix();S.add(k,target);
const fill=new T.HemisphereLight(0xfff6f1,0x927377,.38);S.add(fill);
const cam=new T.OrthographicCamera(-7.3,7.3,7.3*${H/W},-7.3*${H/W},.1,140);
const viewDir=new T.Vector3(...(mode==='first'?[.36,.32,1]:[-.80,-.12,.92])).normalize();
cam.position.copy(center).addScaledVector(viewDir,44);cam.lookAt(center);cam.updateProjectionMatrix();
const tri={},materials={},poi=new T.Vector3();
for(const name of ['host','lobules','branch','membrane']){
const buf=await(await fetch('/__geom/'+name)).arrayBuffer(),dv=new DataView(buf),n=dv.getUint32(0,true),nf=dv.getUint32(4,true);
const p=new Float32Array(buf,8,n*3),idx=new Uint32Array(buf,8+n*12,nf*3),col=new Float32Array(buf,8+n*12+nf*12,n*3);
const g=new T.BufferGeometry(),indices=[];
for(let j=0;j<idx.length;j+=3){if(name==='host'&&![idx[j],idx[j+1],idx[j+2]].some(i=>Math.abs(p[i*3]-ctrRest.x)<17&&Math.abs(p[i*3+1]-ctrRest.y)<17&&p[i*3+2]>32))continue;
indices.push(idx[j],idx[j+1],idx[j+2]);}
for(let i=0;i<n;i++){poi.fromArray(p,i*3);deformPoint(poi,bc,sig,poi);poi.toArray(p,i*3);}
g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(col,3));g.setIndex(indices);g.computeVertexNormals();
const film=name==='membrane';
const m=new T.MeshPhysicalMaterial({vertexColors:true,roughness:({host:.49,lobules:.39,branch:.36,membrane:.26})[name],metalness:0,
clearcoat:film?.93:name==='branch'?.56:.34,clearcoatRoughness:film?.19:.25,ior:1.39,specularIntensity:.73,
transparent:film,opacity:film?.19:1,depthWrite:!film,side:T.FrontSide});
const obj=new T.Mesh(g,m);obj.name=name;obj.castShadow=!film;obj.receiveShadow=true;S.add(obj);tri[name]=indices.length/3;
materials[name]={roughness:m.roughness,clearcoat:m.clearcoat,opacity:m.opacity,castShadow:obj.castShadow,receiveShadow:true};
}
R.render(S,cam);const a={width:${W},height:${H},cameraDirection:viewDir.toArray(),projection:'orthographic',fieldWidthMm:14.6,
trianglesRenderedPerSurfacePass:tri,materials,shadows:'1024 PCF, key single light; translucent film does not cast opaque shadow',keyDirection:keyDir.toArray(),keyIntensity:k.intensity,
timeSec:t,beatSignal:sig,anchorRest:anchor.toArray(),anchorAtTime:deformPoint(anchor,bc,sig).toArray(),target:center.toArray(),productImports:[],
png:c.toDataURL('image/png').split(',')[1]};R.dispose();gen.dispose();room.dispose();e.dispose();return a;
};</script>`;
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,open:false,hmr:false},
plugins:[{name:'private-geometry-patch',configureServer(s){s.middlewares.use('/__geom',(req,res)=>{const n=req.url.slice(1);
if(n==='page'){res.setHeader('content-type','text/html');res.end(pageSource);}
else if(['host','lobules','branch','membrane'].includes(n)){res.setHeader('content-type','application/octet-stream');res.end(readFileSync(join(dir,n+'.bin')));}
else{res.statusCode=404;res.end();}});}}]});await server.listen();const origin='http://127.0.0.1:'+server.httpServer.address().port;
const browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME??'/opt/pplx-chromium/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']});
try{const page=await browser.newPage({viewport:{width:W,height:H},deviceScaleFactor:1}),errors=[];
page.on('pageerror',m=>errors.push(String(m)));page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))errors.push(m.text());});
await page.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('data:')?r.continue():r.abort());
await page.goto(origin+'/__geom/page');await page.waitForFunction(()=>typeof window.proof==='function',undefined,{timeout:30000});
const start=performance.now(),{png,...receipt}=await page.evaluate(([data,mode])=>window.proof(data,mode),[data,mode]);
assert.deepEqual(errors,[]);const image=Buffer.from(png,'base64');writeFileSync(join(dir,mode+'.png'),image);
Object.assign(receipt,{sha256:createHash('sha256').update(image).digest('hex'),mode,source:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),errors,seconds:(performance.now()-start)/1000});
writeFileSync(join(dir,mode+'.json'),JSON.stringify(receipt,null,2)+'\n');console.log(JSON.stringify(receipt));
}finally{await browser.close();await server.close();}
