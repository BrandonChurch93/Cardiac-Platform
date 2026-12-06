// The smoke for the sheet in the guided case, below the medium breakpoint (the lead, 1:28 AM MT,
// 5 December 2026, item 4). A step is one pointed target. The sheet rises before the aim for a
// target that does not fit whole in the resting sheet's body; it does not lower between targets
// of the same screen; it lowers when the guide leaves that screen or ends, unless the visitor
// moved it meanwhile; under reduced motion the two tops are taken at once.
//   node src/app/verify-phone-guide.mjs <new private directory> [double|played|both] [sizes, e.g. 375x667,360x640]
// The guide says where it is about to aim with one event on the target, sent before it scrolls to
// the target and reads its box (entry.tsx aim; that line is the integrator's). Until the line is in
// the page, this smoke sends the same event itself, a TEST DOUBLE, at the same moment: right before
// the guide's own scrollIntoView on a target the guide has just marked. It counts the events the
// page sent and the events the double sent, and prints both, so a reading says which it was.
// "double": no guide runs; the event is sent by hand on two screens, and the guide's mark is put on
//   and taken off by hand. Every state is reached on purpose.
// "played": the guided case is played from the cases screen to its end, in its own time.
// "wide": the same at 1920x1080 and 1280x800, read only (see wide below).
// Real heart, frame 19 held. One local Chromium process, one page at a time.
import {chromium} from 'playwright-core';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {serve} from './smoke-server.mjs';
const out=process.argv[2];
if(!out)throw Error('Provide a private evidence directory');
if(existsSync(join(out,'guide-receipt.json')))throw Error('That directory holds a receipt already; give a new one');
mkdirSync(out,{recursive:true});
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8')),demo=cfg.cases.list.find(p=>p.id===cfg.cases.demoCase);
const part=process.argv[3]??'both';
const sizes=process.argv[4]?process.argv[4].split(',').map(s=>{const m=/^(\d+)x(\d+)$/.exec(s);if(!m)throw Error('sizes as 375x667,360x640');return [s,{width:+m[1],height:+m[2]}]}):['phone','tablet'].map(s=>[s,cfg.layout.sizes[s]]);
const held='?studyFrame=19';
const address=code=>{const s=cfg.screens.find(x=>x.code===code);return cfg.routes.app+(s.case?s.address.replace('{case}',demo.slug):s.address)+held};
const guidedMs=(cfg.guidedCase.seconds+cfg.guidedCase.toleranceSeconds)*1000,guidedScreens=cfg.guidedCase.steps.flatMap(s=>s.screens);
const riseMs=cfg.motion.interactions.find(r=>r.n===1).ms.open,fadeMs=cfg.motion.reduced.fadeMs;
const site=await serve();
const chrome=process.env.CARDIAC_CHROME??(existsSync('/opt/pplx-chromium/chrome')?'/opt/pplx-chromium/chrome':homedir()+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const receipt={served:site.kind,revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),dirty:execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim(),browser:browser.version(),frame:held,rows:[],failures:[]};
const fail=(where,what)=>{receipt.failures.push(where+': '+what);console.log('  FAIL '+where+': '+what)};
const near=(a,b)=>Math.abs(a-b)<=0.6;
// The share of its travel by which the rise's spring passes its end at the most: the first peak of the
// spring of motion row 1, worked from its mass, stiffness and damping in config. Nothing if it does not swing.
const spring=cfg.motion.tokens[cfg.motion.interactions.find(r=>r.n===1).tokens.move];
const zeta=spring.damping/(2*Math.sqrt(spring.stiffness*spring.mass)),springPeak=zeta<1?Math.exp(-zeta*Math.PI/Math.sqrt(1-zeta*zeta)):0;
// A top is printed to two places, and two printed tops are compared (the highest and the settled one);
// that rounding is the only allowance.
const printed=0.005;
// In the page: watch the guide's aim, and stand in for the page's line where the page has none.
function watchAims(){
  const name='priorbeat:guide-aim',scroll=Element.prototype.scrollIntoView;
  const state=()=>{const sheet=document.querySelector('section[data-phone-sheet]'),body=sheet?.querySelector('[data-sheet-body]');
    return sheet?{at:sheet.dataset.sheetAt,top:+sheet.getBoundingClientRect().top.toFixed(2),room:body.clientHeight,held:sheet.hasAttribute('data-sheet-held')}:null};
  window.__aims=[];window.__sent={page:0,double:0};let seen=null;
  // The box that scrolls an element: its nearest ancestor that can scroll.
  const scroller=el=>{for(let p=el.parentElement;p;p=p.parentElement){const c=getComputedStyle(p);if(/auto|scroll/.test(c.overflowY)&&p.scrollHeight>p.clientHeight)return p}return null};
  // On its way down, before the sheet hears it: what the sheet was when the guide aimed, and where the scrolling box stood.
  window.addEventListener(name,e=>{seen={target:e.target,before:state(),scrolled:scroller(e.target)?.scrollTop??null};queueMicrotask(()=>{seen=null})},true);
  Element.prototype.scrollIntoView=function(...args){
    const marked=this.matches('[data-guide-active]')||!!this.querySelector('[data-guide-active]');
    if(!marked)return scroll.apply(this,args);
    if(seen?.target===this)window.__sent.page++;else{window.__sent.double++;this.dispatchEvent(new CustomEvent(name,{bubbles:true}))}
    const before=seen?.before??null,scrolled=seen?.scrolled??null,height=this.getBoundingClientRect().height;
    scroll.apply(this,args);
    const pane=scroller(this),framed=pane?.scrollTop??null;
    // What the guide reads on its next statement.
    const sheet=document.querySelector('section[data-phone-sheet]'),body=sheet?.querySelector('[data-sheet-body]'),r=this.getBoundingClientRect(),b=body?.getBoundingClientRect();
    const inBody=!!body&&body.contains(this);
    const record={screen:document.querySelector('main[data-screen]')?.getAttribute('data-screen')??null,
      target:(this.getAttribute('data-guide-target')??this.tagName.toLowerCase()+(this.getAttribute('aria-label')?'['+this.getAttribute('aria-label')+']':''))+' "'+(this.textContent||'').trim().replace(/\s+/g,' ').slice(0,28)+'"',
      inBody,inSheet:!!sheet&&sheet.contains(this),height:+height.toFixed(2),before,after:state(),box:[r.top,r.bottom].map(v=>+v.toFixed(2)),body:b?[b.top,b.bottom].map(v=>+v.toFixed(2)):null,
      whole:inBody?r.top>=b.top-0.5&&r.bottom<=Math.min(b.bottom,innerHeight)+0.5:r.top>=-0.5&&r.bottom<=innerHeight+0.5,
      documentHeight:document.documentElement.scrollHeight,at:Math.round(performance.now())};
    window.__aims.push(record);
    // What the cue points at, read where the guide reads: the body's box in view, the marked element's
    // box and the box of the target's first child (a block's heading). The sheet is laid out at its
    // final top at this moment, whatever is still being drawn.
    const active=document.querySelector('[data-guide-active]'),lead=this.firstElementChild,lr=lead?.getBoundingClientRect(),mr=active?.getBoundingClientRect();
    const pb=pane?.getBoundingClientRect(),view=inBody?[b.left,Math.max(b.top,0),b.right,Math.min(b.bottom,innerHeight)]:pb?[Math.max(pb.left,0),Math.max(pb.top,0),Math.min(pb.right,innerWidth),Math.min(pb.bottom,innerHeight)]:[0,0,innerWidth,innerHeight];
    record.chart=!!active&&active.matches('[data-guide-target="wall-chart"]');
    record.view=view.map(v=>+v.toFixed(2));record.marked=mr?[mr.left,mr.top,mr.right,mr.bottom].map(v=>+v.toFixed(2)):null;
    record.lead=lead?{name:lead.tagName.toLowerCase()+' "'+(lead.textContent||'').trim().replace(/\s+/g,' ').slice(0,28)+'"',box:[lr.top,lr.bottom].map(v=>+v.toFixed(2)),whole:lr.top>=view[1]-0.5&&lr.bottom<=view[3]+0.5}:null;
    // When the guide's step has run: where the guide's pointer was sent (the middle of its ring).
    const dot=()=>document.querySelector('aside[aria-label="Guided case"]')?.previousElementSibling;
    queueMicrotask(()=>{
      const ring=dot(),sent=ring?.style?.transform??'',m=/translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)/.exec(sent);
      if(!m)return;
      // The ring's own box when it stands at that place: its size and its margins, as the page styles them.
      const x=+m[1],y=+m[2],rs=getComputedStyle(ring),left=x+parseFloat(rs.marginLeft),top=y+parseFloat(rs.marginTop),box=[left,top,left+ring.offsetWidth,top+ring.offsetHeight];
      // How far the scrolling box moved: for the frame (the guide's scrollIntoView, with the sheet's own doing), and after it for the point.
      record.moved={pane:pane?(pane.getAttribute('data-sheet-body')!==null?'the sheet\'s body':pane.tagName.toLowerCase()+(pane.getAttribute('aria-label')?'['+pane.getAttribute('aria-label')+']':'')):null,
        forTheFrame:scrolled===null||framed===null?null:+(framed-scrolled).toFixed(2),forThePoint:framed===null?null:+(pane.scrollTop-framed).toFixed(2)};
      record.pointer={x,y,ring:ring.offsetWidth,box:box.map(v=>+v.toFixed(2)),whole:box[0]>=view[0]-0.01&&box[2]<=view[2]+0.01&&box[1]>=view[1]-0.01&&box[3]<=view[3]+0.01,inView:x>=view[0]&&x<=view[2]&&y>=view[1]&&y<=view[3],onTop:null,onTarget:null};
      // What is drawn on top at that place, once nothing of the sheet is still being drawn, if the pointer has not been sent on meanwhile.
      const began=performance.now(),look=()=>{
        const sheet=document.querySelector('section[data-phone-sheet]');
        if(dot()?.style?.transform!==sent||!active?.isConnected)return;
        if(sheet?.getAnimations().some(a=>a.playState==='running')&&performance.now()-began<900){requestAnimationFrame(look);return}
        const top=document.elementFromPoint(x,y);
        record.pointer.onTarget=!!top&&(active.contains(top)||this.contains(top));
        record.pointer.onTop=top?top.tagName.toLowerCase()+(top.getAttribute('data-guide-target')?'['+top.getAttribute('data-guide-target')+']':'')+(top.getAttribute('aria-label')?'['+top.getAttribute('aria-label').slice(0,30)+']':'')+' "'+(top.textContent||'').trim().replace(/\s+/g,' ').slice(0,24)+'"':'nothing';
      };
      requestAnimationFrame(look);
    });
    // One frame later: where the sheet's top is drawn, and whether a rise is still being drawn.
    requestAnimationFrame(()=>{const s=document.querySelector('section[data-phone-sheet]');
      record.next=s?{top:+s.getBoundingClientRect().top.toFixed(2),running:s.getAnimations().filter(a=>a.playState==='running').length}:null});
  };
}
const sheetNow=page=>page.evaluate(()=>{const s=document.querySelector('section[data-phone-sheet]');
  return s?{at:s.dataset.sheetAt,top:+s.getBoundingClientRect().top.toFixed(2),expanded:s.querySelector(':scope>button')?.getAttribute('aria-expanded')??null,
    animations:s.getAnimations().map(a=>({state:a.playState,duration:a.effect.getTiming().duration,properties:[...new Set(a.effect.getKeyframes().flatMap(k=>Object.keys(k).filter(n=>!['offset','easing','composite','computedOffset'].includes(n))))]})),
    documentHeight:document.documentElement.scrollHeight,screen:document.querySelector('main[data-screen]')?.getAttribute('data-screen')??null,
    // How long ago the double last aimed: says whether a reading "two frames later" was still inside the rise.
    msSinceAim:window.__aimedAt===undefined?null:Math.round(performance.now()-window.__aimedAt)}:null});
// The double by hand: the event on a target, and in the same script what the guide would read next.
const aimAt=(page,selector)=>page.evaluate(sel=>{
  const el=document.querySelector(sel),sheet=document.querySelector('section[data-phone-sheet]'),body=sheet.querySelector('[data-sheet-body]');
  const before={at:sheet.dataset.sheetAt,top:+sheet.getBoundingClientRect().top.toFixed(2),room:body.clientHeight},height=+el.getBoundingClientRect().height.toFixed(2);
  window.__aimedAt=performance.now();
  el.dispatchEvent(new CustomEvent('priorbeat:guide-aim',{bubbles:true}));
  el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  const r=el.getBoundingClientRect(),b=body.getBoundingClientRect();
  return {height,before,after:{at:sheet.dataset.sheetAt,top:+sheet.getBoundingClientRect().top.toFixed(2),running:sheet.getAnimations().filter(a=>a.playState==='running').length},box:[r.top,r.bottom].map(v=>+v.toFixed(2)),body:[b.top,b.bottom].map(v=>+v.toFixed(2)),
    topInView:r.top>=b.top-0.5&&r.top<Math.min(b.bottom,innerHeight),whole:r.top>=b.top-0.5&&r.bottom<=Math.min(b.bottom,innerHeight)+0.5,documentHeight:document.documentElement.scrollHeight};
},selector);
const frames=(page,n=2)=>page.evaluate(n=>new Promise(done=>{const step=k=>k?requestAnimationFrame(()=>step(k-1)):done();step(n)}),n);
const mark=(page,on)=>page.evaluate(on=>{if(on)document.body.setAttribute('data-guided','true');else document.body.removeAttribute('data-guided')},on);
// Two targets inside the box that scrolls: its panel, and its first line (the place line). The sheet's
// title stands above that box since the lead's 6:59 PM MT ruling of 5 December 2026 and is no target in it.
const tall='[data-sheet-body]>div[id]',short='[data-sheet-body]>div:first-child>p';
// "wide": the guided case played at the two sizes from the medium breakpoint up (layout.sizes wide and
// medium), where there is no sheet. Only read and printed: where each chart point's pointer lands against
// the box that scrolls the chart, and how far that box moved for the frame and for the point.
async function wide(){
  for(const name of ['wide','medium']){
    const {width,height}=cfg.layout.sizes[name],size=width+'x'+height,where=size+' played';
    const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1});
    await context.addInitScript(watchAims);
    const page=await context.newPage(),errors=[];page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(String(e).slice(0,300)));
    await page.goto(site.base+cfg.routes.app+'cases/'+held);await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();
    await page.getByRole('button',{name:/Play the case/}).click();await page.locator('aside[aria-label="Guided case"]').waitFor();
    const began=Date.now();
    while(Date.now()-began<guidedMs&&await page.locator('aside[aria-label="Guided case"]').count().catch(()=>1))await page.waitForTimeout(200);
    const ms=Date.now()-began,aims=await page.evaluate(()=>window.__aims),sent=await page.evaluate(()=>window.__sent),sheet=await page.locator('section[data-phone-sheet]').count();
    const points=aims.filter(a=>a.chart&&a.pointer),moved=aims.filter(a=>a.chart&&a.moved?.forThePoint);
    console.log(size,'played: a sheet on the page',sheet>0,'| aims',aims.length,'| events sent by the page',sent.page,', by the test double',sent.double,'| the guide ended after',ms,'ms | chart points aimed',points.length,'| chart aims at which the box moved for the point',moved.length);
    for(const a of points)console.log('  '+size,a.screen,'chart point: the pointer lands at '+a.pointer.x+','+a.pointer.y+', its ring '+JSON.stringify(a.pointer.box)+' '+(a.pointer.whole?'whole in':a.pointer.inView?'CUT by':'OUTSIDE')+' the box in view '+JSON.stringify(a.view)+' ('+(a.moved.pane??'the window; nothing scrolls the chart')+'); the box moved '+a.moved.forTheFrame+' px for the frame, then '+a.moved.forThePoint+' px for the point; on top there once drawn: '+(a.pointer.onTop??'not read, the pointer had moved on')+(a.pointer.onTarget===null?'':a.pointer.onTarget?', the target':', NOT the target')+'; chart box '+JSON.stringify(a.marked));
    if(!points.length)fail(where,'no chart point was aimed');
    if(sent.double)fail(where,'the page did not send its own event '+sent.double+' times');
    if(errors.length)fail(where,'page errors: '+errors.join(' | '));
    receipt.rows.push({size,mode:'wide',sent,aims,ms,errors});
    await context.close();
  }
}
try{if(part==='wide')await wide();else for(const [size,{width,height}] of sizes){
  const tops={raised:height*cfg.layout.phone.heartTopShare,rest:height*cfg.layout.phone.sheetRestTopShare};
  if(part!=='played')for(const reduced of [false,true])for(const code of ['PL-4','FI-4']){
    const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:reduced?'reduce':'no-preference'});
    const page=await context.newPage(),errors=[],where=size+' '+code+(reduced?' reduced motion':'')+' double';page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(String(e).slice(0,300)));
    await page.goto(site.base+address(code),{waitUntil:'domcontentloaded'});await page.locator('main[data-screen="'+code+'"]').waitFor();
    await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();await page.waitForTimeout(500);
    const row={size,code,mode:'double',reduced,steps:[]},say=(name,v)=>{row.steps.push([name,v]);return v};
    const arrival=say('arrival',await sheetNow(page));
    if(arrival.at!=='rest'||!near(arrival.top,tops.rest))fail(where,'the sheet does not arrive at rest: '+JSON.stringify(arrival));
    await mark(page,true);
    // 1. A target that fits whole in the resting body: nothing moves.
    const small=say('aim at the place line (fits)',await aimAt(page,short));
    if(small.height>small.before.room+0.5)fail(where,'the place line does not fit the resting body; the smoke has no small target here: '+JSON.stringify(small));
    if(small.after.at!=='rest'||!near(small.after.top,tops.rest))fail(where,'the sheet moved for a target that fits: '+JSON.stringify(small));
    // 2. A target that does not fit: the sheet is at its raised top before the guide reads.
    const big=say('aim at the panel (does not fit)',await aimAt(page,tall));
    if(!(big.height>big.before.room+0.5))fail(where,'the panel fits the resting body; the smoke has no tall target here: '+JSON.stringify(big));
    if(big.after.at!=='raised'||!near(big.after.top,tops.raised))fail(where,'the sheet is not at its raised top when the guide reads: '+JSON.stringify(big));
    if(!big.topInView)fail(where,'the target\'s top is not in view when the guide reads: '+JSON.stringify(big));
    if(big.documentHeight>height)fail(where,'the page is '+big.documentHeight+' px long at the aim');
    await frames(page);
    const drawn=say('two frames later',await sheetNow(page));
    if(drawn.expanded!=='true')fail(where,'the handle does not say the sheet is raised: '+drawn.expanded);
    if(reduced){
      if(!near(drawn.top,tops.raised))fail(where,'reduced motion: the top is not taken at once: '+drawn.top);
      if(drawn.animations.some(a=>a.properties.some(p=>p!=='opacity'))||!drawn.animations.every(a=>a.duration===fadeMs))fail(where,'reduced motion: something other than the fade moves: '+JSON.stringify(drawn.animations));
    }else{
      if(!drawn.animations.some(a=>a.properties.includes('height')&&a.duration===riseMs))fail(where,'no rise of '+riseMs+' ms is drawn '+drawn.msSinceAim+' ms after the aim: '+JSON.stringify(drawn.animations));
      // The rise is a spring: it may pass the raised line by a hair before it settles. A hundredth of the travel is allowed and the top is printed.
      if(!(drawn.top>=tops.raised-(tops.rest-tops.raised)/100&&drawn.top<tops.rest+0.6))fail(where,'the drawn rise is not between the two tops two frames in: '+drawn.top);
      if(drawn.documentHeight>height)fail(where,'the page is '+drawn.documentHeight+' px long while the sheet rises');
      // 3. The guide's second aim (it aims twice a cue) while the rise is drawn: the guide reads the box
      // where it stays, and the drawing goes on from where it stood.
      const again=say('second aim while rising',await aimAt(page,tall));
      if(again.after.running||!near(again.after.top,tops.raised))fail(where,'the second aim does not read the sheet at its raised top: '+JSON.stringify(again.after));
      await frames(page,1);
      const still=say('one frame after the second aim',await sheetNow(page));
      if(again.before.top-tops.raised>0.6&&!(still.animations.some(a=>a.state==='running'&&a.properties.includes('height'))&&still.top<=again.before.top+0.6))fail(where,'the second aim ended the drawing of the rise: the top stood at '+again.before.top+', one frame later '+still.top+' '+JSON.stringify(still.animations));
    }
    await page.waitForTimeout(riseMs+100);
    // 4. It does not lower between targets of the same screen.
    const next=say('aim at the place line again',await aimAt(page,short));
    if(next.after.at!=='raised'||!near(next.after.top,tops.raised))fail(where,'the sheet lowered between two targets of one screen: '+JSON.stringify(next));
    await page.screenshot({path:join(out,size+'-'+code+(reduced?'-reduced':'')+'-raised-by-guide.png')});
    // 5. The guide ends: the sheet the guide raised goes back to rest.
    await mark(page,false);await frames(page);await page.waitForTimeout(riseMs+100);
    const ended=say('the guide ended',await sheetNow(page));
    if(ended.at!=='rest'||!near(ended.top,tops.rest)||ended.expanded!=='false')fail(where,'the sheet the guide raised did not return to rest when the guide ended: '+JSON.stringify(ended));
    // 6. Raised by the guide, then moved by the visitor (lowered and raised by key): the guide's end moves nothing.
    await mark(page,true);await aimAt(page,tall);await page.waitForTimeout(riseMs+100);
    await page.locator('section[data-phone-sheet]>button').focus();await page.keyboard.press('End');await page.keyboard.press('Home');await frames(page);
    const mine=say('raised by the guide, then lowered and raised by the visitor',await sheetNow(page));
    if(mine.at!=='raised')fail(where,'the keys did not leave the sheet raised: '+JSON.stringify(mine));
    await mark(page,false);await frames(page);await page.waitForTimeout(riseMs+100);
    const kept=say('the guide ended after the visitor moved it',await sheetNow(page));
    if(kept.at!=='raised'||!near(kept.top,tops.raised))fail(where,'the guide\'s end moved a sheet the visitor had moved: '+JSON.stringify(kept));
    // 7. Raised by the guide, lowered by the visitor: the guide's end moves nothing, and a later aim raises it again.
    await page.keyboard.press('End');await mark(page,true);await aimAt(page,tall);await page.waitForTimeout(riseMs+100);await page.keyboard.press('End');await frames(page);await mark(page,false);await frames(page);await page.waitForTimeout(riseMs+100);
    const low=say('raised by the guide, lowered by the visitor, the guide ended',await sheetNow(page));
    if(low.at!=='rest'||!near(low.top,tops.rest))fail(where,'a sheet the visitor lowered is not at rest after the guide ended: '+JSON.stringify(low));
    if(low.documentHeight>height)fail(where,'the page is '+low.documentHeight+' px long');
    // 8. How far the rise passes the raised line before it settles: the handle's own rise (a tap), and the
    // rise drawn for an aim. Every frame's top is read. A fault if it does not settle on the line, or if it
    // passes the line by more than the spring's own peak (a named limit; the lead, 5:46 AM MT, 5 December 2026).
    let paths=null;
    if(!reduced){
      const path=async act=>{
        await page.evaluate(ms=>{window.__tops=[];const s=document.querySelector('section[data-phone-sheet]'),t0=performance.now();
          const step=()=>{window.__tops.push(+s.getBoundingClientRect().top.toFixed(2));if(performance.now()-t0<ms)requestAnimationFrame(step)};requestAnimationFrame(step)},riseMs+500);
        await act();await page.waitForTimeout(riseMs+700);
        const seen=await page.evaluate(()=>window.__tops);
        return {frames:seen.length,highest:Math.min(...seen),settled:seen.at(-1),past:+(tops.raised-Math.min(...seen)).toFixed(2),peak:+(springPeak*(tops.rest-tops.raised)).toFixed(3)};
      };
      const byHandle=await path(()=>page.locator('section[data-phone-sheet]>button').tap());
      await page.locator('section[data-phone-sheet]>button').focus();await page.keyboard.press('End');await frames(page);
      await mark(page,true);
      const byAim=await path(()=>aimAt(page,tall));
      await mark(page,false);await frames(page);await page.waitForTimeout(riseMs+100);
      paths=say('how far the rise passes the raised line',{byHandle,byAim});
      for(const [name,v] of Object.entries(paths))if(!near(v.settled,tops.raised))fail(where,'the rise ('+name+') does not settle on the raised line: '+JSON.stringify(v));
      // The passing is held to the spring's own peak over this window's travel.
      for(const [name,v] of Object.entries(paths))if(v.settled-v.highest>springPeak*(tops.rest-tops.raised)+2*printed)fail(where,'the rise ('+name+') passes the line it settles on by '+(v.settled-v.highest).toFixed(2)+' px, more than the spring\'s own peak of '+v.peak+' px ('+springPeak.toFixed(5)+' of the travel of '+(tops.rest-tops.raised).toFixed(2)+' px)');
    }
    if(errors.length)fail(where,'page errors: '+errors.join(' | '));
    row.errors=errors;receipt.rows.push(row);
    if(paths)console.log(size,code,'the rise against the raised line',+tops.raised.toFixed(2)+': by the handle, highest top',paths.byHandle.highest,'('+paths.byHandle.past+' px past), settles at',paths.byHandle.settled,'in',paths.byHandle.frames,'frames | for an aim, highest top',paths.byAim.highest,'('+paths.byAim.past+' px past), settles at',paths.byAim.settled,'in',paths.byAim.frames,'frames | the spring\'s own peak here',paths.byAim.peak,'px ('+springPeak.toFixed(5)+' of the travel of '+(tops.rest-tops.raised).toFixed(2)+' px), the most a rise may pass the line it settles on');
    console.log(size,code,reduced?'reduced motion':'motion','double: rest',arrival.top,'| fits ('+small.height+' in '+small.before.room+'): stays',small.after.top,'| does not fit ('+big.height+' in '+big.before.room+'): top at the read',big.after.top,'target',big.box.join(' to '),'body',big.body.join(' to '),
      '| two frames later ('+drawn.msSinceAim+' ms after the aim) top',drawn.top,'animations',JSON.stringify(drawn.animations.map(a=>a.duration+' ms '+a.properties.join('+'))),'| next small target: stays',next.after.top,'| guide ended:',ended.at,ended.top,'| moved by the visitor, then the guide ended:',kept.at,kept.top,'| lowered by the visitor, then the guide ended:',low.at,low.top,'| doc',low.documentHeight+'/'+height);
    await context.close();
  }
  { // The guide's own Exit, on the page as it is: the guide is started and paused on its first screen, the
    // sheet is raised by an aim (sent by hand), and the guide's Exit button is pressed. Then the same with
    // the sheet moved by the visitor before Exit.
    for(const moved of [false,true]){
      const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
      const page=await context.newPage(),errors=[],where=size+' exit'+(moved?' after the visitor moved the sheet':'');page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(String(e).slice(0,300)));
      await page.goto(site.base+cfg.routes.app+'cases/'+held);await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();
      await page.getByRole('button',{name:/Play the case/}).tap();await page.locator('aside[aria-label="Guided case"]').waitFor();await page.locator('section[data-phone-sheet]:not([data-sheet-held])').waitFor();
      await page.getByRole('button',{name:'Pause',exact:true}).tap();await page.getByRole('button',{name:'Resume',exact:true}).waitFor();await page.waitForTimeout(400);
      const big=await aimAt(page,tall);await page.waitForTimeout(riseMs+100);
      if(big.after.at!=='raised'||!near(big.after.top,tops.raised))fail(where,'the sheet is not at its raised top when the guide reads: '+JSON.stringify(big));
      if(moved){await page.locator('section[data-phone-sheet]>button').focus();await page.keyboard.press('End');await page.keyboard.press('Home');await frames(page)}
      const before=await sheetNow(page);
      await page.getByRole('button',{name:'Exit guided case'}).tap();await page.locator('aside[aria-label="Guided case"]').waitFor({state:'detached'});await frames(page);await page.waitForTimeout(riseMs+100);
      const after=await sheetNow(page);
      if(before.screen!==after.screen)fail(where,'Exit left the screen: '+before.screen+' then '+after.screen);
      if(!moved&&(after.at!=='rest'||!near(after.top,tops.rest)||after.expanded!=='false'))fail(where,'the sheet the guide raised did not return to rest at Exit: '+JSON.stringify(after));
      if(moved&&(after.at!=='raised'||!near(after.top,tops.raised)))fail(where,'Exit moved a sheet the visitor had moved: '+JSON.stringify(after));
      if(after.documentHeight>height)fail(where,'the page is '+after.documentHeight+' px long after Exit');
      if(errors.length)fail(where,'page errors: '+errors.join(' | '));
      receipt.rows.push({size,mode:'exit',moved,screen:after.screen,big,before,after,errors});
      console.log(size,after.screen,'exit'+(moved?', the visitor moved the sheet first':'')+': raised by an aim at',big.after.top,'| before Exit',before.at,before.top,'| after Exit',after.at,after.top,'handle says expanded',after.expanded,'| doc',after.documentHeight+'/'+height);
      await context.close();
    }
  }
  if(part!=='double'){ // The guided case as the page plays it, from the cases screen to its end.
    const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
    await context.addInitScript(watchAims);
    const page=await context.newPage(),errors=[],where=size+' played';page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(String(e).slice(0,300)));
    await page.goto(site.base+cfg.routes.app+'cases/'+held);await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();
    await page.getByRole('button',{name:/Play the case/}).tap();await page.locator('aside[aria-label="Guided case"]').waitFor();
    const began=Date.now(),samples=[];
    while(Date.now()-began<guidedMs){
      const s=await sheetNow(page).catch(()=>null),on=await page.locator('aside[aria-label="Guided case"]').count().catch(()=>1);
      if(s)samples.push({...s,ms:Date.now()-began,guided:on>0});
      if(!on)break;
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(riseMs+200);
    const end=await sheetNow(page),aims=await page.evaluate(()=>window.__aims),sent=await page.evaluate(()=>window.__sent);
    const seen=[...new Set(samples.map(s=>s.screen))],missed=guidedScreens.filter(c=>!seen.includes(c));
    if(missed.length)fail(where,'screens not seen: '+missed.join(' '));
    console.log(size,'played: screens',seen.join(' '),'| aims',aims.length,'| events sent by the page',sent.page,', by the test double',sent.double,'| the guide ended after',samples.at(-1)?.ms,'ms');
    let raisedOn=null;
    for(const a of aims){
      const w=where+' '+a.screen+' '+a.target;
      if(a.inBody&&a.before&&!a.before.held){
        const first=aims.find(x=>x.screen===a.screen)===a;
        if(first&&a.before.at!=='rest')fail(w,'the sheet was not at rest before the first aim on this screen: '+JSON.stringify(a.before));
        if(a.before.at==='rest'&&a.height>a.before.room+0.5&&(a.after.at!=='raised'||!near(a.after.top,tops.raised)))fail(w,'the sheet is not at its raised top when the guide reads a target of '+a.height+' px (the resting body holds '+a.before.room+'): '+JSON.stringify(a.after));
        if(a.before.at==='rest'&&a.height<=a.before.room+0.5&&a.after.at!=='rest')fail(w,'the sheet rose for a target that fits');
        if(a.before.at==='raised'&&a.after.at!=='raised')fail(w,'the sheet lowered at an aim');
        if(raisedOn===a.screen&&a.before.at==='rest')fail(w,'the sheet lowered between two targets of this screen');
        if(a.after.at==='raised')raisedOn=a.screen;
        const bodyRoom=a.body[1]-a.body[0];
        if(a.height<=bodyRoom+0.5&&!a.whole)fail(w,'the target is not whole in view when the guide reads: '+a.box.join(' to ')+' in '+a.body.join(' to '));
      }
      if(a.documentHeight>height)fail(w,'the page is '+a.documentHeight+' px long at the aim');
      // An aim while the rise is still drawn: the guide reads the sheet at its raised top, and the
      // drawing goes on from where it stood. It is not ended early, which would show as a jump.
      if(a.before?.at==='raised'&&a.after&&a.before.top-a.after.top>0.6){
        const on=!!a.next&&a.next.running>0&&a.next.top<=a.before.top+0.6&&a.next.top>a.after.top+0.05;
        if(!on)fail(w,'the aim ended the drawing of the rise '+(a.before.top-a.after.top).toFixed(2)+' px early: the top stood at '+a.before.top+', one frame later '+JSON.stringify(a.next));
        console.log('  (the rise was still drawn at this aim: its top stood at '+a.before.top+'; the guide read it at '+a.after.top+'; one frame later it was drawn at '+a.next?.top+', drawing '+(a.next?.running?'going on':'ended')+')');
      }
      // What the cue points at must be whole in view at the guide's read (the lead, 4:40 AM MT, 5 December
      // 2026): the place where the pointer lands; for a cue that names a whole block, the block's top with its heading.
      if(a.inBody&&a.pointer){
        const tallTarget=a.height>a.body[1]-a.body[0]+0.5,place=a.pointer.whole?'whole in':a.pointer.inView?'CUT by':'OUTSIDE';
        if(tallTarget||a.chart||!a.pointer.whole)console.log('  ('+(a.chart?'chart point: ':tallTarget?'taller than the body: ':'')+'the pointer lands at '+a.pointer.x+','+a.pointer.y+', its ring '+JSON.stringify(a.pointer.box)+' '+place+' the body in view '+JSON.stringify(a.view)+
          (a.chart?'; the body moved '+a.moved.forTheFrame+' px for the frame, then '+a.moved.forThePoint+' px for the point':'')+'; on top there once drawn: '+(a.pointer.onTop??'not read, the pointer had moved on')+(a.pointer.onTarget===null?'':a.pointer.onTarget?', the target':', NOT the target')+'; marked box '+JSON.stringify(a.marked)+'; first child '+(a.lead?a.lead.name+' '+a.lead.box.join(' to ')+(a.lead.whole?' whole':' CUT'):'none')+')');
        // A chart point is held like any other place (the lead, 5:03 AM MT, 5 December 2026): its ring whole in the body, or the smoke fails.
        if(!a.pointer.whole||a.pointer.onTarget===false)fail(w,'the pointer lands '+place+' the body in view at '+a.pointer.x+','+a.pointer.y+', ring '+JSON.stringify(a.pointer.box)+', view '+JSON.stringify(a.view)+(a.pointer.onTarget===false?', and '+a.pointer.onTop+' is drawn on top there':''));
        if(!a.chart&&tallTarget&&a.lead&&!a.lead.whole)fail(w,'the block\'s heading is not whole in view at the read: '+a.lead.name+' '+a.lead.box.join(' to ')+' in '+JSON.stringify(a.view));
      }
      console.log('  '+size,a.screen,a.target,a.inBody?'in the sheet':a.inSheet?'in the sheet\'s last row':'not in the sheet','height',a.height,a.before?'| before '+a.before.at+' '+a.before.top+' room '+a.before.room:'','| at the read '+(a.after?a.after.at+' '+a.after.top:'no sheet'),'target',a.box.join(' to '),a.body?'body '+a.body.join(' to '):'','whole',a.whole);
    }
    // Between the aims: on one screen a sheet that is up stays up while the guide plays.
    for(const code of seen){
      const on=samples.filter(s=>s.screen===code&&s.guided),up=on.findIndex(s=>s.at==='raised');
      if(up>=0&&on.slice(up).some(s=>s.at!=='raised'))fail(where+' '+code,'the sheet lowered while the guide was on this screen');
      if(on.some(s=>s.documentHeight>height))fail(where+' '+code,'the page grew longer than the window');
    }
    console.log('  '+size,'at the end: screen',end?.screen,'sheet',end?.at,end?.top,'| by screen (first, last):',seen.map(c=>{const on=samples.filter(s=>s.screen===c);return c+' '+on[0].at+'>'+on.at(-1).at}).join(', '));
    if(errors.length)fail(where,'page errors: '+errors.join(' | '));
    receipt.rows.push({size,mode:'played',seen,missed,sent,aims,end,errors,samples:samples.map(s=>[s.ms,s.screen,s.at,s.top])});
    await context.close();
  }
}}finally{
  writeFileSync(join(out,'guide-receipt.json'),JSON.stringify(receipt,null,1));
  await browser.close();await site.close();
}
console.log(receipt.failures.length?receipt.failures.length+' failures':'no failures');
process.exitCode=receipt.failures.length?1:0;
