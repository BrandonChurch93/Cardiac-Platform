import {browserExecutable} from '../platform.mjs';
import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {resolve} from 'node:path';import {writeFileSync} from 'node:fs';import {pathToFileURL} from 'node:url';
import {subject,dist,preflight,acquire,cfg} from './common.mjs';import {makeScript} from './ledger-adapter.mjs';
const pf=await preflight(),script=await makeScript();new Function(script);const output=acquire('ordinary-wide-floor');
if(!output){console.log(JSON.stringify({...pf,scope:'ordinary-wide-floor',sourceCompiledNotExecuted:true}));process.exit(0);}
const req=createRequire(resolve('package.json')), {chromium}=req('playwright-core'),{preview}=await import(pathToFileURL(req.resolve('vite')));
const r={schema:'private-native-frames/v1',subject,dist,routeSteps:[],external:[],errors:[],navigationDocuments:[],completed:false,settings:{dpr:1,css:[1920,1080],motion:'ordinary',frameClock:'unmodified',captureQuery:false}};
let br,pg,srv;
try{
 srv=await preview({logLevel:'error',preview:{host:'localhost',port:0}});
 const base='http://localhost:'+srv.httpServer.address().port,c=cfg();const url=code=>c.routes.app+c.screens.find(s=>s.code===code).address;
 br=await chromium.launch({executablePath:browserExecutable(),args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']});
 r.browserVersion=br.version();assert.equal(r.browserVersion,'156.0.8078.48');pg=await br.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1,reducedMotion:'no-preference'});pg.setDefaultTimeout(20000);
 await pg.route('**/*',q=>{const u=q.request().url();if(!u.startsWith(base+'/')&&!u.startsWith('data:')&&!u.startsWith('blob:')){r.external.push(new URL(u).protocol);return q.abort()}return q.continue()});
 pg.on('pageerror',e=>r.errors.push(e.message));pg.on('request',q=>{if(q.resourceType()==='document')r.navigationDocuments.push(q.url())});
 await pg.addInitScript({content:script});
 const mark=async name=>{await pg.evaluate(n=>window.__floorObs.marker=n,name)},resize=(w,h)=>pg.setViewportSize({width:w,height:h});
 async function checkpoint(stage,screen,section,w,h){await pg.waitForFunction(([stage,screen,section,w,h])=>{const o=window.__floorObs;const a=o?.frames?.filter(f=>f.stageMarker===stage&&f.screen===screen&&f.section===section&&f.viewport.join()===[w,h].join());if(!a||a.length<3)return false;return a.slice(-2).every(f=>f.buffer.join()===f.box.slice(2).map(Math.round).join());},[stage,screen,section,w,h],{timeout:30000});
 const step=await pg.evaluate(s=>({stage:s,end:window.__floorObs.frames.length-1,href:location.href}),stage);r.routeSteps.push(step);
 await snapshot();
 }
 async function snapshot(){Object.assign(r,await pg.evaluate(()=>({frames:window.__floorObs.frames,docId:window.__floorObs.docId,contexts:window.__floorObs.glContexts.size,lost:window.__floorObs.lost,encodes:window.__floorObs.encodes,ledger:window.__visitorLedgers()})));writeFileSync(output,JSON.stringify(r)+'\n');}
 // One initial top-level navigation. Each subsequent transition is through the real SPA.
 await pg.goto(base+url('FI-4'));await checkpoint('launch','FI-4','',1920,1080);
 await mark('sibling');await pg.getByRole('button',{name:'Screen index'}).click();await pg.locator('dialog a[href="'+url('FI-3')+'"]').click();await checkpoint('sibling','FI-3','',1920,1080);
 await mark('site');await pg.getByRole('link',{name:c.brand.name+' home',exact:true}).click();
 await pg.locator('nav[aria-label="Story progress"] a[href$="#s-4"]').click();await checkpoint('site','','S-4',1920,1080);
 await mark('belowWidth');await resize(1439,1080);
 await pg.locator('#s-4 a[href="'+url('FI-4')+'"]').click();await checkpoint('belowWidth','FI-4','',1439,1080);
 await mark('belowHeight');await resize(1920,1079);await checkpoint('belowHeight','FI-4','',1920,1079);
 await mark('return');await resize(1920,1080);await checkpoint('return','FI-4','',1920,1080);
 r.completed=true;
}catch(e){r.failure=String(e.stack??e);process.exitCode=1;}
finally{if(pg)try{const partial=await pg.evaluate(()=>({terminal:window.__floorObs.frames.length,frames:window.__floorObs.frames,docId:window.__floorObs.docId,contexts:window.__floorObs.glContexts.size,lost:window.__floorObs.lost,encodes:window.__floorObs.encodes,ledger:window.__visitorLedgers()}));Object.assign(r,partial)}catch{};writeFileSync(output,JSON.stringify(r)+'\n');await br?.close();await srv?.close();}
