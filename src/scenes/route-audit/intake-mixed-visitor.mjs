// Independent short-phone visitor. No fixture reducer, app verifier, injected
// contours, screenshot golden, internal API or direct state mutation.
import {preview} from 'vite';
import {chromium} from 'playwright-core';
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync} from 'node:fs';
import {resolve,join,relative} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const cfg=JSON.parse(readFileSync('config/showcase.json')),w=cfg.cases.wren,rev=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),path=c=>cfg.routes.app+cfg.screens.find(s=>s.code===c).address;
const sha=x=>createHash('sha256').update(x).digest('hex'),out=resolve('../private-witness-evidence/intake-mixed-'+rev.slice(0,8));assert(!existsSync(join(out,'audit.json')));mkdirSync(out,{recursive:true});
function walk(d){return readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(d,e.name)):[join(d,e.name)]);}
const dist=resolve('dist'),bundleSha256=sha(JSON.stringify(walk(dist).sort().map(f=>[relative(dist,f),sha(readFileSync(f))]))),r={rev,bundleSha256,checker:sha(readFileSync(new URL(import.meta.url))),viewport:{width:375,height:667},started:new Date().toISOString(),routes:[],decisions:[],errors:[],outbound:[],downloads:[],shots:[],passed:false};
const server=await preview({logLevel:'error',preview:{host:'127.0.0.1',port:0}}),base='http://127.0.0.1:'+server.httpServer.address().port;let browser;
try{
 browser=await chromium.launch({executablePath:'/opt/pplx-chromium/chrome',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']});r.browser=browser.version();
 const c=await browser.newContext({viewport:r.viewport,screen:r.viewport,deviceScaleFactor:1,hasTouch:true,isMobile:true,reducedMotion:'reduce'}),p=await c.newPage();p.setDefaultTimeout(9000);
 const cdp=await c.newCDPSession(p);await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:20,topMax:20,bottom:34,bottomMax:34,left:0,right:0}});
 p.on('pageerror',e=>r.errors.push(e.message));p.on('console',m=>{if(m.type()==='error')r.errors.push(m.text());});p.on('response',x=>{if(x.status()>=400)r.errors.push(x.status()+' '+x.url());});p.on('download',d=>r.downloads.push(d.suggestedFilename()));
 await c.route('**/*',q=>{const u=new URL(q.request().url());if(!['GET','HEAD'].includes(q.request().method())||(u.origin!==base&&!['about:','blob:','data:'].includes(u.protocol))){r.outbound.push(q.request().method()+' '+u.pathname);return q.abort();}return q.continue();});
 const at=async code=>{await p.locator('main[data-screen="'+code+'"]').waitFor();assert.equal(new URL(p.url()).pathname,path(code));r.routes.push(code);},b=n=>p.getByRole('button',{name:n,exact:true}),go=name=>p.getByRole('link',{name}).tap();
 const shot=async label=>{const buf=await p.screenshot({path:join(out,label+'.png')});r.shots.push({label,sha256:sha(buf),width:buf.readUInt32BE(16),height:buf.readUInt32BE(20)});};
 await p.goto(base+path('IN-2')+'?studyFrame=19',{waitUntil:'networkidle'});await at('IN-2');await p.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor();
 await p.evaluate(()=>window.__independentIntakeCanvas=document.querySelector('#priorbeat-heart canvas'));
 const patient=cfg.cases.list.find(x=>x.id===cfg.cases.demoCase);await p.getByRole('link').filter({hasText:patient.patient}).tap();await at('FI-1');
 await go(/Review this case’s scan series/);await at('TW-1');await b('Start new MRI intake in this tab').tap();await go(/Read case brief/);await at('TW-2');
 assert(await p.getByText('Demo MRI selected for this working copy.').isVisible());await go(/Reconstruct a synthetic slice/);await at('TW-3');
 const canvas=p.locator('canvas[data-slice]');await canvas.waitFor();const fingerprint=async()=>{const x=await canvas.evaluate(e=>({slice:+e.dataset.slice,exterior:e.dataset.exterior,png:e.toDataURL()}));assert(/^[0-9a-f]{8}$/.test(x.exterior));return {slice:x.slice,exterior:x.exterior,raster:sha(x.png)};};
 const initial=await fingerprint();await b('Next slice').tap();await p.locator('canvas[data-slice="'+(initial.slice+1)+'"]').waitFor();const next=await fingerprint();assert.notEqual(initial.raster,next.raster);await b('Previous slice').tap();await p.locator('canvas[data-slice="'+initial.slice+'"]').waitFor();assert.deepEqual(await fingerprint(),initial);r.sliceCheck={initial,next,returned:true};
 await b('Open recorded review').tap();await go(/Continue to twin review/);await at('TW-4');const choice=p.getByLabel('Inspect flagged outline'),sign=b('Sign off the twin'),remaining=()=>p.locator('dt').filter({hasText:'Still to review'}).locator('+ dd').innerText();
 const snaplog=async()=>{const summary=p.getByText('Outline decisions from this sitting',{exact:true});if(!(await summary.evaluate(s=>s.parentElement.open)))await summary.tap();return p.locator('details[open] ol li').allTextContents();};
 const names={hold:'Hold for recheck',keep:'Keep proposed outline',correct:'Review next flagged item'},expect=[['D','hold',4],['C','keep',3],['A','correct',2],['B','correct',1],['D','correct',0],['C','correct',0]];
 let keptHash;for(const [id,decision,left] of expect){await choice.selectOption(id);await p.waitForFunction(()=>document.querySelector('[data-guide-target="review-item"]')?.disabled===false);
  const flagOption=await choice.locator('option:checked').innerText(),slice=+flagOption.match(/Slice (\d+)/)[1];await p.locator('canvas[data-slice="'+slice+'"]').waitFor();
  const evidence=await fingerprint();assert.equal(evidence.slice,slice);assert.equal(await sign.count(),0);await b(names[decision]).tap();assert.equal(await remaining(),String(left));
  const log=await snaplog(),row=log.find(x=>x.startsWith(id+' ·'));assert(row);const recording={id,decision,remaining:left,flagOption,evidence,row,canSign:await sign.count()===1};r.decisions.push(recording);
  if(decision==='hold')assert(row.includes('Held for recheck')&&row.endsWith('unresolved'));
  if(decision==='keep'){assert(row.includes('Proposed outline'));keptHash=row.match(/[0-9a-f]{8}$/)?.[0];assert(keptHash);}
  if(id==='D'&&decision==='correct'){assert.equal(await sign.count(),0);const warning=p.getByText(/A shifted proposal was kept/);await warning.waitFor();await warning.scrollIntoViewIfNeeded();await shot('zero-remaining-kept-C-blocks-signoff');}
  if(id==='C'&&decision==='correct'){assert(recording.canSign);assert(row.includes('Proposed outline → Reconstructed edge'));assert.notEqual(row.match(/[0-9a-f]{8}$/)?.[0],keptHash);}
  else assert.equal(recording.canSign,false);
 }
 assert(await p.getByText('All four reconstructed outlines were accepted. No signature has been added.').isVisible());const recorded=w.signoffs.find(a=>a.id==='twin-signed'),signature=[recorded.what,recorded.who,recorded.when].join('. ');
 assert.equal(await p.getByRole('status').filter({hasText:signature}).count(),0);await sign.tap();await p.getByRole('status').filter({hasText:signature}).waitFor();r.signature=signature;
 await go(/Open findings/);await at('FI-1');const finalLog=await snaplog();r.finalLog=finalLog;assert.equal(finalLog.length,4);assert(finalLog.find(x=>x.startsWith('D ·')).includes('Held for recheck → Reconstructed edge'));assert(finalLog.find(x=>x.startsWith('C ·')).includes('Proposed outline → Reconstructed edge'));
 await p.locator('details[open] ol li').last().scrollIntoViewIfNeeded();await shot('findings-mixed-decision-history');r.sameCanvas=await p.evaluate(()=>window.__independentIntakeCanvas===document.querySelector('#priorbeat-heart canvas'));assert(r.sameCanvas);
 assert.deepEqual(r.downloads,[]);assert.deepEqual(r.outbound,[]);assert.deepEqual(r.errors,[]);r.passed=true;
}catch(e){r.failure=String(e.stack??e);process.exitCode=1;}finally{await browser?.close();await server.close();r.finished=new Date().toISOString();writeFileSync(join(out,'audit.json'),JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify({passed:r.passed,failure:r.failure,steps:r.routes,decisions:r.decisions.map(d=>[d.id,d.decision,d.remaining,d.canSign])}));}
