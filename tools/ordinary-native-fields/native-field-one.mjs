// Future operator entry, NOT used by the geometry preflight. There is deliberately no scheduling,
// lock acquisition, queue, auto-retry, fallback width or loop around draw(). The lead owns the sole slot.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {writeFileSync,mkdirSync,existsSync,statfsSync,mkdtempSync,rmSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {tmpdir} from 'node:os';
const w=Number(process.argv[2]),outArg=process.argv[3];
if(![88,96].includes(w)||!outArg||process.env.CARDIAC_EXCLUSIVE_LEAD_GO!=='ordinary-native-'+w+'mm')
 throw Error('HELD. A separate, width-specific lead GO after the upper-third study releases the sole renderer is required. No runtime initialized.');
const out=resolve(outArg),root=execFileSync('git',['rev-parse','--show-toplevel'],{encoding:'utf8'}).trim();assert(!existsSync(out)&&out!==root&&!out.startsWith(root+'/'));
process.umask(0o077);
const dry=JSON.parse(execFileSync(process.execPath,['tools/ordinary-native-fields/native-field-preflight.mjs'],{encoding:'utf8'}));
const crop=dry.fields.find(f=>f.fieldWidthMm===w),sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(dry.hashes['src/world/heart/cardiac-atlas.glb'],'923b5b90832dcd5384cbc1b065825c1869e57fdee1b482d86bc3a893395ae6bc');
for(const dir of [tmpdir(),dirname(out)]){const disk=statfsSync(dir);assert(disk.bavail*disk.bsize>3.1e9,'Reserve 100 MB output headroom above the 3 GB floor');}
const {build,preview}=await import('vite'),{chromium}=await import('playwright-core'),{default:sharp}=await import('sharp');
const dist=mkdtempSync(join(tmpdir(),'ordinary-native-dist-'));let server,browser;
try{
 await build({build:{outDir:dist,emptyOutDir:true},logLevel:'error'});
 server=await preview({build:{outDir:dist},logLevel:'error',preview:{host:'127.0.0.1',port:0,open:false}});
 const base='http://127.0.0.1:'+server.httpServer.address().port,query='/?mode=capture&format=final&tier=final&fixture=atlas&defer=1';
 browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME??'/opt/pplx-chromium/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run','--disable-background-networking']});
 const page=await browser.newPage({viewport:{width:3840,height:2160},deviceScaleFactor:1}),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.route('**/*',r=>r.request().url()===base+'/favicon.ico'?r.fulfill({status:204}):r.request().url().startsWith(base+'/')||r.request().url().startsWith('data:')?r.continue():r.abort());
 await page.goto(base+query,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__cardiac?.ready!==undefined);
 const pre=await page.evaluate(async()=>{await __cardiac.ready;return {info:__cardiac.info(),caps:__cardiac.caps()};});
 const infoOK=o=>{assert.equal(o.fixture.id,'phase-1-atlas-heart');assert.equal(o.fixture.triangles,149500);assert.equal(o.fixture.heavy,false);
  assert.equal(o.fixture.isolatableCoronaryMeshes,61);assert.deepEqual([o.format,o.width,o.height,o.tier,o.samples,o.seed],['final',3840,2160,'final',16,dry.view.seed]);};
 infoOK(pre.info);assert(pre.caps.webgl2);assert.equal(pre.info.gpuCalls,0,'Unexpected draw before manual shutter');assert.deepEqual(errors,[]);
 const before=Date.now(),result=await page.evaluate(({center,w,frame})=>{const a=window.__cardiac,view=a.setView({center,fieldWidthMm:w,azimuth:0,elevation:0});
  const gl=document.querySelector('#canvas').getContext('webgl2'),events=[],start=performance.now();
  for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const real=gl[name];gl[name]=function(...args){events.push({name,wallMs:performance.now()-start,args});return real.apply(this,args);};}
  const info=a.render(frame);return {view,info,events,png:a.pixels()};},{center:dry.view.center,w,frame:18});
 const elapsed=(Date.now()-before)/1000,png=Buffer.from(result.png,'base64');infoOK(result.info);assert.equal(result.info.frame,18);
 assert.deepEqual(result.view,{fieldWidthMm:w,center:dry.view.center,azimuth:0,elevation:0});assert.deepEqual(errors,[]);
 const meta=await sharp(png).metadata();assert.deepEqual([meta.width,meta.height,meta.format],[3840,2160,'png']);
 const patches=await Promise.all(crop.rois.map(r=>sharp(png).extract(r.nativeCrop).png().toBuffer()));
 const sheet=await sharp({create:{width:904,height:904,channels:3,background:'#191919'}}).composite(patches.map((input,i)=>({input,left:(i%2)*456,top:(i>>1)*456}))).png().toBuffer();
 mkdirSync(out,{mode:0o700});writeFileSync(join(out,'native.png'),png);writeFileSync(join(out,'registered-1to1.png'),sheet);patches.forEach((p,i)=>writeFileSync(join(out,'crop-'+(i+1)+'.png'),p));
 const {samples}=await import('../../src/scenes/detail-study/envelope-mesh.mjs');
 writeFileSync(join(out,'machine.json'),JSON.stringify({role:'Private material diagnostic only; not a film, approval or clinical measurement',productPin:dry.mainPin,
  preflightSha256:sha(JSON.stringify(dry)),historicalSource:dry.historicalNativeSource,sourceHashes:dry.hashes,fixture:result.info.fixture,info:result.info,view:result.view,
  query,frame:18,preDraw:pre.info,camera:crop.cameraPositionMm,physicalField:crop,approved:dry.approved,samplePlan:samples(18,16,30,180),actualDrawSubmissions:result.events,elapsedDrawAndReadbackSeconds:elapsed,browser:browser.version(),caps:pre.caps,image:{sha256:sha(png),bytes:png.length,width:meta.width,height:meta.height},
  crops:crop.rois,cropSheetSha256:sha(sheet),errors,visualResult:'REQUIRES ACTUAL NATIVE INSPECTION'},null,2)+'\n');
 console.log('Private native exposure written:',out);
}finally{await browser?.close();if(server)await new Promise(ok=>server.httpServer.close(ok));rmSync(dist,{recursive:true,force:true});}
