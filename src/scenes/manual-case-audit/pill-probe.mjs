// Native observation only. No injected CSS/classes, forced pseudo-states,
// blurs, form fills, route changes, or synthesized clicks here.
import {join} from 'node:path';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const sha=b=>createHash('sha256').update(b).digest('hex');
export async function installPillMonitor(page){await page.addInitScript(()=>{window.__auditPillEvents=[];for(const k of ['pointerdown','pointerup','pointercancel','touchstart','touchend','touchcancel','focusin','keydown','click'])document.addEventListener(k,e=>{if(!e.target?.closest?.('form')&&k!=='keydown')return;window.__auditPillEvents.push({kind:k,t:performance.now(),tag:e.target.tagName,type:e.pointerType||'',key:k==='keydown'&&e.key==='Tab'?'Tab':undefined});if(window.__auditPillEvents.length>50)window.__auditPillEvents.shift()},{capture:true,passive:true})})}
export async function inspectPill({p,cd,mobile,R,dir,downloaded}){
 const el=p.getByRole('button',{name:'Download demo handoff',exact:true});const snap=async label=>{const state=await el.evaluate(b=>{const s=getComputedStyle(b),r=b.getBoundingClientRect(),scroll=[];for(let a=b.parentElement;a;a=a.parentElement){if(a.scrollHeight>a.clientHeight&&/auto|scroll/.test(getComputedStyle(a).overflowY))scroll.push({y:a.scrollTop,max:a.scrollHeight-a.clientHeight})}
  const xy=[r.x+r.width/2,r.y+r.height/2];const last=(window.__auditPillEvents||[]).slice(-8);return {t:performance.now(),rect:{x:r.x,y:r.y,w:r.width,h:r.height},scroll,winY:scrollY,focused:b===document.activeElement,focusVisible:b.matches(':focus-visible'),active:b.matches(':active'),hover:b.matches(':hover'),hit:b.contains(document.elementFromPoint(...xy)),css:Object.fromEntries(['-webkit-tap-highlight-color','border-top-left-radius','background-color','border-top-color','border-top-width','outline-style','outline-width','outline-offset','outline-color','box-shadow','filter','transform','transition-duration','opacity'].map(k=>[k,s.getPropertyValue(k)])),events:last,receipt:!!document.querySelector('[aria-label="Local room dock"]'),disclosure:document.querySelector('[aria-label="Handoff working copy"] summary')?.textContent||null,values:[...b.form.querySelectorAll('input')].map(e=>e.value)}});const pixels=await p.screenshot({path:join(dir,'pill-'+label+'.png')});const t=await p.evaluate(()=>performance.now());R.pill[label]={...state,file:'pill-'+label+'.png',sha256:sha(pixels),afterScreenshotT:t};console.log('PILL',label,state.focused,state.focusVisible,state.active,state.css['-webkit-tap-highlight-color'],JSON.stringify(state.rect))};
 const paint=n=>p.evaluate(n=>new Promise(r=>{const next=()=>--n?requestAnimationFrame(next):r();requestAnimationFrame(next)}),n);
 R.pill={};await snap('ordinary-immediate');await paint(2);await snap('ordinary-next-paints');await paint(18);await snap('ordinary-settled');
 // Make a separate physical press on the exact button in the unchanged,
 // already-downloaded pose. Cancel it as a visitor might: never resubmit.
 const rect=await el.boundingBox(),x=rect.x+rect.width/2,y=rect.y+rect.height/2;
 if(mobile)await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});else{await p.mouse.move(x,y);await p.mouse.down()}
 await snap('held-immediate');await paint(8);await snap('held-eight-paints');
 if(mobile)await cd.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});else{await p.mouse.move(rect.x-6,y);await p.mouse.up()}
 await paint(18);await snap('release-cancelled');
 // Physical keyboard modality: move off and back to the control using only
 // Tab/Shift+Tab. Keep the focus-visible ring in the saved native frame.
 let count=0;if(await el.evaluate(e=>document.activeElement===e))await p.keyboard.press('Shift+Tab');
 while(!(await el.evaluate(e=>document.activeElement===e))&&count++<15)await p.keyboard.press('Tab');
 assert(await el.evaluate(e=>e.matches(':focus-visible')),'Real keyboard focus must become visible');await snap('keyboard-focus');
 await p.keyboard.down('Space');await snap('keyboard-space-down');assert(R.pill['keyboard-space-down'].active,'Real held Space should activate a focused button');await p.keyboard.press('Tab');await p.keyboard.up('Space');
 await downloaded();assert.equal(R.downloads.length,1);R.pillFileCount=R.downloads.length;
}
