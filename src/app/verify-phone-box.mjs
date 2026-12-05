// The box the heart's canvas fills, below the medium breakpoint: is it on whole
// CSS pixels, with the sheet at rest in each of its resting positions, on every
// screen, in every window below? (The lead's order, 8:23 PM MT, 4 December 2026.)
//   node src/app/verify-phone-box.mjs <a private directory for the receipt> [an earlier receipt to compare with]
// It runs the application as it stands in its own dev server, one local Chromium,
// one page per screen, and writes nothing into the repository. With an earlier
// receipt it also says how far each edge of each box moved.
import {createServer} from 'vite';
import {chromium} from 'playwright-core';
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
const out=process.argv[2],earlier=process.argv[3];
if(!out)throw Error('Provide a private evidence directory');
if(existsSync(join(out,'box.json')))throw Error('That directory holds a receipt already; give a new one');
mkdirSync(out,{recursive:true});
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8'));
// The two sizes the layout is built at, and the other windows the lead named.
const sizes=[cfg.layout.sizes.tablet,cfg.layout.sizes.phone,...(process.env.WINDOWS??'768x1024,820x1180,360x800,375x667,414x896,430x932').split(',').map(s=>{const [width,height]=s.split('x').map(Number);return {width,height}})];
const screens=cfg.screens.filter(s=>!process.env.SCREENS||process.env.SCREENS.split(',').includes(s.code));
const before=earlier?JSON.parse(readFileSync(earlier,'utf8')).rows:null;
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'warn'});await server.listen();
const base='http://127.0.0.1:'+server.httpServer.address().port;
const browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME??'/opt/pplx-chromium/chrome',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const rows=[],failures=[];let notWhole=0,most=0,mostAt='',compared=0;
const read=()=>{
  const b=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height]};
  const box=document.querySelector('[data-phone-room] figure[aria-label^="Heart workspace"]'),head=document.querySelector('[data-phone-room]>header'),stage=document.querySelector('[data-heart-stage]');
  const r=e=>{if(!e)return null;const q=e.getBoundingClientRect();return [q.left,q.top,q.width,q.height]};
  const canvas=box?.querySelector('canvas');
  return {box:box&&getComputedStyle(box.parentElement).display!=='none'?r(box):null,headEnds:head?head.getBoundingClientRect().bottom:null,stage:r(stage),canvas:r(canvas),
    at:document.querySelector('[data-phone-sheet]')?.dataset.sheetAt??null,handle:!!document.querySelector('[data-phone-sheet]>button'),document:[document.documentElement.scrollHeight,innerHeight]};
};
const whole=v=>Math.abs(v-Math.round(v))<1e-6;
try{
  const context=await browser.newContext({viewport:sizes[0],isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const settle=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const take=async(page,size,code,mode)=>{
    const one=async at=>{const a=await page.evaluate(read);if(!a.box)return;
      const row={window:size.width+'x'+size.height,screen:code,mode,sheet:a.at,box:a.box,headEnds:a.headEnds,canvas:a.canvas,whole:a.box.every(whole)};rows.push(row);
      if(!row.whole)notWhole++;
      if(a.canvas&&a.canvas.some((v,i)=>Math.abs(v-a.box[i])>.01))failures.push(row.window+' '+code+' '+mode+' '+a.at+': the canvas '+JSON.stringify(a.canvas)+' does not fill the box '+JSON.stringify(a.box));
      if(a.document[0]>a.document[1])failures.push(row.window+' '+code+' '+mode+': the page is '+a.document[0]+' px long in a window of '+a.document[1]);
      if(before){const was=before.find(x=>x.window===row.window&&x.screen===code&&x.mode===mode&&x.sheet===a.at);
        if(was){compared++;row.moved=a.box.map((v,i)=>+(v-was.box[i]).toFixed(3));
          // An edge: left, top, right, bottom. The bottom moves by the top's move and the height's together.
          const edges=[row.moved[0],row.moved[1],row.moved[0]+row.moved[2],row.moved[1]+row.moved[3]],far=Math.max(...edges.map(Math.abs));row.movedMost=+far.toFixed(3);
          if(far>most){most=far;mostAt=row.window+' '+code+' '+mode+' '+a.at}}}
      return a};
    const first=await one();
    if(first?.handle){const handle=page.locator('[data-phone-sheet]>button');await handle.focus();await page.keyboard.press('Enter');await settle(page);await one();await page.keyboard.press('Enter');await settle(page)}
  };
  const all=async(page,code,mode)=>{for(const size of sizes){await page.setViewportSize(size);await settle(page);await take(page,size,code,mode)}};
  for(const s of screens){
    const page=await context.newPage();page.setDefaultTimeout(20000);
    await page.goto(base+cfg.routes.app+s.address+'?studyFrame=19',{waitUntil:'domcontentloaded'});await page.locator('main[data-screen="'+s.code+'"]').waitFor();
    await all(page,s.code,'by address');await page.close();
  }
  { // The guided case: a bar stands over the room.
    const page=await context.newPage();page.setDefaultTimeout(20000);await page.setViewportSize(cfg.layout.sizes.phone);
    await page.goto(base+cfg.routes.app+'cases/?studyFrame=19');await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();
    await page.getByRole('button',{name:/Play the case/}).tap();await page.locator('aside[aria-label="Guided case"]').waitFor();await page.locator('[data-phone-room]').waitFor();await page.waitForTimeout(500);
    await all(page,await page.locator('main[data-screen]').getAttribute('data-screen'),'guided case');await page.close();
  }
  await context.close();
}catch(e){failures.push('the smoke stopped: '+String(e).split('\n')[0])}
finally{await browser.close();await server.close()}
// One line for each window and screen: the box at rest, and raised where the sheet rises.
const f=v=>Number.isInteger(+v.toFixed(3))?String(Math.round(v)):v.toFixed(3);
for(const r of rows)console.log(r.window,r.screen,r.mode,'sheet',r.sheet,'box left',f(r.box[0]),'top',f(r.box[1]),'width',f(r.box[2]),'height',f(r.box[3]),'head ends',f(r.headEnds),r.whole?'WHOLE':'NOT WHOLE',r.moved?'moved '+JSON.stringify(r.moved)+' most '+r.movedMost:'');
const figures={rows:rows.length,windows:sizes.length,screens:new Set(rows.map(r=>r.screen)).size,whole:rows.length-notWhole,notWhole,compared,movedMostPx:before?+most.toFixed(3):null,movedMostAt:before?mostAt:null,failures};
writeFileSync(join(out,'box.json'),JSON.stringify({figures,rows},null,1));
console.log(JSON.stringify(figures));
if(failures.length)process.exitCode=1;
