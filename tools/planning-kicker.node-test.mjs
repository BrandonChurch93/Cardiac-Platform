// Standalone real-browser regression: node --test tools/planning-kicker.node-test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import {createServer} from 'vite';
import {chromium} from 'playwright-core';

test('the full Planning kicker clears the short-desktop header at the record midpoint',async t=>{
  const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});
  t.after(()=>server.close());await server.listen();
  const browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME??'/opt/pplx-chromium/chrome',
    args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  t.after(()=>browser.close());const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1});
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/?tier=balanced');
  await page.waitForSelector('#priorbeat-heart[data-surface-detail="full"]');await page.evaluate(()=>document.fonts.ready);
  await page.evaluate(()=>{const r=document.querySelector('#s-6').getBoundingClientRect();
    scrollBy({top:r.top+.48*r.height-.48*innerHeight,behavior:'instant'});});
  await page.waitForSelector('#s-6[data-current]');
  const {header,top,bottom,play,footer}=await page.evaluate(()=>{
    const box=s=>document.querySelector(s).getBoundingClientRect();
    const el=document.querySelector('#s-6 h2').previousElementSibling,range=document.createRange();range.selectNodeContents(el);
    const {top,bottom}=range.getBoundingClientRect();
    return {top,bottom,header:box('.pb-navbar').bottom,play:box('#s-6 .pb-preview button').bottom,footer:box('#s-6 .pb-chapter-foot').top};
  });
  console.log({header,top,bottom,play,footer});
  assert.ok(top>=header&&bottom>top,'Planning kicker starts at '+top+'; header ends at '+header);
  assert.ok(play<=footer,'Play the case crosses the footer');
});
