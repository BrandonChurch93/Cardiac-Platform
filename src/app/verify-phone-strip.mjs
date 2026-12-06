// Every sheet's bottom, and the sheet's last row (the handoff's working copy on a
// phone), read from the build. Below the medium breakpoint, at the phone and the
// tablet size (layout.sizes), on every screen: plain, and in the guided case on the
// screens it plays (guidedCase.steps).
//   node src/app/verify-phone-strip.mjs <new private directory> [screen codes|all] [plain|guided|both] [sizes]
// `sizes` are other windows to read instead of the two of layout.sizes, as 375x667,360x640
// (the short phones; the lead names them, no size is typed here).
// It fails when: a sheet's bottom is not the room's bottom, or plain not the window's;
// the page is longer than the window; a working copy that is the sheet's last row is
// missing where the entry asks for it (HO-3 at the phone size), is not the last
// child, leaves the sheet or the window, has a control lower than layout.minTouchPx,
// or holds a control that cannot be brought whole into view; the old docked aside is
// still drawn.
// Opening that row raises the sheet and closing it returns the sheet to rest unless
// the visitor had raised it before (the lead, 11:49 PM MT, 4 December 2026): it fails
// when the sheet is not where that says, when the handle's aria-expanded does not say
// what the sheet did, when plain an open row leaves a control or the sheet's heading
// not whole in view, when guided an open row shows a control cut by an edge or no
// button whole, or when the handle lowers the sheet and leaves the row open.
// While the row is open the sheet's handle and the sheet's heading stay whole in view,
// plain and guided, and the row takes what is left below the heading (the lead, 1:06 AM
// MT, 5 December 2026): it fails when either is not whole in view or has something over it.
// When the handle lowers the sheet and so closes the row, a focus that was inside the row
// goes to the row's summary: it fails when the focus is left on a control that is not drawn.
// When the keyboard's focus goes from the open row up into the sheet's own box, the row
// closes and the sheet stays raised, so the focused thing is seen.
// On a short window the heading gives way (the lead, 1:28 AM MT, 5 December 2026): the handle
// stays whole in view always; the heading stays whole in view wherever the room under it holds
// the row's summary and one whole control; where it does not, the heading is not shown and the
// summary and one whole control show. It fails when an open row shows nothing but its summary,
// at any size; when the heading has given way where the room under it would have held one whole
// control; when a heading that gave way is drawn in part; or when the heading is not whole
// again once the row is closed with the sheet raised.
// At rest nothing is cut (the lead, 1:28 AM MT, item 3): where the resting sheet cannot hold the
// closed row whole under its handle and its heading, the row is not shown at rest, the sheet
// rises when the keyboard reaches the row, and the row is whole when the sheet is raised. It
// fails when a row not shown at rest is drawn in part, or is left out where the resting sheet
// would have held it; when the heading is not whole in view at rest; when a focus on the row
// leaves the sheet at rest; or when the handle lowers the sheet with the focus in the row and
// the focus is not on the handle, whole in view, with the sheet at rest (the lead, 2:37 AM MT).
// It prints, and does not judge, the gap from the band's rows to the sheet's top.
import {chromium} from 'playwright-core';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {serve} from './smoke-server.mjs';
const out=process.argv[2];
if(!out)throw Error('Provide a private evidence directory');
if(existsSync(join(out,'strip-receipt.json')))throw Error('That directory holds a receipt already; give a new one');
mkdirSync(out,{recursive:true});
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8')),demo=cfg.cases.list.find(p=>p.id===cfg.cases.demoCase),touch=cfg.layout.minTouchPx;
const only=process.argv[3]&&process.argv[3]!=='all'?process.argv[3].split(','):null,part=process.argv[4]??'both';
const sizes=process.argv[5]?process.argv[5].split(',').map(s=>{const m=/^(\d+)x(\d+)$/.exec(s);if(!m)throw Error('sizes as 375x667,360x640');return [s,{width:+m[1],height:+m[2]}]}):['phone','tablet'].map(s=>[s,cfg.layout.sizes[s]]);
const screens=cfg.screens.filter(s=>!only||only.includes(s.code));
const address=s=>cfg.routes.app+(s.case?s.address.replace('{case}',demo.slug):s.address)+'?studyFrame=19';
const guided=cfg.guidedCase.steps.flatMap(s=>s.screens),guidedMs=(cfg.guidedCase.seconds+cfg.guidedCase.toleranceSeconds)*1000;
// Where the entry asks for the working copy as the sheet's last row (entry.tsx: HO-3 of the demo case, its phone reader).
const wantsStrip=(size,code)=>size!=='tablet'&&code==='HO-3';
const site=await serve();
const chrome=process.env.CARDIAC_CHROME??(existsSync('/opt/pplx-chromium/chrome')?'/opt/pplx-chromium/chrome':homedir()+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const receipt={served:site.kind,revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),dirty:execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim(),browser:browser.version(),touch,rows:[],failures:[]};
function read(){
  const H=innerHeight,W=innerWidth,q=s=>document.querySelector(s);
  // Inside a closed <details> an element still has a box but is not drawn: checkVisibility tells.
  const shown=e=>e.getClientRects().length>0&&(e.checkVisibility?.()??true);
  const b=e=>{if(!e||!e.getClientRects().length)return null;const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(v=>+v.toFixed(2))};
  const sheet=q('section[data-phone-sheet]'),strip=sheet?.querySelector('[data-sheet-strip]')??null,band=b(q('[data-band-rows]')),s=b(sheet),t=b(strip);
  const body=strip?.previousElementSibling??(sheet?[...sheet.children].find(e=>/auto|scroll/.test(getComputedStyle(e).overflowY)):null);
  const controls=strip?[...strip.querySelectorAll('summary,button,a,select,input')].filter(shown).map(e=>{const r=e.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,top=cy>=0&&cy<H?document.elementFromPoint(cx,cy):null;
    return {name:(e.getAttribute('aria-label')||e.textContent||'').trim().replace(/\s+/g,' ').slice(0,60),tag:e.tagName.toLowerCase(),box:[r.left,r.top,r.right,r.bottom].map(v=>+v.toFixed(2)),width:+r.width.toFixed(2),height:+r.height.toFixed(2),
      inWindow:r.top>=-0.5&&r.bottom<=H+0.5,inStrip:!!t&&r.top>=t[1]-0.5&&r.bottom<=t[3]+0.5,cut:!!t&&(r.top<Math.min(t[3],H)-0.5&&r.bottom>Math.min(t[3],H)+0.5||r.top<t[1]-0.5&&r.bottom>t[1]+0.5),onTop:!!top&&(top===e||e.contains(top))}}):[];
  return {window:[W,H],screen:q('main[data-screen]')?.getAttribute('data-screen')??null,documentHeight:document.documentElement.scrollHeight,room:b(q('[data-phone-room]')),sheet:s,at:sheet?.dataset.sheetAt??null,held:sheet?.hasAttribute('data-sheet-held')??null,
    handle:!!sheet?.querySelector(':scope>button'),expanded:sheet?.querySelector(':scope>button')?.getAttribute('aria-expanded')??null,heading:b(sheet?.querySelector('header h1')),headingOnTop:(()=>{const h=sheet?.querySelector('header h1');if(!h)return null;const r=h.getBoundingClientRect(),cy=(r.top+r.bottom)/2,top=cy>=0&&cy<H?document.elementFromPoint((r.left+r.right)/2,cy):null;return !!top&&(top===h||h.contains(top)||top.contains(h))})(),handleBox:b(sheet?.querySelector(':scope>button')),headingAway:sheet?.dataset.sheetHeading==='away',rowAway:sheet?.dataset.sheetRow==='away',stripBorder:strip?.clientTop??null,bodyDrawn:body?getComputedStyle(body).visibility!=='hidden':null,
    // The heading's own box (it stands above the box that scrolls) and whether it is drawn.
    head:b(sheet?.querySelector('header:has(h1)')),headDrawn:(h=>h?getComputedStyle(h).visibility!=='hidden':null)(sheet?.querySelector('header:has(h1)')),stripScrollTop:strip?.scrollTop??null,
    focus:(()=>{const a=document.activeElement;if(!a||a===document.body)return null;const r=a.getBoundingClientRect();return {tag:a.tagName.toLowerCase(),name:(a.getAttribute('aria-label')||a.textContent||'').trim().replace(/\s+/g,' ').slice(0,60),drawn:shown(a),box:[+r.top.toFixed(2),+r.bottom.toFixed(2)],inStrip:!!strip?.contains(a),inBody:!!body?.contains(a),handle:a===sheet?.querySelector(':scope>button')}})(),marks:document.querySelectorAll('[data-layout-role="sheet"]').length,markOnSheet:sheet?.getAttribute('data-layout-role')??null,band,gap:s&&band?+(s[1]-band[3]).toFixed(2):null,
    guide:b(q('aside[aria-label="Guided case"]')),strip:t,stripLast:!!strip&&sheet.lastElementChild===strip,stripOpen:strip?.querySelector('details')?.open??null,stripScroll:strip?[strip.scrollHeight,strip.clientHeight]:null,
    body:b(body),bodyScroll:body?[body.scrollHeight,body.clientHeight]:null,controls,oldAside:!!q('aside[aria-label="Handoff working copy"]')};
}
// Scroll each control of the strip into view in turn: can every one be whole in the strip's box and the window?
function reach(){
  const H=innerHeight,strip=document.querySelector('section[data-phone-sheet] [data-sheet-strip]');if(!strip)return [];
  const shown=e=>e.getClientRects().length>0&&(e.checkVisibility?.()??true);
  const was=strip.scrollTop,list=[...strip.querySelectorAll('summary,button,a,select,input')].filter(shown).map(e=>{e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect(),t=strip.getBoundingClientRect();
    return {name:(e.getAttribute('aria-label')||e.textContent||'').trim().replace(/\s+/g,' ').slice(0,60),whole:r.top>=t.top-0.5&&r.bottom<=t.bottom+0.5&&r.bottom<=H+0.5&&r.top>=-0.5,box:[+r.top.toFixed(2),+r.bottom.toFixed(2)]}});
  strip.scrollTop=was;return list;
}
const fail=(row,what)=>{row.failures.push(what);receipt.failures.push(row.size+' '+row.code+' '+row.mode+' '+row.state+': '+what)};
const n=v=>v==null?'none':typeof v==='number'?String(+v.toFixed(2)):v;
// How many px of the heading's height show: inside the box it stands in (its own, above the box that scrolls,
// since the lead's 6:59 PM MT ruling of 5 December 2026), inside the sheet, above the strip, inside the window.
const headingShown=r=>{if(!r.heading||!r.head||!r.sheet)return 0;const top=Math.max(r.heading[1],r.head[1],r.sheet[1],0),bottom=Math.min(r.heading[3],r.head[3],r.sheet[3],r.strip?r.strip[1]:Infinity,r.window[1]);return +Math.max(0,bottom-top).toFixed(2)};
function judge(row){
  const r=row.read,[,H]=r.window,e=row.expect;
  if(r.screen!==row.code)fail(row,'the page shows '+r.screen);
  if(r.documentHeight>H)fail(row,'the page is '+r.documentHeight+' px long in a window of '+H);
  if(r.oldAside)fail(row,'the old docked aside is still drawn');
  if(r.sheet){
    if(r.room&&Math.abs(r.sheet[3]-r.room[3])>0.5)fail(row,'the sheet ends at '+r.sheet[3]+', the room at '+r.room[3]);
    if(row.mode==='plain'&&Math.abs(r.sheet[3]-H)>0.5)fail(row,'the sheet ends at '+r.sheet[3]+', the window at '+H);
    if(row.mode==='guided'&&r.guide&&r.sheet[3]>r.guide[1]+0.5)fail(row,'the sheet ends at '+r.sheet[3]+', under the guide bar whose top is '+r.guide[1]);
    if(row.mode==='guided'&&!r.guide)fail(row,'no guide bar');
  }
  if(wantsStrip(row.size,row.code)){
    if(!r.strip)fail(row,'the working copy is not a row of the sheet');
    else{
      if(!r.stripLast)fail(row,'the strip is not the sheet\'s last child');
      if(r.strip[1]<r.sheet[1]-0.5||r.strip[3]>r.sheet[3]+0.5)fail(row,'the strip '+r.strip[1]+' to '+r.strip[3]+' leaves the sheet '+r.sheet[1]+' to '+r.sheet[3]);
      if(r.strip[3]>H+0.5)fail(row,'the strip ends at '+r.strip[3]+', below the window');
      if(!r.controls.length)fail(row,'the strip holds no control');
      for(const c of r.controls)if(c.height<touch-0.01)fail(row,'"'+c.name+'" is '+c.height+' px high, under '+touch);
      const summary=r.controls.find(c=>c.tag==='summary');
      // What the resting sheet has left for the closed row under its handle and its heading, and what the closed row needs.
      if(r.at==='rest'&&!r.held&&r.heading&&r.body&&!r.stripOpen){row.restRoom=+(r.sheet[3]-r.heading[3]).toFixed(2);row.rowNeeds=r.stripScroll[0]+r.stripBorder}
      if(r.at==='rest'&&r.rowAway){
        // Not shown at rest: nothing of it is drawn, and the resting sheet could not have held it whole.
        if(r.strip[3]-r.strip[1]>r.stripBorder+0.5)fail(row,'the strip is not shown at rest, yet its box is '+n(r.strip[3]-r.strip[1])+' px high: '+r.strip[1]+' to '+r.strip[3]);
        for(const c of r.controls)if(c.onTop||c.box[1]<r.strip[3]-0.5&&c.box[3]>r.strip[1]+0.5&&r.strip[3]-r.strip[1]>r.stripBorder+0.5)fail(row,'"'+c.name+'" of a strip not shown at rest is drawn');
        if(row.restRoom!=null&&row.restRoom>=row.rowNeeds-0.5)fail(row,'the strip is not shown at rest, but the resting sheet has '+row.restRoom+' px under its heading and the closed strip needs '+row.rowNeeds);
      }else{
        if(!summary)fail(row,'the strip has no summary');else if(!summary.inWindow||!summary.inStrip||!summary.onTop)fail(row,'the summary is not whole, in view and on top: '+JSON.stringify(summary));
        for(const c of row.reach??[])if(!c.whole)fail(row,'"'+c.name+'" cannot be brought whole into view: '+c.box.join(' to '));
      }
      // At rest nothing is cut: the heading is whole in view too.
      if(r.at==='rest'&&!r.held&&r.heading&&e?.focus!=='body'&&(headingShown(r)<r.heading[3]-r.heading[1]-0.5||!r.headingOnTop))fail(row,'at rest the sheet\'s heading is not whole in view: '+headingShown(r)+' px of '+n(r.heading[3]-r.heading[1])+', heading '+r.heading[1]+' to '+r.heading[3]+', the strip from '+r.strip[1]);
    }
  }else if(r.strip)fail(row,'a strip row is drawn where none is asked for');
  if(e&&r.strip){
    if(e.focus==='summary'&&!(r.focus&&r.focus.tag==='summary'&&r.focus.drawn))fail(row,'the focus is not on the strip\'s summary: '+JSON.stringify(r.focus));
    if(e.focus==='body'&&!(r.focus&&r.focus.inBody&&r.focus.drawn&&r.body&&r.focus.box[0]>=r.body[1]-0.5&&r.focus.box[1]<=r.body[3]+0.5))fail(row,'the focused control is not whole in view in the sheet\'s box: '+JSON.stringify(r.focus)+', the box '+JSON.stringify(r.body));
    if(e.focus==='handle'&&!(r.focus&&r.focus.handle&&r.focus.drawn&&r.handleBox&&r.handleBox[1]>=Math.max(0,r.sheet[1])-0.5&&r.handleBox[3]<=Math.min(H,r.sheet[3])+0.5))fail(row,'the focus is not on the sheet\'s handle, whole in view: '+JSON.stringify(r.focus)+', the handle '+JSON.stringify(r.handleBox));
    if(r.focus&&!r.focus.drawn)fail(row,'the focus is on a control that is not drawn: '+JSON.stringify(r.focus));
    if(r.at!==e.at)fail(row,'the sheet is at '+r.at+', it should be at '+e.at);
    if(e.top!=null&&Math.abs(r.sheet[1]-e.top)>0.5)fail(row,'the sheet\'s top is '+r.sheet[1]+', its '+e.at+' top is '+e.top);
    if(r.expanded!==String(r.at==='raised'))fail(row,'the handle says aria-expanded '+r.expanded+' with the sheet at '+r.at);
    if(r.stripOpen!==e.open)fail(row,'the strip is '+(r.stripOpen?'open':'closed')+', it should be '+(e.open?'open':'closed'));
    if(e.open&&r.stripOpen){
      const cut=r.controls.filter(c=>c.cut),whole=r.controls.filter(c=>c.inWindow&&c.inStrip),buttons=whole.filter(c=>c.tag==='button');
      for(const c of cut)fail(row,'"'+c.name+'" is cut by an edge: '+c.box[1]+' to '+c.box[3]+', the strip '+r.strip[1]+' to '+r.strip[3]);
      // Plain at the phone size of layout.sizes the whole strip fits under the heading (the lead, 11:49 PM MT).
      if(row.mode==='plain'&&row.size==='phone'){
        if(whole.length<r.controls.length)fail(row,'only '+whole.length+' of '+r.controls.length+' controls are whole in view without scrolling');
      }
      // Both modes: the handle and the heading whole in view while the row is open.
      row.headingShown=headingShown(r);
      if(!r.heading)fail(row,'the sheet has no heading');
      else if(r.headingAway){
        // The heading gave way. It is not drawn at all, and the room under it would not have held one whole control.
        if(r.bodyDrawn||r.headDrawn)fail(row,'the heading gave way but the box it stands in or the box under it is still drawn: '+row.headingShown+' px of the heading show');
        const under=r.sheet[3]-r.heading[3],from=r.strip[1]-r.stripScrollTop,would=r.controls.filter(c=>c.tag!=='summary'&&c.box[3]-from<=under+0.5);
        row.roomUnderHeading=+under.toFixed(2);
        if(would.length)fail(row,'the heading gave way, but the '+n(under)+' px under it hold "'+would[0].name+'" whole (it ends '+n(would[0].box[3]-from)+' px into the row)');
      }
      else if(row.headingShown<r.heading[3]-r.heading[1]-0.5||!r.headingOnTop)fail(row,'the sheet\'s heading is not whole in view: '+row.headingShown+' px of '+n(r.heading[3]-r.heading[1])+' shown, heading '+r.heading[1]+' to '+r.heading[3]+', the box it stands in '+(r.head?r.head[1]+' to '+r.head[3]:'none')+', the strip from '+r.strip[1]+(r.headingOnTop?'':', something lies over it'));
      if(!r.handleBox||r.handleBox[1]<-0.5||r.handleBox[3]>r.strip[1]+0.5||r.handleBox[1]<r.sheet[1]-0.5)fail(row,'the handle is not whole in view: '+JSON.stringify(r.handleBox));
      // The lead's stop: less room than the summary and one whole control.
      if(!buttons.length)fail(row,'the open strip shows less than its summary and one whole control: strip '+r.strip[1]+' to '+r.strip[3]);
    }
    if(!r.stripOpen){
      // Closed: the heading is back. Raised, it is whole in view (unless the focus went into the box and scrolled it to the focused thing).
      if(r.headingAway||r.bodyDrawn===false||r.headDrawn===false)fail(row,'the row is closed and the sheet\'s heading is still away');
      if(r.at==='raised'&&e.focus!=='body'&&r.heading&&(headingShown(r)<r.heading[3]-r.heading[1]-0.5||!r.headingOnTop))fail(row,'the row is closed, the sheet raised, and the heading is not whole in view: '+headingShown(r)+' px of '+n(r.heading[3]-r.heading[1]));
    }
  }
  const whole=r.controls.filter(c=>c.inWindow&&c.inStrip).length;
  console.log(row.size,row.code,row.mode,row.state+':',r.sheet?'sheet '+r.sheet[1]+' to '+r.sheet[3]+' of '+H+(r.room?' (room ends '+r.room[3]+')':''):'NO SHEET','| at',n(r.at)+(r.held?' held':''),r.at==='rest'||r.held?'| gap above '+n(r.gap):'','| marks',r.marks,r.markOnSheet?'on the sheet':'',
    r.guide?'| guide bar '+r.guide[1]+' to '+r.guide[3]:'',r.strip?'| strip '+r.strip[1]+' to '+r.strip[3]+' last '+r.stripLast+' open '+r.stripOpen+' scroll '+r.stripScroll.join('/')+' | body '+(r.body?r.body[1]+' to '+r.body[3]:'none')+' | controls '+r.controls.map(c=>'"'+c.name.slice(0,34)+'" '+c.width+'x'+c.height+' at '+c.box[1]+' to '+c.box[3]).join('; ')+' | whole in view before scrolling '+whole+' of '+r.controls.length+', cut '+r.controls.filter(c=>c.cut).length+' | handle says expanded '+r.expanded+' | heading '+(r.heading?r.heading[1]+' to '+r.heading[3]+(r.stripOpen?(r.headingAway?' GAVE WAY (not drawn: '+(r.bodyDrawn===false)+'; '+n(row.roomUnderHeading)+' px under it)':' shown '+headingShown(r)+' of '+n(r.heading[3]-r.heading[1])+' px'):''):'none')+(r.stripOpen||row.expect?.focus?' | focus on '+(r.focus?r.focus.tag+' "'+r.focus.name.slice(0,30)+'"'+(r.focus.drawn?'':' NOT DRAWN'):'nothing'):'')+(row.reach?' | each can be brought whole into view '+row.reach.every(c=>c.whole):'')+(r.at==='rest'&&row.restRoom!=null?' | at rest: '+row.restRoom+' px under the heading, the closed strip needs '+row.rowNeeds+(r.rowAway?', NOT SHOWN AT REST':', shown'):''):'',
    row.failures.length?'| FAIL '+row.failures.join(' ; '):'');
}
try{for(const [size,{width,height}] of sizes){
  const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const take=async(page,code,mode,state,withReach=false,expect=null)=>{const row={size,code,mode,state,expect,read:await page.evaluate(read),failures:[]};if(withReach&&row.read.strip)row.reach=await page.evaluate(reach);receipt.rows.push(row);judge(row);return row};
  // The sheet's heights by key, with no motion: Home raises, End rests (sheetPosition.ts keyed).
  const move=async(page,key)=>{const handle=page.locator('section[data-phone-sheet]>button').first();if(!await handle.count())return false;await handle.focus();await page.keyboard.press(key);await page.waitForTimeout(250);return true};
  // The sheet moves by its own motion when the strip is opened or closed by a tap: wait for it to stand still.
  const still=async page=>{await page.evaluate(()=>{window.__sheetTop=null});await page.waitForTimeout(150);await page.waitForFunction(()=>{const s=document.querySelector('section[data-phone-sheet]');const top=s.getBoundingClientRect().top;const was=window.__sheetTop;window.__sheetTop=top;return was===top&&!s.getAnimations().length},null,{polling:200,timeout:5000}).catch(()=>{});await page.waitForTimeout(100)};
  // Where the strip is not shown at rest: it cannot be tapped there. The handle raises the sheet to it, and so does the keyboard.
  const stripStatesAway=async(page,code,mode,tops)=>{
    const summary=page.locator('section[data-phone-sheet] [data-sheet-strip] summary').first();
    const shot=name=>page.screenshot({path:join(out,size+'-'+code+'-'+mode+'-'+name+'.png')});
    await shot('strip-not-shown-at-rest');
    // 1. Raised by the handle: the strip is whole; opened and closed there, the sheet stays raised.
    await move(page,'Home');await summary.tap();await still(page);await take(page,code,mode,'raised by the handle, then strip opened',true,{at:'raised',open:true,top:tops.raised});await shot('raised-then-opened');
    await summary.tap();await still(page);await take(page,code,mode,'strip closed, the handle had raised the sheet',true,{at:'raised',open:false,top:tops.raised});
    // 2. The handle lowers the sheet with the strip open: the strip closes and is not shown.
    await summary.tap();await still(page);await move(page,'End');await page.waitForTimeout(300);await take(page,code,mode,'strip open, then lowered by the handle',true,{at:'rest',open:false,top:tops.rest});
    // 3. The keyboard reaches the strip with the sheet at rest: Shift+Tab from the first control after the sheet. The sheet rises, the summary is whole.
    const after=await page.evaluate(()=>{const sheet=document.querySelector('section[data-phone-sheet]'),all=[...document.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex]')].filter(e=>e.tabIndex>=0&&!e.disabled&&e.getClientRects().length),next=all.find(e=>sheet.compareDocumentPosition(e)&Node.DOCUMENT_POSITION_FOLLOWING&&!sheet.contains(e));if(!next)return null;next.focus();return (next.getAttribute('aria-label')||next.textContent||'').trim().slice(0,40)});
    await page.keyboard.press('Shift+Tab');await still(page);
    const reached=await take(page,code,mode,'at rest, Shift+Tab from "'+after+'" after the sheet',true,{at:'raised',open:false,top:tops.raised,focus:'summary'});
    if(after==null)fail(reached,'the smoke found no control after the sheet to come back from');
    // 4. By key from there: Enter opens the strip, Enter closes it; the sheet, raised by the keyboard's coming, stays raised.
    await page.keyboard.press('Enter');await still(page);const opened=await take(page,code,mode,'strip opened by Enter on its summary',true,{at:'raised',open:true,top:tops.raised,focus:'summary'});
    // 5. The heading has given way there: Shift+Tab goes to the handle and the strip stays open.
    if(opened.read.headingAway){await page.keyboard.press('Shift+Tab');await still(page);await take(page,code,mode,'strip open and the heading away, then Shift+Tab to the handle',true,{at:'raised',open:true,top:tops.raised,focus:'handle'});await summary.focus()}
    await page.keyboard.press('Enter');await still(page);await take(page,code,mode,'strip closed by Enter',true,{at:'raised',open:false,top:tops.raised,focus:'summary'});
    // 6. A focus put on the summary at rest by a script, with no key before it: the sheet rises all the same.
    await page.evaluate(()=>document.querySelector('section[data-phone-sheet]>button').click());await still(page);await page.evaluate(()=>document.activeElement?.blur());
    await page.evaluate(()=>document.querySelector('section[data-phone-sheet] [data-sheet-strip] summary').focus());await still(page);
    await take(page,code,mode,'at rest, a focus put on the summary',true,{at:'raised',open:false,top:tops.raised,focus:'summary'});
    // 7. The focus inside the open strip, and the handle lowers the sheet without taking the focus: the strip closes
    // and is not shown, so the focus goes to the handle, whole in view; the sheet stays at rest (the lead, 2:37 AM MT).
    await summary.tap();await still(page);
    const inside=await page.evaluate(()=>{const b=document.querySelector('section[data-phone-sheet] [data-sheet-strip] details button');if(!b)return false;b.focus({preventScroll:true});const on=document.activeElement===b;document.querySelector('section[data-phone-sheet]>button').click();return on});
    await still(page);await page.waitForTimeout(300);const lowered=await take(page,code,mode,'focus in the open strip, then lowered by the handle',true,{at:'rest',open:false,top:tops.rest,focus:'handle'});
    if(!inside)fail(lowered,'the smoke could not put the focus inside the open strip');
    await shot('lowered-focus-on-handle');
  };
  const stripStates=async(page,code,mode,tops,away=false)=>{
    const summary=page.locator('section[data-phone-sheet] [data-sheet-strip] summary').first();if(!await summary.count())return;
    if(away)return stripStatesAway(page,code,mode,tops);
    const shot=name=>page.screenshot({path:join(out,size+'-'+code+'-'+mode+'-'+name+'.png')});
    // 1. From rest: opening the strip raises the sheet; closing it returns the sheet to rest.
    await move(page,'End');await summary.tap();await still(page);await take(page,code,mode,'strip opened from rest',true,{at:'raised',open:true,top:tops.raised});await shot('opened-from-rest');
    await summary.tap();await still(page);await take(page,code,mode,'strip closed again',true,{at:'rest',open:false,top:tops.rest});
    // 2. The visitor raised the sheet first: it stays raised when the strip is opened and when it is closed.
    await move(page,'Home');await summary.tap();await still(page);await take(page,code,mode,'raised by the handle, then strip opened',true,{at:'raised',open:true,top:tops.raised});
    await summary.tap();await still(page);await take(page,code,mode,'strip closed, the handle had raised the sheet',true,{at:'raised',open:false,top:tops.raised});
    // 3. The handle lowers the sheet with the strip open: the strip closes, so no control is left cut at rest.
    await move(page,'End');await summary.tap();await still(page);await move(page,'End');await page.waitForTimeout(300);await take(page,code,mode,'strip open, then lowered by the handle',true,{at:'rest',open:false,top:tops.rest});await shot('lowered-with-strip-open');
    // 4. By key: Enter on the summary opens the strip and raises the sheet, the focus stays on the summary.
    await summary.focus();await page.keyboard.press('Enter');await still(page);
    const row=await take(page,code,mode,'strip opened by Enter on its summary',true,{at:'raised',open:true,top:tops.raised});
    row.focusOnSummary=await page.evaluate(()=>document.activeElement?.tagName==='SUMMARY');if(!row.focusOnSummary)fail(row,'the focus left the summary');
    await page.keyboard.press('Enter');await still(page);await take(page,code,mode,'strip closed by Enter',true,{at:'rest',open:false,top:tops.rest});
    // 5. The focus is inside the open strip and the handle lowers the sheet without taking the focus (a browser
    // that does not focus a button on a tap): the strip closes and the focus goes to the strip's summary.
    await move(page,'End');await summary.tap();await still(page);
    const inside=await page.evaluate(()=>{const b=document.querySelector('section[data-phone-sheet] [data-sheet-strip] details button');if(!b)return false;b.focus({preventScroll:true});const on=document.activeElement===b;document.querySelector('section[data-phone-sheet]>button').click();return on});
    await still(page);const lowered=await take(page,code,mode,'focus in the open strip, then lowered by the handle',true,{at:'rest',open:false,top:tops.rest,focus:'summary'});
    if(!inside)fail(lowered,'the smoke could not put the focus inside the open strip');
    // 6. The keyboard's focus goes from the open strip's summary back into the sheet's own box: the strip closes,
    // the sheet stays raised and the focused thing is whole in view.
    await move(page,'End');await summary.focus();await page.keyboard.press('Enter');await still(page);
    // Where the heading has given way the sheet's own box is not drawn and takes no focus: Shift+Tab goes to the handle, the strip stays open.
    const gone=await page.evaluate(()=>document.querySelector('section[data-phone-sheet]').dataset.sheetHeading==='away');
    await page.keyboard.press('Shift+Tab');await still(page);
    if(gone)await take(page,code,mode,'strip open and the heading away, then Shift+Tab to the handle',true,{at:'raised',open:true,top:tops.raised,focus:'handle'});
    else await take(page,code,mode,'strip open, then Shift+Tab into the sheet',true,{at:'raised',open:false,top:tops.raised,focus:'body'});
    await move(page,'End');
  };
  if(part!=='guided')for(const s of [...screens].sort((a,b)=>(b.code==='HO-3')-(a.code==='HO-3'))){ // HO-3 first.
    const page=await context.newPage(),errors=[];page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(String(e).slice(0,300)));
    await page.goto(site.base+address(s),{waitUntil:'domcontentloaded'});await page.locator('main[data-screen="'+s.code+'"]').waitFor();
    await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor().catch(()=>{});await page.waitForTimeout(500);
    const first=await take(page,s.code,'plain','arrival',true);
    if(s.code==='HO-3')await page.screenshot({path:join(out,size+'-HO-3-plain-arrival.png')});
    if(first.read.handle){
      await move(page,'Home');const up=await take(page,s.code,'plain','raised',true);
      await move(page,'End');const down=await take(page,s.code,'plain','rest',true);
      if(first.read.strip)await stripStates(page,s.code,'plain',{raised:up.read.sheet[1],rest:down.read.sheet[1]},down.read.rowAway);
    }
    if(errors.length){const row=receipt.rows.at(-1);fail(row,'page errors: '+errors.join(' | '));console.log('  FAIL',size,s.code,'page errors',errors.join(' | '))}
    await page.close();
  }
  if(part!=='plain'){ // The guided case, from the cases screen through every screen it plays.
    const page=await context.newPage(),errors=[],seen=[];page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(String(e).slice(0,300)));
    await page.goto(site.base+cfg.routes.app+'cases/?studyFrame=19');await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();
    await page.getByRole('button',{name:/Play the case/}).tap();await page.locator('aside[aria-label="Guided case"]').waitFor();
    const began=Date.now();let last=null;
    while(Date.now()-began<guidedMs){
      const code=await page.locator('main[data-screen]').getAttribute('data-screen').catch(()=>null);
      if(code&&code!==last){last=code;seen.push(code);
        if(only&&!only.includes(code))continue;
        if(code==='HO-3'){ // Stop the clock here: this is the screen with the strip.
          await page.getByRole('button',{name:'Pause',exact:true}).tap();await page.getByRole('button',{name:'Resume',exact:true}).waitFor();await page.waitForTimeout(500);
          const row=await take(page,code,'guided','arrival, paused',true);row.afterMs=Date.now()-began;await page.screenshot({path:join(out,size+'-HO-3-guided-arrival.png')});
          if(row.read.handle){await move(page,'Home');const up=await take(page,code,'guided','raised',true);await move(page,'End');const down=await take(page,code,'guided','rest',true);if(row.read.strip)await stripStates(page,code,'guided',{raised:up.read.sheet[1],rest:down.read.sheet[1]},down.read.rowAway)}
          break;
        }
        await page.waitForTimeout(600);
        if(await page.locator('main[data-screen]').getAttribute('data-screen').catch(()=>null)===code)await take(page,code,'guided','playing',true);
      }
      await page.waitForTimeout(150);
    }
    const missed=guided.filter(c=>!seen.includes(c)&&(!only||only.includes(c)));
    console.log(size,'guided: screens played',seen.join(' '),missed.length?'| NOT SEEN '+missed.join(' '):'');
    if(missed.length)receipt.failures.push(size+' guided: not seen '+missed.join(' '));
    if(errors.length)receipt.failures.push(size+' guided: page errors '+errors.join(' | '));
    receipt[size+'Guided']={seen,missed,errors};
    await page.close();
  }
  await context.close();
}}finally{
  writeFileSync(join(out,'strip-receipt.json'),JSON.stringify(receipt,null,1));
  await browser.close();await site.close();
}
const sheets=receipt.rows.filter(r=>r.read.sheet),plain=sheets.filter(r=>r.mode==='plain'),on=plain.filter(r=>Math.abs(r.read.sheet[3]-r.read.window[1])<=0.5);
console.log('plain readings with a sheet: '+plain.length+'; the sheet\'s bottom on the window\'s bottom in '+on.length+'. Readings with no sheet: '+receipt.rows.filter(r=>!r.read.sheet).map(r=>r.size+' '+r.code+' '+r.mode).join(', '));
console.log(receipt.failures.length?receipt.failures.length+' failures':'no failures');
process.exitCode=receipt.failures.length?1:0;
