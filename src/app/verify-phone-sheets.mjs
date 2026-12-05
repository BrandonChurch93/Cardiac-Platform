// The smoke for the phone and tablet room. Real heart, frozen on one beat frame;
// one local Chromium process, one page at a time.
//   node src/app/verify-phone-sheets.mjs <a private directory for the pictures and the receipt>
// It reads the built site (smoke-server.mjs; PRIORBEAT_SERVE=dev for the development server), and writes nothing
// into the repository. (While the Workspace branch and the config keys were not
// yet in the tree it previewed both in memory; the receipt's "preview" field says
// whether it had to, and it no longer has to.)
import {createServer} from 'vite';
import {serve} from './smoke-server.mjs';
import {chromium} from 'playwright-core';
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {execFileSync} from 'node:child_process';
const out=process.argv[2];
if(!out)throw Error('Provide a private evidence directory');
mkdirSync(out,{recursive:true});
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8'));
const codes=(process.env.SCREENS??'FI-4,PL-2,PL-4,TW-3,HO-3,IN-1,PO-1,SY-3').split(',');
const sizes=['phone','tablet'].filter(n=>!process.env.SIZES||process.env.SIZES.split(',').includes(n)).map(n=>[n,cfg.layout.sizes[n]]);
const demo=cfg.cases.list.find(p=>p.id===cfg.cases.demoCase);
const address=code=>{const s=cfg.screens.find(x=>x.code===code);return cfg.routes.app+(s.case?s.address.replace('{case}',demo.slug):s.address)};

// The preview: what the agreed branch in Workspace.tsx and the three config keys will be.
const preview={workspace:false,keys:[]};
const wanted={sheetRestTopShare:0.749,heartAimShare:0.416,heartMinShare:{phone:0.229,tablet:0.268}};
const branch=`
  if(band==='sheet'&&!isList){
    const __views=p&&s.group==='FI'?[['Rhythm','FI-4'],['Flow','FI-7'],['Structure','FI-9']].filter(([,code])=>p.screens.includes(code)).map(([label,code])=>({label,href:screenPath(code,p),current:label.toLowerCase()===s.view})):[];
    const __stages=navStage.flatMap(([label,group])=>{const link=group==='IN'?byCode('IN-2'):screens.find(x=>chosen.screens.includes(x.code)&&(x.group===group||(group==='HO'&&x.group==='PO')));return link?[{label,href:screenPath(link.code,link.case?chosen:undefined),current:label===lit}]:[]});
    const __panel=leftShown?(wave?<Layers layout={leftShown}/>:<aside className={css.leftWing} {...leftShown}><div className={css.eyebrow}>Workspace views</div><div className={css.wingHeading}>{sentence(s.view??groupTitles[s.group])}</div><div className={css.navList}>{groupLinks.map(x=><a href={target(x)} key={x.code} aria-current={x.code===s.code?'page':undefined}><i aria-hidden="true"/><span>{sentence(x.name.split(': ').at(-1)!)}</span></a>)}</div></aside>):rightShown?(wave?<Findings patient={p!} layout={rightShown}/>:working?<SessionPanel screen={s} layout={rightShown}/>:<RecordPane key={s.code+(p?.slug??'')} screen={s} patient={p} layout={rightShown}/>):null;
    return <__PhoneRoom screen={s} patient={p} stages={__stages} views={__views} group={groupTitles[s.group]} title={head}
      panelName={(leftShown?left:right).name} panel={__panel}
      chips={chips.filter(c=>!(wave&&c.id==='layers')).map(c=>({id:c.id,name:(c.id===left.id?left:right).name,marker:marker(c),open:()=>setStack(raise(stack,c.id))}))}
      layers={wave?__layerNames.map((name,i)=>({name,icon:<__LayerIcon n={i}/>})):[]} trace={__schematic}
      previous={{href:prev?target(prev):screenPath('IN-2'),label:prev?prev.name:'Cases'}}
      next={{href:s.code==='IN-1'?screenPath('IN-2'):next?target(next):screenPath('IN-2'),label:s.code==='IN-1'?'Enter workspace':next?next.name:'Return to cases'}}
      limits={needsLimits?screenPath('SY-1',p):undefined} tools={tools?<SessionTools screen={s} inPanel/>:null} slot={slot} open={open}/>;
  }
`;
const plugin={name:'phone-room-preview',enforce:'pre',transform(code,id){
  const file=id.split('?')[0];
  if(file.endsWith('/config/showcase.json')){
    const json=JSON.parse(code);
    for(const [k,v] of Object.entries(wanted))if(!(k in json.layout.phone)){json.layout.phone[k]=v;if(!preview.keys.includes(k))preview.keys.push(k)}
    return preview.keys.length?{code:JSON.stringify(json),map:null}:null;
  }
  if(file.endsWith('/src/app/Wave.tsx')&&!/export const layerNames/.test(code))
    return {code:code.replace('const layerNames=','export const layerNames=').replace('function LayerIcon(','export function LayerIcon(').replace('const schematic=','export const schematic='),map:null};
  if(file.endsWith('/src/app/Workspace.tsx')&&!code.includes('PhoneRoom')){
    preview.workspace=true;
    const at=code.lastIndexOf('  return <>');
    return {code:"import {PhoneRoom as __PhoneRoom} from './PhoneRoom';import {layerNames as __layerNames,LayerIcon as __LayerIcon,schematic as __schematic} from './Wave';\n"+code.slice(0,at)+branch+code.slice(at),map:null};
  }
  return null;
}};
const site=await serve(undefined,[plugin]);
// heartFit.ts is loaded through a server of its own where the page is read from the build.
const loader=site.vite??await createServer({server:{middlewareMode:true},appType:'custom',logLevel:'warn'});
const chrome=process.env.CARDIAC_CHROME??(existsSync('/opt/pplx-chromium/chrome')?'/opt/pplx-chromium/chrome':homedir()+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const base=site.base;
const receipt={served:site.kind,failures:0,revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),dirty:execFileSync('git',['status','--short'],{encoding:'utf8'}).trim().split('\n').filter(Boolean),browser:browser.version(),preview,keys:{...cfg.layout.phone,...wanted,minTouchPx:cfg.layout.minTouchPx},rows:[]};

const measure_=(await loader.ssrLoadModule('/src/app/heartFit.ts')).heartMeasure;
// Everything measured in the page, in CSS px in the window.
const m_chipNotice=m=>m.notices.some(n=>m.chips.includes(n.words));
function measure(){
  const box=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {left:+r.left.toFixed(1),top:+r.top.toFixed(1),right:+r.right.toFixed(1),bottom:+r.bottom.toFixed(1),width:+r.width.toFixed(1),height:+r.height.toFixed(1)}};
  const q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
  const host=q('#priorbeat-heart'),read=host?.priorbeatReadout?.();
  const head=q('[data-phone-head]'),sheet=q('[data-phone-sheet]'),beat=q('[data-beat-line]'),marks=q('[data-layer-marks]'),slot=q('[data-heart-slot]');
  const H=innerHeight,W=innerWidth,outline=read?.heart.outline??null;
  const targets=all('[data-phone-head] :is(a,button)').map(e=>({name:e.getAttribute('aria-label')||e.textContent.trim(),...box(e)}));
  const overlaps=[];
  for(let i=0;i<targets.length;i++)for(let j=i+1;j<targets.length;j++){const a=targets[i],b=targets[j];
    const x=Math.min(a.right,b.right)-Math.max(a.left,b.left),y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(x>0.5&&y>0.5)overlaps.push([a.name,b.name,+x.toFixed(1),+y.toFixed(1)])}
  const whole=e=>{if(!e)return null;const r=e.getBoundingClientRect();return e.scrollWidth<=e.clientWidth+1&&r.left>=0&&r.right<=W+0.5&&getComputedStyle(e).textOverflow!=='ellipsis'};
  const inView=b=>!!b&&b.top>=0&&b.bottom<=H+0.5&&b.left>=0&&b.right<=W+0.5;
  const sb=box(sheet),bb=box(beat),hb=box(head);
  // What scrolls inside the sheet's body is not judged here, and nor is what a closed <details> keeps a box
  // for and does not draw (checkVisibility tells). The sheet's last row and what it shows are judged.
  const below=all('[data-phone-room] *').filter(e=>!e.closest('[data-sheet-body]')&&(e.checkVisibility?.()??true)&&!e.closest('#priorbeat-heart')&&!e.closest('figure')).map(e=>({e,r:e.getBoundingClientRect()})).filter(({r})=>r.height>0&&r.bottom>H+0.5).map(({e})=>e.tagName+'.'+String(e.className).slice(0,30));
  const texts=all('[data-phone-room] *').filter(e=>[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&e.getClientRects().length&&!e.closest('[class*="_sr_"]'));
  const sizesPx=texts.map(e=>parseFloat(getComputedStyle(e).fontSize)),probe=document.createElement('i');probe.style.cssText='position:absolute;width:var(--text-min)';q('[data-phone-room]').append(probe);const floor=parseFloat(getComputedStyle(probe).width)||null;probe.remove();
  return {
    window:[W,H],documentHeight:document.documentElement.scrollHeight,bodyHeight:document.body.scrollHeight,
    headEnds:hb?.bottom??null,headRows:head?.getAttribute('data-phone-head'),
    viewsRowTop:box(q('[data-head-views]'))?.top??null,stagesRowTop:box(q('[data-phone-head] nav'))?.top??null,
    nameWhole:whole(q('[data-head-name]')),name:q('[data-head-name]')?.textContent??null,caseWhole:whole(q('[data-head-case]')),caseNumber:q('[data-head-case]')?.textContent??null,
    row1:{brand:box(q('[data-phone-head] a'))?.width,index:box(q('[data-phone-head] button'))?.width,who:box(q('[data-head-name]')?.parentElement??q('[data-phone-head] :is([data-layout-role=notice],[data-layout-role=chip])'))?.width,name:box(q('[data-head-name]'))?.width,caseLine:box(q('[data-head-case]')?.parentElement)?.width},
    headTargets:targets.map(t=>[t.name,t.width,t.height]),headTargetsUnderTouch:targets.filter(t=>t.width<44-0.5||t.height<44-0.5).map(t=>t.name),headOverlaps:overlaps,
    outline,outlineHeight:outline?+(outline[3]-outline[1]).toFixed(1):null,outlineShare:outline?+((outline[3]-outline[1])/H).toFixed(4):null,
    outlineTopShare:outline?+(outline[1]/H).toFixed(4):null,outlineBottomShare:outline?+(outline[3]/H).toFixed(4):null,
    canvas:read?.canvas.cssBox??null,slot:box(slot),
    // The two figures heartFit.ts keeps as constants, as measured here.
    outlineOverCanvas:outline&&read.canvas.cssBox?+((outline[3]-outline[1])/read.canvas.cssBox[3]).toFixed(4):null,
    middleBelowCanvasMiddle:outline&&read.canvas.cssBox?+(((outline[1]+outline[3])/2-(read.canvas.cssBox[1]+read.canvas.cssBox[3]/2))/read.canvas.cssBox[3]).toFixed(4):null,
    outlineWidthOverHeight:outline?+((outline[2]-outline[0])/(outline[3]-outline[1])).toFixed(4):null,
    outlineInSlot:outline&&slot?[+(outline[0]-box(slot).left).toFixed(1),+(outline[1]-box(slot).top).toFixed(1),+(box(slot).right-outline[2]).toFixed(1),+(box(slot).bottom-outline[3]).toFixed(1)]:null,
    outlineClearOfHead:outline&&hb?outline[1]>=hb.bottom-0.5:null,outlineClearOfSheet:outline&&sb?outline[3]<=sb.top+0.5:null,
    outlineClearOfChips:outline?all('[data-phone-room] [data-layout-role=chip][data-layout-opened]').every(c=>{const r=c.getBoundingClientRect();return r.bottom<=outline[1]||r.left>=outline[2]||r.right<=outline[0]||r.top>=outline[3]}):null,
    chips:all('[data-phone-room] [data-layout-role=chip]').map(c=>c.textContent.trim()),
    // The notice ("Demo data") is read by its own marker; it is no chip. Whole in the first view, never under the sheet, nothing over it.
    notices:all('[data-phone-room] [data-layout-role=notice]').map(n=>{const r=n.getBoundingClientRect(),t=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);
      return {words:n.textContent.trim(),box:[r.left,r.top,r.right,r.bottom].map(v=>+v.toFixed(1)),wholeInView:r.width>0&&r.height>0&&r.left>=-0.5&&r.top>=-0.5&&r.right<=W+0.5&&r.bottom<=H+0.5,clearOfSheet:!sb||r.bottom<=sb.top+0.5,onTop:!!t&&(t===n||n.contains(t))}}),
    sheetAt:sheet?.getAttribute('data-sheet-at'),sheetTop:sb?.top??null,sheetTopShare:sb?+(sb.top/H).toFixed(4):null,sheetBottom:sb?.bottom??null,
    beat:bb,beatWholeInView:inView(bb)&&(!sb||sheet.getAttribute('data-sheet-at')==='raised'||bb.bottom<=sb.top+0.5),beatRate:q('[data-beat-rate]')?.textContent??null,
    marks:box(marks),markCount:marks?marks.children.length:0,markNames:marks?[...marks.children].map(b=>b.textContent.trim()):[],
    marksWhole:marks?[...marks.children].every(b=>{const r=b.getBoundingClientRect();return r.width>=44-0.5&&r.height>=44-0.5&&b.scrollWidth<=b.clientWidth+1}):null,
    belowWindow:below,textFloor:floor,smallestText:sizesPx.length?Math.min(...sizesPx):null,
    footLineInSheet:!!q('[data-phone-sheet] [data-foot-line]'),h1:all('h1').map(h=>h.textContent),
  };
}
const shot=async(page,name)=>page.screenshot({path:join(out,name+'.png')});
try{
  for(const [size,{width,height}] of sizes){
    const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
    for(const code of codes){
      const page=await context.newPage(),row={size,code,errors:[]};
      page.on('pageerror',e=>row.errors.push(String(e).slice(0,300)));
      await page.goto(base+address(code)+'?studyFrame=19');
      await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();
      // The scene sizes and draws on the frames after its box is laid out.
      await page.waitForTimeout(600);
      row.rest=await page.evaluate(measure);
      await shot(page,size+'-'+code+'-rest');
      // The keyboard pass of the handle.
      const handle=page.locator('[data-phone-sheet]>button'),state=async()=>({at:await page.locator('[data-phone-sheet]').getAttribute('data-sheet-at'),expanded:await handle.getAttribute('aria-expanded'),top:await page.locator('[data-phone-sheet]').evaluate(e=>+e.getBoundingClientRect().top.toFixed(1))});
      const keys=[];
      await handle.focus();
      // Reached by Tab like any control: the focus ring shows only for keyboard focus.
      await page.keyboard.press('Shift+Tab');await page.keyboard.press('Tab');
      keys.push(['focus',await handle.evaluate(e=>({focused:document.activeElement===e,ring:e.matches(':focus-visible'),outline:getComputedStyle(e).outlineStyle+' '+getComputedStyle(e).outlineWidth,name:e.getAttribute('aria-label')}))]);
      for(const k of ['Enter','Escape','Space','ArrowDown','ArrowUp','End','Home','Enter']){await page.keyboard.press(k);keys.push([k,await state()])}
      row.keyboard=keys;
      await page.keyboard.press('Home');
      row.raised=await page.evaluate(measure);
      await shot(page,size+'-'+code+'-raised');
      await page.keyboard.press('End');
      // The drag: the handle follows the hand, then settles on the nearer position.
      const hb=await handle.boundingBox(),x=hb.x+hb.width/2,y=hb.y+hb.height/2,travel=row.rest.sheetTop-row.raised.sheetTop;
      await page.mouse.move(x,y);await page.mouse.down();
      for(let i=1;i<=8;i++){await page.mouse.move(x,y-travel*0.8*i/8);await page.waitForTimeout(16)}
      const mid=await state();await page.waitForTimeout(400);await page.mouse.up();await page.waitForTimeout(900);
      const upEnd=await state();
      const hb2=await handle.boundingBox(),y2=hb2.y+hb2.height/2;
      await page.mouse.move(x,y2);await page.mouse.down();
      for(let i=1;i<=8;i++){await page.mouse.move(x,y2+travel*0.3*i/8);await page.waitForTimeout(16)}
      await page.waitForTimeout(400);await page.mouse.up();await page.waitForTimeout(900);
      const shortEnd=await state();
      await page.mouse.click(x,y2);await page.waitForTimeout(900);const tapped=await state();
      row.drag={travel:+travel.toFixed(1),draggedUp:+(travel*0.8).toFixed(1),midTop:mid.top,followsHand:Math.abs(mid.top-(row.rest.sheetTop-travel*0.8))<=1.5,afterLongDragUp:upEnd,afterShortDragDown:shortEnd,afterPress:tapped};
      row.afterAll={documentHeight:await page.evaluate(()=>document.documentElement.scrollHeight),scrollY:await page.evaluate(()=>scrollY)};
      // What must hold. Each failure is one plain line in the receipt and on the console.
      const r0=row.rest,fail=[];
      const share=cfg.layout.phone,least=share.heartMinShare?.[size]??wanted.heartMinShare[size];
      if(r0.documentHeight>r0.window[1])fail.push('the page is '+r0.documentHeight+' px long in a window of '+r0.window[1]);
      if(row.afterAll.documentHeight>r0.window[1])fail.push('the page grew to '+row.afterAll.documentHeight+' px after the sheet was worked');
      if(r0.belowWindow.length)fail.push('below the window: '+r0.belowWindow.join(', '));
      if(!r0.beatWholeInView)fail.push('the bottom line is not whole in view with the sheet at rest');
      if(r0.outlineShare===null)fail.push('no outline in the readout');
      else{
        if(r0.outlineShare<least)fail.push('outline share '+r0.outlineShare+' is under the least, '+least);
        if(r0.outlineBottomShare>share.heartTopShare)fail.push('the outline ends at '+r0.outlineBottomShare+', below the heart line '+share.heartTopShare);
        if(!r0.outlineClearOfHead)fail.push('the outline is under the head');
        if(!r0.outlineClearOfChips)fail.push('the outline is under a chip');
        if(Math.abs(r0.outlineOverCanvas-measure_.outlineOverCanvas)>measure_.drift)fail.push('outline over canvas measured '+r0.outlineOverCanvas+', the constant is '+measure_.outlineOverCanvas);
        if(Math.abs(r0.middleBelowCanvasMiddle-measure_.middleBelowCanvasMiddle)>measure_.drift)fail.push('outline middle measured '+r0.middleBelowCanvasMiddle+', the constant is '+measure_.middleBelowCanvasMiddle);
      }
      if(Math.abs(r0.sheetTopShare-(share.sheetRestTopShare??wanted.sheetRestTopShare))>0.002)fail.push('the sheet rests at '+r0.sheetTopShare);
      if(Math.abs(row.raised.sheetTopShare-share.heartTopShare)>0.002)fail.push('the raised sheet is at '+row.raised.sheetTopShare);
      if(r0.nameWhole===false||r0.caseWhole===false)fail.push('the name or the case number is cut');
      if(r0.headTargetsUnderTouch.length)fail.push('head targets under the touch size: '+r0.headTargetsUnderTouch.join(', '));
      if(r0.headOverlaps.length)fail.push('head targets overlap: '+JSON.stringify(r0.headOverlaps));
      if(r0.textFloor&&r0.smallestText<r0.textFloor-0.01)fail.push('text of '+r0.smallestText+' px under the floor '+r0.textFloor);
      if(r0.h1.length!==1)fail.push(r0.h1.length+' h1 on the page');
      if(!row.drag.followsHand)fail.push('the sheet did not follow the hand: top '+row.drag.midTop);
      if(row.drag.afterLongDragUp.at!=='raised'||row.drag.afterShortDragDown.at!=='raised'||row.drag.afterPress.at!=='rest')fail.push('the drag or the press ended in the wrong position');
      const want=['raised','rest','raised','rest','raised','rest','raised','rest'];
      if(!row.keyboard[0][1].focused||!row.keyboard[0][1].ring)fail.push('the handle shows no keyboard focus');
      if(row.keyboard.slice(1).some(([,v],i)=>v.at!==want[i]))fail.push('the keyboard pass ended in the wrong position');
      if(!r0.notices.length)fail.push('no notice in the room');
      for(const [at,m] of [['at rest',r0],['raised',row.raised],['after the sheet was worked',row.afterAll]])for(const n of m.notices??[]){
        if(!n.wholeInView)fail.push('the notice "'+n.words+'" is not whole in view '+at+': '+JSON.stringify(n.box));
        if(!n.clearOfSheet||!n.onTop)fail.push('the notice "'+n.words+'" is under the sheet or under another thing '+at+': '+JSON.stringify(n.box));
      }
      if(m_chipNotice(r0))fail.push('a notice is counted among the chips: '+JSON.stringify(r0.chips));
      if(row.errors.length)fail.push('page errors: '+row.errors.join(' | '));
      row.failures=fail;receipt.failures+=fail.length;
      receipt.rows.push(row);
      const r=row.rest;
      console.log([size,code,'head ends',r.headEnds,'outline',JSON.stringify(r.outline?.map(n=>+n.toFixed(1))),'share',r.outlineShare,'doc',r.documentHeight+'/'+r.window[1],'sheet rest',r.sheetTop,'raised',row.raised.sheetTop,'beat whole',r.beatWholeInView,'outline/canvas',r.outlineOverCanvas,'middle',r.middleBelowCanvasMiddle,'in slot',JSON.stringify(r.outlineInSlot),'notice',JSON.stringify(r.notices.map(n=>[n.words,...n.box])),'notice whole, clear of the sheet, on top: at rest',r.notices.map(n=>n.wholeInView&&n.clearOfSheet&&n.onTop).join(),'raised',row.raised.notices.map(n=>n.wholeInView&&n.clearOfSheet&&n.onTop).join(),'errors',row.errors.length].join(' '));
      for(const f of row.failures)console.log('  FAIL '+f);
      await page.close();
    }
    await context.close();
    // Two more passes on the first screen of the list at this size: the handle
    // dragged by a finger, and the sheet worked with reduced motion asked for.
    const extra={size,code:codes[0],touch:null,reduced:null,failures:[]};
    for(const reduce of [false,true]){
      const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:reduce?'reduce':'no-preference'});
      const page=await ctx.newPage();
      await page.goto(base+address(codes[0])+'?studyFrame=19');
      await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();await page.waitForTimeout(600);
      const sheet=page.locator('[data-phone-sheet]'),handle=page.locator('[data-phone-sheet]>button');
      const state=async()=>({at:await sheet.getAttribute('data-sheet-at'),top:await sheet.evaluate(e=>+e.getBoundingClientRect().top.toFixed(1))});
      const rest=await state(),travel=height*(cfg.layout.phone.sheetRestTopShare-cfg.layout.phone.heartTopShare);
      if(!reduce){
        // A finger: touch points sent through the browser's own input, not a mouse.
        const cdp=await ctx.newCDPSession(page),hb=await handle.boundingBox(),x=Math.round(hb.x+hb.width/2),y=hb.y+hb.height/2;
        const touch=(type,yy)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:Math.round(yy),id:1}]});
        await touch('touchStart',y);
        for(let i=1;i<=8;i++){await touch('touchMove',y-travel*0.8*i/8);await page.waitForTimeout(16)}
        // The finger is still down. Read the sheet once it stands where the finger holds it: the same
        // top in two readings two drawn frames apart. (A reading a fixed 16 ms after the last move
        // caught the sheet one move behind when the machine was busy.)
        let mid=await state();
        for(let k=0;k<60;k++){await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const again=await state();if(again.top===mid.top)break;mid=again}await page.waitForTimeout(400);await touch('touchEnd');await page.waitForTimeout(900);
        const up=await state(),scrolled=await page.evaluate(()=>scrollY);
        const hb2=await handle.boundingBox(),y2=hb2.y+hb2.height/2;
        await touch('touchStart',y2);await page.waitForTimeout(50);await touch('touchEnd');await page.waitForTimeout(900);
        const tapped=await state();
        extra.touch={rest,travel:+travel.toFixed(1),midTop:mid.top,followsFinger:Math.abs(mid.top-(rest.top-Math.round(travel*0.8)))<=2,afterLongDragUp:up,afterTap:tapped,pageScrolled:scrolled};
        if(!extra.touch.followsFinger)extra.failures.push('the sheet does not follow the finger: top '+mid.top);
        if(up.at!=='raised'||tapped.at!=='rest')extra.failures.push('the finger drag or tap ended in the wrong position');
        if(scrolled)extra.failures.push('the page scrolled by '+scrolled+' px under the finger');
      }else{
        // Reduced motion: the sheet is at its new place at once and only fades.
        const hb=await handle.boundingBox();
        await page.mouse.click(hb.x+hb.width/2,hb.y+hb.height/2);
        const now=await sheet.evaluate(e=>({top:+e.getBoundingClientRect().top.toFixed(1),transition:e.style.transition,
          animations:e.getAnimations().map(a=>({duration:a.effect.getTiming().duration,properties:[...new Set(a.effect.getKeyframes().flatMap(k=>Object.keys(k).filter(n=>!['offset','easing','composite','computedOffset'].includes(n))))]}))}));
        await page.waitForTimeout(400);const after=await state();
        extra.reduced={asked:await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),rest,atOnce:now,after,fadeMs:cfg.motion.reduced.fadeMs};
        if(!extra.reduced.asked)extra.failures.push('reduced motion was not in force in the page');
        if(Math.abs(now.top-height*cfg.layout.phone.heartTopShare)>1)extra.failures.push('with reduced motion the sheet travels: top '+now.top+' right after the press');
        if(now.animations.length!==1||now.animations[0].duration!==cfg.motion.reduced.fadeMs||now.animations[0].properties.join()!=='opacity')extra.failures.push('with reduced motion the sheet does not fade for motion.reduced.fadeMs: '+JSON.stringify(now.animations));
        if(after.at!=='raised')extra.failures.push('with reduced motion the press did not raise the sheet');
      }
      await ctx.close();
    }
    (receipt.extra??=[]).push(extra);receipt.failures+=extra.failures.length;
    console.log([size,extra.code,'finger: mid top',extra.touch.midTop,'follows',extra.touch.followsFinger,'ends',extra.touch.afterLongDragUp.at,'tap',extra.touch.afterTap.at,'| reduced motion: top at once',extra.reduced.atOnce.top,'animations',JSON.stringify(extra.reduced.atOnce.animations)].join(' '));
    for(const f of extra.failures)console.log('  FAIL '+f);
  }
}finally{
  writeFileSync(join(out,'receipt.json'),JSON.stringify(receipt,null,1));
  await browser.close();await site.close();if(!site.vite)await loader.close();
}
console.log(receipt.failures?receipt.failures+' failures':'no failures');
if(receipt.failures)process.exitCode=1;
