// One private region only. The virtual perspective gate is native 4K but no
// 3840x2160 canvas, target, or full field is allocated or rendered.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {chromium} from 'playwright-core';
import {createServer} from 'vite';
import sharp from 'sharp';
const out=resolve(process.argv[2]??'');
assert(out.startsWith('/tmp/')&&!existsSync(out),'Pass a new private /tmp/... directory');
const lighting=process.argv[3]??'unchanged';
assert(['unchanged','opposite-rake'].includes(lighting),'Only original and opposite oblique light are accepted.');
const rake=lighting==='opposite-rake';
const sha=x=>createHash('sha256').update(x).digest('hex');
const b=readFileSync('src/world/heart/cardiac-atlas.glb');const hash=sha(b);
assert.equal(hash,JSON.parse(readFileSync('src/world/heart/atlas-members.json')).derivedGlbSHA256);
const prior=JSON.parse(readFileSync('src/world/heart/diagnostics/e8dc96c-native.json'));
const previousLocal=JSON.parse(readFileSync('src/world/heart/diagnostics/717bcc3-roi.json'));
const cfg=JSON.parse(readFileSync('config/showcase.json'));for(const key of cfg.keys)assert.equal(sha(readFileSync(key.file)),key.sha256);
const len=b.readUInt32LE(12),doc=JSON.parse(b.subarray(20,20+len)),shell=doc.meshes.find(m=>m.extras.layer==='muscle');
const attr=i=>{const a=doc.accessors[i],v=doc.bufferViews[a.bufferView],n=a.type==='VEC3'?3:1;
  assert(!v.byteStride);const C=({5126:Float32Array,5125:Uint32Array,5123:Uint16Array})[a.componentType];
  return new T.BufferAttribute(new C(b.buffer,b.byteOffset+28+len+v.byteOffset,a.count*n),n);};
const geom=new T.BufferGeometry(),pr=shell.primitives[0];geom.setAttribute('position',attr(pr.attributes.POSITION));geom.setIndex(attr(pr.indices));
const target=new T.Mesh(geom,new T.MeshBasicMaterial({side:T.FrontSide}));target.updateMatrixWorld(true);
const hit=new T.Raycaster(new T.Vector3(4,-5,1000),new T.Vector3(0,0,-1)).intersectObject(target)[0];assert(hit);
const center=hit.point.toArray(),box=prior.boxes[3],W=3840,H=2160,pad=3,bw=box.width+2*pad,bh=box.height+2*pad;
const pageSource=`<!doctype html><meta charset=utf-8><canvas id=c></canvas><script type=module>
import {SceneCore} from '/src/core/SceneCore.ts';import {makeAtlasHeart} from '/src/world/heart/index.ts';
const run=(center)=>{const canvas=document.getElementById('c'),core=new SceneCore(canvas,makeAtlasHeart,false);
core.setTier('final');core.size(${bw},${bh},'private-guarded-ROI');core.camera.aspect=${W/H};core.camera.updateProjectionMatrix();
if(${rake}){
  core.scene.getObjectByName('key').position.set(112,29,34);
  core.scene.getObjectByName('fill').position.set(-80,-14,65);
  core.scene.getObjectByName('rim').position.set(-58,61,-79);
  core.scene.environmentRotation.set(.08,1.58,-.16);
}
const set=core.camera.setViewOffset.bind(core.camera);
core.camera.setViewOffset=(w,h,x,y,ow,oh)=>{if(w!==${bw}||h!==${bh})throw Error('Unexpected framebuffer');
return set(${W},${H},${box.left-pad}+x,${box.top-pad}+y,w,h);};
const view=core.setView({center,azimuth:0,elevation:0,fieldWidthMm:80});core.draw(18);
const a={view,info:core.info(),caps:core.caps(),canvas:[canvas.width,canvas.height],png:canvas.toDataURL('image/png').split(',')[1]};core.dispose();return a;};window.roi=run;</script>`;
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,open:false,hmr:false},
 plugins:[{name:'private-cardiac-roi',configureServer(s){s.middlewares.use('/__local_roi',(_,res)=>{res.setHeader('content-type','text/html');res.end(pageSource);});}}]});
await server.listen();const origin='http://127.0.0.1:'+server.httpServer.address().port;
const browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME??'/opt/pplx-chromium/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']});
try{
 const page=await browser.newPage({viewport:{width:bw,height:bh},deviceScaleFactor:1}),errors=[];
 page.on('pageerror',m=>errors.push(String(m)));page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))errors.push(m.text());});
 await page.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('data:')?r.continue():r.abort());
 await page.goto(origin+'/__local_roi');await page.waitForFunction(()=>typeof window.roi==='function',undefined,{timeout:120000});
 const t=performance.now(),res=await page.evaluate(c=>window.roi(c),center);const seconds=(performance.now()-t)/1000;
 assert.deepEqual(res.canvas,[bw,bh]);assert.deepEqual(errors,[]);assert.equal(res.info.samples,16);assert.equal(res.info.frame,18);
 const img=await sharp(Buffer.from(res.png,'base64')).extract({left:pad,top:pad,width:box.width,height:box.height}).png().toBuffer();
 mkdirSync(out,{mode:0o700});writeFileSync(join(out,'roi.png'),img);
 const rec={visualRevision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),modelHash:hash,scope:'Single localized native-density ROI; no full 4K or clip',virtualFrame:[W,H],
    box,allocatedFramebuffer:res.canvas,guardPx:pad,anchor:center,priorAnchor:previousLocal.anchor,deltaZmm:center[2]-previousLocal.anchor[2],triangle:hit.faceIndex,
    materialFieldSha256:sha(readFileSync('src/world/heart/membrane.field')),lighting,
    lightChange:rake?{key:[112,29,34],fill:[-80,-14,65],rim:[-58,61,-79],environmentEulerXYZ:[.08,1.58,-.16],intensitiesAndColors:'unchanged'}:'none',
    mmPerPixelAtTarget:80/W,view:res.view,info:res.info,seconds,browser:browser.version(),renderer:res.caps.renderer,errors,roiSha256:sha(img)};
 writeFileSync(join(out,'receipt.json'),JSON.stringify(rec,null,2)+'\n');console.log(JSON.stringify(rec));
}finally{await browser.close();await server.close();}
