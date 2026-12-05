// A reading for the lead, in the smoke only (nothing here changes the product):
// could the folded panel's chip share the heart's first row at the phone size?
// On a screen, with the chip row's reserve taken away in this page only, at study
// frames 0 to 24: the smallest gap between the chip's box and the nearest pixel the
// heart draws. A heart pixel is one that differs between a picture with the canvas
// shown and a picture with the canvas hidden. Both pictures are taken with every
// other thing in the main area hidden, the chip too (its box is read first): text
// over the canvas is smoothed differently when the canvas is gone, and that would
// count as heart.
// The lead's rule (6:42 PM MT): the 8 px are for what is painted. So a third
// picture is taken with the canvas hidden and the chip alone shown: the chip's
// painted part is the box of the pixels that differ from the picture with nothing
// shown. The table gives, per frame, the gap from the nearest heart pixel to that
// painted part and to the chip's whole touch box, and the heart pixels inside the
// touch box. The row may be shared if the painted part keeps the limit at every
// frame and no heart pixel is inside the touch box at any.
//   node src/app/verify-phone-chip.mjs <private directory> [screen codes]
import {createServer} from 'vite';
import {chromium} from 'playwright-core';
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {execFileSync} from 'node:child_process';
const out=process.argv[2];
if(!out)throw Error('Provide a private evidence directory');
mkdirSync(out,{recursive:true});
const codes=(process.argv[3]??'PL-2,FI-4').split(',');
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8')),demo=cfg.cases.list.find(p=>p.id===cfg.cases.demoCase);
const address=code=>{const s=cfg.screens.find(x=>x.code===code);return cfg.routes.app+(s.case?s.address.replace('{case}',demo.slug):s.address)};
const frames=Array.from({length:25},(_,i)=>i),limit=8,levels=[2,16,48];
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'warn'});await server.listen();
const chrome=process.env.CARDIAC_CHROME??(existsSync('/opt/pplx-chromium/chrome')?'/opt/pplx-chromium/chrome':homedir()+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const base='http://127.0.0.1:'+server.httpServer.address().port,{width,height}=cfg.layout.sizes.phone;
const receipt={revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),dirty:execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim(),browser:browser.version(),window:[width,height],limitPx:limit,differenceLevels:levels,screens:{}};
// Runs in a blank page: the pixels that differ between two pictures, and their
// nearest distance to a box. Lengths in CSS px of the pictured strip.
async function gap([shown,hidden,box,levels]){
  const load=async b=>{const img=await createImageBitmap(await (await fetch('data:image/png;base64,'+b)).blob());const c=new OffscreenCanvas(img.width,img.height),g=c.getContext('2d');g.drawImage(img,0,0);return g.getImageData(0,0,img.width,img.height)};
  const a=await load(shown),b=await load(hidden),W=a.width,H=a.height,res={};
  for(const level of levels){let best=Infinity,at=null,count=0,inside=0,top=Infinity,bounds=[W,H,0,0];
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4,d=Math.max(Math.abs(a.data[i]-b.data[i]),Math.abs(a.data[i+1]-b.data[i+1]),Math.abs(a.data[i+2]-b.data[i+2]));
      if(d<=level)continue;count++;if(y<top)top=y;bounds=[Math.min(bounds[0],x),Math.min(bounds[1],y),Math.max(bounds[2],x+1),Math.max(bounds[3],y+1)];
      const dx=Math.max(box[0]-(x+1),0,x-box[2]),dy=Math.max(box[1]-(y+1),0,y-box[3]),dist=Math.hypot(dx,dy);
      if(dist===0)inside++;if(dist<best){best=dist;at=[x,y]}}
    res[level]={pixels:count,gap:count?+best.toFixed(1):null,nearest:at,inside,bounds:count?bounds:null}}
  return res;
}
try{
  const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const bench=await context.newPage();await bench.goto(base+'/favicon.ico').catch(()=>{});
  for(const code of codes){
    const rows=[],screen=receipt.screens[code]={rows};
    for(const frame of frames){
      const page=await context.newPage();page.setDefaultTimeout(20000);
      await page.goto(base+address(code)+'?studyFrame='+frame);await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();await page.waitForTimeout(350);
      const before=await page.evaluate(()=>{const s=document.querySelector('[data-heart-stage]'),o=document.querySelector('#priorbeat-heart').priorbeatReadout?.().heart.outline;return {stage:s.getAttribute('data-heart-stage'),chips:[...s.querySelectorAll('button')].map(b=>b.textContent.trim()),outline:o?.map(n=>+n.toFixed(1))??null}});
      if(frame===frames[0]){screen.asBuilt=before;if(before.stage!=='chips'){screen.note='no chip stands in the stage on this screen at the phone size';await page.close();break}}
      // In this page only: the chip row keeps its place, the heart's slot takes the row too.
      await page.addStyleTag({content:'[data-phone-room] [data-heart-stage][data-heart-stage=chips]{--slot-top:4px}'});await page.waitForTimeout(450);
      const m=await page.evaluate(()=>{const r=e=>{const b=e.getBoundingClientRect();return [+b.left.toFixed(1),+b.top.toFixed(1),+b.right.toFixed(1),+b.bottom.toFixed(1)]};
        const s=document.querySelector('[data-heart-stage]'),chip=s.querySelector('button'),o=document.querySelector('#priorbeat-heart').priorbeatReadout?.();
        const text=document.createRange();text.selectNodeContents(chip);
        return {stage:r(s),chip:r(chip),chipText:r(text),head:r(document.querySelector('[data-phone-head]'))[3],sheetTop:r(document.querySelector('[data-phone-sheet]'))[1],outline:o?.heart.outline?.map(n=>+n.toFixed(1))??null,frame:o?.frame??o?.study??null,documentHeight:document.documentElement.scrollHeight}});
      const clip={x:0,y:Math.floor(m.head),width,height:Math.ceil(m.sheetTop)-Math.floor(m.head)};
      const withChip=await page.screenshot({clip});
      await page.addStyleTag({content:'[data-phone-room] main *{visibility:hidden!important}#priorbeat-heart,#priorbeat-heart *{visibility:visible!important}'});await page.waitForTimeout(120);
      const shown=await page.screenshot({clip}),again=await page.screenshot({clip});
      await page.addStyleTag({content:'html #priorbeat-heart,html #priorbeat-heart *{visibility:hidden!important}'});await page.waitForTimeout(120);
      const hidden=await page.screenshot({clip});
      await page.addStyleTag({content:'html [data-phone-room] main [data-heart-stage] button[data-layout-role=chip],html [data-phone-room] main [data-heart-stage] button[data-layout-role=chip] *{visibility:visible!important}'});await page.waitForTimeout(120);
      const chipOnly=await page.screenshot({clip});
      const local=b=>[b[0],b[1]-clip.y,b[2],b[3]-clip.y];
      const byBox=await bench.evaluate(gap,[shown.toString('base64'),hidden.toString('base64'),local(m.chip),levels]);
      const byText=await bench.evaluate(gap,[shown.toString('base64'),hidden.toString('base64'),local(m.chipText),levels]);
      const still=await bench.evaluate(gap,[shown.toString('base64'),again.toString('base64'),local(m.chip),[0]]);
      // The chip's painted part: where the picture with the chip alone differs from the picture with nothing.
      const paint=(await bench.evaluate(gap,[chipOnly.toString('base64'),hidden.toString('base64'),local(m.chip),[levels[0]]]))[levels[0]];
      const painted=paint.bounds,byPaint=painted?await bench.evaluate(gap,[shown.toString('base64'),hidden.toString('base64'),painted,levels]):null;
      const row={frame,chip:m.chip,chipText:m.chipText,outline:m.outline,share:m.outline?+((m.outline[3]-m.outline[1])/height).toFixed(4):null,documentHeight:m.documentHeight,
        heartPixels:byBox[levels[0]].pixels,drawnBounds:byBox[levels[0]].bounds&&[byBox[levels[0]].bounds[0],byBox[levels[0]].bounds[1]+clip.y,byBox[levels[0]].bounds[2],byBox[levels[0]].bounds[3]+clip.y],
        gapToBox:Object.fromEntries(levels.map(l=>[l,byBox[l].gap])),insideBox:byBox[levels[0]].inside,chipPainted:painted&&[painted[0],painted[1]+clip.y,painted[2],painted[3]+clip.y],chipPaintedPixels:paint.pixels,gapToPainted:byPaint&&Object.fromEntries(levels.map(l=>[l,byPaint[l].gap])),insidePainted:byPaint?byPaint[levels[0]].inside:null,gapToText:Object.fromEntries(levels.map(l=>[l,byText[l].gap])),movedBetweenTwoPictures:still[0].pixels};
      rows.push(row);
      if(frame===frames[0]||frame===12){writeFileSync(join(out,code+'-frame'+frame+'-shared-row.png'),withChip);writeFileSync(join(out,code+'-frame'+frame+'-heart-only.png'),shown);writeFileSync(join(out,code+'-frame'+frame+'-heart-hidden.png'),hidden);writeFileSync(join(out,code+'-frame'+frame+'-chip-only.png'),chipOnly)}
      console.log(code,'frame',frame,'chip',JSON.stringify(m.chip),'outline',JSON.stringify(m.outline),'share',row.share,'painted',JSON.stringify(row.chipPainted),'gap to painted',JSON.stringify(row.gapToPainted),'gap to chip box',JSON.stringify(row.gapToBox),'heart pixels inside the box',row.insideBox,'gap to chip text',JSON.stringify(row.gapToText),'moved',row.movedBetweenTwoPictures,'doc',m.documentHeight);
      await page.close();
    }
    if(rows.length){const least=l=>Math.min(...rows.map(r=>r.gapToBox[l]??Infinity));
      screen.smallestGapToBox=Object.fromEntries(levels.map(l=>[l,least(l)]));screen.smallestGapToText=Object.fromEntries(levels.map(l=>[l,Math.min(...rows.map(r=>r.gapToText[l]??Infinity))]));
      screen.framesRead=rows.length;screen.shares=[Math.min(...rows.map(r=>r.share)),Math.max(...rows.map(r=>r.share))];
      screen.atLeastLimitAtEveryFrame=rows.every(r=>r.gapToBox[levels[0]]>=limit);
      screen.smallestGapToPainted=Object.fromEntries(levels.map(l=>[l,Math.min(...rows.map(r=>r.gapToPainted?.[l]??Infinity))]));
      screen.paintedKeepsLimitAtEveryFrame=rows.every(r=>r.gapToPainted&&r.gapToPainted[levels[0]]>=limit);
      screen.noHeartPixelInsideBox=rows.every(r=>r.insideBox===0);
      screen.rowMayBeShared=screen.paintedKeepsLimitAtEveryFrame&&screen.noHeartPixelInsideBox;
      console.log(code,'as built',JSON.stringify(screen.asBuilt),'| frames',rows.length,'| smallest gap to the chip box',JSON.stringify(screen.smallestGapToBox),'| to the chip text',JSON.stringify(screen.smallestGapToText),'| shares',screen.shares.join(' to '),'| the box keeps',limit,'px at every frame:',screen.atLeastLimitAtEveryFrame,'| smallest gap to the painted part',JSON.stringify(screen.smallestGapToPainted),'| the painted part keeps',limit,'px at every frame:',screen.paintedKeepsLimitAtEveryFrame,'| no heart pixel inside the box at any frame:',screen.noHeartPixelInsideBox,'| the row may be shared:',screen.rowMayBeShared);
    }else console.log(code,'as built',JSON.stringify(screen.asBuilt),'|',screen.note);
  }
}finally{
  writeFileSync(join(out,'chip-receipt.json'),JSON.stringify(receipt,null,1));
  await browser.close();await server.close();
}
