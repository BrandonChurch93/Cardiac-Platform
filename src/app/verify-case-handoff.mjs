// A small, real local walkthrough, not the 184-view interface audit.
// Uses the product bootstrap and atlas, native browser history and real download.
import {preview} from 'vite';
import {chromium} from 'playwright-core';
import {existsSync,readFileSync,mkdtempSync,writeFileSync} from 'node:fs';
import {homedir,tmpdir} from 'node:os';
import {join} from 'node:path';
import {strict as assert} from 'node:assert';
import {execFileSync} from 'node:child_process';
import {buildInto} from './smoke-build.mjs';
import {tissueRule,tissueWatch,workerFaults} from './smoke-workers.mjs';
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8')),p=cfg.cases.list.find(x=>x.id===cfg.cases.demoCase),w=cfg.cases.wren;
const path=code=>cfg.routes.app+cfg.screens.find(s=>s.code===code).address;
const out=mkdtempSync(join(tmpdir(),'priorbeat-session-'));
// Build with the real production config and every step `npm run build` runs, in its
// order, outside the worktree. No SPA rewrite or dev-worker substitute.
const dist=await buildInto(out,{logLevel:'warn',build:{emptyOutDir:true}});
const server=await preview({logLevel:'warn',build:{outDir:dist},preview:{host:'127.0.0.1',port:0}});const base='http://127.0.0.1:'+server.httpServer.address().port;
const chrome=process.env.CARDIAC_CHROME??(existsSync('/opt/pplx-chromium/chrome')?'/opt/pplx-chromium/chrome':homedir()+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',acceptDownloads:true});
  const page=await context.newPage(),errors=[],outside=[],steps=[],downloads=[],workers=[];
  page.on('worker',worker=>workers.push(new URL(worker.url()).pathname));
  const tissue=tissueWatch(page,{boundMs:30000});
  page.on('pageerror',e=>errors.push(String(e)));context.on('request',req=>{if(!req.url().startsWith(base)&&!req.url().startsWith('blob:')&&!req.url().startsWith('data:'))outside.push(req.url())});
  page.on('download',d=>downloads.push(d.suggestedFilename()));
  const at=async code=>{await page.locator('main[data-screen="'+code+'"]').waitFor();steps.push(code)};
  const open=async code=>{await page.getByRole('button',{name:'Screen index'}).click();await page.locator('dialog a[href="'+path(code)+'"]').click();await at(code)};
  const version=()=>page.getByLabel('Working plan version');
  await page.goto(base+path('PL-2')+'?studyFrame=19');await at('PL-2');await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();const mount=await page.locator('#priorbeat-heart').elementHandle();
  assert.equal(await page.locator('meta[name=priorbeat-route]').getAttribute('content'),'PL-2');
  await version().selectOption('none');await page.getByRole('button',{name:'Open wall chart'}).tap();await page.getByRole('button',{name:'Make an editable sketch'}).tap();
  async function chartTap(u,v){const chart=page.getByRole('img',{name:/Invented wall chart/});await chart.scrollIntoViewIfNeeded();const pt=await chart.evaluate((el,[x,y])=>{const p=new DOMPoint(x,y).matrixTransform(el.getScreenCTM());return {x:p.x,y:p.y}},[u,v]);await page.touchscreen.tap(pt.x,pt.y)}
  await chartTap(42,42);await chartTap(42,47);await page.getByText('Line added to the sketch.').waitFor();
  await page.getByRole('link',{name:'Test this sketch'}).tap();await at('PL-3');
  // Cancel before worker messages are processed, using the real production
  // buttons and a real Worker. No timers, intercepts or synthetic result.
  await page.evaluate(async()=>{const find=label=>Array.from(document.querySelectorAll('button')).find(b=>b.textContent===label);find('Run local study').click();await Promise.resolve();find('Cancel run').click()});
  await page.getByText('Run cancelled. No new result was saved.').waitFor();assert.equal(await page.locator('[data-computed-study]').count(),0);
  await page.getByRole('button',{name:'Run local study'}).tap();await page.locator('[data-computed-study]').waitFor();const fullCut=await page.locator('[data-computed-study] li').allTextContents();
  assert.deepEqual(fullCut.map(x=>x.split(' · ')[0]),[w.twinTest.loops[0].name,w.twinTest.loops[2].name]);
  await open('HO-3');assert(await page.getByText(/A wall sketch cannot be signed or exported/).isVisible());assert.equal(await page.getByRole('button',{name:'Download demo handoff'}).count(),0);
  await open('PL-2');assert.equal(await version().inputValue(),'sketch');
  await version().selectOption('v1');await open('PL-3');await page.getByRole('button',{name:'Run local study'}).tap();await page.locator('[data-computed-study]').waitFor();await open('PL-4');
  const computed=page.locator('[data-computed-study]'),snapshot=()=>computed.evaluate(el=>({counts:Object.fromEntries([...el.querySelectorAll('dt')].map(dt=>[dt.textContent,dt.nextElementSibling.textContent])),loops:[...el.querySelectorAll('li')].map(li=>li.textContent)}));
  assert.equal(await version().inputValue(),'v1');assert(await page.getByText(w.plans.v1.result.value,{exact:true}).isVisible());const v1=await snapshot();assert.equal(v1.counts['Loops found'],'1');assert.equal(v1.counts['Length'],w.plans.v1.length.value+' mm');assert(v1.loops[0].startsWith(w.twinTest.loops[1].name));
  await version().selectOption('v2');assert.equal(await computed.count(),0);await page.goBack();await at('PL-3');await page.getByRole('button',{name:'Run local study'}).focus();await page.keyboard.press('Enter');await computed.waitFor();const v2=await snapshot();assert.equal(v2.counts['Loops found'],String(w.result.loops.value));assert.equal(v2.counts.Length,w.plans.v2.length.value+' mm');assert.equal(v2.counts.Points,String(w.plans.v2.points.value));assert.equal(v2.counts['Sites tested'],String(w.twinTest.pacingPoints.value));
  await page.goBack();await at('PL-2');assert.equal(await version().inputValue(),'v2');await version().selectOption('v1');
  await page.locator('details > summary').filter({hasText:'Working copy'}).click();
  await page.getByRole('button',{name:'Restore starting state: '+cfg.screens.find(s=>s.code==='PL-2').name}).click();assert.equal(await version().inputValue(),'v2');await page.getByRole('button',{name:'Undo change'}).click();assert.equal(await version().inputValue(),'v1');
  await version().selectOption('v2');await open('HO-3');assert(await page.getByText(/The plan is not signed/).isVisible());assert.equal(await page.getByRole('button',{name:'Download demo handoff'}).count(),0);
  await page.getByRole('link',{name:'Review the plan'}).click();await at('HO-1');await page.getByRole('button',{name:'Sign this plan in this sitting'}).click();assert(await page.getByText(/Signed in this sitting/).isVisible());
  await open('HO-2');assert(await page.getByText(w.plans.v2.length.value+' '+w.plans.v2.length.unit,{exact:true}).isVisible());
  await open('HO-3');
  async function fill(name,id){await page.getByLabel('Confirm demo patient name').fill(name);await page.getByLabel('Confirm demo case ID').fill(id)}
  const submit=page.getByRole('button',{name:'Download demo handoff'});
  for(const [name,id] of [['incorrect name',p.id],[p.patient,'incorrect ID']]){await fill(name,id);await submit.tap();await page.getByRole('alert').waitFor();assert.equal(downloads.length,0);assert.equal(await page.getByText('Received by '+w.handoff.room.value,{exact:true}).count(),0)}
  await fill(p.patient,p.id);const save=page.waitForEvent('download');await submit.tap();const file=await save;
  await file.saveAs(join(out,file.suggestedFilename()));const data=JSON.parse(readFileSync(join(out,file.suggestedFilename()),'utf8'));
  assert.deepEqual(data.identity,{name:p.patient,caseId:p.id});assert.deepEqual(data.destination,{facility:cfg.cases.hospital,room:w.handoff.room.value});assert.equal(data.plan.lengthMm,w.plans.v2.length.value);assert.equal(data.plan.lines,w.plans.v2.lines.value);assert.equal(data.plan.points,w.plans.v2.points.value);assert.equal(data.plan.targets.length,w.plans.v2.lineList.length);
  assert.equal(data.twin.version,w.versions.current.twin);assert.equal(data.approval.who,cfg.cases.people.find(person=>person.id===cfg.cases.signedInAs).name);assert.equal(data.approval.when,null);assert.equal(data.disclaimer,cfg.brand.footLine);
  const dock=page.getByRole('complementary',{name:'Local room dock'});assert(await dock.getByText(data.plan.lengthMm+' mm',{exact:true}).isVisible());assert(await dock.getByText(String(data.plan.points),{exact:true}).isVisible());
  await page.getByRole('link',{name:'Open notifications'}).click();await at('IN-4');assert(await page.getByText('Received by '+w.handoff.room.value,{exact:true}).isVisible());
  assert(await mount.evaluate(el=>el===document.getElementById('priorbeat-heart')));assert.equal(downloads.length,1);
  console.log(await tissue.asked(1,'the first document (PL-2), before the smoke loads HO-3'));
  await page.goto(base+path('HO-3')+'?studyFrame=19');await at('HO-3');assert.equal(await page.getByText('Received by '+w.handoff.room.value,{exact:true}).count(),0);
  const signed=w.signoffs.find(s=>s.id==='plan-signed');assert(await page.getByText([signed.what,signed.who,signed.when].join('. '),{exact:true}).isVisible());
  await fill(p.patient,p.id);const saveRecorded=page.waitForEvent('download');await submit.focus();await page.keyboard.press('Enter');const recorded=await saveRecorded;
  const recordedPath=join(out,'direct-'+recorded.suggestedFilename());await recorded.saveAs(recordedPath);const cold=JSON.parse(readFileSync(recordedPath,'utf8'));
  assert.equal(cold.approval.source,'recorded');assert.equal(cold.approval.who,signed.who);assert.equal(cold.transfer.recordedTime,w.handoff.sent.value);assert.deepEqual(cold.plan,data.plan);
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);console.log(await tissue.asked(2,'the second document (HO-3), before the smoke ends'));console.log(tissueRule);assert.deepEqual(workerFaults(workers,{calculations:{atLeast:3},pageLoads:2}),[]);
  const receipt={revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),browser:browser.version(),viewport:page.viewportSize(),steps,refusals:2,downloads,workerModule:[...new Set(workers)],workerCount:workers.length,calculations:{v1,v2},chart:{input:[[42,42],[42,47]],loops:fullCut},verified:{production:true,cancel:true,sketchNotExportable:true,versions:true,computedV1:true,computedV2:true,supersededStudyCleared:true,undo:true,back:true,directPreset:true,recordedSignature:true,tabSignature:true,identity:true,destination:true,configValues:true,dock:true,notification:true,sameHeart:true},errors,outside};
  writeFileSync(join(out,'receipt.json'),JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt));console.log('Private demo file and receipt: '+out);
}finally{await browser.close();await server.close()}
