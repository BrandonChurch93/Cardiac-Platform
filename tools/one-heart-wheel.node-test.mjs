// Standalone real-browser regression: node --test src/site/one-heart-wheel.node-test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import {createServer} from 'vite';
import {chromium} from 'playwright-core';

test('the same physical heart slot crosses both chapter boundaries without a pose reset',async t=>{
  const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});
  t.after(()=>server.close());await server.listen();
  const browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME??'/opt/pplx-chromium/chrome',
    args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:.5});
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/?tier=balanced');
  await page.waitForSelector('#priorbeat-heart[data-surface-detail="full"]');await page.evaluate(()=>document.fonts.ready);
  const poses=await page.evaluate(async()=>{
    const canvas=document.querySelector('#priorbeat-heart canvas'),poses=[];
    for(const id of ['#s-7','#s-8']){
      const mark=scrollY+document.querySelector(id).getBoundingClientRect().top-innerHeight*.48;
      const adjacent=[];
      for(const offset of [-2,2,-2]){
        scrollTo({top:mark+offset,behavior:'instant'});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))));
        const el=document.querySelector('#priorbeat-heart canvas'),b=el.getBoundingClientRect();
        adjacent.push({same:el===canvas,pose:[b.x,b.y,b.width,b.height]});
      }
      poses.push(adjacent);
    }
    return poses;
  });
  for(const [i,triplet] of poses.entries())for(const [j,s] of triplet.entries()){
    assert.ok(s.same,'replaced live canvas');
    if(j){const previous=triplet[j-1];assert.ok(s.pose.every((n,k)=>Math.abs(n-previous.pose[k])<12),
      'S-'+(i+7)+' boundary, 4 scroll px: '+JSON.stringify(previous.pose)+' -> '+JSON.stringify(s.pose));}
  }
  // The seams alone do not catch the old exit through the upper crop,
  // followed by a re-entry below the foot rule in the middle of the case.
  const crops=await page.evaluate(async()=>{
    const frame=document.querySelector('.pb-frame'),host=document.querySelector('#priorbeat-heart'),cv=host.querySelector('canvas');
    const scratch=document.createElement('canvas'),ctx=scratch.getContext('2d',{willReadFrequently:true}),samples=[];
    const mark=scrollY+document.querySelector('#s-7').getBoundingClientRect().top;
    for(let n=0;n<=16;n++){
      scrollTo({top:mark+innerHeight*(n/16-.45),behavior:'instant'});
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      host.dispatchEvent(new CustomEvent('priorbeat:controls',{detail:{transport:'pause',positionMs:n*40}}));
      scratch.width=cv.width;scratch.height=cv.height;ctx.drawImage(cv,0,0);
      const pixels=ctx.getImageData(0,0,cv.width,cv.height).data,r=cv.getBoundingClientRect();
      let first=cv.height,last=-1;
      for(let a=3;a<pixels.length;a+=4)if(pixels[a]===255){
        const y=Math.floor((a-3)/(4*cv.width));first=Math.min(first,y);last=y;
      }
      const clip=getComputedStyle(frame).clipPath,rule=document.querySelector('.pb-navbar').getBoundingClientRect().bottom;
      const floor=document.querySelector('[data-current] .pb-chapter-foot').getBoundingClientRect().top;
      samples.push({y:scrollY,first,last,top:r.y+first*r.height/cv.height,bottom:r.y+(last+1)*r.height/cv.height,
        guard:Math.max(rule,clip==='none'?0:frame.getBoundingClientRect().top+parseFloat(clip.slice(6))),floor});
    }return samples;
  });
  for(const s of crops)assert.ok(s.last>=s.first&&s.top>s.guard&&s.bottom<s.floor,'missing or clipped opaque heart: '+JSON.stringify(s));
});
