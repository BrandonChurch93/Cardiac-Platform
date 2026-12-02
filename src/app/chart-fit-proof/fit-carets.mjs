// Raw CDP frame capture (Playwright screenshots normally hide blinking carets).
// Use ordinary typing and Tab. Never inject CSS, force a caret, or reframe.
import {preview}from'vite';import{chromium}from'playwright-core';import sharp from'sharp';import assert from'node:assert/strict';import{mkdtempSync,writeFileSync,readFileSync}from'fs';import{join}from'path';import{staticFingerprint}from'../../../tools/static-fingerprint.mjs';
const dir=mkdtempSync('/tmp/fit-carets-'),out={bundle:staticFingerprint(),rows:[]},cfg=JSON.parse(readFileSync('config/showcase.json'));console.log(dir);
const srv=await preview({logLevel:'error',preview:{host:'127.0.0.1',port:0}}),base='http://127.0.0.1:'+srv.httpServer.address().port;
const br=await chromium.launch({executablePath:'/opt/pplx-chromium/chrome',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{for(const [width,height]of [[375,667],[390,844]]){
 const c=await br.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce'}),p=await c.newPage(),d=await c.newCDPSession(p);
 await d.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:20,topMax:20,bottom:34,bottomMax:34,left:0,right:0}});
 const snap=async n=>{const b=Buffer.from((await d.send('Page.captureScreenshot',{format:'png'})).data,'base64');writeFileSync(join(dir,width+'-'+n+'.png'),b);return sharp(b).removeAlpha().raw().toBuffer()};
 const btn=name=>p.getByRole('button',{name,exact:true}),tap=n=>btn(n).tap(),input=n=>p.getByRole('spinbutton',{name:n+' (mm)',exact:true}),names=['Start u','Start v','End u','End v'];
 await p.goto(base+cfg.routes.app+cfg.screens.find(s=>s.code==='PL-2').address+'?studyFrame=19');await p.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();await tap('Open wall chart');await tap('Make an editable sketch');
 for(const n of names){await input(n).tap();await p.keyboard.type('11')}
 await p.locator('[data-wall-scope]').tap();const baseline=await snap('all-11-blur'),row={width,height,fields:[]};out.rows.push(row);
 for(const [i,n]of names.entries()){if(!i)await input(n).tap();else await p.keyboard.press('Tab');assert(await input(n).evaluate(e=>e===document.activeElement));await p.keyboard.press('End');
   const box=await input(n).boundingBox(),runs=[];let best=null;
   for(let f=0;f<7;f++){const cur=await snap(i+'-'+f);for(let x=Math.ceil(box.x+6);x<box.x+box.width*.64;x++){let start=null;
    for(let y=Math.ceil(box.y+5);y<=box.y+box.height-5;y++){const k=(y*width+x)*3,lit=cur[k]-baseline[k]>110&&cur[k+1]-baseline[k+1]>110&&cur[k+2]-baseline[k+2]>100;
      if(lit&&start==null)start=y;if(!lit&&start!==null){if(y-start>8){runs.push([x,start,y-1]);if(!best||y-start>best[2]-best[1]+1)best=[x,start,y-1]}start=null}
    }}if(best)break;await p.waitForTimeout(140)}
   row.fields.push({n,box,caret:best});assert(best,'No native caret found in '+n);assert(best[0]>box.x+18);console.log(width,n,best);
 }for(const e of row.fields)assert.deepEqual(e.caret.slice(1),row.fields[0].caret.slice(1));
 await tap('Close wall chart');row.closeFocus=await btn('Open wall chart').evaluate(e=>e===document.activeElement);assert(row.closeFocus);await c.close();
}out.passed=true;
}finally{writeFileSync(join(dir,'audit.json'),JSON.stringify(out,null,2));await br.close();await srv.close()}
