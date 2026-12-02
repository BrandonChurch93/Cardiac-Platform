// Verify the first real Make activation, including the Chromium compositor's
// native validation UI. Observe trusted events; never call checkValidity(),
// blur(), preventDefault(), dispatchEvent(), or manipulate application state.
import {preview} from 'vite';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {staticFingerprint} from '../../tools/static-fingerprint.mjs';
const [mode='fixed',dir='dist']=process.argv.slice(2);
const out=mkdtempSync('/tmp/first-copy-'+mode+'-'),r={mode,bundle:staticFingerprint(dir),runs:[],errors:[]};
console.log(out);
const cfg=JSON.parse(readFileSync('config/showcase.json')),path=cfg.routes.app+cfg.screens.find(s=>s.code==='PL-2').address;
const srv=await preview({logLevel:'error',build:{outDir:resolve(dir)},preview:{host:'127.0.0.1',port:0}}),base='http://127.0.0.1:'+srv.httpServer.address().port;
const br=await chromium.launch({executablePath:process.env.CARDIAC_CHROME||'/opt/pplx-chromium/chrome',args:['--disable-dev-shm-usage','--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{for(const [width,height]of [[375,667],[390,844]])for(const method of ['touch','keyboard']){
 const dest=join(out,width+'-'+method);mkdirSync(dest);
 const row={width,height,method,screens:{},frames:[]};r.runs.push(row);
 const ctx=await br.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce'}),p=await ctx.newPage(),cd=await ctx.newCDPSession(p);
 await cd.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:20,topMax:20,bottom:34,bottomMax:34,left:0,right:0}});p.setDefaultTimeout(7500);p.on('pageerror',e=>r.errors.push(e.message));
 const btn=name=>p.getByRole('button',{name,exact:true}),make=btn('Make an editable sketch'),add=btn('Add line to sketch'),chart=p.locator('[data-guide-target="wall-chart"]');
 const fields=p.locator('#wall-endpoints input'),pts=()=>chart.locator('polyline').evaluateAll(ns=>ns.map(n=>n.getAttribute('points'))),tab=async el=>{for(let i=0;i<100;i++){if(await el.evaluate(e=>document.activeElement===e))return;await p.keyboard.press('Tab')}throw Error('Control unreachable by Tab')};
 const snap=async n=>{const {data}=await cd.send('Page.captureScreenshot',{format:'png'}),b=Buffer.from(data,'base64');writeFileSync(join(dest,n+'.png'),b);row.screens[n]=createHash('sha256').update(b).digest('hex')};
 const state=()=>p.evaluate(()=>{const t=window.__copyQA,e=document.activeElement,form=document.getElementById('wall-endpoints'),add=document.querySelector('button[form="wall-endpoints"]'),input=form?.querySelector('input'),help=form?.querySelector('p')?.getBoundingClientRect(),box=input?.getBoundingClientRect();return{events:t.events.slice(),click:t.click,originalStillConnected:t.make.isConnected,oldBecameAdd:t.make===add,active:e.tagName,activeName:e.closest('label')?.textContent||e.textContent?.slice(0,35),help:help&&[help.x,help.y,help.width,help.height],firstBox:box&&[box.x,box.y,box.width,box.height],first:input?.value}});
 try{
  await p.goto(base+path+'?studyFrame=19');await p.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor();
  const open=btn('Open wall chart');if(method==='keyboard'){await tab(open);await p.keyboard.press('Enter');await tab(make)}else await open.tap();
  await p.waitForTimeout(280);const original=await pts();
  await make.evaluate(el=>{
   const log=window.__copyQA={make:el,events:[],click:null};
   document.addEventListener('click',ev=>{const b=ev.target.closest('button');if(b!==el||log.click)return;log.click={trusted:ev.isTrusted,label:b.textContent,type:b.type,form:b.form?.id||null,detail:ev.detail,time:performance.timeOrigin+ev.timeStamp}},true);
   for(const name of ['invalid','submit'])document.addEventListener(name,ev=>log.events.push({name,trusted:ev.isTrusted,target:ev.target.closest('label')?.textContent||ev.target.id,message:ev.target.validationMessage,originalNow:el.textContent,originalType:el.type,originalForm:el.form?.id||null,sameAsSubmitter:el===document.querySelector('button[form="wall-endpoints"]'),time:performance.timeOrigin+ev.timeStamp}),true)
  });await snap('recorded');
  cd.on('Page.screencastFrame',ev=>{void cd.send('Page.screencastFrameAck',{sessionId:ev.sessionId}).catch(()=>{});if(row.frames.length>=32)return;const b=Buffer.from(ev.data,'base64'),file='compositor-'+String(row.frames.length).padStart(2,'0')+'.png';writeFileSync(join(dest,file),b);row.frames.push({file,timestamp:ev.metadata.timestamp*1000,sha256:createHash('sha256').update(b).digest('hex')})});
  await cd.send('Page.startScreencast',{format:'png',everyNthFrame:1});await p.waitForTimeout(75);
  if(method==='touch')await make.tap();else await p.keyboard.press('Enter');
  await snap('first-return');await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await snap('two-frames');row.early=await state();
  await p.waitForTimeout(300);await snap('settled-300');await p.waitForTimeout(800);await snap('settled-1100');row.settled=await state();await cd.send('Page.stopScreencast');
  // From the same trusted Make activation. No tap, keyboard press, focus,
  // blur, DOM mutation or dismissal between the first and 10-second samples.
  await p.waitForFunction(()=>performance.timeOrigin+performance.now()>=window.__copyQA.click.time+10000,{},{polling:100,timeout:13000});
  await snap('untouched-10s');row.ten=await state();row.tenAgeMs=await p.evaluate(()=>performance.timeOrigin+performance.now()-window.__copyQA.click.time);
  assert(row.early.click?.trusted);assert.deepEqual(await pts(),original);
  console.log(width,method,'Make:',row.early.click,'same node:',row.early.oldBecameAdd,'events:',row.early.events.map(e=>e.name+':'+e.target),'focus:',row.early.activeName);
  if(mode==='fixed'){
   assert.equal(row.early.events.length,0);assert.equal(row.settled.events.length,0);assert.equal(row.ten.events.length,0);assert(!row.early.oldBecameAdd);
   if(method==='keyboard')assert.equal(row.early.activeName,'Start u (mm)');else assert.notEqual(row.early.active,'INPUT');
   await add.tap();await p.waitForTimeout(140);await snap('explicit-empty');row.empty=await state();
   assert(row.empty.events.some(e=>e.name==='invalid'&&e.message));assert.equal(row.empty.activeName,'Start u (mm)');assert.deepEqual(await pts(),original);
   for(const [i,n]of ['80','7','18','12'].entries())await fields.nth(i).fill(n);
   const n=row.empty.events.length;await add.tap();await p.waitForTimeout(130);await snap('explicit-out-of-range');row.outside=await state();assert(row.outside.events.slice(n).some(e=>e.name==='invalid'));assert.deepEqual(await pts(),original);
   await fields.nth(0).fill('11');await add.tap();assert.deepEqual(await pts(),[...original,'11,7 18,12']);row.valid=await state();assert(row.valid.events.some(e=>e.name==='submit'));await snap('valid-add-reference');
   await btn('Edit existing point').tap();const chooser=p.getByRole('combobox',{name:'Control point'});assert.equal(await chooser.inputValue(),'');await chooser.selectOption('2:1');await p.getByRole('spinbutton',{name:'V (mm)',exact:true}).fill('14');await btn('Apply move').tap();assert.deepEqual(await pts(),[...original,'11,7 18,14']);await snap('valid-line-edited');row.final=await pts();
  }
 }finally{await ctx.close()}
}assert.deepEqual(r.errors,[]);r.complete=true;
}finally{writeFileSync(join(out,'audit.json'),JSON.stringify(r,null,2));await br.close();await srv.close()}
