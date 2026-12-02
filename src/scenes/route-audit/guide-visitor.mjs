// Real-time independent visitor. No calls to the app's tape, reducer, engine,
// app verifier, time control, or virtual pointer implementation.
import {preview} from 'vite';
import {chromium} from 'playwright-core';
import {mkdirSync,readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash,randomInt} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const cfg=JSON.parse(readFileSync('config/showcase.json')),wall=JSON.parse(readFileSync('src/engine/wall.json')),w=cfg.cases.wren,rev=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),path=code=>cfg.routes.app+cfg.screens.find(s=>s.code===code).address;
const out=resolve('out/work/guide-visitor-'+rev.slice(0,7)+'-native'),downloads=join(out,'downloads');mkdirSync(downloads,{recursive:true});
const server=await preview({logLevel:'error',preview:{host:'127.0.0.1',port:0}}),base='http://127.0.0.1:'+server.httpServer.address().port;
const hash=b=>createHash('sha256').update(b).digest('hex'),r={rev,started:new Date().toISOString(),viewport:cfg.layout.sizes.phone,errors:[],outside:[],requestsOtherThanRead:[],downloads:[],workers:[],pictures:[],passed:false};
let browser,page;
try{
  browser=await chromium.launch({executablePath:'/opt/pplx-chromium/chrome',downloadsPath:downloads,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']});r.browser=browser.version();
  const c=await browser.newContext({viewport:r.viewport,screen:r.viewport,deviceScaleFactor:1,hasTouch:true,isMobile:true,reducedMotion:'reduce'});page=await c.newPage();page.setDefaultTimeout((cfg.guidedCase.seconds+cfg.guidedCase.toleranceSeconds)*1000);
  const cdp=await c.newCDPSession(page);await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{bottom:34,bottomMax:34,top:0,left:0,right:0}});
  await c.route('**/*',q=>{const u=new URL(q.request().url());if(!['GET','HEAD'].includes(q.request().method()))r.requestsOtherThanRead.push(q.request().method()+' '+u.pathname);if(u.origin!==base&&!['data:','about:','blob:'].includes(u.protocol)){r.outside.push(u.origin);return q.abort();}return q.continue();});
  page.on('pageerror',e=>r.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')r.errors.push(m.text());});page.on('response',x=>{if(x.status()>=400)r.errors.push(x.status()+' '+x.url());});page.on('worker',e=>r.workers.push(new URL(e.url()).pathname));page.on('download',d=>r.downloads.push(d.suggestedFilename()));
  const at=code=>page.locator('main[data-screen="'+code+'"]').waitFor(),tap=async name=>page.getByRole('button',{name,exact:true}).tap(),nav=async code=>{await tap('Screen index');await page.locator('dialog[open] a[href="'+path(code)+'"]').tap();await at(code);};
  const guide=page.getByRole('complementary',{name:'Guided case',exact:true}),version=page.getByLabel('Working plan version');
  await page.goto(base+path('PL-2')+'?studyFrame=19',{waitUntil:'networkidle'});await at('PL-2');await page.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor();
  await version.selectOption('v1');await nav('IN-2');const origin=page.url();
  await page.evaluate(()=>{
    window.__guideCanvas=document.querySelector('#priorbeat-heart canvas');
    const r=window.__observed={routes:[],captions:[],pointers:[],actions:[],lines:[],results:{},positions:[],seenNonempty:[],submits:0,deliveryOpen:false,twinRecord:[],planRecord:[],review:[],aims:[]};
    const mark=(a,v)=>{if(v!==undefined&&a.at(-1)!==v)a.push(v);};
    const scan=()=>{
      const m=document.querySelector('main[data-screen]'),dock=document.querySelector('aside[aria-label="Guided case"]');if(!dock||!m){if(r.started&&!r.ended)r.ended=performance.now();return;}if(!r.started)r.started=performance.now();
      const code=m.dataset.screen;if(r.routes.at(-1)?.code!==code)r.routes.push({code,path:location.pathname,ms:performance.now()});
      const pe=r.pointEditor??={pl2Samples:0,closedTriggerSamples:0,openSamples:0,modalSamples:0,manualWorkspaceSamples:0};
      if(code==='PL-2'){pe.pl2Samples++;if([...m.querySelectorAll('button')].some(b=>b.textContent==='Edit existing point'))pe.closedTriggerSamples++;
        if(document.querySelector('dialog[open],:modal,[aria-modal="true"]'))pe.modalSamples++;
        if(m.querySelector('[data-wall-workspace="phone"]'))pe.manualWorkspaceSamples++;}
      if(m.querySelector('section[aria-label="Edit sketch control point"]'))pe.openSamples++;
      mark(r.captions,dock.querySelector('span')?.firstChild?.textContent);
      const arrow=dock.previousElementSibling;if(arrow?.style.opacity==='1')mark(r.positions,arrow.style.transform);
      const aim=m.querySelector('[data-guide-active]');if(aim)mark(r.aims,code+':'+(aim.getAttribute('data-guide-target')??aim.tagName));
      const form=[...m.querySelectorAll('input[type=text]')];for(const e of form)if(e.value)r.seenNonempty.push({code,length:e.value.length});
      if(code==='TW-4'){const row=[...m.querySelectorAll('dt')].find(t=>t.textContent==='Still to review');if(row)mark(r.review,row.nextElementSibling.textContent);const sign=m.querySelector('[role=status]');if(sign)mark(r.twinRecord,sign.textContent);}
      if(code==='HO-2'){const sign=m.querySelector('[role=status]');if(sign)mark(r.planRecord,sign.textContent);}
      const svg=m.querySelector('svg[data-guide-target="wall-chart"]');if(svg){const a=[...svg.querySelectorAll('polyline')].map(e=>e.getAttribute('points').split(' ').map(pt=>pt.split(',').map(Number)));if(a.length>r.lines.length)r.lines=a;}
      const calc=m.querySelector('[data-computed-study]');if(calc)r.results[code]={selection:m.querySelector('[data-guide-target="plan-version"]')?.value,counts:Object.fromEntries([...calc.querySelectorAll('dt')].map(d=>[d.textContent,d.nextElementSibling.textContent])),loopNames:[...calc.querySelectorAll('li')].map(e=>e.textContent),before:m.querySelector('[data-guide-target="computed-before"]')?.textContent??null};
      if(m.querySelector('details[open] [data-guide-target="recorded-delivery"]'))r.deliveryOpen=true;
    };window.__guideTimer=setInterval(scan,50);new MutationObserver(scan).observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true});
    for(const kind of ['input','change','click','pointerup','submit'])document.addEventListener(kind,e=>{
      if(!document.querySelector('[aria-label="Guided case"]'))return;
      const t=e.target,code=document.querySelector('main')?.dataset.screen,k=t.dataset?.guideTarget;
      if(t.matches?.('input[type=text]')&&t.value)r.seenNonempty.push({code,length:t.value.length});
      if(kind==='submit')r.submits++;
      if(k)r.actions.push({kind,k,code,trusted:e.isTrusted});
      if(k==='wall-chart'&&kind==='pointerup'){const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(t.getScreenCTM().inverse());r.pointers.push({code,client:[e.clientX,e.clientY],uv:[Math.round(p.x),Math.round(p.y)],trusted:e.isTrusted});}
    },true);
  });
  const now=()=>page.evaluate(()=>performance.now()),start=await now();await page.getByRole('button',{name:/Play the case/}).tap();await at('TW-3');
  const chosen=['FI-2','FI-3','FI-4'][randomInt(3)];await at(chosen);const begin=await now();await page.keyboard.press('Tab');const resume=guide.getByRole('button',{name:'Resume',exact:true});await resume.waitFor();
  const paused=await page.evaluate(()=>({code:document.querySelector('main').dataset.screen,aims:document.querySelectorAll('[data-guide-active]').length,actions:window.__observed.actions.length}));
  await page.waitForTimeout(700);assert.deepEqual(await page.evaluate(()=>({code:document.querySelector('main').dataset.screen,aims:document.querySelectorAll('[data-guide-active]').length,actions:window.__observed.actions.length})),paused);assert.equal(paused.aims,0);
  await resume.focus();await page.keyboard.press('Enter');await guide.getByRole('button',{name:'Pause'}).waitFor();r.takeover={code:chosen,key:'Tab',resume:'Enter on focused Resume',pausedMs:(await now())-begin,paused};
  await at('PL-2');await page.waitForFunction(expected=>JSON.stringify([...document.querySelectorAll('svg[data-guide-target="wall-chart"] polyline')].map(e=>e.getAttribute('points').split(' ').map(pt=>pt.split(',').map(Number))))===JSON.stringify(expected),wall.planPaths.v2,{timeout:15000});
  const b=await page.screenshot({path:join(out,'phone-guided-chart.png')});r.pictures.push({label:'Native PL-2 chart, two guide strokes',file:'phone-guided-chart.png',sha256:hash(b),width:b.readUInt32BE(16),height:b.readUInt32BE(20)});
  await at('PL-4');await page.locator('[data-computed-study]').waitFor();await page.locator('[data-guide-active][data-guide-target="computed-before"]').waitFor();const beforeAfter=await page.screenshot({path:join(out,'phone-guided-before-after.png')});r.pictures.push({label:'Native guided PL-4 before/after',file:'phone-guided-before-after.png',sha256:hash(beforeAfter),width:beforeAfter.readUInt32BE(16),height:beforeAfter.readUInt32BE(20)});
  await at('HO-3');await guide.waitFor({state:'detached',timeout:20000});r.hostElapsedMs=(await now())-start;
  r.obs=await page.evaluate(()=>window.__observed);const o=r.obs;r.elapsedMs=o.ended-o.started;r.activeMs=r.elapsedMs-r.takeover.pausedMs;
  assert(o.pointEditor.pl2Samples>0&&o.pointEditor.closedTriggerSamples>0&&o.pointEditor.openSamples===0&&o.pointEditor.modalSamples===0&&o.pointEditor.manualWorkspaceSamples===0,'Playback must draw without the manual workspace or a modal or point editor');
  assert.deepEqual(o.routes.map(s=>s.code),cfg.guidedCase.steps.flatMap(s=>s.screens));for(const s of o.routes)assert.equal(s.path,path(s.code));
  assert.deepEqual(o.captions,cfg.guidedCase.steps.map(s=>s.caption));assert(Math.abs(r.activeMs-1000*cfg.guidedCase.seconds)<=cfg.guidedCase.toleranceSeconds*1000);
  assert.deepEqual(o.pointers.map(p=>p.uv),wall.planPaths.v2.flat());assert.deepEqual(o.lines,wall.planPaths.v2);assert(o.positions.length>4);
  assert.equal(o.actions.filter(a=>a.k==='run-study'&&a.kind==='click').length,2);assert.equal(o.actions.filter(a=>a.k==='review-item'&&a.kind==='click').length,w.twinReview.toReview.value);
  assert.deepEqual(o.review,['4','3','2','1','0']);for(const [id,arr] of [['twin-signed',o.twinRecord],['plan-signed',o.planRecord]]){const s=w.signoffs.find(a=>a.id===id);assert(arr.some(t=>t.includes(s.who)&&t.includes(s.when)));}
  assert.equal(r.workers.length,2);assert(r.workers.every(u=>/^\/assets\/worker-[^/]+\.js$/.test(u)));
  const noCut=o.results['PL-1'],cut=o.results['PL-3'],kept=o.results['PL-4'];assert.equal(noCut.selection,'none');assert.equal(cut.selection,'sketch');
  assert.equal(noCut.counts['Sites tested'],String(w.twinTest.pacingPoints.value));assert.equal(noCut.counts['Loops found'],String(w.twinTest.loops.length));
  assert.equal(cut.counts['Sites tested'],noCut.counts['Sites tested']);assert.equal(cut.counts['Loops found'],String(w.result.loops.value));assert.equal(cut.counts.Length,w.plans.v2.length.value+' '+w.plans.v2.length.unit);assert.equal(cut.counts.Points,String(w.plans.v2.points.value));assert.deepEqual(kept.counts,cut.counts);assert(kept.before.includes(noCut.counts['Loops found']+' loops'));
  assert(o.deliveryOpen);assert.equal(o.submits,0);assert.deepEqual(o.seenNonempty,[]);for(const n of ['Confirm demo patient name','Confirm demo case ID'])assert.equal(await page.getByLabel(n).inputValue(),'');
  assert.equal(await page.getByRole('complementary',{name:'Local room dock'}).count(),0);
  await page.locator('summary').filter({hasText:'Working copy'}).tap();await tap('Restore the session from before playback');await at('IN-2');assert.equal(page.url(),origin);
  await nav('PL-2');assert.equal(await version.inputValue(),'v1');r.restore={origin,returned:'IN-2',plan:'v1',sameCanvas:await page.evaluate(()=>window.__guideCanvas===document.querySelector('#priorbeat-heart canvas'))};assert(r.restore.sameCanvas);
  r.downloadFiles=readdirSync(downloads);for(const k of ['errors','outside','downloads','downloadFiles','requestsOtherThanRead'])assert.deepEqual(r[k],[]);r.passed=true;
}catch(e){r.failure=String(e.stack??e);if(page)r.obs=await page.evaluate(()=>window.__observed).catch(()=>null);process.exitCode=1;}
finally{await browser?.close();await server.close();r.finished=new Date().toISOString();writeFileSync(join(out,'audit.json'),JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify({passed:r.passed,failure:r.failure,steps:r.obs?.routes.map(s=>s.code),activeMs:r.activeMs,photos:r.pictures}));}
