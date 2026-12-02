// One private diagnostic image per invocation; never a shot renderer or film export.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync,writeFileSync,existsSync,statfsSync} from 'node:fs';
import {tmpdir,availableParallelism,platform,arch} from 'node:os';
import {resolve,join} from 'node:path';
import {performance} from 'node:perf_hooks';
import {chromium} from 'playwright-core'; // Apache-2.0; development only, ASSETS.md
import sharp from 'sharp'; // Apache-2.0; development only, ASSETS.md
import {Vector3} from 'three'; // MIT, ASSETS.md
import {preview} from 'vite'; // MIT, ASSETS.md
import {atlasAt} from './geometry.mjs';

const [revision,fieldArg='32',outArg]=process.argv.slice(2);
if(!revision||!outArg)throw Error('Usage: node src/scenes/detail-study/capture.mjs <integrated-revision> <tested-width-mm> <new-private-directory-outside-repo>');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const rev=git('rev-parse',revision+'^{commit}'),field=Number(fieldArg),frame=18;
const out=resolve(outArg),repo=git('rev-parse','--show-toplevel');
assert(out!==repo&&!out.startsWith(repo+'/')&&!existsSync(out),'Use a new private directory outside the repo');
git('diff','--exit-code',rev,'--','src/core','src/main.ts','src/world/heart','config','package-lock.json','vite.config.ts');
const geometry=atlasAt(rev,frame),{cfg,aspect}=geometry;
assert.equal(cfg.capture.tiers.final.samples,16);assert.equal(cfg.formats.final.width,3840);assert.equal(cfg.formats.final.height,2160);
const disk=statfsSync(tmpdir());assert(disk.bavail*disk.bsize/1e9>=cfg.work.minFreeDiskGb);
const fused=geometry.sha==='4562c2989dd5db5b0c2fa0849b8fa2423ecc023cd6e5f86ef6c966184dc24d75';
assert((fused?[80]:[32,64]).includes(field),'Only the documented field(s) for this specimen are supported');
const anchor=fused?geometry.at(4,-5):geometry.at(15,-16);assert(anchor?.mesh&&anchor.layer!=='cavity');const center=anchor.point;
const sha=b=>createHash('sha256').update(b).digest('hex');
// Build from the verified working tree, not a leftover possible dist.
execFileSync('npm',['run','build'],{stdio:'inherit'});
const server=await preview({logLevel:'error',preview:{host:'127.0.0.1',port:0,open:false}});
const base='http://127.0.0.1:'+server.httpServer.address().port;
const url=base+'/?mode=capture&format=final&tier=final&fixture=atlas&defer=1';
const browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME??'/opt/pplx-chromium/chrome',headless:true,
  args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run','--disable-background-networking']});
try{
  const page=await browser.newPage({viewport:{width:3840,height:2160},deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))errors.push(m.text());});
  await page.route('**/*',route=>route.request().url().startsWith(base+'/')||route.request().url().startsWith('data:')?route.continue():route.abort());
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:240000});
  await page.waitForFunction(()=>window.__cardiac?.ready!==undefined,undefined,{timeout:240000});
  const pre=await page.evaluate(async()=>{const a=window.__cardiac;await a.ready;return {info:a.info(),caps:a.caps()};});
  assert.equal(pre.info.fixture.id,'phase-1-atlas-heart');assert.equal(pre.info.samples,16);assert(pre.caps.webgl2);
  const start=performance.now();
  const {png,info,view}=await page.evaluate(({center,field,frame})=>{
    const a=window.__cardiac,view=a.setView({center,fieldWidthMm:field});a.render(frame);
    return {view,info:a.info(),png:a.pixels()};
  },{center,field,frame});
  const readbackSeconds=(performance.now()-start)/1000,bytes=Buffer.from(png,'base64');
  assert.deepEqual(view,{fieldWidthMm:field,center,azimuth:0,elevation:0});
  assert.equal(info.frame,frame);assert.equal(info.width,3840);assert.equal(info.height,2160);assert.equal(info.samples,16);assert.equal(info.tier,'final');
  assert.equal(info.fixture.id,'phase-1-atlas-heart');assert.deepEqual(errors,[]);
  const metadata=await sharp(bytes).metadata();assert.equal(metadata.width,3840);assert.equal(metadata.height,2160);
  const crops=[[880,848],[1696,856],[2372,456],[2132,1320]].map(([left,top])=>({left,top,width:448,height:448}));
  const tiles=await Promise.all(crops.map(box=>sharp(bytes).extract(box).png().toBuffer()));
  const sheet=await sharp({create:{width:904,height:904,channels:3,background:'#191919'}}).composite(
    tiles.map((input,i)=>({input,left:(i%2)*456,top:(i>>1)*456}))).png().toBuffer();
  const dist=field/(2*aspect*Math.tan(cfg.camera.fovDeg.max*Math.PI/360));
  const origin=new Vector3(center[0],center[1],center[2]+dist),depth=[];
  for(let v=-.5;v<=.500001;v+=.125)for(let u=-.5;u<=.500001;u+=.125){
    const h=geometry.hit(origin,new Vector3(u*field,v*field/aspect,-dist));if(h)depth.push(origin.z-h.point[2]);
  }
  const machine={schema:'cardiac-detail-study/v1',role:'Private still diagnostic; not a film frame deliverable or medical measurement',
    revision:rev,glbSha256:geometry.sha,approvedSha256:Object.fromEntries(cfg.keys.map(k=>[k.id,k.sha256])),
    bootQuery:new URL(url).search,frame,shutterDegree:cfg.capture.shutterDeg,ventricularPhaseBoundary:geometry.phases,metrology:{
      modelUnitMm:geometry.scale,method:'Nearest front-facing visible indexed atlas triangle on +Z ray during the shader rest interval; no cavity shells.',
      anchor,fieldWidthAtTargetMm:field,mmPerPixelAtTarget:field/3840,verticalFovDeg:cfg.camera.fovDeg.max,
      assumedFrontCameraPositionMm:origin.toArray(),cameraToCenterMm:dist,sampledFrontDepthFromCameraMm:{hits:depth.length,grid:'9x9 inclusive over projected view',min:Math.min(...depth),max:Math.max(...depth)}},
    view,info,browser:browser.version(),machine:{platform:platform()+'/'+arch(),availableCores:availableParallelism(),renderer:pre.caps.renderer,
      webglVersion:pre.caps.version,drawAndReadbackSeconds:readbackSeconds},errors,
    image:{sha256:sha(bytes),bytes:bytes.length,width:metadata.width,height:metadata.height,kind:'PNG native lossless'},nativeCropSheet:{
      boxesInSourceTopLeft:crops,layout:'2x2 row-major; 448x448 each; 8px gutter; NO scaling, filters, retouching or target pixels',sha256:sha(sheet)}};
  mkdirSync(out,{mode:0o700,recursive:true});for(const [file,data] of [['still.png',bytes],['native-crops.png',sheet],['capture.json',JSON.stringify(machine,null,2)+'\n']])writeFileSync(join(out,file),data,{mode:0o600});
  console.log('Saved private native diagnostic at',out,JSON.stringify(machine.metrology),readbackSeconds+' seconds');
}finally{await browser.close();await new Promise(ok=>server.httpServer.close(ok));}
