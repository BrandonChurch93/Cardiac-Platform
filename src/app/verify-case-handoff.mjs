// A small, real local walkthrough, not the 184-view interface audit.
// Uses the product bootstrap and atlas, native browser history and real download.
import {createServer} from 'vite';
import {chromium} from 'playwright-core';
import {existsSync,readFileSync,mkdtempSync,writeFileSync} from 'node:fs';
import {homedir,tmpdir} from 'node:os';
import {join} from 'node:path';
import {strict as assert} from 'node:assert';
import {execFileSync} from 'node:child_process';
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8')),p=cfg.cases.list.find(x=>x.id===cfg.cases.demoCase),w=cfg.cases.wren;
const path=code=>cfg.routes.app+cfg.screens.find(s=>s.code===code).address;
const out=mkdtempSync(join(tmpdir(),'priorbeat-session-'));
const server=await createServer({server:{host:'127.0.0.1',port:0}});await server.listen();const base='http://127.0.0.1:'+server.httpServer.address().port;
const chrome=process.env.CARDIAC_CHROME??(existsSync('/opt/pplx-chromium/chrome')?'/opt/pplx-chromium/chrome':homedir()+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',acceptDownloads:true});
  const page=await context.newPage(),errors=[],outside=[],steps=[],downloads=[];
  page.on('pageerror',e=>errors.push(String(e)));context.on('request',req=>{if(!req.url().startsWith(base)&&!req.url().startsWith('blob:')&&!req.url().startsWith('data:'))outside.push(req.url())});
  page.on('download',d=>downloads.push(d.suggestedFilename()));
  const at=async code=>{await page.locator('main[data-screen="'+code+'"]').waitFor();steps.push(code)};
  const open=async code=>{await page.getByRole('button',{name:'Screen index'}).click();await page.locator('dialog a[href="'+path(code)+'"]').click();await at(code)};
  const version=()=>page.getByLabel('Working plan version');
  await page.goto(base+path('PL-2')+'?studyFrame=19');await at('PL-2');await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();const mount=await page.locator('#priorbeat-heart').elementHandle();
  await version().selectOption('v1');await open('PL-4');assert.equal(await version().inputValue(),'v1');assert(await page.getByText(w.plans.v1.result.value,{exact:true}).isVisible());
  await page.goBack();await at('PL-2');assert.equal(await version().inputValue(),'v1');
  await page.locator('details > summary').filter({hasText:'Working copy'}).click();
  await page.getByRole('button',{name:'Restore PL-2 starting state'}).click();assert.equal(await version().inputValue(),'v2');await page.getByRole('button',{name:'Undo change'}).click();assert.equal(await version().inputValue(),'v1');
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
  await page.getByRole('link',{name:'Open notifications'}).click();await at('IN-4');assert(await page.getByText('Received by '+w.handoff.room.value,{exact:true}).isVisible());
  assert(await mount.evaluate(el=>el===document.getElementById('priorbeat-heart')));assert.equal(downloads.length,1);
  await page.goto(base+path('HO-3')+'?studyFrame=19');await at('HO-3');assert.equal(await page.getByText('Received by '+w.handoff.room.value,{exact:true}).count(),0);
  const signed=w.signoffs.find(s=>s.id==='plan-signed');assert(await page.getByText([signed.what,signed.who,signed.when].join('. '),{exact:true}).isVisible());
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
  const receipt={revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),browser:browser.version(),viewport:page.viewportSize(),steps,refusals:2,downloads,verified:{versions:true,undo:true,back:true,directPreset:true,tabSignature:true,identity:true,destination:true,configValues:true,notification:true,sameHeart:true},errors,outside};
  writeFileSync(join(out,'receipt.json'),JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt));console.log('Private demo file and receipt: '+out);
}finally{await browser.close();await server.close()}
