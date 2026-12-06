// The resting sheet's rule for a lit row, below the medium breakpoint (the lead, 11:45 AM MT,
// 5 December 2026), on the wave screen FI-4, read from the built site.
// It fails unless, at each window and bottom safe inset, plain and in the guided case:
//   on arrival, with no touch, the lit row is whole in the sheet's body above the safe line, its
//   label and value on top; no line of text stands cut at the body's top edge; and the body is
//   scrolled by the least whole px that does both (0 where the row is whole from the top);
//   raised by the handle's key the body is back at 0, and lowered it stands as on arrival;
//   a body the visitor scrolled by finger is left where the finger put it when the sheet is raised;
//   arriving by the keyboard (the page puts the focus on the heading) it stands the same;
//   in the guided case the sheet arrives raised only where the resting body is lower than the row;
//   the page is never longer than the window.
// The rule acts where the list has brought its lit row to its own top (the phone widths). Where the
// list keeps its order (the tablet size, where the lit row is the sixth) the body must stay at 0.
// The sheet's title is whole in view at every size, at rest and raised, scrolled or not (the lead,
// 6:59 PM MT, 5 December 2026): its box is whole inside the window above the safe line and inside every
// box above it that scrolls or clips, it is on top where it stands, and the box that scrolls starts at
// or below the title's foot, so nothing scrolls under the title and "no line cut at the body's top
// edge" is no line cut under the title's foot.
// The body stands again when the page's fonts arrive or its content changes its box, and the
// visitor's hand wins: with the page's fonts held back, a body the visitor has scrolled by finger
// is set by the product no more, not when the fonts arrive and not when its content changes its box.
// The windows: the phone and tablet sizes (layout.sizes) and the two smaller windows that
// verify-phone-wave.mjs opens. The insets: 34 px, as that script sets, and none.
//   node src/app/verify-phone-lit-row.mjs <private directory> [sizes, comma separated: phone,375x667,320x568,tablet]
import {serve} from './smoke-server.mjs';
import {chromium} from 'playwright-core';
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {execFileSync} from 'node:child_process';
const out=process.argv[2],only=process.argv[3]?.split(',');
if(!out)throw Error('Provide a private evidence directory');
mkdirSync(out,{recursive:true});
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8')),wave=cfg.routes.app+cfg.screens.find(s=>s.code==='FI-4').address;
const site=await serve();
const chrome=process.env.CARDIAC_CHROME??(existsSync('/opt/pplx-chromium/chrome')?'/opt/pplx-chromium/chrome':homedir()+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const base=site.base;
const receipt={served:site.kind,revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),browser:browser.version(),cases:[],failures:[]};
let name='';
const fail=what=>{receipt.failures.push(name+': '+what);console.log('  FAIL '+name+': '+what)};
function look(){
  const body=document.querySelector('[data-sheet-body]'),sheet=document.querySelector('[data-phone-sheet]'),row=body.querySelector('[data-highlight="true"]');
  const probe=document.createElement('span');probe.style.paddingBottom='env(safe-area-inset-bottom,0px)';document.body.append(probe);const safe=parseFloat(getComputedStyle(probe).paddingBottom);probe.remove();
  const b=body.getBoundingClientRect(),edge=Math.min(b.bottom,innerHeight-safe),from=b.top-body.scrollTop,r=row.getBoundingClientRect();
  // Every line of text the body draws, in the window and from the top of the body's content.
  const lines=[],walk=document.createTreeWalker(body,NodeFilter.SHOW_TEXT),range=document.createRange();
  for(let n=walk.nextNode();n;n=walk.nextNode()){
    if(!n.nodeValue.trim())continue;
    let seen=getComputedStyle(n.parentElement).visibility!=='hidden';
    for(let p=n.parentElement;seen&&p&&p!==body;p=p.parentElement){const q=p.getBoundingClientRect();if(!(p instanceof HTMLElement)||q.height<=1&&q.width<=1)seen=false}
    if(!seen)continue;
    range.selectNodeContents(n);
    for(const c of range.getClientRects())if(c.height>0&&c.width>0)lines.push({text:n.nodeValue.trim().slice(0,30),top:c.top,bottom:c.bottom});
  }
  const hit=[...row.children].every(el=>{const q=el.getBoundingClientRect();return [q.left+2,(q.left+q.right)/2,q.right-2].every(x=>[q.top+1,(q.top+q.bottom)/2,q.bottom-1].every(y=>row.contains(document.elementFromPoint(x,y))))});
  // The sheet's title, wherever in the sheet it stands, and what is left of its box inside every box above it that scrolls or clips.
  const active=document.activeElement,h1=sheet.querySelector('h1'),title=h1?.getBoundingClientRect();
  let inside=!!title&&title.height>0&&title.top>=-0.5&&title.bottom<=innerHeight-safe+0.5;
  for(let p=h1?.parentElement;inside&&p&&p!==document.documentElement;p=p.parentElement){const s=getComputedStyle(p);
    if(/auto|scroll|hidden|clip/.test(s.overflowX+' '+s.overflowY)){const q=p.getBoundingClientRect();inside=title.top>=q.top-0.5&&title.bottom<=q.bottom+0.5&&title.left>=q.left-0.5&&title.right<=q.right+0.5}}
  const onTop=!!title&&title.width>4&&[title.left+2,(title.left+title.right)/2,title.right-2].every(x=>{const e=document.elementFromPoint(x,(title.top+title.bottom)/2);return !!e&&(h1.contains(e)||e.contains(h1)&&e.closest('[data-phone-sheet]')===sheet)});
  // Whether the list has brought the lit row to its top: no other row of the list starts above it.
  const leads=![...row.parentElement.children].some(c=>c!==row&&c.getClientRects().length>0&&c.getBoundingClientRect().top<r.top-0.5);
  return {leads,title:title?[title.top,title.bottom]:null,titleWhole:inside&&onTop,titleInside:inside,titleOnTop:onTop,bodyUnderTitle:!!title&&b.top>=title.bottom-0.5,at:sheet.dataset.sheetAt,scrollTop:body.scrollTop,most:body.scrollHeight-body.clientHeight,bodyTop:b.top,bodyBottom:b.bottom,edge,safe,row:[r.top,r.bottom],text:row.innerText.replace(/\s+/g,' '),
    whole:r.top>=b.top-0.5&&r.bottom<=edge+0.5,hit,cut:lines.filter(l=>l.top<b.top-0.5&&l.bottom>b.top+0.5).map(l=>l.text+' '+l.top.toFixed(1)+'-'+l.bottom.toFixed(1)),
    first:lines.filter(l=>l.bottom>b.top+0.5).sort((x,y)=>x.top-y.top)[0]?.text??null,
    content:{lit:[r.top-from,r.bottom-from],lines:lines.map(l=>[l.top-from,l.bottom-from])},room:edge-b.top,
    doc:document.documentElement.scrollHeight,window:innerHeight,scrollY,focus:active?active.tagName+(active.matches(':focus-visible')?' with a ring':''):null};
}
// The least whole px that shows the row whole with no line cut, worked here from the boxes the page gave, apart from the product's own sum.
function least(m){
  if(!m.leads)return 0;
  const [top,bottom]=m.content.lit;if(bottom-top>m.room)return null;
  const need=Math.ceil(bottom-m.room);if(need<=0)return 0;
  const last=Math.min(Math.floor(top),Math.floor(m.most));
  for(let a=need;a<=last;a++)if(!m.content.lines.some(([t,b])=>t<a-0.5&&b>a+0.5))return a;
  return Math.max(0,Math.min(Math.max(need,last),Math.floor(m.most)));
}
// The title, at every reading: whole in view, and the box that scrolls starts at or below its foot.
const titled=(what,m)=>{
  if(!m.titleWhole)fail(what+': the title '+JSON.stringify(m.title)+' is not whole in view (inside every box above it '+m.titleInside+', on top '+m.titleOnTop+'), the sheet '+m.at+', the body from '+m.bodyTop+' scrolled '+m.scrollTop);
  if(!m.bodyUnderTitle)fail(what+': the box that scrolls starts at '+m.bodyTop+', above the title\'s foot '+(m.title?m.title[1]:null));
};
const judge=(what,m,height)=>{
  if(m.doc>height||m.scrollY!==0)fail(what+': the page is '+m.doc+' px long in a window of '+height+', scrolled '+m.scrollY);
  titled(what,m);
  if(!m.leads)return;
  if(!m.whole)fail(what+': the lit row '+JSON.stringify(m.row)+' is not whole between the body\'s top '+m.bodyTop+' and the edge '+m.edge);
  if(!m.hit)fail(what+': the lit row\'s label and value are not on top');
  if(m.cut.length)fail(what+': cut at the body\'s top edge: '+m.cut.join(' | '));
};
const sizes=[['phone',cfg.layout.sizes.phone.width,cfg.layout.sizes.phone.height],['375x667',375,667],['320x568',320,568],['tablet',cfg.layout.sizes.tablet.width,cfg.layout.sizes.tablet.height]];
// Every time the page sets the body's scroll (the product's own doing; a finger's scroll sets nothing here).
const countSets=()=>{window.__sets=[];const d=Object.getOwnPropertyDescriptor(Element.prototype,'scrollTop');
  Object.defineProperty(Element.prototype,'scrollTop',{get(){return d.get.call(this)},set(v){if(this.matches?.('[data-sheet-body]'))window.__sets.push(v);d.set.call(this,v)}})};
try{for(const [size,width,height] of sizes.filter(s=>!only||only.includes(s[0])))for(const inset of [34,0]){
  const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'}),page=await context.newPage(),cdp=await context.newCDPSession(page);
  page.setDefaultTimeout(20000);const errors=[];page.on('pageerror',e=>errors.push(String(e).slice(0,300)));
  if(inset)await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{bottom:inset,bottomMax:inset}});
  const row={size,window:[width,height],inset};name=size+' inset '+inset;
  const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const arrive=async()=>{await page.locator('main[data-screen="FI-4"]').waitFor();await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();await page.evaluate(()=>document.fonts.ready);await settle()};
  // 1. Arrival, no touch.
  await page.goto(base+wave+'?studyFrame=19');await arrive();
  const a=row.arrival=await page.evaluate(look);await page.screenshot({path:join(out,size+'-inset'+inset+'-arrival.png')});
  judge('on arrival',a,height);
  if(a.at!=='rest')fail('on arrival the sheet is '+a.at);
  if(a.scrollTop!==least(a))fail('on arrival the body is scrolled '+a.scrollTop+'; the least that shows the row whole with no line cut is '+least(a));
  // The tablet size: the list keeps its order there, the body rests at 0 and the title is whole in view.
  if(size==='tablet'&&(a.leads||a.scrollTop!==0||!a.titleWhole))fail('at the tablet size the lit row '+(a.leads?'leads':'does not lead')+' its list, the resting body is scrolled '+a.scrollTop+' and the title stands at '+JSON.stringify(a.title)+' in a body from '+a.bodyTop+' to '+a.edge);
  // 2. Raised by the handle's key, and lowered.
  const handle=page.locator('[data-phone-sheet]>button');
  await handle.focus();await page.keyboard.press('Home');await settle();
  const up=row.raised=await page.evaluate(look);titled('raised by Home',up);
  if(up.at!=='raised'||up.scrollTop!==0)fail('raised by Home the sheet is '+up.at+' and the body is scrolled '+up.scrollTop);
  await page.keyboard.press('Escape');await settle();
  const down=row.lowered=await page.evaluate(look);judge('lowered by Escape',down,height);
  if(down.at!=='rest'||down.scrollTop!==a.scrollTop)fail('lowered by Escape the sheet is '+down.at+' and the body is scrolled '+down.scrollTop+'; on arrival '+a.scrollTop);
  // 3. The visitor scrolls the resting body by finger, then raises the sheet: the body is left where the finger put it
  // (as far as the taller body can still be scrolled), and lowered it stands as on arrival.
  const touch=(type,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:Math.round(width*.5),y}]});
  const start=Math.round((down.bodyTop+down.edge)/2+10);await touch('touchStart',start);for(let n=1;n<=4;n++)await touch('touchMove',start-n*8);await touch('touchEnd',0);
  await page.waitForFunction(was=>document.querySelector('[data-sheet-body]').scrollTop!==was,down.scrollTop).catch(()=>{});await page.waitForTimeout(250);
  const fingered=row.fingered=await page.evaluate(look);titled('scrolled by the finger',fingered);
  if(fingered.scrollTop===down.scrollTop)fail('the finger did not move the resting body from '+down.scrollTop);
  await handle.focus();await page.keyboard.press('Home');await settle();
  const kept=row.raisedAfterFinger=await page.evaluate(look),want=Math.min(fingered.scrollTop,kept.most);
  if(kept.at!=='raised'||Math.abs(kept.scrollTop-want)>1)fail('raised after the finger the body is scrolled '+kept.scrollTop+'; the finger left it at '+fingered.scrollTop+' and it can scroll '+kept.most);
  await page.keyboard.press('Escape');await settle();
  const again=row.loweredAgain=await page.evaluate(look);judge('lowered after the finger',again,height);
  if(again.scrollTop!==a.scrollTop)fail('lowered after the finger the body is scrolled '+again.scrollTop+'; on arrival '+a.scrollTop);
  // 4. Arrival by the keyboard: Enter on "Model limits", then back. The page puts the focus on the heading.
  await page.keyboard.press('Home');const limit=page.getByRole('link',{name:'Model limits',exact:true}).last();
  for(let n=0;n<60&&!await limit.evaluate(e=>document.activeElement===e);n++)await page.keyboard.press('Tab');
  if(!await limit.evaluate(e=>document.activeElement===e))fail('Tab did not reach Model limits');
  else{
    await page.keyboard.press('Enter');await page.locator('main[data-screen="SY-1"]').waitFor();await page.goBack();await arrive();
    const k=row.keyboard=await page.evaluate(look);await page.screenshot({path:join(out,size+'-inset'+inset+'-keyboard.png')});
    judge('arriving by the keyboard',k,height);
    if(k.at!=='rest'||k.scrollTop!==a.scrollTop)fail('arriving by the keyboard the sheet is '+k.at+' and the body is scrolled '+k.scrollTop+'; on a plain arrival '+a.scrollTop+' (focus on '+k.focus+')');
  }
  // 5. The guided case, walked by running the clock as verify-phone-wave.mjs does, and paused on FI-4.
  if(inset){
    await page.goto(base+cfg.routes.app+'cases/?studyFrame=19');await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();await page.clock.install();
    await page.getByRole('button',{name:'Play the case'}).click();await page.locator('main[data-screen="TW-3"]').waitFor();
    const steps=cfg.guidedCase.steps.flatMap(s=>s.screens.map(code=>({code,ms:Math.ceil(s.seconds*1000/s.screens.length)})));
    for(let i=0;steps[i].code!=='FI-4';i++){await page.clock.runFor(steps[i].ms+10);await page.locator('main[data-screen="'+steps[i+1].code+'"]').waitFor()}
    await page.getByRole('button',{name:'Pause',exact:true}).click();
    const g=row.guided=await page.evaluate(look);await page.screenshot({path:join(out,size+'-inset'+inset+'-guided.png')});
    judge('guided, on arrival',g,height);
    // The resting body in the guided case: it starts where the plain resting body starts and ends where the guide's bar leaves it.
    const restRoom=g.at==='rest'?g.room:Math.min(g.bodyBottom,height-g.safe)-a.bodyTop,rowHeight=g.row[1]-g.row[0];row.guidedRestRoom=restRoom;
    if((g.at==='raised')!==(g.leads&&rowHeight>restRoom))fail('guided, the sheet arrives '+g.at+' where the resting body has '+restRoom.toFixed(1)+' px for a row of '+rowHeight.toFixed(1));
    if(g.scrollTop!==least(g))fail('guided, on arrival the body is scrolled '+g.scrollTop+'; the least that shows the row whole with no line cut is '+least(g));
    await page.getByRole('button',{name:'Exit guided case'}).click();await page.clock.runFor(600);
    const x=row.afterGuide=await page.evaluate(look);judge('after the guide is left',x,height);
    if(x.at!=='rest')fail('after the guide is left the sheet is '+x.at);
  }
  // 6. The visitor's hand wins. A new page with the page's fonts held back: the body stands by the early reading,
  // the visitor scrolls it by finger, the fonts then arrive, and after that the body's content changes its box.
  // From the finger on the product sets the body's scroll no more.
  {
    const late=await context.newPage(),lateCdp=await context.newCDPSession(late);late.setDefaultTimeout(20000);late.on('pageerror',e=>errors.push('late fonts: '+String(e).slice(0,300)));
    if(inset)await lateCdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{bottom:inset,bottomMax:inset}});
    let release;const held=new Promise(r=>{release=r});
    await late.addInitScript(countSets);await late.route(/\.woff2?(\?|$)/,async route=>{await held;await route.continue()});
    await late.goto(base+wave+'?studyFrame=19',{waitUntil:'commit'});await late.locator('main[data-screen="FI-4"]').waitFor();await late.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();
    const rest=()=>late.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))),read=()=>late.evaluate(()=>({fonts:document.fonts.status,scrollTop:document.querySelector('[data-sheet-body]').scrollTop,sets:window.__sets.length,last:window.__sets.at(-1)??null}));
    await rest();const early=await read();
    if(early.fonts!=='loading')fail('the fonts were not held back: document.fonts is '+early.fonts);
    const box=await late.evaluate(()=>{const b=document.querySelector('[data-sheet-body]').getBoundingClientRect();return [b.top,Math.min(b.bottom,innerHeight)]});
    const lateTouch=(type,y)=>lateCdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:Math.round(width*.5),y}]});
    const from=Math.round((box[0]+box[1]-inset)/2+10);await lateTouch('touchStart',from);for(let n=1;n<=4;n++)await lateTouch('touchMove',from-n*8);await lateTouch('touchEnd',0);
    await late.waitForFunction(was=>document.querySelector('[data-sheet-body]').scrollTop!==was,early.scrollTop).catch(()=>{});await late.waitForTimeout(250);
    const handed=await read();
    if(handed.scrollTop===early.scrollTop)fail('with the fonts held back the finger did not move the resting body from '+early.scrollTop);
    if(handed.sets!==early.sets)fail('the product set the body\'s scroll to '+handed.last+' while the finger was on it');
    release();await late.evaluate(()=>document.fonts.ready);await rest();await late.waitForTimeout(300);
    const fonts=await read();
    if(fonts.fonts!=='loaded')fail('the fonts did not arrive: document.fonts is '+fonts.fonts);
    if(fonts.sets!==handed.sets)fail('when the fonts arrived the product set the body\'s scroll to '+fonts.last+'; the visitor\'s finger had left it at '+handed.scrollTop);
    await late.evaluate(()=>{document.querySelector('[data-sheet-body]').firstElementChild.style.paddingBottom='9px'});await rest();await late.waitForTimeout(300);
    const boxed=await read();
    if(boxed.sets!==fonts.sets)fail('when the body\'s content changed its box the product set the body\'s scroll to '+boxed.last+'; the visitor\'s finger had left it at '+handed.scrollTop);
    row.hand={early,handed,fonts,boxed};await late.close();
  }
  row.errors=errors;if(errors.length)fail('page errors: '+errors.join(' | '));
  receipt.cases.push(row);
  console.log([size,width+'x'+height,'inset '+inset,a.leads?'| the lit row leads its list':'| the lit row does not lead its list','| arrival: sheet',a.at,'body',a.bodyTop+'-'+a.edge,'scrolled',a.scrollTop,'(least '+least(a)+')','lit row',JSON.stringify(a.row.map(n=>+n.toFixed(1))),'first line in view',JSON.stringify(a.first),'cut',a.cut.length,
    '| title whole in view',a.titleWhole,'| raised',up.scrollTop,'lowered',down.scrollTop,'| finger',fingered.scrollTop,'raised',kept.scrollTop,'lowered',again.scrollTop,'| by keyboard',row.keyboard?row.keyboard.scrollTop+' focus '+row.keyboard.focus:'-',
    row.guided?'| guided: sheet '+row.guided.at+' body '+row.guided.bodyTop+'-'+row.guided.edge+' scrolled '+row.guided.scrollTop+' (least '+least(row.guided)+') lit row '+JSON.stringify(row.guided.row.map(n=>+n.toFixed(1)))+' first line in view '+JSON.stringify(row.guided.first)+' cut '+row.guided.cut.length+' rest room '+row.guidedRestRoom.toFixed(1)+' | after the guide: sheet '+row.afterGuide.at+' scrolled '+row.afterGuide.scrollTop:''].join(' '));
  console.log('   fonts held back: early',row.hand.early.scrollTop,'('+row.hand.early.sets+' sets) | after the finger',row.hand.handed.scrollTop,'('+row.hand.handed.sets+' sets) | fonts arrived',row.hand.fonts.scrollTop,'('+row.hand.fonts.sets+' sets) | content box changed',row.hand.boxed.scrollTop,'('+row.hand.boxed.sets+' sets)');
  await context.close();
}}finally{
  writeFileSync(join(out,'lit-row-receipt.json'),JSON.stringify(receipt,null,1));
  await browser.close();await site.close();
}
console.log(receipt.failures.length?receipt.failures.length+' failures':'no failures');
if(receipt.failures.length)process.exitCode=1;
