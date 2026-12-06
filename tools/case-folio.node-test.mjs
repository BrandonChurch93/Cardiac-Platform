// Standalone, run serially: node --test tools/case-folio.node-test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import {createServer} from 'vite';
import {chromium} from 'playwright-core';

test('the case reads its five clauses and parks a still-beating canvas for either motion preference',async t=>{
  const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});
  t.after(()=>server.close());await server.listen();
  const browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME??'/opt/pplx-chromium/chrome',
    args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  t.after(()=>browser.close());const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:.5});
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/?tier=balanced');
  await page.waitForSelector('#priorbeat-heart[data-surface-detail="full"]');await page.evaluate(()=>document.fonts.ready);
  const words=await page.evaluate(()=>{
    const q=s=>document.querySelector(s),canvas=q('#priorbeat-heart canvas');
    window.toChapter=async n=>{scrollBy({top:q('#s-'+n).getBoundingClientRect().top,behavior:'instant'});
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))));};
    window.box=()=>{if(canvas!==q('#priorbeat-heart canvas'))throw Error('canvas replaced');const r=canvas.getBoundingClientRect();return [r.x,r.y,r.width,r.height]};
    return [...q('.pb-case-figures').children].map(e=>[e.querySelector('dd').textContent,e.querySelector('dt').textContent]);});
  assert.deepEqual(words,[['320','slices in'],['26','test points'],['3','loops found'],['2','lines, 46 mm'],['0','loops after']]);
  await page.evaluate(()=>toChapter(7));const ordinary=await page.evaluate(()=>box());
  const applicationSetting=on=>page.evaluate(async on=>(await import('/src/core/reduced-motion.ts')).setReducedMotionSwitch(on),on);
  const places=async()=>{const out=[];for(const n of [6,7,8,7,6]){await page.evaluate(n=>toChapter(n),n);out.push(await page.evaluate(()=>box()))}return out};
  await page.emulateMedia({reducedMotion:'reduce'});await page.waitForSelector('[data-case-parked]');
  const parked=await page.evaluate(()=>box());assert.notDeepEqual(parked,ordinary);
  for(const pose of await places())assert.deepEqual(pose,parked);
  // Both on, then leave only the in-product setting on. No wheel input is
  // needed to answer a setting change; the occupied slot must not twitch.
  await applicationSetting(true);await page.emulateMedia({reducedMotion:'no-preference'});assert.deepEqual(await page.evaluate(()=>box()),parked);
  for(const pose of await places())assert.deepEqual(pose,parked);
  const beats=await page.evaluate(()=>new Promise((resolve,reject)=>{
    const host=document.querySelector('#priorbeat-heart'),times=new Set(),stop=setTimeout(()=>{host.removeEventListener('priorbeat:drawn',read);reject(Error('heart clock did not advance while parked'))},12000);
    function read(e){times.add(e.detail.frame.timeMs);if(times.size>=2){clearTimeout(stop);host.removeEventListener('priorbeat:drawn',read);resolve([...times])}}
    host.addEventListener('priorbeat:drawn',read);}));
  assert.notEqual(beats[0],beats[1]);await page.evaluate(()=>toChapter(7));await applicationSetting(false);
  assert.deepEqual(await page.evaluate(()=>box()),ordinary);
});

test('case figures arrive whole and leaders report the current drawn tissue only',async t=>{
  const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});
  t.after(()=>server.close());await server.listen();
  const browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME??'/opt/pplx-chromium/chrome',
    args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  t.after(()=>browser.close());const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/?tier=balanced');
  await page.waitForSelector('#priorbeat-heart[data-surface-detail="full"]');await page.evaluate(()=>document.fonts.ready);
  await page.evaluate(()=>{
    const q=s=>document.querySelector(s),host=q('#priorbeat-heart');let last;
    host.addEventListener('priorbeat:drawn',e=>{last=e.detail});
    window.caseGo=async offset=>{scrollBy({top:q('#s-7').getBoundingClientRect().top+offset,behavior:'instant'});
      for(let i=0;i<4;i++)await new Promise(requestAnimationFrame);};
    window.caseFrame=ms=>{host.dispatchEvent(new CustomEvent('priorbeat:controls',{detail:{transport:'pause',positionMs:ms}}));return last;};
    window.leaders=()=>Object.fromEntries([...document.querySelectorAll('[data-case-site]')].filter(g=>getComputedStyle(g).display!=='none').map(g=>{
      const dot=g.querySelector('circle'),path=g.querySelector('path'),end=path.getPointAtLength(path.getTotalLength());
      return [g.dataset.caseSite,[Number(dot.getAttribute('cx')),Number(dot.getAttribute('cy')),end.x,end.y]];}));
    window.withdraw=()=>host.dispatchEvent(new CustomEvent('priorbeat:drawn',{bubbles:true,detail:{...last,anchors:last.anchors.slice(1)}}));
    window.guardReadings=()=>{
      const original=caseFrame(600),report=(patch,anchors=original.anchors)=>{host.dispatchEvent(new CustomEvent('priorbeat:drawn',{bubbles:true,
        detail:{...original,...patch,anchors}}));return Object.keys(leaders());};
      const byPoint=['facing','visibleThroughBeat','screen'].map(key=>report({},original.anchors.map((a,i)=>i?a:{...a,[key]:key==='screen'?null:false})));
      const before=host.dataset.screen;host.dataset.screen='HO-2';const app=report({});host.dataset.screen=before;
      return {byPoint,app,away:report({atHome:false}),noEye:report({atHome:undefined}),empty:report({},[])};
    };
  });
  await t.test('neither the numeral nor its label is shown as a clipped fragment',async()=>{
    const partial=await page.evaluate(async()=>{const rows=[];for(const offset of [-536,-270,300,475]){
      await caseGo(offset);const page=document.querySelector('#s-7').getBoundingClientRect(),
        top=Math.max(page.top,document.querySelector('.pb-navbar').getBoundingClientRect().bottom),
        bottom=Math.min(page.bottom,document.querySelector('[data-current] .pb-chapter-foot').getBoundingClientRect().top);
      for(const g of document.querySelectorAll('.pb-case-figures > div')){
        const r=g.getBoundingClientRect();if(r.bottom>top&&r.top<bottom&&(r.top<top||r.bottom>bottom))
          rows.push([g.textContent,getComputedStyle(g).visibility]);}
    }return rows;});assert.ok(partial.length>0);assert.ok(partial.every(row=>row[1]==='hidden'),JSON.stringify(partial));
  });
  await t.test('dots and line ends match each live picture, no fallback on loss or turn',async()=>{
    await page.evaluate(()=>caseGo(0));const shots=await page.evaluate(()=>{
      const frames=[];for(let i=0;i<25;i++){const detail=caseFrame(i*1000/30);
        frames.push({sites:detail.anchors.map(a=>[a.id,a.screen]),lines:leaders()});}return frames;});
    for(const f of shots){assert.equal(f.sites.length,5);assert.equal(Object.keys(f.lines).length,5);
      for(const [id,p] of f.sites){const [x,y,u,v]=f.lines[id];assert.deepEqual([x,y],p);assert.ok(Math.hypot(x-u,y-v)<.01);}}
    assert.ok(new Set(shots.map(f=>f.lines['s7-slices'][0])).size>1);
    const missing=await page.evaluate(()=>{withdraw();return leaders()});assert.equal(Object.keys(missing).length,4);
    const guards=await page.evaluate(()=>guardReadings());
    for(const keys of guards.byPoint){assert.equal(keys.length,4);assert.ok(!keys.includes('s7-slices'));}
    for(const keys of [guards.app,guards.away,guards.noEye,guards.empty])assert.deepEqual(keys,[]);
    await page.locator('#priorbeat-heart canvas').press('ArrowRight');
    assert.deepEqual(await page.evaluate(()=>{caseFrame(600);return leaders()}),{});
    await page.locator('#priorbeat-heart canvas').press('Home');
    assert.equal(Object.keys(await page.evaluate(()=>{caseFrame(600);return leaders()})).length,5);
  });
});

test('the stacked phone keeps the five recorded figures without leader or dot ink',async t=>{
  const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});
  t.after(()=>server.close());await server.listen();
  const browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME??'/opt/pplx-chromium/chrome',
    args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  t.after(()=>browser.close());const page=await browser.newPage({viewport:{width:390,height:844}});
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/?tier=balanced');
  await page.waitForSelector('#priorbeat-heart[data-surface-detail="full"]');await page.evaluate(()=>document.fonts.ready);
  for(const mode of ['no-preference','reduce']){
    await page.emulateMedia({reducedMotion:mode});
    const n=await page.evaluate(async()=>{
      scrollBy({top:document.querySelector('#s-7').getBoundingClientRect().top,behavior:'instant'});
      for(let i=0;i<4;i++)await new Promise(requestAnimationFrame);
      document.querySelector('#priorbeat-heart').dispatchEvent(new CustomEvent('priorbeat:controls',{detail:{transport:'pause',positionMs:600}}));
      return [[...document.querySelectorAll('.pb-case-figures > div')].filter(g=>getComputedStyle(g).visibility==='visible').length,
        document.querySelectorAll('[data-case-site][data-present]').length];});
    assert.deepEqual(n,[5,0]);}
});
