// The three older phone modes, with the room below the medium breakpoint in place:
// a chart opened as its own phone workspace, the handoff strip, and the guided case.
// Each must still open and work.  node src/app/verify-phone-modes.mjs <private directory>
import {createServer} from 'vite';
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
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'warn'});await server.listen();
const chrome=process.env.CARDIAC_CHROME??(existsSync('/opt/pplx-chromium/chrome')?'/opt/pplx-chromium/chrome':homedir()+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const base='http://127.0.0.1:'+server.httpServer.address().port,{width,height}=cfg.layout.sizes.phone;
const receipt={revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),browser:browser.version(),window:[width,height],modes:{},failures:[]};
const fail=(mode,what)=>{receipt.failures.push(mode+': '+what);console.log('  FAIL '+mode+': '+what)};
function boxes(){
  const box=s=>{const e=document.querySelector(s);if(!e||!e.getClientRects().length)return null;const r=e.getBoundingClientRect();return {top:+r.top.toFixed(1),bottom:+r.bottom.toFixed(1),left:+r.left.toFixed(1),right:+r.right.toFixed(1),height:+r.height.toFixed(1)}};
  return {window:[innerWidth,innerHeight],documentHeight:document.documentElement.scrollHeight,scrollY,
    room:box('[data-phone-room]'),head:box('[data-phone-head]'),sheet:box('[data-phone-sheet]'),beat:box('[data-beat-line]'),stage:box('[data-heart-stage]'),
    chart:box('[data-wall-workspace="phone"]'),chartSvg:box('[data-wall-workspace="phone"] svg'),strip:box('aside[aria-label="Handoff working copy"]'),guide:box('aside[aria-label="Guided case"]'),
    surfaceScroll:(()=>{const s=document.querySelector('[data-phone-room]')?.parentElement;return s?[s.scrollHeight,s.clientHeight]:null})()};
}
try{
  const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const open=async code=>{const page=await context.newPage();page.setDefaultTimeout(20000);const errors=[];page.on('pageerror',e=>errors.push(String(e).slice(0,300)));
    await page.goto(base+address(code)+'?studyFrame=19');await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();await page.waitForTimeout(400);return {page,errors}};
  { // 1. The chart as its own phone workspace, on PL-2.
    const {page,errors}=await open('PL-2'),m={};
    await page.keyboard.press('Tab');
    const raise=page.locator('[data-phone-sheet]>button');await raise.focus();await page.keyboard.press('Home');
    const opener=page.getByRole('button',{name:'Open wall chart'});await opener.scrollIntoViewIfNeeded();await opener.tap();
    await page.locator('[data-wall-workspace="phone"]').waitFor();await page.waitForTimeout(300);
    m.open=await page.evaluate(boxes);await page.screenshot({path:join(out,'mode-chart-open.png')});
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
    receipt.modes.chart=m;console.log('chart: open',JSON.stringify(m.open.chart),'head',m.open.head?.bottom,'doc',m.open.documentHeight,'closed doc',m.closed.documentHeight);await page.close();
  }
  { // 2. The handoff strip, on HO-3.
    const {page,errors}=await open('HO-3'),m={};
    m.rest=await page.evaluate(boxes);await page.screenshot({path:join(out,'mode-handoff-strip.png')});
    const r=m.rest;
    if(!r.strip)fail('handoff','the strip is not on the page');
    else{
      if(r.strip.bottom>height+0.5)fail('handoff','the strip ends below the window: '+r.strip.bottom);
      if(Math.abs(r.room.bottom-r.strip.top)>1)fail('handoff','the room ends at '+r.room.bottom+', the strip starts at '+r.strip.top);
      if(r.surfaceScroll[0]>r.surfaceScroll[1]+1)fail('handoff','the room scrolls under the strip: '+r.surfaceScroll);
      if(r.documentHeight>height)fail('handoff','the page is '+r.documentHeight+' px long');
      if(r.sheet.bottom>r.strip.top+0.5||r.beat.bottom>r.sheet.top+0.5)fail('handoff','the sheet or the bottom line is under the strip');
    }
    await page.locator('aside[aria-label="Handoff working copy"] summary').tap();await page.waitForTimeout(300);
    m.stripOpen=await page.evaluate(boxes);
    if(!(m.stripOpen.strip.height>r.strip.height))fail('handoff','the strip did not open');
    if(m.stripOpen.strip.bottom>height+0.5||m.stripOpen.documentHeight>height)fail('handoff','the open strip leaves the window');
    m.errors=errors;if(errors.length)fail('handoff','page errors: '+errors.join(' | '));
    receipt.modes.handoff=m;console.log('handoff: room',r.room?.bottom,'strip',JSON.stringify(r.strip),'sheet top',r.sheet?.top,'doc',r.documentHeight,'strip open',m.stripOpen.strip.height);await page.close();
  }
  { // 3. The guided case: started from the cases screen, it opens the first guided screen with its bar.
    const page=await context.newPage(),errors=[],m={};page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(String(e).slice(0,300)));
    await page.goto(base+cfg.routes.app+'cases/?studyFrame=19');await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();
    await page.getByRole('button',{name:/Play the case/}).tap();
    await page.locator('aside[aria-label="Guided case"]').waitFor();await page.locator('[data-phone-room]').waitFor();await page.waitForTimeout(500);
    m.screen=await page.locator('main[data-screen]').getAttribute('data-screen');
    m.playing=await page.evaluate(boxes);await page.screenshot({path:join(out,'mode-guided.png')});
    const g=m.playing;
    if(!g.guide)fail('guided','the guide bar is not on the page');
    else{
      if(g.guide.bottom>height+0.5)fail('guided','the guide bar ends below the window: '+g.guide.bottom);
      if(g.room.bottom>g.guide.top+0.5)fail('guided','the room runs under the guide bar: room '+g.room.bottom+', bar '+g.guide.top);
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
    receipt.modes.guided=m;console.log('guided: screen',m.screen,'room',g.room?.bottom,'bar',JSON.stringify(g.guide),'doc',g.documentHeight,'after exit room',m.afterExit.room?.bottom);await page.close();
  }
}finally{
  writeFileSync(join(out,'modes-receipt.json'),JSON.stringify(receipt,null,1));
  await browser.close();await server.close();
}
console.log(receipt.failures.length?receipt.failures.length+' failures':'no failures');
if(receipt.failures.length)process.exitCode=1;
