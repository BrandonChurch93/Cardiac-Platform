// The three older phone modes, with the room below the medium breakpoint in place:
// a chart opened as its own phone workspace, the handoff strip, and the guided case.
// Each must still open and work, at the phone size and at the tablet size (both from
// layout.sizes).  node src/app/verify-phone-modes.mjs <private directory>
import {serve} from './smoke-server.mjs';
import {chromium} from 'playwright-core';
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {execFileSync} from 'node:child_process';
const out=process.argv[2];
if(!out)throw Error('Provide a private evidence directory');
mkdirSync(out,{recursive:true});
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8')),demo=cfg.cases.list.find(p=>p.id===cfg.cases.demoCase);
const address=code=>{const s=cfg.screens.find(x=>x.code===code);return cfg.routes.app+(s.case?s.address.replace('{case}',demo.slug):s.address)};
const site=await serve();
const chrome=process.env.CARDIAC_CHROME??(existsSync('/opt/pplx-chromium/chrome')?'/opt/pplx-chromium/chrome':homedir()+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const base=site.base;
const receipt={served:site.kind,revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),browser:browser.version(),sizes:{},failures:[]};
let size='';
const fail=(mode,what)=>{receipt.failures.push(size+' '+mode+': '+what);console.log('  FAIL '+size+' '+mode+': '+what)};
function boxes(){
  const box=s=>{const e=document.querySelector(s);if(!e||!e.getClientRects().length)return null;const r=e.getBoundingClientRect();return {top:+r.top.toFixed(1),bottom:+r.bottom.toFixed(1),left:+r.left.toFixed(1),right:+r.right.toFixed(1),height:+r.height.toFixed(1)}};
  return {window:[innerWidth,innerHeight],documentHeight:document.documentElement.scrollHeight,scrollY,
    room:box('[data-phone-room]'),head:box('[data-phone-head]'),sheet:box('[data-phone-sheet]'),beat:box('[data-beat-line]'),stage:box('[data-heart-stage]'),
    chart:box('[data-wall-workspace="phone"]'),chartSvg:box('[data-wall-workspace="phone"] svg'),strip:box('section[data-phone-sheet]>[data-sheet-strip]'),oldStrip:box('aside[aria-label="Handoff working copy"]'),sheetAt:document.querySelector('section[data-phone-sheet]')?.dataset.sheetAt??null,guide:box('aside[aria-label="Guided case"]'),
    surfaceScroll:(()=>{const s=document.querySelector('[data-phone-room]')?.parentElement;return s?[s.scrollHeight,s.clientHeight]:null})()};
}
try{for(size of ['phone','tablet']){
  const {width,height}=cfg.layout.sizes[size],modes=receipt.sizes[size]={window:[width,height]};
  const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const open=async code=>{const page=await context.newPage();page.setDefaultTimeout(20000);const errors=[];page.on('pageerror',e=>errors.push(String(e).slice(0,300)));
    await page.goto(base+address(code)+'?studyFrame=19');await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();await page.waitForTimeout(400);return {page,errors}};
  if(size==='tablet'){ // The chart is its own workspace only at phone width (entry.tsx, max-width 650 px). Here it opens in the sheet.
    const {page,errors}=await open('PL-2'),m={};
    const raise=page.locator('[data-phone-sheet]>button');await raise.focus();await page.keyboard.press('Home');
    const opener=page.getByRole('button',{name:'Open wall chart'});await opener.scrollIntoViewIfNeeded();await opener.tap();await page.waitForTimeout(400);
    m.open=await page.evaluate(boxes);await page.screenshot({path:join(out,size+'-mode-chart-open.png')});
    m.inSheet=await page.evaluate(()=>{const svg=document.querySelector('[data-phone-sheet] svg[role],[data-phone-sheet] section svg');const sheet=document.querySelector('[data-phone-sheet]').getBoundingClientRect();if(!svg)return null;const r=svg.getBoundingClientRect();return {svg:[+r.left.toFixed(1),+r.top.toFixed(1),+r.right.toFixed(1),+r.bottom.toFixed(1)],sheet:[+sheet.left.toFixed(1),+sheet.top.toFixed(1),+sheet.right.toFixed(1),+sheet.bottom.toFixed(1)]}});
    if(m.open.chart)fail('chart','the phone workspace opened at tablet width');
    if(!m.inSheet)fail('chart','no chart is drawn in the sheet');
    if(m.open.documentHeight>height)fail('chart','the page is '+m.open.documentHeight+' px long');
    if(!m.open.stage||!m.open.beat)fail('chart','the heart or the bottom line left the room');
    await page.getByRole('button',{name:'Close wall chart'}).tap();await page.waitForTimeout(300);
    m.closed=await page.evaluate(boxes);if(m.closed.documentHeight>height)fail('chart','after closing the page is '+m.closed.documentHeight+' px long');
    m.errors=errors;if(errors.length)fail('chart','page errors: '+errors.join(' | '));
    modes.chart=m;console.log(size,'chart: opens in the sheet',JSON.stringify(m.inSheet),'doc',m.open.documentHeight,'closed doc',m.closed.documentHeight);await page.close();
  }else{ // 1. The chart as its own phone workspace, on PL-2.
    const {page,errors}=await open('PL-2'),m={};
    await page.keyboard.press('Tab');
    const raise=page.locator('[data-phone-sheet]>button');await raise.focus();await page.keyboard.press('Home');
    const opener=page.getByRole('button',{name:'Open wall chart'});await opener.scrollIntoViewIfNeeded();await opener.tap();
    await page.locator('[data-wall-workspace="phone"]').waitFor();await page.waitForTimeout(300);
    m.open=await page.evaluate(boxes);await page.screenshot({path:join(out,size+'-mode-chart-open.png')});
    m.closeFocused=await page.evaluate(()=>document.activeElement?.textContent);
    if(!m.open.chart)fail('chart','the chart workspace did not open');
    else{
      if(m.open.documentHeight>height)fail('chart','the page is '+m.open.documentHeight+' px long');
      if(m.open.chart.bottom>height+0.5||m.open.chart.top<(m.open.head?.bottom??0)-0.5)fail('chart','the chart is not inside the room under the head: '+JSON.stringify(m.open.chart));
      if(!m.open.chartSvg)fail('chart','no chart is drawn');
      if(m.open.stage||m.open.beat)fail('chart','the heart or the bottom line still stands beside the open chart');
    }
    await page.getByRole('button',{name:'Close wall chart'}).tap();await page.waitForTimeout(300);
    m.closed=await page.evaluate(boxes);
    if(m.closed.chart||!m.closed.stage||!m.closed.beat||!m.closed.sheet)fail('chart','closing did not bring the room back');
    if(m.closed.documentHeight>height)fail('chart','after closing the page is '+m.closed.documentHeight+' px long');
    m.errors=errors;if(errors.length)fail('chart','page errors: '+errors.join(' | '));
    modes.chart=m;console.log(size,'chart: open',JSON.stringify(m.open.chart),'head',m.open.head?.bottom,'doc',m.open.documentHeight,'closed doc',m.closed.documentHeight);await page.close();
  }
  { // 2. The handoff strip, on HO-3.
    const {page,errors}=await open('HO-3'),m={};
    m.rest=await page.evaluate(boxes);await page.screenshot({path:join(out,size+'-mode-handoff-strip.png')});
    const r=m.rest;
    if(size==='tablet'){ // The working copy is the sheet's last row only at phone width (entry.tsx, max-width 650 px). Here it stands in the sheet's foot.
      if(r.strip||r.oldStrip)fail('handoff','the strip row is on the page at tablet width');
      if(r.documentHeight>height)fail('handoff','the page is '+r.documentHeight+' px long');
      if(Math.abs(r.room.bottom-height)>0.5)fail('handoff','the room ends at '+r.room.bottom);
      const raise=page.locator('[data-phone-sheet]>button');await raise.focus();await page.keyboard.press('Home');await page.waitForTimeout(500);
      const summary=page.locator('[data-phone-sheet] summary').filter({hasText:'Working copy'});
      m.copies=await summary.count();if(m.copies!==1)fail('handoff','working copies in the sheet: '+m.copies);
      else{await summary.scrollIntoViewIfNeeded();await summary.tap();await page.waitForTimeout(300);
        m.opened=await page.evaluate(()=>{const d=[...document.querySelectorAll('[data-phone-sheet] details')].find(x=>x.querySelector('summary')?.textContent.includes('Working copy'));const sheet=document.querySelector('[data-phone-sheet]').getBoundingClientRect(),r=d.getBoundingClientRect(),sm=d.querySelector('summary').getBoundingClientRect();
          return {open:d.open,height:+r.height.toFixed(1),summary:[+sm.top.toFixed(1),+sm.bottom.toFixed(1)],sheet:[+sheet.top.toFixed(1),+sheet.bottom.toFixed(1)],buttons:d.querySelectorAll('button').length,documentHeight:document.documentElement.scrollHeight}});
        if(!m.opened.open||!m.opened.buttons)fail('handoff','the working copy did not open in the sheet');
        if(m.opened.summary[0]<m.opened.sheet[0]-0.5||m.opened.summary[1]>height+0.5)fail('handoff','its summary is not in view: '+JSON.stringify(m.opened));
        if(m.opened.documentHeight>height)fail('handoff','open, the page is '+m.opened.documentHeight+' px long');}
      m.errors=errors;if(errors.length)fail('handoff','page errors: '+errors.join(' | '));
      modes.handoff=m;console.log(size,'handoff: no docked strip; room',r.room?.bottom,'doc',r.documentHeight,'working copy in the sheet',JSON.stringify(m.opened));await page.close();
    }else{
    // The working copy is the sheet's last row (the lead, 10:20 PM MT, 4 December 2026): no docked row under the room.
    if(r.oldStrip)fail('handoff','the old docked strip is still on the page');
    if(!r.strip)fail('handoff','the strip is not a row of the sheet');
    else{
      if(r.strip.bottom>height+0.5)fail('handoff','the strip ends below the window: '+r.strip.bottom);
      if(Math.abs(r.room.bottom-height)>0.5)fail('handoff','the room ends at '+r.room.bottom+', the window at '+height);
      if(Math.abs(r.sheet.bottom-height)>0.5)fail('handoff','the sheet ends at '+r.sheet.bottom+', the window at '+height);
      if(r.strip.top<r.sheet.top-0.5||Math.abs(r.strip.bottom-r.sheet.bottom)>0.5)fail('handoff','the strip is not the sheet\'s last row: strip '+r.strip.top+' to '+r.strip.bottom+', sheet '+r.sheet.top+' to '+r.sheet.bottom);
      if(r.surfaceScroll[0]>r.surfaceScroll[1]+1)fail('handoff','the room scrolls: '+r.surfaceScroll);
      if(r.documentHeight>height)fail('handoff','the page is '+r.documentHeight+' px long');
      if(r.beat.bottom>r.sheet.top+0.5)fail('handoff','the bottom line is under the sheet');
    }
    // Opening it raises the sheet, so the open strip stands whole in the window.
    await page.locator('section[data-phone-sheet]>[data-sheet-strip] summary').tap();await page.waitForTimeout(900);
    m.stripOpen=await page.evaluate(boxes);
    if(!(m.stripOpen.strip.height>r.strip.height))fail('handoff','the strip did not open');
    if(m.stripOpen.sheetAt!=='raised')fail('handoff','opening the strip left the sheet at '+m.stripOpen.sheetAt);
    if(m.stripOpen.strip.bottom>height+0.5||m.stripOpen.documentHeight>height)fail('handoff','the open strip leaves the window');
    m.errors=errors;if(errors.length)fail('handoff','page errors: '+errors.join(' | '));
    modes.handoff=m;console.log(size,'handoff: room',r.room?.bottom,'strip',JSON.stringify(r.strip),'sheet top',r.sheet?.top,'doc',r.documentHeight,'strip open',m.stripOpen.strip.height);await page.close();
  }}
  { // 3. The guided case: started from the cases screen, it opens the first guided screen with its bar.
    const page=await context.newPage(),errors=[],m={};page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(String(e).slice(0,300)));
    await page.goto(base+cfg.routes.app+'cases/?studyFrame=19');await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();
    await page.getByRole('button',{name:/Play the case/}).tap();
    await page.locator('aside[aria-label="Guided case"]').waitFor();await page.locator('[data-phone-room]').waitFor();await page.waitForTimeout(500);
    m.screen=await page.locator('main[data-screen]').getAttribute('data-screen');
    m.playing=await page.evaluate(boxes);await page.screenshot({path:join(out,size+'-mode-guided.png')});
    const g=m.playing;
    if(!g.guide)fail('guided','the guide bar is not on the page');
    else{
      if(g.guide.bottom>height+0.5)fail('guided','the guide bar ends below the window: '+g.guide.bottom);
      if(g.room.bottom>g.guide.top+0.5)fail('guided','the room runs under the guide bar: room '+g.room.bottom+', bar '+g.guide.top);
      // Whatever the bar's place, the end of the sheet's content must be readable clear of it.
      m.end=await page.evaluate(()=>{const body=document.querySelector('[data-phone-sheet] [data-sheet-body]')??[...document.querySelectorAll('[data-phone-sheet] *')].find(e=>/auto|scroll/.test(getComputedStyle(e).overflowY));if(!body)return null;
        body.scrollTop=body.scrollHeight;const kids=[...body.querySelectorAll('a,button,p,dd,summary')].filter(e=>e.getClientRects().length),last=kids.at(-1),r=last?.getBoundingClientRect();
        return {scroll:[body.scrollHeight,body.clientHeight],last:last?[last.tagName,(last.textContent||'').trim().slice(0,30),+r.top.toFixed(1),+r.bottom.toFixed(1)]:null}});
      if(m.end?.last&&m.end.last[3]>g.guide.top+0.5)fail('guided','the end of the sheet stays under the guide bar: '+JSON.stringify(m.end.last)+', bar top '+g.guide.top);
      if(g.surfaceScroll[0]>g.surfaceScroll[1]+1)fail('guided','the room scrolls under the bar: '+g.surfaceScroll);
      if(g.documentHeight>height)fail('guided','the page is '+g.documentHeight+' px long');
    }
    await page.getByRole('button',{name:'Pause',exact:true}).tap();await page.getByRole('button',{name:'Resume',exact:true}).waitFor();
    m.paused=true;
    await page.getByRole('button',{name:'Exit guided case'}).tap();await page.waitForTimeout(300);
    m.afterExit=await page.evaluate(boxes);
    if(m.afterExit.guide)fail('guided','the guide bar stayed after Exit');
    if(Math.abs(m.afterExit.room.bottom-height)>0.5)fail('guided','after Exit the room ends at '+m.afterExit.room.bottom);
    m.errors=errors;if(errors.length)fail('guided','page errors: '+errors.join(' | '));
    modes.guided=m;console.log(size,'guided: screen',m.screen,'room',g.room?.bottom,'bar',JSON.stringify(g.guide),'doc',g.documentHeight,'after exit room',m.afterExit.room?.bottom);await page.close();
  }
  await context.close();
}}finally{
  writeFileSync(join(out,'modes-receipt.json'),JSON.stringify(receipt,null,1));
  await browser.close();await site.close();
}
console.log(receipt.failures.length?receipt.failures.length+' failures':'no failures');
if(receipt.failures.length)process.exitCode=1;
