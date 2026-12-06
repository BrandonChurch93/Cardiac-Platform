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
