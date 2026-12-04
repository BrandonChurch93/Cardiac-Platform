import {browserExecutable,dist as expectedDist} from '../platform.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {preflight,acquire,local} from './common.mjs';import {createRequire} from 'node:module';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
import {galleryFacts} from './gallery-check.mjs';
await preflight();
const {installVisitorLedger}=await local('src/scenes/visitor-budget/telemetry.mjs');
const {staticFingerprint}=await local('tools/static-fingerprint.mjs');
const sha=x=>createHash('sha256').update(x).digest('hex');
const subject=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const report={subject,dist:staticFingerprint(),viewport:[1280,720],dpr:1,reducedMotion:'reduce',errors:[],external:[],passed:false};
assert.equal(report.dist,expectedDist);
const ledger=installVisitorLedger.toString();
function sub(s,a,b){assert.equal(s.split(a).length,2,'unexpected ledger source: '+a);return s.replace(a,b);}
// Reuse exactly the pinned allocation/draw ledger; change only scope + read-only sampler.
let adapted=sub(ledger,"if(!tier)return null;","if(!G.canvas.getAttribute('aria-label')?.startsWith('Atlas-derived beating heart.'))return null;");
adapted=sub(adapted,'d.calls++;d.triangles+=primitiveCount(mode,count)*instances;',`d.calls++;d.triangles+=primitiveCount(mode,count)*instances;
  if(!fbo){window.__at.present(G,partial,current,peak,sampleList(),history);partial={};}`);
new Function('('+adapted+')');const output=acquire('ordinary-gallery');if(!output){console.log('PREFLIGHT PASS — NO DRAW, ordinary gallery standalone, adapted source compiled');process.exit(0)}
const req=createRequire(resolve('package.json')), {chromium}=req('playwright-core');
const {preview}=await import(pathToFileURL(req.resolve('vite'))),sharp=req('sharp');
let br,page,srv;report.htmlUrls=[];const at=async step=>report.htmlUrls.push({step,url:page.url()});
try{
 srv=await preview({logLevel:'error',preview:{host:'localhost',port:0}});const base='http://localhost:'+srv.httpServer.address().port;
 br=await chromium.launch({executablePath:browserExecutable(),args:['--disable-dev-shm-usage','--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']});
 report.browserVersion=br.version();assert.equal(report.browserVersion,'156.0.8078.48');page=await br.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1,reducedMotion:'reduce'});page.setDefaultTimeout(15000);
 page.on('pageerror',e=>report.errors.push(e.message));await page.route('**/*',r=>{const u=r.request().url();if(!u.startsWith(base+'/')&&!u.startsWith('data:')&&!u.startsWith('blob:')){report.external.push(new URL(u).protocol);return r.abort()}return r.continue()});
 const observer=()=>{const contexts=new Set(),encodes=[],frames=[],buffers=new Map();
  const c=HTMLCanvasElement.prototype,ctx=c.getContext,toBlob=c.toBlob,g=WebGL2RenderingContext.prototype,BD=g.bufferData,DB=g.deleteBuffer;let seq=0,bufWrites=0,bufDeletes=0;
  c.getContext=function(...a){const v=ctx.apply(this,a);if(v&&a[0]==='webgl2')contexts.add(v);return v};
  c.toBlob=function(cb,...a){const e={seq:++seq,w:this.width,h:this.height,type:a[0],start:performance.now()};encodes.push(e);return toBlob.call(this,blob=>{e.bytes=blob?.size;e.elapsedMs=performance.now()-e.start;cb(blob)},...a)};
  const binding={34962:34964,34963:34965,35345:35368,35051:35053,35052:35055,36662:36662,36663:36663,35982:35983};
  g.bufferData=function(...a){const v=BD.apply(this,a);const k=binding[a[0]];if(!k)throw Error('unknown buffer target '+a[0]);const o=this.getParameter(k);if(o)buffers.set(o,this.getBufferParameter(a[0],this.BUFFER_SIZE));bufWrites++;return v};
  g.deleteBuffer=function(o){if(o&&buffers.delete(o))bufDeletes++;return DB.call(this,o)};
 window.__at={get seq(){return seq},frames,encodes,contexts,present(gl,partial,current,peak,live,hist){const c=gl.canvas,w=c.width,h=c.height,buf=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,buf);let hash=2166136261,warm=0;for(let i=0;i<buf.length;i++){hash=Math.imul(hash^buf[i],16777619)>>>0;if(i%4===0&&buf[i]>60&&buf[i]>1.18*buf[i+1])warm++;}
    const shape=live.map(([id,n])=>{const r=hist.find(o=>o.id===id);return[id,r.kind,n]}),box=c.getBoundingClientRect();
    frames.push({href:location.href,seq:++seq,backing:[w,h],css:[box.x,box.y,box.width,box.height],rgbaFNV32:hash,warmPixels:warm,draws:Object.values(partial).reduce((a,v)=>[a[0]+v.calls,a[1]+v.triangles],[0,0]),currentImageBytes:current,imageHighWater:peak,allocations:shape,bufferPayload:[buffers.size,[...buffers.values()].reduce((s,v)=>s+v,0)],bufWrites,bufDeletes});
  }};
 };
 await page.addInitScript({content:'('+observer.toString()+')();('+adapted+')();'});
 await page.goto(base+'/app/cases/find/');await at('entry');await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();await page.waitForFunction(()=>window.__at.frames.length>0);
 const canvas=page.locator('#priorbeat-heart canvas');await canvas.evaluate(c=>{window.__at.initialCanvas=c;window.__at.initialDoc=document});await canvas.focus();await page.keyboard.press('ArrowRight');
 report.pre=await page.evaluate(()=>({encodes:window.__at.encodes.length,contexts:window.__at.contexts.size,path:location.pathname,frame:window.__at.frames.at(-1).seq}));
 await page.getByRole('navigation',{name:'Case stages'}).getByRole('link',{name:'Cases',exact:true}).click();
 const imgs=page.locator('img[data-case-atlas-image]');await page.waitForFunction(()=>[...document.querySelectorAll('img[data-case-atlas-image]')].filter(e=>e.complete&&e.naturalWidth===192).length===8);
 const png=Buffer.from(await imgs.first().evaluate(async e=>Array.from(new Uint8Array(await(await fetch(e.currentSrc)).arrayBuffer()))));const raw=await sharp(png).removeAlpha().raw().toBuffer();let warm=0;for(let i=0;i<raw.length;i+=3)if(raw[i]>60&&raw[i]>raw[i+1]*1.18)warm++;
 const pic=await page.screenshot(),decoded=await sharp(pic).removeAlpha().raw().toBuffer({resolveWithObject:true}),box=await imgs.first().boundingBox();let paintedCardWarmPixels=0;
 for(let y=Math.max(0,Math.ceil(box.y+4));y<Math.min(decoded.info.height,box.y+box.height-4);y++)for(let x=Math.max(0,Math.ceil(box.x+4));x<Math.min(decoded.info.width,box.x+box.width-4);x++){const i=3*(y*decoded.info.width+x),v=decoded.data;if(v[i]>65&&v[i]>v[i+1]*1.18&&v[i+1]>v[i+2]*.94)paintedCardWarmPixels++}
 report.gallery={images:await imgs.count(),uniqueUrls:await imgs.evaluateAll(es=>new Set(es.map(e=>e.currentSrc)).size),pngSha256:sha(png),pngBytes:png.length,warmRasterPixels:warm,cardBounds:box,paintedCardWarmPixels,domShotSha256:sha(pic)};
 await at('gallery');writeFileSync(output+'.gallery.png',png,{flag:'wx'});writeFileSync(output+'.gallery-dom.png',pic,{flag:'wx'});
 await page.getByRole('region',{name:'Case gallery'}).locator('a').first().click();await page.waitForSelector('main[data-screen="FI-1"]');await at('card');await page.goBack();await imgs.first().waitFor();await at('return');
Object.assign(report,await page.evaluate(()=>({terminal:window.__at.seq,frames:window.__at.frames,encodes:window.__at.encodes,contexts:window.__at.contexts.size,issues:window.__visitorLedgers()[0]?.issues,sameInitialCanvas:window.__at.initialCanvas===document.querySelector('#priorbeat-heart canvas'),sameDoc:window.__at.initialDoc===document})));
 const enc=report.encodes[0],idx=report.frames.findIndex(f=>f.seq===enc.seq-1),[before,mini,after]=report.frames.slice(idx-1,idx+2);
 report.replay={before:before.seq,mini:mini.seq,after:after.seq,nonimageBufferKnown:true,setupExcludedFromWarm:true};
 assert.equal(report.pre.encodes,0);assert.equal(report.contexts,1);assert.equal(report.encodes.length,1);assert.deepEqual(report.issues,[]);assert.deepEqual(report.errors,[]);assert.deepEqual(report.external,[]);
 assert.equal(report.gallery.uniqueUrls,1);assert(report.gallery.paintedCardWarmPixels>90);assert(warm>1000);
 assert.deepEqual(mini.backing,[192,192]);assert.equal(mini.draws[1],149504);assert.deepEqual(after.draws,[3,149504]);assert.deepEqual(before.backing,after.backing);assert.equal(before.rgbaFNV32,after.rgbaFNV32);assert(before.warmPixels>0);
 assert.deepEqual(before.bufferPayload,mini.bufferPayload);assert.deepEqual(after.bufferPayload,mini.bufferPayload);assert.equal(before.bufWrites,after.bufWrites);
 for(const f of [before,mini,after])assert.equal(f.currentImageBytes,20530528+19*f.backing[0]*f.backing[1]);
 report.checks=galleryFacts(report);report.passed=true;
}catch(e){report.failure=String(e.stack??e);process.exitCode=1;}finally{if(!report.passed&&page)try{await at('failure');Object.assign(report,await page.evaluate(()=>({frames:window.__at.frames,encodes:window.__at.encodes,contexts:window.__at.contexts.size,issues:window.__visitorLedgers()[0]?.issues})));}catch{}writeFileSync(output,JSON.stringify(report,null,2)+'\n');await br?.close();await srv?.close();console.log(JSON.stringify({passed:report.passed,failure:report.failure,frames:report.frames?.length,encodes:report.encodes?.length,contexts:report.contexts}));}
