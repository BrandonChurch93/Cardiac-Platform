import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createReadStream,readFileSync,readdirSync,statSync,writeFileSync,mkdirSync} from 'node:fs';
import {createServer} from 'node:http';
import {resolve,dirname,extname,sep} from 'node:path';
import {createRequire} from 'node:module';
import {acquire,preflight} from '../acq/common.mjs';
import {verifyHosted} from './hosted.mjs';
import {installVisitorLedger} from './telemetry.mjs';
import {complete} from '../history.mjs';
// Preserve the historical combined collector's ordered native target tables and interval highs.
const one=(s,a,b)=>{assert.equal(s.split(a).length,2,'collector source drift');return s.replace(a,b);};
let script=one(installVisitorLedger.toString(),'function hw(){','let intervalPeak=0;const peaks=[];function hw(){intervalPeak=Math.max(current,intervalPeak);');
script=one(script,'frames.push(partial);','peaks.push(intervalPeak);intervalPeak=current;frames.push(partial);');
script=one(script,'const warm=frames.slice(1)',"(window.__ordered??={})[tier]=frames.map((t,n)=>({n,targets:table(t),imagePeak:peaks[n]}));const warm=frames.slice(1)");
new Function('('+script+')');
import {inspectInputs,versionedInputs} from './inputs.mjs';

// Run in a checkout of the subject pin, with this folder overlaid; do not merge the
// instrumentation into the product bundle. Local static files only, no screenshot or video.
const sha=x=>createHash('sha256').update(x).digest('hex'),root=resolve('dist');
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8')),subject=process.env.CARDIAC_SUBJECT??execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const tiers=cfg.perf.tiers.map(t=>t.id),count=cfg.perf.probeFrames,viewport={width:832,height:840},dpr=2;
const geometryInputs=inspectInputs(name=>readFileSync('src/world/heart/'+name));
assert.deepEqual(geometryInputs,versionedInputs(subject),'Working assets or scene policy differ from measured product commit');
const {parts,visibleTriangles:visible,glbSha256:coldHash}=geometryInputs;const index=readFileSync(root+'/probe/index.html','utf8');
assert(index.includes('priorbeat-route'),'Missing physical built probe page');
const hashTree=dir=>readdirSync(dir).sort().flatMap(n=>{const p=dir+'/'+n;return statSync(p).isDirectory()?hashTree(p):[[p.slice(root.length+1),sha(readFileSync(p))]];});
const distHash=sha(JSON.stringify(hashTree(root)));
import {browserExecutable} from '../platform.mjs';
const pf=await preflight();assert.equal(subject,pf.subject);assert.equal(distHash,pf.dist);
await verifyHosted();const dest=acquire('ordinary-probe');if(!dest){console.log('PREFLIGHT ONLY',pf,geometryInputs.visibleTriangles);process.exit(0);}
const {chromium}=createRequire(resolve('package.json'))('playwright-core');const out=resolve(dest);
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.woff2':'font/woff2'};
const server=createServer((req,res)=>{try{
  const u=new URL(req.url,'http://localhost'),p=resolve(root,'.'+decodeURIComponent(u.pathname)+(u.pathname.endsWith('/')?'index.html':''));
  if(!p.startsWith(root+sep)||!statSync(p).isFile())throw Error('Not found');
  res.setHeader('content-type',mime[extname(p)]??'application/octet-stream');createReadStream(p).pipe(res);
}catch{res.writeHead(404);res.end();}});
await new Promise(ok=>server.listen(0,'localhost',ok));const base='http://localhost:'+server.address().port;
let browser;const args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run','--disable-background-networking'];
try{
  browser=await chromium.launch({executablePath:browserExecutable(),headless:true,args});
  assert.equal(browser.version(),'156.0.8078.48');const page=await browser.newPage({viewport,deviceScaleFactor:dpr}),errors=[],external=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('request',req=>{if(!req.url().startsWith(base+'/')&&!req.url().startsWith('data:'))external.push(req.url());});
  await page.addInitScript({content:'('+script+')();'});
  await page.goto(base+cfg.routes.probe);const stage=page.locator('.cp-probe-stage');await stage.waitFor();
  const css=await stage.boundingBox(),liveStatus=page.locator('.cp-probe-status');
  console.log('PREP',JSON.stringify({subject,distHash,visible,parts:parts.length,viewport,css,dpr,frames:count,browser:browser.version()}));
  await page.locator('[data-probe-run]').click();
  await page.waitForFunction(()=>!!document.querySelector('[data-probe-code]')?.value||/could not run|No code generated|size changed/i.test(document.querySelector('.cp-probe-status')?.textContent??''),null,{timeout:1_200_000});
  const label=await liveStatus.textContent(),code=await page.locator('[data-probe-code]').inputValue();
  const ui=await page.locator('.cp-probe details li').allTextContents();
  const rows=await page.evaluate(()=>window.__visitorLedgers());
  const receipt={subject,createdUtc:new Date().toISOString(),route:cfg.routes.probe,distTreeSha256:distHash,probeHtmlSha256:sha(index),
    inputPreflight:geometryInputs,ledgerRevision:'native-level-query-v1',
    atlasPreflight:{sha256:coldHash,visibleTriangles:visible,allTriangles:parts.reduce((n,p)=>n+p.triangles,0),parts},
    chromium:browser.version(),viewport,deviceScaleFactor:dpr,stageCss:css,args,framesRequested:count,ui,label,code,
    errors,external,rows,terminal:await page.evaluate(()=>window.__ordered),passing:false};
  writeFileSync(out,JSON.stringify(receipt,null,2)+'\n');
  assert(code&&rows.length===4,'Incomplete probe. See full receipt '+out);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  assert.deepEqual(rows.map(r=>r.tier),tiers);
  for(const [i,r] of rows.entries()){
    assert.deepEqual(r.issues,[],r.tier+': unknown GL extension/format or resource');
    assert.equal(r.frames,count+1,r.tier+': one cold plus configured warm frames');
    const ratio=Math.min(cfg.perf.tiers[i].pixelRatioMax,dpr);
    assert.equal(r.width,Math.floor(css.width*ratio));assert.equal(r.height,Math.floor(css.height*ratio));
    const m=/([\d.,]+) specimen triangles/.exec(ui[i]);assert(m,r.tier+': missing production geometry readout');
    assert.equal(Number(m[1].replace(/[,\.]/g,'')),visible,r.tier+': preflight geometry differs from readout');
    const sm=/(\d+) samples?\/frame/.exec(ui[i]);assert(sm,r.tier+': missing production sample count');
    const samples=Number(sm[1]);r.samples=samples;
    assert.equal(r.warmSignatures.reduce((n,s)=>n+s.n,0),count);
    const warm=r.warmSignatures.map(s=>{
      // Identify by actual framebuffer and draw population, not by using meter names. The
      // atlas scene submits large surfaces; accumulation and presentation draw a 2-triangle quad.
      const scene=Object.entries(s.targets).filter(([id,d])=>id!=='default'&&d.triangles>2*d.calls);
      assert.equal(scene.length,1,'Expected a unique multi-mesh warm scene framebuffer');
      const [sceneTarget,geometry]=scene[0],targets=Object.values(s.targets);
      assert.equal(geometry.triangles,visible*samples,'Warm atlas differs from independent GLB draw count');
      assert.equal(geometry.calls,geometryInputs.visiblePrimitives*samples);
      const calls=targets.reduce((n,v)=>n+v.calls,0),triangles=targets.reduce((n,v)=>n+v.triangles,0);
      assert.equal(s.targets.default.calls,1);assert.equal(s.targets.default.triangles,2);
      assert.equal(triangles-geometry.triangles,2*(samples+1));
      return {n:s.n,sceneTarget,sceneCalls:geometry.calls,sceneTriangles:geometry.triangles,passCalls:calls-geometry.calls,passTriangles:triangles-geometry.triangles,calls,triangles};
    });
    const defaultNominalBytes=r.width*r.height*(Math.ceil(r.defaultBits.colorBits.reduce((a,n)=>a+n,0)/8)+Math.ceil((r.defaultBits.depth+r.defaultBits.stencil)/8))*Math.max(1,r.defaultBits.samples);
    const alloc=r.peakList.map(([id,bytes])=>{const x=r.resources.find(z=>z.id===id);assert(x);return {...x,atPeakBytes:bytes};});
    r.nativeTissueFields=geometryInputs.fields.map(f=>{
      const match=alloc.filter(x=>x.width===f.width&&x.height===f.height&&!x.attached&&x.kind==='2D'&&x.format===f.format);
      assert.equal(match.length,1,'Expected one native field by dimensions and allocation format: '+f.name);const [x]=match;
      assert.equal(x.nativeImmutableLevels,f.expectedLevels);assert.equal(x.images,x.nativeImmutableLevels);assert.equal(x.atPeakBytes,f.expectedMipBytes);
      return {...f,textureId:x.id,nativeImmutableLevels:x.nativeImmutableLevels,atPeakBytes:x.atPeakBytes};
    });
    const textures=alloc.filter(x=>x.kind!=='renderbuffer').reduce((n,x)=>n+x.atPeakBytes,0);
    const renderbuffers=alloc.filter(x=>x.kind==='renderbuffer').reduce((n,x)=>n+x.atPeakBytes,0);
    assert.equal(textures+renderbuffers,r.peakBytes);
    const pass=alloc.filter(x=>x.attached&&x.width===r.width&&x.height===r.height);assert(pass.length>=3,'Expected both color targets + depth');
    assert(r.resources.some(x=>x.kind==='3D'&&x.depth>1),'Expected acquired 3D tissue volume');
    const fullPassBytes=pass.reduce((n,x)=>n+x.atPeakBytes,0);
    // Conservative full-visitor budget at largest configured desktop aspect + tier pixel cap:
    // reserve four bytes for the presented color and another four for padded D24, one browser
    // surface only; 30% above payload is headroom, not a measurement of compositor/driver costs.
    const wide=cfg.layout.sizes.wide,pixels=Math.floor(wide.width*ratio)*Math.floor(wide.height*ratio);
    const widePayload=(r.peakBytes-fullPassBytes)+pixels*(Math.ceil(fullPassBytes/(r.width*r.height))+8);
    // 24-bit single-plane depth may be physically padded; charge 4 B for each observed D24 lane.
    const depthPad=pixels*pass.filter(p=>p.format==='DEPTH_COMPONENT24').length;
    const ceil=(n,q)=>Math.ceil(n/q)*q;
    r.summary={warm,maxCalls:Math.max(...warm.map(s=>s.calls)),maxTriangles:Math.max(...warm.map(s=>s.triangles)),
      texturePayloadBytesAtCombinedPeak:textures,renderbufferPayloadBytesAtCombinedPeak:renderbuffers,
      resourcePayloadHighWaterBytes:r.peakBytes,fullResolutionExplicitPassBytes:fullPassBytes,
      defaultFramebufferNominalBytesSeparate:defaultNominalBytes,defaultEstimateBasis:'queried channel/depth/stencil/sample bits; excludes spare/compositor buffers',
      wideProvisionBytesBeforeMargin:widePayload+depthPad,suggested:{maxDrawCalls:ceil(1.25*Math.max(...warm.map(s=>s.calls)),4),
        maxTriangles:ceil(1.25*Math.max(...warm.map(s=>s.triangles)),10000),maxTextureMb:ceil(1.30*(widePayload+depthPad)/1e6,4)}};
    console.log(r.tier,JSON.stringify(r.summary));
  }
  complete('probe',receipt,receipt.terminal);
  receipt.passing=true;writeFileSync(out,JSON.stringify(receipt,null,2)+'\n');console.log('PASS',out);
}finally{await browser?.close();await new Promise(ok=>server.close(ok));}
