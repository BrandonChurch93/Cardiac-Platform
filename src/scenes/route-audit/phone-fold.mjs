// Native-viewport FI-4 contract. Only existing Playwright Chromium + sharp;
// no external service, OCR model, resizing, scrolling into view, or UI override.
import sharp from 'sharp';
export const shortPhone={width:375,height:667};
export const safeBottom=34;
// Holding still: a box is settled when every picture over a span of at least
// stillHoldMs shows it within stillPx of where the span began. The wait for
// that is bounded at stillLimitMs. A thing that stops for less than the span
// and moves again is not settled during its stop.
// The lead's figures, 4 December 2026, provisional, no kit source: the 250 ms
// here, and below the 100 ms a finger holds before it lifts and the 2 px of
// coast allowed.
export const stillPx=.1,stillHoldMs=250,stillLimitMs=5000;
export const strokeHoldMs=100,coastLimitPx=2;
export const provisional={settleHoldMs:stillHoldMs,strokeHoldMs,coastLimitPx,word:'provisional',source:'the lead, 4 December 2026, no kit source'};
// A picture is a real screenshot, so the browser has drawn between two readings.
// Returns the last two boxes [left,top,right,bottom] whether or not they agree.
export async function settleBox(page,target,{tolerance=stillPx,holdMs=stillHoldMs,limitMs=stillLimitMs,now=Date.now}={}){
  const read=async()=>{await page.screenshot({type:'png'});const box=await target.evaluate(e=>{const b=e.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom];});return {box,at:now()};};
  // since: the first picture of the run in which the box has not left its place.
  const began=now();let since=await read(),previous=since.box,last=since.box,pictures=1;
  do{const one=await read();previous=last;last=one.box;pictures++;
    if(!last.every((v,i)=>Math.abs(v-since.box[i])<=tolerance))since=one;
    else if(one.at-since.at>=holdMs)return {settled:true,box:last,lastTwoBoxes:[previous,last],pictures,waitedMs:now()-began,holdMs,heldMs:one.at-since.at};
  }while(now()-began<limitMs);
  return {settled:false,box:last,lastTwoBoxes:[previous,last],pictures,waitedMs:now()-began,holdMs,heldMs:now()-since.at};
}
// The third state of a row. A fault is a thing seen wrong; unproven is a thing
// the probe could not read. A row with either is not clean, and a sweep with
// any unproven row does not pass.
export const rowState=row=>row.faults.length?'fault':row.unproven?.length?'unproven':'clear';
// The sweep's figures, counted from the rows. Sets each row's state.
export function sweepFigures(rows,expected,errors){
  for(const r of rows)r.state=rowState(r);
  const captured=rows.filter(r=>r.png).length,clean=rows.filter(r=>r.state==='clear'&&r.png).length,unproven=rows.filter(r=>r.unproven?.length).length;
  return {captured,clean,unproven,passed:captured===expected&&clean===expected&&unproven===0&&errors.length===0};
}
export function unprovenEntry(check,after,still,{tolerance=stillPx,holdMs=stillHoldMs,limitMs=stillLimitMs}={}){
  return {check,after,reason:'The link\'s box did not hold within '+tolerance+' px over pictures spanning '+holdMs+' ms (provisional) in '+limitMs+' ms',lastTwoBoxes:still.lastTwoBoxes,pictures:still.pictures,waitedMs:still.waitedMs};
}
// A swipe after which the list stands further on than the finger went: the
// browser coasted, so what stood whole between two rest readings is not known.
export function coastEntry(check,after,still,strokePx,listMovedPx){
  return {check,after,reason:'The list moved '+listMovedPx+' px on a stroke of '+strokePx+' px, more than '+coastLimitPx+' px further (provisional): coast seen',
    lastTwoBoxes:still.lastTwoBoxes,pictures:still.pictures,waitedMs:still.waitedMs,strokePx,listMovedPx};
}
export async function startPhone(context,page){
  const cdp=await context.newCDPSession(page);
  await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{bottom:safeBottom,bottomMax:safeBottom,top:0,left:0,right:0}});
  return cdp;
}

// Serializable page function. Test the original boxes, not boxes after viewport
// intersection. Deliberately keep both layout boxes and every actual glyph line.
export function readFold({label,value}){
  const panel=document.querySelector('main[data-screen="FI-4"] section[aria-label="Wave findings"]');
  const pair=[...(panel?.querySelectorAll('dt')??[])].filter(el=>el.textContent.trim()===label);
  const dt=pair[0],dd=dt?.nextElementSibling, faults=[];
  const p=document.createElement('span');
  p.style.cssText='position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);';
  document.body.append(p);const cs=getComputedStyle(p),inset=['Top','Right','Bottom','Left'].map(k=>parseFloat(cs['padding'+k])||0);p.remove();
  const vv=visualViewport, safe={left:vv.offsetLeft+inset[3],top:vv.offsetTop+inset[0],right:vv.offsetLeft+vv.width-inset[1],bottom:vv.offsetTop+vv.height-inset[2]};
  const box=r=>({left:r.left,top:r.top,right:r.right,bottom:r.bottom});
  const inside=(a,b)=>a.left>=b.left-.01&&a.top>=b.top-.01&&a.right<=b.right+.01&&a.bottom<=b.bottom+.01;
  const brief=e=>e?e.tagName.toLowerCase()+(e.getAttribute('aria-label')?'['+e.getAttribute('aria-label')+']':''):'none';
  if(pair.length!==1||dd?.tagName!=='DD'||dd.textContent.trim()!==value)faults.push('Missing/mismatched semantic label/value pair');
  function member(el,kind){
    if(!el)return null;
    const r=box(el.getBoundingClientRect());const range=document.createRange();range.selectNodeContents(el);
    const lines=[...range.getClientRects()].filter(a=>a.width>0&&a.height>0).map(box);
    const all=[r,...lines],clips=[],blocked=[],hitPoints=[];
    let style=getComputedStyle(el);
    if(!lines.length||!el.checkVisibility({opacityProperty:true,visibilityProperty:true})||parseFloat(style.fontSize)<14)faults.push(kind+': absent, hidden or under 14 CSS px');
    if(!all.every(b=>inside(b,safe)))faults.push(kind+': original box extends outside initial safe viewport');
    for(let a=el;a;a=a.parentElement){const s=getComputedStyle(a);const R=a.getBoundingClientRect();
      const L=R.left+a.clientLeft,T=R.top+a.clientTop;
      const clipX=/^(hidden|clip|auto|scroll)$/.test(s.overflowX),clipY=/^(hidden|clip|auto|scroll)$/.test(s.overflowY);
      if((clipX&&all.some(b=>b.left<L-.5||b.right>L+a.clientWidth+.5))||(clipY&&all.some(b=>b.top<T-.5||b.bottom>T+a.clientHeight+.5)))clips.push(brief(a));
    }
    if(clips.length)faults.push(kind+': clipped by '+clips.join(', '));
    if(all.every(b=>inside(b,safe))){
      // Interior/edge samples plus the overlaps of other element bounds. Hit
      // testing their intersection catches a narrow cover between grid points.
      const points=new Map(),add=(x,y)=>{x=Math.floor(x);y=Math.floor(y);if(x>r.left&&x<r.right&&y>r.top&&y<r.bottom)points.set(x+':'+y,[x,y]);};
      for(const b of all)for(const fx of [.04,.3,.5,.7,.96])for(const fy of [.12,.5,.88])add(b.left+fx*(b.right-b.left),b.top+fy*(b.bottom-b.top));
      for(const other of document.querySelectorAll('body *')){if(other.contains(el)||el.contains(other))continue;
        const o=other.getBoundingClientRect(),l=Math.max(r.left,o.left),t=Math.max(r.top,o.top),R=Math.min(r.right,o.right),B=Math.min(r.bottom,o.bottom);
        if(R>l&&B>t)add((l+R)/2,(t+B)/2);
      }
      for(const [x,y] of points.values()){const top=document.elementFromPoint(x,y);if(!el.contains(top))blocked.push({x,y,by:brief(top)});hitPoints.push([x,y]);}
    }
    if(blocked.length)faults.push(kind+': content occluded at '+blocked.length+' interior points');
    return {text:el.textContent.trim(),box:r,lines,color:style.color,fontPx:parseFloat(style.fontSize),clips,blocked,hitPoints};
  }
  const term=member(dt,'label'),definition=member(dd,'value');
  return {faults,scrollY,layout:[innerWidth,innerHeight],visual:[vv.width,vv.height],screen:[screen.width,screen.height],scale:vv.scale,
    touchPoints:navigator.maxTouchPoints,insets:inset,safe,term,definition};
}

// Confirm actual native PNG contains text-colored ink in each full glyph line;
// a missing/blank readout must not pass merely because its DOM exists.
async function nativeInk(png,member){
  if(!member)return [];
  const m=await sharp(png).metadata(),target=member.color.match(/[\d.]+/g).slice(0,3).map(Number),result=[];
  for(const line of member.lines){
    const left=Math.floor(line.left),top=Math.floor(line.top),width=Math.ceil(line.right)-left,height=Math.ceil(line.bottom)-top;
    if(left<0||top<0||left+width>m.width||top+height>m.height||width<=0||height<=0){result.push({complete:false,ink:0});continue;}
    const buf=await sharp(png).extract({left,top,width,height}).removeAlpha().raw().toBuffer();let ink=0,background=0;
    for(let i=0;i<buf.length;i+=3){const d=Math.max(...target.map((v,j)=>Math.abs(buf[i+j]-v)));if(d<=55)ink++;if(d>=75)background++;}
    result.push({complete:true,ink,background,pixels:width*height});
  }return result;
}
// More strokes than any list here needs; a list that still moves after them is a fault of reach.
export const maxSwipes=40;
export async function touchTravel(page,cdp,minTouch,wait={}){
  const result={faults:[],unproven:[],settles:[],strokes:[],provisional,seen:[],swipes:0,openedModelLimits:false};
  const known=await page.locator('section[aria-label="Wave findings"] dt').allTextContents();
  const seen=new Set(), footer=page.locator('section[aria-label="Wave findings"] footer a').first();
  // A stroke ends still: the finger moves, holds, then lifts, so the browser
  // adds no coast. Its length is read from the page: the height of the rows'
  // window less the tallest thing that must stand whole in it, so nothing can
  // pass through the window between two rest readings without being whole at one.
  let action,stroke=null,before=null;
  for(let i=0;i<=maxSwipes;i++){
    // Before every reading, and so before the tap and after each swipe: the
    // link's own box must hold still. A sheet that is still rising, or a list
    // still coasting inside it, moves the link without moving the document.
    const after=i?'swipe '+i:'arrival',still=await settleBox(page,footer,wait);
    result.settles.push({after,settled:still.settled,box:still.box,pictures:still.pictures,waitedMs:still.waitedMs,holdMs:still.holdMs,heldMs:still.heldMs});
    if(!still.settled){result.unproven.push(unprovenEntry('FI-4 Model limits touch',after,still));break;}
    // Two pictures can agree for one instant while a thing turns round (seen in
    // a real browser on a link moving to and fro, whose turn fell between the two).
    // So one more picture is taken, the box is read again with the panel, and it
    // must still be the settled one. Without the picture the browser may not have
    // drawn again, and the second reading would repeat the first.
    await page.screenshot({type:'png'});
    const state=await page.evaluate(inset=>{
      const root=document.querySelector('section[aria-label="Wave findings"]'),view=visualViewport;
      function touchVisible(el){if(!el)return false;const b=el.getBoundingClientRect();
        return b.width>0&&b.height>0&&b.left>=0&&b.right<=view.width&&b.top>=0&&b.bottom<=view.height-inset&&el.contains(document.elementFromPoint((b.left+b.right)/2,(b.top+b.bottom)/2));}
      const pairs=[...root.querySelectorAll('dt')].filter(e=>touchVisible(e)&&touchVisible(e.nextElementSibling)).map(e=>e.textContent.trim());
      const el=root.querySelector('footer a'),b=el?.getBoundingClientRect();
      // The rows' window: the box the list scrolls in (the page itself if nothing nearer scrolls), cut at the safe bottom.
      let s=root;while(s&&!(s.scrollHeight>s.clientHeight+1&&/auto|scroll/.test(getComputedStyle(s).overflowY)))s=s.parentElement;
      const sb=s?.getBoundingClientRect(),top=s?Math.max(0,sb.top+s.clientTop):0,bottom=Math.min(s?sb.top+s.clientTop+s.clientHeight:view.height,view.height-inset);
      const tall=[...root.querySelectorAll('dt')].map(e=>{const row=e.parentElement.tagName==='DIV'?[e.parentElement]:[e,e.nextElementSibling],r=row.map(x=>x.getBoundingClientRect());
        return Math.max(...r.map(x=>x.bottom))-Math.min(...r.map(x=>x.top));});
      return {pairs,link:touchVisible(el)?{x:(b.left+b.right)/2,y:(b.top+b.bottom)/2,w:b.width,h:b.height}:null,box:b?[b.left,b.top,b.right,b.bottom]:null,y:scrollY,w:view.width,h:view.height,
        list:{at:s?s.scrollTop:scrollY,top,bottom,tallest:Math.max(0,...tall,b?b.height:0)}};
    },safeBottom);
    if(!state.box||state.box.some((v,k)=>Math.abs(v-still.box[k])>stillPx)){
      result.settles.at(-1).settled=false;
      result.unproven.push(unprovenEntry('FI-4 Model limits touch',after,{...still,lastTwoBoxes:[still.box,state.box]}));break;
    }
    // What the last stroke did, known only now that the list stands still again.
    if(stroke){
      const moved=+(state.list.at-before).toFixed(2);result.strokes.push({swipe:i,strokePx:stroke.px,listMovedPx:moved,heldMs:stroke.heldMs});
      if(moved-stroke.px>coastLimitPx){result.unproven.push(coastEntry('FI-4 Model limits touch',after,still,stroke.px,moved));break;}
    }
    for(const k of state.pairs)seen.add(k);
    if(state.link&&known.every(k=>seen.has(k.trim()))){
      // Tap the settled centre: the centre of the box that held still.
      const [l,t,r,d]=still.box;action={x:(l+r)/2,y:(t+d)/2,w:r-l,h:d-t};break;
    }
    // The list did not move on the last stroke: its end is reached, and nothing more can come into view.
    if(i===maxSwipes||(stroke&&Math.abs(state.list.at-before)<.5))break;
    const windowPx=state.list.bottom-state.list.top,px=Math.floor(windowPx-state.list.tallest);
    result.window={topPx:state.list.top,bottomPx:state.list.bottom,heightPx:+windowPx.toFixed(2),tallestRowPx:state.list.tallest,strokePx:px};
    if(px<1){result.faults.push('The rows\' window is '+result.window.heightPx+' px high and the tallest row '+state.list.tallest+' px: no stroke can bring each row whole into it');break;}
    const x=Math.floor(state.w*.53),from=Math.floor(state.list.bottom)-1,to=from-px;before=state.list.at;
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:from}]});
    for(let j=1;j<=9;j++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:Math.round(from+(to-from)*j/9)}]});await page.waitForTimeout(22);}
    // The finger holds where it stopped, then lifts.
    const held=Date.now();await page.waitForTimeout(strokeHoldMs);stroke={px,heldMs:Date.now()-held};
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});result.swipes++;
    // Let inertial scrolling settle before measuring the next safe viewport.
    await page.evaluate(()=>new Promise(resolve=>{let old=scrollY,stable=0,n=0;function one(){const t=scrollY;stable=Math.abs(old-t)<.1?stable+1:0;old=t;if(stable>=4||++n>60)resolve();else requestAnimationFrame(one);}requestAnimationFrame(one);}));
  }
  result.seen=[...seen];result.expected=known;
  // Nothing after an unsettled reading is known: no fault is written for it and no tap is made.
  if(result.unproven.length)return result;
  const missed=known.filter(k=>!seen.has(k.trim()));if(missed.length)result.faults.push('Unreached findings after touch scroll: '+missed.join(', '));
  if(!action)result.faults.push('Model limits not reachable through normal touch scrolling');
  else{
    result.target=action;if(action.w<minTouch-.01||action.h<minTouch-.01)result.faults.push('Model limits touch target smaller than configured minimum');
    if((await footer.innerText()).trim()!=='Model limits')result.faults.push('Wrong last action');
    // The settled centre: read from the box that held still in the last two pictures.
    await page.touchscreen.tap(action.x,action.y);
    result.openedModelLimits=await page.locator('main[data-screen="SY-1"]').isVisible();
    if(!result.openedModelLimits)result.faults.push('Real touch tap did not open Model limits');
    else {await page.goBack();await page.locator('main[data-screen="FI-4"]').waitFor();}
  }
  return result;
}
export async function checkFold(page,cdp,png,viewport,cfg){
  const c=cfg.cases.wren.channels[0],a=await page.evaluate(readFold,{label:c.name,value:c.length.value+' × '+c.width.value+' '+c.width.unit});
  if(a.scrollY!==0||a.scale!==1||[a.layout,a.visual,a.screen].some(s=>s[0]!==viewport.width||s[1]!==viewport.height)||a.touchPoints<1)a.faults.push('Not a true touch first viewport at requested dimensions');
  if(a.insets[2]!==safeBottom)a.faults.push('34px device safe inset not active');
  for(const [kind,m] of [['label',a.term],['value',a.definition]]){
    if(!m)continue;
    m.ink=await nativeInk(png,m);
    if(!m.ink.length||m.ink.some(x=>!x.complete||x.ink<10||x.background<10))a.faults.push(kind+': full glyph line is not evidenced in native screenshot');
    // Chromium's native hit test additionally checks pointer-events:none covers.
    let bad=null;
    for(const [x,y] of m.hitPoints){const {backendNodeId}=await cdp.send('DOM.getNodeForLocation',{x,y,ignorePointerEventsNone:true});
      const {object}=await cdp.send('DOM.resolveNode',{backendNodeId});
      const got=await cdp.send('Runtime.callFunctionOn',{objectId:object.objectId,functionDeclaration:'function(){const e=this.nodeType===1?this:this.parentElement;return e?.closest("dt,dd")?.textContent?.trim()??null;}',returnByValue:true});
      await cdp.send('Runtime.releaseObject',{objectId:object.objectId});
      if(got.result.value!==m.text){bad={x,y,hit:got.result.value??null};break;}
    }
    m.hitTest={points:m.hitPoints.length,paintedCover:bad};delete m.hitPoints;if(bad)a.faults.push(kind+': native hit-test found a covering element');
  }
  try {a.touch=await touchTravel(page,cdp,cfg.layout.minTouchPx);}
  catch(e){a.touch={faults:['Touch traversal: '+e.message.split('\n')[0]]};}
  a.faults.push(...a.touch.faults);a.unproven=a.touch.unproven??[];
  return a;
}
// One line for a reader of the run: the strokes, what the list did, and the
// waits, with the word provisional beside each figure that is the lead's.
export function touchLine(size,touch){
  const p=touch.provisional,w=touch.window;
  return size+' FI-4 touch: '+touch.swipes+' swipes'+(w?', stroke '+w.strokePx+' px (rows\' window '+w.heightPx+' px less tallest row '+w.tallestRowPx+' px)':'')+
    ', list moved ['+touch.strokes.map(s=>s.listMovedPx).join(', ')+'] px, finger held ['+touch.strokes.map(s=>s.heldMs).join(', ')+'] ms of '+p.strokeHoldMs+' ms ('+p.word+
    '), coast limit '+p.coastLimitPx+' px ('+p.word+'), settle holdMs '+p.settleHoldMs+' ('+p.word+') held ['+touch.settles.map(s=>s.heldMs).join(', ')+'] ms in ['+touch.settles.map(s=>s.pictures).join(', ')+'] pictures';
}
