// Compare the previous product with this one using their built static bundles.
// Browser event listeners only observe trusted input. No synthetic DOM clicks.
import{preview}from'vite';import{chromium}from'playwright-core';import{readFileSync,writeFileSync,mkdtempSync}from'node:fs';import{join,resolve}from'node:path';import assert from'node:assert/strict';import{staticFingerprint}from'../../../tools/static-fingerprint.mjs';
const out=mkdtempSync('/tmp/fit-chip-'),r={bundles:{},rows:[]},cfg=JSON.parse(readFileSync('config/showcase.json')),path=cfg.routes.app+cfg.screens.find(s=>s.code==='PL-2').address;console.log(out);
const br=await chromium.launch({executablePath:'/opt/pplx-chromium/chrome',args:['--disable-dev-shm-usage','--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{for(const [version,dir]of [['61943f6',process.argv[2]],['ecb81c4','dist']]){
 const srv=await preview({logLevel:'error',build:{outDir:resolve(dir)},preview:{host:'127.0.0.1',port:0}}),base='http://127.0.0.1:'+srv.httpServer.address().port;r.bundles[version]=staticFingerprint(dir);
 try{for(const [width,height]of [[375,667],[390,844]]){
  const c=await br.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce'}),p=await c.newPage(),d=await c.newCDPSession(p);
  await d.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:20,topMax:20,bottom:34,bottomMax:34,left:0,right:0}});p.setDefaultTimeout(7500);
  const btn=n=>p.getByRole('button',{name:n,exact:true}),chip=btn('Demo data'),dia=p.getByRole('dialog',{name:'Demo data'}),settle=()=>p.waitForTimeout(280);
  const focus=()=>p.evaluate(()=>{const e=document.activeElement;return{tag:e.tagName,name:e.getAttribute('aria-label')||e.textContent?.trim().slice(0,55),visible:e.matches(':focus-visible'),outline:getComputedStyle(e).outline}});
  const tab=async(el,reverse=false)=>{for(let i=0;i<100;i++){if(await el.evaluate(e=>document.activeElement===e))return i;await p.keyboard.press(reverse?'Shift+Tab':'Tab')}throw Error('Target not reachable by Tab')};
  for(const workspace of [false,true])for(const method of ['touch','keyboard','backdrop']){
   await p.goto(base+path+'?studyFrame=19');await p.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();await settle();
   if(workspace){await btn('Open wall chart').tap();await btn('Make an editable sketch').tap();await btn('Edit existing point').tap()}
   const row={version,width,height,workspace,method};r.rows.push(row);
   await p.evaluate(()=>{window.__events=[];addEventListener('click',ev=>{const el=ev.target,a=el.closest('a,button,dialog');if(!ev.isTrusted)return;window.__events.push({target:el.tagName,control:a?.tagName,name:a?.getAttribute('aria-label')||a?.textContent?.trim().slice(0,50),dialog:!!el.closest('dialog'),x:ev.clientX,y:ev.clientY})},true)});
   if(method==='keyboard'){await tab(chip);await p.keyboard.press('Enter')}else await chip.tap();await dia.waitFor();await settle();row.modalFocus=await focus();
   if(method==='touch')await btn('Close dialog').tap();
   else if(method==='keyboard')await p.keyboard.press('Escape');
   else{const cb=await chip.boundingBox(),db=await dia.boundingBox(),x=cb.x+cb.width/2,y=cb.y+cb.height/2;assert(y<db.y||y>db.y+db.height||x<db.x||x>db.x+db.width);row.backdropTarget=await p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.tagName,[x,y]);await p.touchscreen.tap(x,y)}
   await settle();row.dismissed=await dia.count()===0;row.after=await focus();row.eventsOnDismiss=await p.evaluate(()=>window.__events.slice());assert(row.dismissed);row.routeAfter=new URL(p.url()).pathname;assert.equal(row.routeAfter,path);
   await p.keyboard.press('Tab');row.nextTab=await focus();row.tabsBackToChip=await tab(chip,true);
   await chip.tap();await dia.waitFor();row.freshTapReopens=true;row.eventsAfterFreshTap=await p.evaluate(()=>window.__events.slice());await btn('Close dialog').tap();
   console.log(version,width,workspace,method,row.after.tag,row.nextTab.tag,row.nextTab.name,row.tabsBackToChip,row.eventsOnDismiss.map(e=>e.name).join(' → '));
  }await c.close()
 }}finally{await srv.close()}
}r.complete=true;
}finally{writeFileSync(join(out,'audit.json'),JSON.stringify(r,null,2));await br.close()}
