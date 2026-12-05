// Real input only. Observers read identity, hit targets, focus and scroll;
// never focus, scrollIntoView, mutate state or synthesize DOM activation.
import assert from 'node:assert/strict';import {mkdtempSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs';import {join,resolve} from 'node:path';import {createHash} from 'node:crypto';
import {preview} from 'vite';import {chromium} from 'playwright-core';import {staticFingerprint} from '../../tools/static-fingerprint.mjs';
const [mode='fixed',dir='dist']=process.argv.slice(2),out=mkdtempSync('/tmp/demo-return-'+mode+'-'),cfg=JSON.parse(readFileSync('config/showcase.json')),path=code=>cfg.routes.app+cfg.screens.find(s=>s.code===code).address;
const r={mode,bundle:staticFingerprint(dir),rows:[],navigation:[],errors:[],external:[]};console.log(out);
const srv=await preview({logLevel:'error',build:{outDir:resolve(dir)},preview:{host:'127.0.0.1',port:0}}),base='http://127.0.0.1:'+srv.httpServer.address().port;
const br=await chromium.launch({executablePath:process.env.CARDIAC_CHROME||'/opt/pplx-chromium/chrome',args:['--disable-dev-shm-usage','--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{for(const [width,height]of [[375,667],[390,844],[1440,900]]){
 const mobile=width<650,dest=join(out,String(width));mkdirSync(dest);const c=await br.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'}),p=await c.newPage(),d=await c.newCDPSession(p);
 p.setDefaultTimeout(7500);p.on('pageerror',e=>r.errors.push(e.message));await c.route('**/*',q=>{if(!q.request().url().startsWith(base)&&!/^data:|^blob:/.test(q.request().url())){r.external.push(q.request().url());return q.abort()}return q.continue()});
 if(mobile)await d.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:20,topMax:20,bottom:34,bottomMax:34,left:0,right:0}});
 const b=name=>p.getByRole('button',{name,exact:true}),chip=b('Demo data'),index=b('Screen index'),notice=p.locator('details[data-native-demo] > summary'),noticeOpen=p.locator('details[data-native-demo][open]'),dia=name=>p.getByRole('dialog',{name,exact:true}),snap=async n=>{const bytes=await p.screenshot({path:join(dest,n+'.png')});return createHash('sha256').update(bytes).digest('hex')};
 const settle=async()=>{await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await p.waitForTimeout(140)};
 const tab=async el=>{for(let i=0;i<120;i++){if(await el.evaluate(e=>document.activeElement===e))return;await p.keyboard.press('Tab')}throw Error('Not reachable by Tab: '+el)};
 const operate=async(el,keyboard=false)=>{if(keyboard){await tab(el);await p.keyboard.press('Enter')}else if(mobile)await el.tap();else await el.click()};
 const load=async()=>{await p.goto(base+path('PL-2')+'?studyFrame=19');await p.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor()};
 const arm=async el=>el.evaluate(n=>{
   const state=(e)=>{const a=document.activeElement,box=e.getBoundingClientRect(),scroll=[['window',scrollX,scrollY],...Array.from(document.querySelectorAll('body *')).filter(x=>x.scrollTop||x.scrollLeft).map(x=>[x.tagName+':'+x.className,x.scrollLeft,x.scrollTop])];return{tag:a.tagName,activeName:a.getAttribute('aria-label')||a.textContent?.trim().slice(0,55),sameNode:a===e,connected:e.isConnected,outline:getComputedStyle(e).outline,pillOutline:getComputedStyle(e,"::before").outline,focusVisible:e.matches(':focus-visible'),box:[box.x,box.y,box.width,box.height],hit:e.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)),scroll,url:location.pathname}};
   const s=window.__dialogVisit={opener:n,state,events:[]};n.addEventListener('click',ev=>{s.trusted=ev.isTrusted;s.before=state(n)}, {capture:true,once:true});
   document.addEventListener('focusin',ev=>{if(window.__dialogVisit===s)s.events.push({tag:ev.target.tagName,name:ev.target.getAttribute('aria-label')||ev.target.textContent?.trim().slice(0,40),isOpener:ev.target===n})},{capture:true});
 });
 const read=()=>p.evaluate(()=>{const s=window.__dialogVisit;return{trusted:s.trusted,before:s.before,after:s.state(s.opener),events:s.events}});
 const close=async(pose,how,el=chip)=>{
   const native=el===notice,label=el===index?'Screen index':'Demo data';await arm(el);await operate(el,how!=='touch'&&how!=='backdrop');const dlg=native?noticeOpen:dia(label);await dlg.waitFor();await settle();
   const initialFocus=native?await el.evaluate(e=>document.activeElement===e?'the summary itself':'not the summary'):await p.evaluate(()=>document.activeElement.getAttribute('aria-label')),text=await dlg.innerText();if(el===chip||native)assert(text.includes(cfg.brand.footLine));assert.equal(initialFocus,native?'the summary itself':'Close dialog');const openImage=await snap(pose+'-open');
   if(how==='esc')await p.keyboard.press('Escape');
   else if(how==='backdrop'){const q=await el.boundingBox(),db=await dlg.boundingBox(),x=q.x+q.width/2,y=q.y+q.height/2;assert(x<db.x||x>db.x+db.width||y<db.y||y>db.y+db.height);await p.touchscreen.tap(x,y)}
   else await operate(b('Close dialog'),how==='enter');
   await settle();assert.equal(await dlg.count(),0);const visit=await read(),image=await snap(pose+'-dismissed');
   await p.keyboard.press('Tab');const next=await p.evaluate(()=>[document.activeElement.tagName,document.activeElement.getAttribute('aria-label')||document.activeElement.textContent?.trim().slice(0,55)]);
   const row={width,height,pose,how,initialFocus,text,openImage,image,...visit,next};r.rows.push(row);console.log(width,pose,row.before.scroll.slice(0,1),row.after.tag,row.after.sameNode,row.after.scroll.slice(0,1),next);
   assert(visit.trusted&&visit.after.connected&&visit.after.hit);assert.deepEqual(visit.after.scroll,visit.before.scroll);assert.deepEqual(visit.after.box,visit.before.box);assert.equal(visit.after.url,visit.before.url);
   if(mode==='fixed'){assert(visit.after.sameNode,pose);if(how==='esc'||how==='enter')assert(visit.after.focusVisible&&[visit.after.outline,visit.after.pillOutline].some(s=>s.includes('solid 2px')))}
   else assert.equal(visit.after.tag,'BODY');
 };
 try{
   await load();await p.mouse.wheel(0,260);await settle();
   if(mobile){await close('ordinary-touch','touch');await close('ordinary-keyboard-escape','esc');await operate(b('Open wall chart'));await operate(b('Make an editable sketch'));await operate(b('Edit existing point'));await close('chart-touch-close','touch');await close('chart-keyboard-close','enter');await close('chart-backdrop','backdrop');await operate(b('Close wall chart'))}
   else{await close('wide-keyboard-escape','esc');await close('wide-keyboard-close','enter');await close('wide-reopen','esc')}
   await close('index-simple-dismissal','esc',index);
   await arm(index);await operate(index,true);const target=dia('Screen index').locator('a[href="'+path('PL-3')+'"]');await operate(target,true);await p.locator('main[data-screen="PL-3"] h1').waitFor();await settle();
   const indexNav=await read();assert.equal(indexNav.after.tag,'H1');assert(!indexNav.after.sameNode&&!indexNav.after.connected);assert.equal(indexNav.after.url,path('PL-3'));assert(!indexNav.events.slice(indexNav.events.findIndex(e=>e.name==='Close dialog')+1).some(e=>e.isOpener));
   await arm(chip);await operate(chip,true);await dia('Demo data').waitFor();await p.goBack();await p.locator('main[data-screen="PL-2"] h1').waitFor();await settle();const pop=await read();assert.equal(pop.after.tag,'H1');assert(!pop.after.sameNode&&!pop.after.connected);r.navigation.push({width,indexNav,pop});
   // At '/' the notice is a disclosure, not a dialog, so focus stays on its summary. Its name is the browser's own, and must hold the words "Demo data".
   if(!mobile){await p.goto(base+'/');await notice.waitFor();await settle();const {root}=await d.send('DOM.getDocument',{depth:0}),{nodeId}=await d.send('DOM.querySelector',{nodeId:root.nodeId,selector:'details[data-native-demo] > summary'}),ax=await d.send('Accessibility.getPartialAXTree',{nodeId,fetchRelatives:false}),noticeName=ax.nodes[0]?.name?.value??'';
     r.openingNotice={width,role:ax.nodes[0]?.role?.value,name:noticeName};console.log(width,'opening notice',r.openingNotice.role,JSON.stringify(noticeName));assert(noticeName.includes('Demo data'),'the opening notice is named: '+noticeName);await close('story-reopen-escape','esc',notice)}
 }finally{await c.close()}
}assert.deepEqual(r.external,[]);assert.deepEqual(r.errors,[]);r.complete=true;
}finally{writeFileSync(join(out,'audit.json'),JSON.stringify(r,null,2));await br.close();await srv.close()}
