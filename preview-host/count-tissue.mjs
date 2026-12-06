// node preview-host/count-tissue.mjs OUTPUT-FOLDER REPORT-FOLDER [--frame N] [--key /app/case/c-0417/findings/rhythm/wave/]
// A tissue count that can be laid beside another night's. For the site's first screen and one key screen, in two
// named windows (1920x1080 and 1440x900, one device pixel to one CSS pixel), it opens the page over the copy of
// the private preview address (serve-copy.mjs) with the beat HELD at one named study frame (?studyFrame=N, the
// product's own word for it) and the level HELD (?tier=balanced, the name of the level the page runs, so the
// frame-rate fallback takes no step and the canvas keeps its size). It decides nothing.
// How it knows the arrival has ended, in this order:
//   1. the product's own mark is on the heart: #priorbeat-heart[data-heart-ready="true"], and data-frame says N;
//   2. the page's fonts are in (document.fonts.ready);
//   3. the picture has stopped changing: three photographs of the whole window, 600 ms apart, are the same byte
//      for byte ("still: whole window"). If that has not come 25 s after the mark, three photographs in a row
//      with the same count are taken instead ("still: count only"); failing that too the row says "not still".
// The figure: pixels of the whole window that pass the rule r>90, r-b>30, r-g>10, with their mean colour.
import {mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright-core';
import sharp from 'sharp';
import {serveCopy} from './serve-copy.mjs';
import {servedPath} from './served.mjs';

const arg=name=>{const i=process.argv.indexOf(name);return i<0?null:process.argv[i+1];};
const out=resolve(process.argv[2]),reportDir=resolve(process.argv[3]);mkdirSync(reportDir,{recursive:true});
const FRAME=Number(arg('--frame')??19),LEVEL='balanced',KEY=arg('--key')??'/app/case/c-0417/findings/rhythm/wave/';
const WINDOWS=[[1920,1080],[1440,900]],SCREENS=[['first','/'],['key',KEY]];
const GAP=600,STILL_BY=25000,READY_BY=90000;

const {server,origin,mount}=await serveCopy(out);
const rootUrl=origin+mount,real=url=>rootUrl+servedPath(url).slice(1)+'index.html?studyFrame='+FRAME+'&tier='+LEVEL;
const browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME||'/opt/pplx-chromium/chrome',headless:true,
  args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run','--disable-background-networking']});
const count=async png=>{
  const {data,info}=await sharp(png).raw().toBuffer({resolveWithObject:true});let n=0,R=0,G=0,B=0;
  for(let i=0;i<data.length;i+=info.channels){const r=data[i],g=data[i+1],b=data[i+2];if(r>90&&r-b>30&&r-g>10){n++;R+=r;G+=g;B+=b;}}
  const one=v=>n?Number((v/n).toFixed(1)):null;
  return {data,pixels:n,share:Number((n/(info.width*info.height)).toFixed(4)),mean:[one(R),one(G),one(B)]};
};
const rows=[],trouble=[];
for(const [width,height] of WINDOWS){
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1}),page=await context.newPage();let where='';
  page.on('console',m=>{if(m.type()==='error')trouble.push({at:where,kind:'console error',text:m.text().slice(0,300)});});
  page.on('pageerror',e=>trouble.push({at:where,kind:'page error',text:String(e).slice(0,300)}));
  page.on('response',r=>{if(r.status()>=400)trouble.push({at:where,kind:'status '+r.status(),text:r.url().split(rootUrl).join('<root>/')});});
  for(const [name,url] of SCREENS){
    where=width+'x'+height+' '+name;
    const row={window:width+'x'+height,screen:name,address:url,frameAsked:FRAME,level:LEVEL};
    const began=Date.now();await page.goto(real(url),{waitUntil:'load'});
    row.ready=await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor({state:'attached',timeout:READY_BY}).then(()=>true,()=>false);
    row.readyMs=Date.now()-began;await page.evaluate(()=>document.fonts.ready);
    const markAt=Date.now();let prev=null,same=0,sameCount=0,last=null,png=null;row.still='not still';
    for(;;){
      png=await page.screenshot();last=await count(png);
      if(prev&&Buffer.compare(prev.data,last.data)===0)same++;else same=0;
      if(prev&&prev.pixels===last.pixels)sameCount++;else sameCount=0;
      prev=last;
      if(same>=2){row.still='whole window';break;}
      const late=Date.now()-markAt>STILL_BY;
      if(late&&sameCount>=2){row.still='count only';break;}
      if(Date.now()-markAt>STILL_BY+10000)break;
      await page.waitForTimeout(GAP);
    }
    row.stillMsAfterMark=Date.now()-markAt;
    Object.assign(row,await page.evaluate(()=>{const h=document.querySelector('#priorbeat-heart'),c=h?.querySelector('canvas'),b=c?.getBoundingClientRect();
      return {frameSaid:h?.dataset.frame??null,layers:h?.dataset.tissueLayers??null,waits:h?.dataset.heartWaits??null,fault:h?.dataset.tissueFault??null,
        canvasBacking:c?[c.width,c.height]:null,canvasBox:b?[Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)]:null,
        path:window.__pbHost?.path()??null,title:document.title,window:innerWidth+'x'+innerHeight,ratio:devicePixelRatio};}));
    row.pixels=last.pixels;row.share=last.share;row.mean=last.mean;
    row.picture=row.window+'-'+name+'.png';writeFileSync(join(reportDir,row.picture),png);rows.push(row);
    console.log(row.window+' '+name+' ('+row.path+'), frame '+row.frameSaid+' of '+FRAME+' asked, ready '+row.ready+', still: '+row.still+' ('+row.stillMsAfterMark+' ms after the mark), canvas backing '+JSON.stringify(row.canvasBacking)
      +': tissue pixels '+row.pixels+', share '+row.share+', mean colour '+row.mean.join(' / '));
  }
  await context.close();
}
await browser.close();server.close();
writeFileSync(join(reportDir,'count.json'),JSON.stringify({made:new Date().toISOString(),output:out,frame:FRAME,level:LEVEL,rule:'r>90, r-b>30, r-g>10, whole window',rows,trouble},null,1));
console.log('console errors, page errors, statuses of 400 or more: '+trouble.length);
