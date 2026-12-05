// Real atlas, frozen on one beat frame; one sequential local Chromium process.
// node src/app/verify-phone-wave.mjs /tmp/local-evidence before|after
import {serve} from './smoke-server.mjs';
import {chromium} from 'playwright-core';
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const out=process.argv[2],phase=process.argv[3]??'after';
if(!out)throw Error('Provide a private evidence directory');
mkdirSync(out,{recursive:true});
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8')),wave=cfg.routes.app+cfg.screens.find(s=>s.code==='FI-4').address;
const site=await serve();
const chrome=process.env.CARDIAC_CHROME??(existsSync('/opt/pplx-chromium/chrome')?'/opt/pplx-chromium/chrome':homedir()+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const base=site.base;
const receipt={served:site.kind,revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),phase,browser:browser.version(),sizes:[]};
function inspect(){
  const row=document.querySelector('[aria-label="Wave findings"] [data-highlight="true"]');
  const box=e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height}};
  const safe=document.createElement('span');safe.style.paddingBottom='env(safe-area-inset-bottom,0px)';document.body.append(safe);const inset=parseFloat(getComputedStyle(safe).paddingBottom);safe.remove();
  const dock=document.querySelector('[aria-label="Guided case"]'),rr=box(row),dr=dock?box(dock):null;
  const ox=dr?Math.max(0,Math.min(rr.right,dr.right)-Math.max(rr.left,dr.left)):0,oy=dr?Math.max(0,Math.min(rr.bottom,dr.bottom)-Math.max(rr.top,dr.top)):0;
  const ancestors=[];let edge=innerHeight-inset;
  for(let p=row.parentElement;p;p=p.parentElement){if(/auto|scroll|clip|hidden/.test(getComputedStyle(p).overflowY)){const b=box(p);edge=Math.min(edge,b.bottom);ancestors.push({tag:p.tagName,top:b.top,bottom:b.bottom,scrollTop:p.scrollTop,clipPx:Math.max(0,rr.bottom-b.bottom,b.top-rr.top)})}}
  const samples=[...row.children].map(el=>{const r=box(el);return [r.left+2,(r.left+r.right)/2,r.right-2].map(x=>[r.top+1,(r.top+r.bottom)/2,r.bottom-1].every(y=>row.contains(document.elementFromPoint(x,y))))}).flat();
  return {viewport:[innerWidth,innerHeight],safeBottom:inset,safeEdge:innerHeight-inset,row:rr,label:box(row.querySelector('dt')),value:box(row.querySelector('dd')),text:row.innerText.replace(/\s+/g,' '),font:getComputedStyle(row.querySelector('dt')).fontSize,viewportClipPx:Math.max(0,rr.bottom-innerHeight),safeClearancePx:innerHeight-inset-rr.bottom,visibleClearancePx:edge-rr.bottom,ancestors,labelAndValueHit:samples.every(Boolean),dock:dr,dockOverlapPx2:ox*oy,stage:box(document.querySelector('#priorbeat-heart')),fixture:document.querySelector('#priorbeat-heart').dataset.fixture,rows:[...row.parentElement.children].map(c=>c.textContent),pageHeight:document.documentElement.scrollHeight,horizontalOverflowPx:document.documentElement.scrollWidth-innerWidth,scrollY};
}
async function hit(el){return await el.evaluate(e=>{const r=e.getBoundingClientRect(),at=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {text:e.textContent.trim(),hit:!!at&&e.contains(at),height:r.height,width:r.width,top:r.top,bottom:r.bottom}})}
try{
  for(const [w,h] of [[390,844],[375,667],[320,568]]){
    const context=await browser.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'}),page=await context.newPage(),cdp=await context.newCDPSession(page);
    await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{bottom:34,bottomMax:34}});
    await page.goto(base+wave+'?studyFrame=19');await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();await page.screenshot({path:join(out,phase+'-'+w+'x'+h+'.png')});
    const measurement={direct:await page.evaluate(inspect),hits:{}};
    await page.getByRole('button',{name:'Demo data',exact:true}).tap();await page.getByRole('dialog',{name:'Demo data'}).waitFor();await page.getByRole('button',{name:'Close dialog'}).tap();
    assert.equal(measurement.direct.pageHeight,h);assert.equal(measurement.direct.viewport[1],h);assert.equal(measurement.direct.scrollY,0);
    const touch=(type,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:Math.round(w*.5),y}]});
    const start=Math.round(h*.88);await touch('touchStart',start);for(let n=1;n<=6;n++)await touch('touchMove',start-n*22);await touch('touchEnd',0);
    // The window does not scroll below the medium breakpoint: the document is as tall as the window (claimed here, at
    // every size, before the finger moves), so the finger's six moves on the sheet's body move the body and the window
    // stays where it is. The wait that stood here, for window.scrollY to rise, could only time out.
    await page.waitForFunction(()=>document.querySelector('[data-sheet-body]').scrollTop>0);
    measurement.touchScrolledPx=await page.evaluate(()=>document.querySelector('[data-sheet-body]').scrollTop);
    measurement.windowAfterTouch=await page.evaluate(()=>({documentHeight:document.documentElement.scrollHeight,windowHeight:innerHeight,scrollY}));
    assert.equal(measurement.windowAfterTouch.documentHeight,h);assert.equal(measurement.windowAfterTouch.windowHeight,h);assert.equal(measurement.windowAfterTouch.scrollY,0);
    for(const [id,el] of [['chip',page.getByRole('button',{name:'Demo data',exact:true})],['limits',page.getByRole('link',{name:'Model limits',exact:true})],['wavePlay',page.getByRole('button',{name:'Play wave',exact:true})],['next',page.getByRole('link',{name:'Rhythm: wall',exact:true}).last()]]){
      await el.evaluate(e=>e.scrollIntoView({block:'center'}));measurement.hits[id]=await hit(el);
    }
    const limit=page.getByRole('link',{name:'Model limits',exact:true});await page.locator('main h1').focus();
    for(let n=0;n<40&&!await limit.evaluate(e=>document.activeElement===e);n++)await page.keyboard.press('Tab');
    assert(await limit.evaluate(e=>document.activeElement===e));await page.keyboard.press('Enter');await page.locator('main[data-screen="SY-1"]').waitFor();await page.goBack();await page.locator('main[data-screen="FI-4"]').waitFor();
    measurement.keyboard='Reached Model limits by Tab, activated SY-1 by Enter and returned to FI-4 by Back.';
    if(phase==='after'){
      await page.goto(base+cfg.routes.app+'cases/?studyFrame=19');await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();await page.clock.install();
      await page.getByRole('button',{name:'Play the case'}).click();await page.locator('main[data-screen="TW-3"]').waitFor();
      const steps=cfg.guidedCase.steps.flatMap(s=>s.screens.map(code=>({code,ms:Math.ceil(s.seconds*1000/s.screens.length)})));
      // The clock is run, not jumped: a jump fires each due timer once and out of the order the guide's cues need, and the
      // guide then stops itself on TW-4 ("This step changed or its calculation did not finish."). src/app/verify-flow.mjs
      // walks the same case by running the clock.
      for(let i=0;steps[i].code!=='FI-4';i++){await page.clock.runFor(steps[i].ms+10);await page.locator('main[data-screen="'+steps[i+1].code+'"]').waitFor()}
      await page.getByRole('button',{name:'Pause',exact:true}).click();
      measurement.guided=await page.evaluate(inspect);await page.screenshot({path:join(out,phase+'-guided-'+w+'x'+h+'.png')});
      const after=measurement.guided;assert(after.labelAndValueHit);assert(after.visibleClearancePx>=0);assert.equal(after.dockOverlapPx2,0);
      const lastRow=page.locator('[aria-label="Wave findings"] dt',{hasText:'Nearest artery'});await lastRow.evaluate(e=>e.scrollIntoView({block:'center'}));assert((await hit(lastRow)).hit);
      const resume=page.getByRole('button',{name:'Resume',exact:true});assert((await hit(resume)).hit);
      await page.getByRole('button',{name:'Exit guided case'}).click();measurement.guidedHits={lastRow:true,resume:true,exit:true};
    }
    receipt.sizes.push(measurement);console.log(w+'x'+h,JSON.stringify(measurement));
    if(phase==='after'){assert(measurement.direct.visibleClearancePx>=0);assert(measurement.direct.labelAndValueHit);assert.equal(measurement.direct.dockOverlapPx2,0);assert.equal(measurement.direct.horizontalOverflowPx,0);assert.equal(measurement.direct.rows.length,10);for(const target of Object.values(measurement.hits))assert(target.hit&&target.height>=cfg.layout.minTouchPx)}
    await context.close();
  }
}finally{writeFileSync(join(out,phase+'.json'),JSON.stringify(receipt,null,2));await browser.close();await site.close()}
