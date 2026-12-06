// Every figure the sheet draws below the medium breakpoint, canvas or svg alike, read by its box
// from the build, at the phone and the tablet size (layout.sizes), on every screen: plain, and in
// the guided case on the screens it plays up to the last one where the plain pass found a figure.
// On TW-3 the figure is read twice, on arrival and again after "Open recorded review" is pressed
// (by a tap plain, by the guide's own cue in the guided case): the press gives the figure a control
// more, its tallest state on that screen.
//   node src/app/verify-phone-figures.mjs <new private directory> [screen codes|all] [plain|both]
// A figure is never taller than the sheet's body (the lead, 6:59 PM MT, 5 December 2026): the body
// is the box that scrolls with the sheet raised to its highest stop, the tallest window a visitor
// can give the figure, as far as it shows above the bottom safe inset. It fails when a figure's box
// is taller than that body less 1 px (a scroll rests on whole pixels and the figure's place in it
// has a fraction), and when a figure brought to the top of the raised body by a scroll is not whole
// between the body's top and that line. At rest a figure may be taller than the body and scrolls in
// it like any other content: nothing is judged of its height there.
// The picture's size does not change as the sheet moves: it fails when a figure's picture reads
// another width or height with the sheet at rest than with the sheet raised.
// The guided case (the lead, 8:34 PM MT, 5 December 2026): THE GUIDE'S BAR TAKES ROOM FROM THE
// SHEET'S WINDOW AND NEVER FROM WHAT THE SHEET HOLDS. In the same state the figure, its picture and
// every part of it are the same size under the guide as plain, within 0.5 px, and it fails where one
// is not. Under the bar a figure may be taller than the window: then the body scrolls, and it fails
// when a scroll does not bring the figure's top, or its foot, into the window. The plain height rule
// is not asked of the guided case, so the guided case is never read without the plain pass.
// Where a picture alone is taller than the window under the bar, the case is the lead's to rule and
// is not ruled (the lead, 10:18 PM MT, 5 December 2026). Until it is, it fails in words of its own
// ("not ruled: ...", with the two heights), counted with the failures, exit 1: a gate reads the exit
// code and nobody reads a line in a gate run. The receipt keeps the same lines in its forTheLead list.
// It fails when a sheet with a handle does not rise to its highest stop by the handle's Home key,
// when the page is longer than the window, when the page throws, when the guided case does not
// reach a screen where the plain pass found a figure, and when a whole pass over every screen at a
// size finds no figure at all (the smoke would then hold nothing).
// The insets: 34 px, as verify-phone-lit-row.mjs sets, and none.
import {chromium} from 'playwright-core';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {serve} from './smoke-server.mjs';
const out=process.argv[2];
if(!out)throw Error('Provide a private evidence directory');
if(existsSync(join(out,'figures-receipt.json')))throw Error('That directory holds a receipt already; give a new one');
mkdirSync(out,{recursive:true});
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8')),demo=cfg.cases.list.find(p=>p.id===cfg.cases.demoCase);
const only=process.argv[3]&&process.argv[3]!=='all'?process.argv[3].split(','):null,part=process.argv[4]??'both';
if(part!=='plain'&&part!=='both')throw Error('Say plain or both: the guided case is held against the plain pass');
// A second state of a screen's figure: what is pressed, what then stands in the sheet, and its name in the lines.
const pressed={'TW-3':{press:'[data-guide-target="open-review"]',then:'section[data-phone-sheet] figure label select',name:'after "Open recorded review"'}};
const sizes=['phone','tablet'].map(s=>[s,cfg.layout.sizes[s]]),screens=cfg.screens.filter(s=>!only||only.includes(s.code));
const address=s=>cfg.routes.app+(s.case?s.address.replace('{case}',demo.slug):s.address)+'?studyFrame=19';
const guided=cfg.guidedCase.steps.flatMap(s=>s.screens),guidedMs=(cfg.guidedCase.seconds+cfg.guidedCase.toleranceSeconds)*1000;
const site=await serve();
const chrome=process.env.CARDIAC_CHROME??(existsSync('/opt/pplx-chromium/chrome')?'/opt/pplx-chromium/chrome':homedir()+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const receipt={forTheLead:[],served:site.kind,revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),dirty:execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim(),browser:browser.version(),rows:[],failures:[]};
function read(){
  const sheet=document.querySelector('section[data-phone-sheet]'),body=sheet?.querySelector('[data-sheet-body]')??null,screen=document.querySelector('main[data-screen]')?.getAttribute('data-screen')??null;
  const doc=document.documentElement.scrollHeight,guide=document.querySelector('aside[aria-label="Guided case"]')?.getBoundingClientRect().top??null;
  if(!sheet||!body)return {screen,window:[innerWidth,innerHeight],doc,sheet:false,figures:[]};
  const probe=document.createElement('span');probe.style.paddingBottom='env(safe-area-inset-bottom,0px)';document.body.append(probe);const safe=parseFloat(getComputedStyle(probe).paddingBottom);probe.remove();
  const drawn=e=>e.getClientRects().length>0&&(e.checkVisibility?.({visibilityProperty:true})??true);
  const b=body.getBoundingClientRect(),edge=Math.min(b.bottom,innerHeight-safe,guide??Infinity);
  // Every figure in the sheet that is drawn, by its box, with the picture it holds.
  const figures=[...sheet.querySelectorAll('figure')].filter(drawn).map(f=>{const r=f.getBoundingClientRect(),picture=f.querySelector('canvas,svg'),p=picture?.getBoundingClientRect();
    return {name:(String(f.getAttribute('class')??'').match(/[A-Za-z][A-Za-z0-9]*/)??['figure'])[0]+(picture?' '+picture.tagName.toLowerCase():' with no picture'),inBody:body.contains(f),top:r.top,bottom:r.bottom,height:r.height,width:r.width,picture:p?[p.width,p.height]:null,
      // Every part the figure holds, by its box, in the order it is written.
      parts:[...f.children].filter(drawn).map(k=>{const q=k.getBoundingClientRect();return [k.tagName.toLowerCase(),q.width,q.height]})}});
  return {screen,window:[innerWidth,innerHeight],doc,sheet:true,handle:!!sheet.querySelector(':scope>button'),at:sheet.dataset.sheetAt??null,held:sheet.hasAttribute('data-sheet-held'),safe,guide,body:[b.top,b.bottom],edge,room:edge-b.top,scrolled:body.scrollTop,figures};
}
const n=v=>v==null?'none':String(+v.toFixed(2));
try{for(const [size,{width,height}] of sizes)for(const inset of [34,0]){
  const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'});
  const where=size+' inset '+inset,withFigure=[];let count=0;
  const named=row=>where+' '+row.code+' '+row.mode+(row.state?' '+row.state:'');
  const fail=(row,what)=>{row.failures.push(what);receipt.failures.push(named(row)+': '+what);console.log('  FAIL '+named(row)+': '+what)};
  const open=async()=>{const page=await context.newPage(),errors=[];page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(String(e).slice(0,300)));
    if(inset){const cdp=await context.newCDPSession(page);await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{bottom:inset,bottomMax:inset}})}
    return {page,errors}};
  const move=async(page,key)=>{await page.locator('section[data-phone-sheet]>button').first().focus();await page.keyboard.press(key);await page.waitForTimeout(250);
    await page.waitForFunction(()=>!document.querySelector('section[data-phone-sheet]').getAnimations().length,null,{timeout:5000}).catch(()=>{});await page.waitForTimeout(100)};
  // One screen as it stands: read at rest, raised by the handle's Home key, and lowered again.
  const take=async(page,code,mode,state='')=>{
    const row={size,inset,code,mode,state,rest:await page.evaluate(read),failures:[]};receipt.rows.push(row);
    const tag=code+'-'+mode+(state?'-'+state.replace(/[^A-Za-z]+/g,'-').replace(/^-|-$/g,'').toLowerCase():'');
    if(row.rest.screen!==code)fail(row,'the page shows '+row.rest.screen);
    if(row.rest.doc>height)fail(row,'the page is '+row.rest.doc+' px long in a window of '+height);
    if(!row.rest.sheet)return row;
    // A sheet with no handle has one stop: its body as it stands is the tallest a visitor can give the figure.
    if(row.rest.handle){await move(page,'Home');row.raised=await page.evaluate(read);
      if(row.raised.at!=='raised')fail(row,'the handle\'s Home key left the sheet at '+row.raised.at);}
    // Each figure in turn brought to the body's top by a scroll, and read where it then stands.
    row.shown=[];
    for(const i of (row.raised??row.rest).figures.keys()){
      await page.evaluate(i=>[...document.querySelectorAll('section[data-phone-sheet] figure')].filter(e=>e.getClientRects().length>0&&(e.checkVisibility?.({visibilityProperty:true})??true))[i].scrollIntoView({block:'start'}),i);
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      const now=await page.evaluate(read),shown={body:now.body,edge:now.edge,scrolled:now.scrolled,figure:now.figures[i]};row.shown.push(shown);
      if(!i)await page.screenshot({path:join(out,size+'-inset'+inset+'-'+tag+'-figure.png')});
      // Under the guide a figure may be taller than the window: its foot is then brought in by a scroll too.
      if(mode==='guided'){await page.evaluate(i=>[...document.querySelectorAll('section[data-phone-sheet] figure')].filter(e=>e.getClientRects().length>0&&(e.checkVisibility?.({visibilityProperty:true})??true))[i].scrollIntoView({block:'end'}),i);
        await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
        const low=await page.evaluate(read);shown.foot={body:low.body,edge:low.edge,scrolled:low.scrolled,figure:low.figures[i]};}
    }
    if(row.rest.handle){await page.evaluate(()=>{document.querySelector('[data-sheet-body]').scrollTop=0});await move(page,'End');row.lowered=await page.evaluate(read)}
    const up=row.raised??row.rest;
    // The same screen in the same state as the plain pass read it at this size and inset.
    const plain=mode==='guided'?receipt.rows.find(r=>r.size===size&&r.inset===inset&&r.code===code&&r.mode==='plain'&&r.state===state):null,plainUp=plain&&(plain.raised??plain.rest);
    if(mode==='guided'&&!plain)fail(row,'the plain pass did not read this screen in this state; the guided case is held against nothing');
    if(plainUp&&plainUp.figures.length!==up.figures.length)fail(row,'the sheet draws '+up.figures.length+' figures under the guide and '+plainUp.figures.length+' plain');
    for(const [i,f] of up.figures.entries()){count++;
      const was=row.rest.figures[i],same=p=>!!p&&!!f.picture&&Math.abs(p[0]-f.picture[0])<=0.01&&Math.abs(p[1]-f.picture[1])<=0.01;
      console.log(named(row)+': figure '+f.name+' '+n(f.height)+' px tall'+(f.picture?', picture '+n(f.picture[0])+' x '+n(f.picture[1])+(row.raised?' raised, '+(was?.picture?n(was.picture[0])+' x '+n(was.picture[1]):'none')+' at rest':''):'')+'; the '+(row.raised?'raised ':'')+'body '+n(up.body[0])+' to '+n(up.edge)+' shows '+n(up.room)+(f.inBody?'':' (the figure stands outside the box that scrolls)'));
      const shown=row.shown[i];
      if(mode==='guided'){
        // The bar takes room from the window, never from what the sheet holds: every size as the plain pass read it.
        const was=plainUp?.figures[i],near=(a,b)=>Math.abs(a-b)<=0.5;
        if(was){
          if(!near(f.height,was.height)||!near(f.width,was.width))fail(row,'the figure '+f.name+' is '+n(f.width)+' x '+n(f.height)+' under the guide and '+n(was.width)+' x '+n(was.height)+' plain');
          if(!!f.picture!==!!was.picture||f.picture&&(!near(f.picture[0],was.picture[0])||!near(f.picture[1],was.picture[1])))fail(row,'the picture of the figure '+f.name+' is '+(f.picture?n(f.picture[0])+' x '+n(f.picture[1]):'none')+' under the guide and '+(was.picture?n(was.picture[0])+' x '+n(was.picture[1]):'none')+' plain');
          if(f.parts.length!==was.parts.length)fail(row,'the figure '+f.name+' holds '+f.parts.length+' parts under the guide and '+was.parts.length+' plain');
          else for(const [j,[what,w,h]] of f.parts.entries()){const [,pw,ph]=was.parts[j];
            if(what!=='canvas'&&what!=='svg'&&(!near(w,pw)||!near(h,ph)))fail(row,'part '+(j+1)+' of the figure '+f.name+' (a '+what+') is '+n(w)+' x '+n(h)+' under the guide and '+n(pw)+' x '+n(ph)+' plain');}
        }
        // Taller than the window or not, a scroll shows its top and a scroll shows its foot; where it fits, it is whole at once.
        if(!shown.figure||shown.figure.top<shown.body[0]-0.5||shown.figure.top>shown.edge||f.height<=up.room&&shown.figure.bottom>shown.edge+0.5)fail(row,'the figure '+f.name+' brought to the body\'s top does not show its top'+(f.height<=up.room?' and foot':'')+': '+(shown.figure?n(shown.figure.top)+' to '+n(shown.figure.bottom):'not drawn')+', the body under the guide '+n(shown.body[0])+' to '+n(shown.edge)+', scrolled '+shown.scrolled);
        const foot=shown.foot;
        if(!foot?.figure||foot.figure.bottom>foot.edge+0.5||foot.figure.bottom<foot.body[0])fail(row,'the foot of the figure '+f.name+' is not brought into the window by a scroll: '+(foot?.figure?n(foot.figure.top)+' to '+n(foot.figure.bottom):'not drawn')+', the body under the guide '+n(foot?.body[0])+' to '+n(foot?.edge)+', scrolled '+foot?.scrolled);
        if(f.height>up.room)console.log('  under the guide the figure is '+n(f.height)+' px tall in a window of '+n(up.room)+': the body scrolls it, top at '+n(shown.figure?.top)+' scrolled '+shown.scrolled+', foot at '+n(foot?.figure?.bottom)+' scrolled '+foot?.scrolled);
        // Not ruled, so not passed in silence: a failure in its own words, and a line FOR THE LEAD in the receipt.
        if(f.picture&&f.picture[1]>up.room){const what='the picture alone is '+n(f.picture[1])+' px tall, the window under the bar '+n(up.room);
          receipt.forTheLead.push(named(row)+': '+what);fail(row,'not ruled: '+what+' (FOR THE LEAD)')}
      }else{
      if(f.height>up.room-1)fail(row,'the figure '+f.name+' is '+n(f.height)+' px tall; the '+(row.raised?'raised ':'')+'body shows '+n(up.room)+' px ('+n(up.body[0])+' to '+n(up.edge)+'), less 1 px is '+n(up.room-1));
      if(!shown.figure||shown.figure.top<shown.body[0]-0.5||shown.figure.bottom>shown.edge+0.5)fail(row,'the figure '+f.name+' brought to the body\'s top is not whole in view: '+(shown.figure?n(shown.figure.top)+' to '+n(shown.figure.bottom):'not drawn')+', the '+(row.raised?'raised ':'')+'body '+n(shown.body[0])+' to '+n(shown.edge)+', scrolled '+shown.scrolled);
      }
      if(row.raised&&f.picture&&!same(was?.picture))fail(row,'the picture of the figure '+f.name+' changes size as the sheet moves: '+(was?.picture?n(was.picture[0])+' x '+n(was.picture[1]):'none')+' at rest, '+n(f.picture[0])+' x '+n(f.picture[1])+' raised');
    }
    if(row.raised&&row.rest.figures.length!==row.raised.figures.length)fail(row,'the sheet draws '+row.rest.figures.length+' figures at rest and '+row.raised.figures.length+' raised');
    if(up.figures.length&&!withFigure.includes(code))withFigure.push(code);
    return row;
  };
  {
    for(const s of screens){
      const {page,errors}=await open();
      await page.goto(site.base+address(s),{waitUntil:'domcontentloaded'});await page.locator('main[data-screen="'+s.code+'"]').waitFor();
      await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor().catch(()=>{});await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(800);
      let row=await take(page,s.code,'plain');
      // The figure's second state on this screen: the press, as a visitor makes it, and the figure read again.
      const more=pressed[s.code];
      if(more&&row.rest.sheet){await page.locator(more.press).tap();
        const came=await page.locator(more.then).waitFor().then(()=>true,()=>false);await page.waitForTimeout(800);
        row=await take(page,s.code,'plain',more.name);if(!came)fail(row,'the press did not bring '+more.then);}
      if(errors.length)fail(row,'page errors: '+errors.join(' | '));
      await page.close();
    }
    console.log(where+' plain: '+count+' figures read in the sheets of '+(withFigure.join(' ')||'no screen'));
    if(!only&&!count)receipt.failures.push(where+' plain: no figure was read in any sheet; the smoke holds nothing there');
  }
  // The guided case, from the cases screen, each screen read with the clock stopped, as far as the last screen it
  // plays where the plain pass found a figure.
  const want=guided.filter(c=>(!only||only.includes(c))&&withFigure.includes(c));
  if(part!=='plain'&&want.length){
    const {page,errors}=await open(),seen=[];
    await page.goto(site.base+cfg.routes.app+'cases/?studyFrame=19');await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();
    await page.getByRole('button',{name:/Play the case/}).tap();await page.locator('aside[aria-label="Guided case"]').waitFor();
    const began=Date.now();let last=null,paused=0;
    while(Date.now()-began-paused<guidedMs&&!want.every(c=>seen.includes(c))){
      const code=await page.locator('main[data-screen]').getAttribute('data-screen').catch(()=>null);
      if(code&&code!==last){last=code;
        if(guided.includes(code)&&(!only||only.includes(code))){const from=Date.now();seen.push(code);
          await page.getByRole('button',{name:'Pause',exact:true}).tap();await page.getByRole('button',{name:'Resume',exact:true}).waitFor();await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(800);
          const row=await take(page,code,'guided');
          if(!row.rest.guide)fail(row,'no guide bar');
          await page.getByRole('button',{name:'Resume',exact:true}).tap();paused+=Date.now()-from;
          // The second state: the guide's own cue makes the press; the clock is stopped again once it has.
          const more=pressed[code];
          if(more){const came=await page.locator('main[data-screen="'+code+'"] '+more.then.replace('section[data-phone-sheet] ','')).waitFor({timeout:guidedMs}).then(()=>true,()=>false),again=Date.now();
            if(came){await page.getByRole('button',{name:'Pause',exact:true}).tap();await page.getByRole('button',{name:'Resume',exact:true}).waitFor();await page.waitForTimeout(800);
              const next=await take(page,code,'guided',more.name);if(!next.rest.guide)fail(next,'no guide bar');
              await page.getByRole('button',{name:'Resume',exact:true}).tap();paused+=Date.now()-again;}
            else receipt.failures.push(where+' '+code+' guided '+more.name+': the guide\'s cue did not bring '+more.then);}
          }
      }
      await page.waitForTimeout(150);
    }
    const missed=want.filter(c=>!seen.includes(c));
    console.log(where+' guided: screens read '+(seen.join(' ')||'none')+(missed.length?' | NOT SEEN '+missed.join(' '):''));
    if(missed.length)receipt.failures.push(where+' guided: not seen '+missed.join(' '));
    if(errors.length)receipt.failures.push(where+' guided: page errors '+errors.join(' | '));
    await page.close();
  }
  await context.close();
}}finally{
  writeFileSync(join(out,'figures-receipt.json'),JSON.stringify(receipt,null,1));
  await browser.close();await site.close();
}
if(receipt.forTheLead.length)console.log(receipt.forTheLead.length+' lines FOR THE LEAD, not ruled, each counted with the failures');
console.log(receipt.failures.length?receipt.failures.length+' failures':'no failures');
process.exitCode=receipt.failures.length?1:0;
