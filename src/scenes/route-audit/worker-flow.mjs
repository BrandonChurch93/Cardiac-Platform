// A narrow production-UI check; no engine import, injected result, clock mock,
// modified worker, external source, handoff rerun or second layout sweep.
import {preview} from 'vite';
import {chromium} from 'playwright-core';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {workerFlowFaults} from './worker-flow-workers.mjs';
const cfg=JSON.parse(readFileSync('config/showcase.json')),rev=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const out=resolve('out/work/independent-worker-'+rev.slice(0,7));mkdirSync(out,{recursive:true});
const path=code=>cfg.routes.app+cfg.screens.find(s=>s.code===code).address, hash=b=>createHash('sha256').update(b).digest('hex');
const server=await preview({logLevel:'error',preview:{host:'127.0.0.1',port:0}}),base='http://127.0.0.1:'+server.httpServer.address().port;
const r={revision:rev,started:new Date().toISOString(),viewport:cfg.layout.sizes.wide,passed:false,errors:[],outside:[],workers:[],downloads:[],steps:[],captures:[],results:{}};
let browser;const started=[]; // the address of every worker the page started, in order, as the browser gave it
const pageLoads=1; // the one page.goto below; every later step is a click in the same document
try{
  browser=await chromium.launch({executablePath:'/opt/pplx-chromium/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']});
  r.browser=browser.version();const ctx=await browser.newContext({viewport:r.viewport,screen:r.viewport,deviceScaleFactor:1,reducedMotion:'reduce'}),page=await ctx.newPage();page.setDefaultTimeout(7500);
  page.on('pageerror',e=>r.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')r.errors.push(m.text());});
  page.on('response',resp=>{if(resp.status()>=400)r.errors.push('HTTP '+resp.status()+' '+resp.url());});
  page.on('download',d=>r.downloads.push(d.suggestedFilename()));
  page.on('worker',worker=>{const u=new URL(worker.url());if(u.origin!==base)r.outside.push(u.origin);r.workers.push(u.pathname);started.push(worker.url());});
  await ctx.route('**/*',req=>{const u=new URL(req.request().url());if(u.origin!==base&&!['blob:','data:','about:'].includes(u.protocol)){r.outside.push(u.origin);return req.abort();}return req.continue();});
  const at=async code=>{await page.locator('main[data-screen="'+code+'"]').waitFor();await page.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor();
    assert.equal(new URL(page.url()).pathname,path(code));r.steps.push(code);};
  const open=async code=>{await page.getByRole('button',{name:'Screen index',exact:true}).click();await page.locator('dialog[open] a[href="'+path(code)+'"]').click();await at(code);};
  const sel=page.getByLabel('Working plan version'),run=page.getByRole('button',{name:'Run local study'}),result=page.locator('[data-computed-study]');
  async function snapshot(){
    return result.evaluate(e=>({counts:Object.fromEntries([...e.querySelectorAll('dt')].map(t=>[t.textContent,t.nextElementSibling.textContent])),loops:[...e.querySelectorAll('li')].map(x=>x.textContent)}));
  }
  async function capture(label){
    // A real user can scroll the long sheet. Preserve the actual viewport and PNG;
    // no CSS, data or screen pixels are replaced to frame the computed rows.
    await result.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
    const native=await result.evaluate(el=>Object.fromEntries([...el.querySelectorAll('dt')].map(t=>{
      function cell(e){const g=document.createRange();g.selectNodeContents(e);const b=g.getBoundingClientRect();return {text:e.textContent,x:b.left,y:b.top,right:b.right,bottom:b.bottom,complete:b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight,fontPx:parseFloat(getComputedStyle(e).fontSize)};}
      return[t.textContent,{term:cell(t),value:cell(t.nextElementSibling)}];
    })));
    for(const k of ['Sites tested','Loops found'])assert(native[k].term.complete&&native[k].value.complete&&native[k].value.fontPx>=14,'Result not fully readable: '+k);
    const b=await page.screenshot({path:join(out,label+'.png')});r.captures.push({label,sha256:hash(b),bytes:b.length,native});
  }
  await page.goto(base+path('PL-2')+'?studyFrame=19',{waitUntil:'networkidle'});await at('PL-2');
  assert.equal(await page.locator('meta[name=priorbeat-route]').getAttribute('content'),'PL-2');
  await page.evaluate(()=>window.__witnessWorkerCanvas=document.querySelector('#priorbeat-heart canvas'));
  await sel.selectOption('none');await page.getByRole('button',{name:'Open wall chart'}).click();await page.getByRole('button',{name:'Make an editable sketch'}).click();
  for(const [name,value] of [['Start u',31],['Start v',26],['End u',35],['End v',31]])await page.getByLabel(name+' (mm)',{exact:true}).fill(String(value));
  await page.getByRole('button',{name:'Add line to sketch'}).click();await page.getByText('Line added to the sketch.',{exact:true}).waitFor();assert.equal(await sel.inputValue(),'sketch');
  await page.getByRole('link',{name:'Test this sketch'}).click();await at('PL-3');
  // Use the ordinary run click and activate the real Cancel button immediately
  // after React paints it; no resource interception or artificial worker delay.
  await page.evaluate(()=>{window.__ordinaryCancel=new Promise(resolve=>{
    const o=new MutationObserver(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent==='Cancel run');if(b){o.disconnect();b.click();resolve(true);}});
    o.observe(document.body,{childList:true,subtree:true});});});
  await run.click();await page.getByText('Run cancelled. No new result was saved.',{exact:true}).waitFor();assert.equal(await result.count(),0);
  await open('PL-4');assert.equal(await result.count(),0);await page.getByText(/No calculation saved for this selection/).waitFor();r.cancelDiscarded=true;
  await open('HO-3');await page.getByText(/A wall sketch cannot be signed or exported/).waitFor();assert.equal(await page.getByRole('button',{name:'Download demo handoff'}).count(),0);assert.equal(r.downloads.length,0);r.sketchExportBlocked=true;
  await open('PL-3');
  for(const [v,loops] of [['v1',1],['v2',0]]){
    await sel.selectOption(v);assert.equal(await result.count(),0);await run.click();await result.waitFor();const before=await snapshot();
    assert.equal(before.counts['Sites tested'],'26');assert.equal(before.counts['Loops found'],String(loops));assert.equal(before.loops.length,loops);
    assert.equal(before.counts.Length,cfg.cases.wren.plans[v].length.value+' mm');
    r.results[v]={before};if(v==='v1')await capture('wide-PL3-first-example-one-loop');
    await open('PL-4');assert.equal(await sel.inputValue(),v);await result.waitFor();const retained=await snapshot();assert.deepEqual(retained,before);r.results[v].retained=retained;
    if(v==='v2')await capture('wide-PL4-second-example-zero-loops');else await open('PL-3');
  }
  r.sameCanvas=await page.evaluate(()=>window.__witnessWorkerCanvas===document.querySelector('#priorbeat-heart canvas'));assert(r.sameCanvas);
  // The judgement and its reasons: worker-flow-workers.mjs (tested in worker-flow-workers.test.mjs).
  const workerFaults=workerFlowFaults(started,{base,inDist:path=>existsSync(join('dist',path)),pageLoads});
  assert.deepEqual(workerFaults,[],'Not the built module worker: '+workerFaults.join('; '));
  r.workerModuleHashes=Object.fromEntries([...new Set(r.workers)].map(path=>[path,hash(readFileSync(join('dist',path)))]));
  assert.deepEqual(r.downloads,[]);assert.deepEqual(r.outside,[]);assert.deepEqual(r.errors,[]);r.passed=true;
}catch(e){r.failure=String(e.stack??e);process.exitCode=1;}
finally{await browser?.close();await server.close();r.finished=new Date().toISOString();writeFileSync(join(out,'audit.json'),JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify({passed:r.passed,results:r.results,workers:r.workers,failure:r.failure}));}
