// Built-page family gate. KEY_ROOM_DIST can point at a preserved comparison build.
import {chromium} from 'playwright-core';
import {readFileSync,statfsSync} from 'node:fs';
import {serveBuilt} from '../src/app/smoke-server.mjs';
const cfg=JSON.parse(readFileSync('config/showcase.json')),family=process.env.KEY_ROOM_FAMILY||'FI';
const all=cfg.screens.filter(s=>s.group===family).flatMap(s=>s.case?cfg.cases.list.filter(p=>p.screens.includes(s.code)&&!(p.slug==='c-0417'&&['FI-4','FI-1','HO-2'].includes(s.code))).map(p=>[s.code,p.slug]):[[s.code,'none']]);
const site=await serveBuilt(process.env.KEY_ROOM_DIST||'dist',!!process.env.KEY_ROOM_DIST);
const names=['first visible frame holds both inward turns','both panels rest at 16 degrees inward','hover does not change either panel pose','focus within does not change either panel pose','reduced motion keeps both signed turns under hover and focus'];
let browser,failed=false;
const refs=new Map(),touch=cfg.layout.minTouchPx;
const selector='main [data-key-side][data-key-role]',control='a[href],button,input:not([type=hidden]),select,textarea,summary';
// A sibling reads the real signed page, never an approximated second oracle.
async function reference(width,height){
 const id=width+'x'+height;if(refs.has(id))return refs.get(id);
 const p=await browser.newPage({viewport:{width,height}});await p.goto(site.base+cfg.routes.app+cfg.screens.find(s=>s.code==='FI-4').pattern.replace('{case}','c-0417')+'?studyFrame=19');
 await p.waitForFunction(()=>document.querySelector('#priorbeat-heart')?.priorbeatReadout?.()?.frame?.atRest);await p.evaluate(()=>document.fonts.ready);
 const ref=await p.evaluate(()=>{const host=document.querySelector('#priorbeat-heart'),env=host.priorbeatReadout().heart.envelope,c=host.querySelector('canvas').getBoundingClientRect();
  const a=document.querySelector('[data-slab=left]'),b=document.querySelector('[data-slab=right]');
  return{horizon:c.top+c.height/2,lens:parseFloat(getComputedStyle(a).getPropertyValue('--slab-lens')),matrices:{left:getComputedStyle(a).transform,right:getComputedStyle(b).transform},gaps:{left:env[0]-a.getBoundingClientRect().right,right:b.getBoundingClientRect().left-env[2]}}});
 await p.close();refs.set(id,ref);return ref;
}
async function geometry(page,ref){
 const read=await page.evaluate(({selector,control})=>{const root=document.querySelector('main'),host=document.querySelector('#priorbeat-heart'),env=host.priorbeatReadout().heart.envelope,c=host.querySelector('canvas').getBoundingClientRect(),row=root.querySelector('[data-key-row]');
 const panels=[...root.querySelectorAll(selector.replace('main ',''))].map(g=>{const r=g.getBoundingClientRect(),s=getComputedStyle(g),matrix=new DOMMatrixReadOnly(s.transform),side=g.dataset.keySide;
  return{role:g.dataset.keyRole,side,lens:parseFloat(s.getPropertyValue('--key-lens')),matrix:s.transform,matrixDistance:Math.abs(matrix.m13/matrix.m14),origin:s.transformOrigin,top:r.top,gap:side==='left'?env[0]-r.right:r.left-env[2]}});
 const controls=[...root.querySelectorAll(control)].filter(n=>n.closest('[data-key-side]')&&n.checkVisibility()&&n.getBoundingClientRect().height&&!n.disabled);
 window.keyRoomControls=controls;return{panels,horizon:c.top+c.height/2,shared:getComputedStyle(row).perspective,count:controls.length,headerGap:env[1]-document.querySelector('header[data-room]').getBoundingClientRect().bottom};
 },{selector,control});
 const cdp=await page.context().newCDPSession(page);
 for(const [i,side] of read.panels.entries()){
  const ob=(await cdp.send('Runtime.evaluate',{expression:'document.querySelectorAll('+JSON.stringify(selector)+')['+i+']'})).result.objectId;
  const q=side.quad=(await cdp.send('DOM.getBoxModel',{objectId:ob})).model.border;
  const l=q[7]-q[1],r=q[5]-q[3];side.ratio=side.side==='left'?r/l:l/r;
  side.hingeHorizon=q[side.side==='left'?1:3]+parseFloat(side.origin.split(' ')[1]);
 }await cdp.detach();
 const samples=[],seen=new Set();
 for(let k=0;k<170&&seen.size<read.count;k++){
  await page.keyboard.press('Tab');const index=await page.evaluate(()=>window.keyRoomControls.indexOf(document.activeElement));if(index<0||seen.has(index))continue;seen.add(index);
  const hit=await page.evaluate(index=>{const n=window.keyRoomControls[index],r=n.getBoundingClientRect(),own=(x,y)=>n.contains(document.elementFromPoint(x,y));
   let best={vertical:0,horizontal:0,x:0,y:0};for(let x=Math.max(0,r.left)+1;x<Math.min(innerWidth,r.right)-1;x+=3){let lo=null,hi=null;for(let y=Math.max(0,r.top);y<Math.min(innerHeight,r.bottom);y+=.5){if(own(x,y)){lo??=y;hi=y}else if(lo!==null)break}if(lo===null)continue;
    const mid=(lo+hi)/2;let left=x,right=x;while(left>=r.left&&own(left,mid))left-=.5;while(right<=r.right&&own(right,mid))right+=.5;
    if(Math.min(hi-lo,right-left-1)>Math.min(best.vertical,best.horizontal))best={vertical:hi-lo,horizontal:right-left-1,x,y:mid};
    if(best.vertical>=44&&best.horizontal>=44)break}
   return{index,name:n.getAttribute('aria-label')||n.innerText.trim()||n.tagName,shown:n.matches(':focus-visible'),...best};
  },index);await page.mouse.move(hit.x,hit.y);hit.pointer=await page.evaluate(i=>window.keyRoomControls[i].matches(':hover'),index);samples.push(hit);
 }
 const report={'real canvas horizon and live key distance':Math.abs(read.horizon-ref.horizon)<=1/64&&read.panels.every(s=>Math.abs(s.lens-ref.lens)<=.002&&s.matrix===ref.matrices[s.side]&&Math.abs(s.hingeHorizon-read.horizon)<=.002),'no second lens on the row':read.shared==='none','far-edge ratio inside configured bounds':read.panels.every(s=>s.ratio>=cfg.layout.panel.farEdgeRatio[0]&&s.ratio<=cfg.layout.panel.farEdgeRatio[1]),'inward width leaves the signed whole-beat gap':read.panels.every(s=>s.gap+1/64>=ref.gaps[s.side]),'every active control has real focus, a pointer hit, and both projected spans':samples.length===read.count&&samples.every(s=>s.shown&&s.pointer&&s.vertical>=touch&&s.horizontal>=touch)};
 return{ref,...read,samples,report};
}
try{
 browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME||undefined,args:['--no-sandbox','--disable-dev-shm-usage',...(process.env.KEY_ROOM_NO_GPU?['--disable-webgl','--disable-webgl2']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]});
 const signed=process.env.KEY_ROOM_CODE==='FI-4',noCanvas=!!process.env.KEY_ROOM_NO_CANVAS||!!process.env.KEY_ROOM_NO_GPU;
 const windows=signed||noCanvas?[[1440,840]]:process.env.KEY_ROOM_SEVEN?[[1920,1080],[1512,860],[1440,900],[1440,840],[1440,940],[1440,1200],[2560,1440]]:[[1920,1080],[1440,840]];
 for(const [code,patient] of signed?[['FI-4','c-0417']]:all.filter(([c])=>!process.env.KEY_ROOM_CODE||process.env.KEY_ROOM_CODE===c))for(const [width,height] of windows)for(const reducedMotion of signed||noCanvas||!([1920,1440].includes(width)&&[840,1080].includes(height))?['no-preference']:['no-preference','reduce']){
  const disk=statfsSync('/tmp');if(disk.bavail*disk.bsize<2147483648)throw Error('disk stop');
  const page=await browser.newPage({viewport:{width,height},reducedMotion});
  await page.addInitScript(()=>{
   window.keyRoomFrames=[];window.keyRoomRead=()=>[...document.querySelectorAll('main [data-room-glass],main [data-slab]')].filter(e=>e.checkVisibility({opacityProperty:true,visibilityProperty:true})&&e.getBoundingClientRect().width>0).map(e=>{
    const s=getComputedStyle(e),m=new DOMMatrixReadOnly(s.transform==='none'?undefined:s.transform);
    return [e.dataset.slab||e.dataset.roomGlass,Math.atan2(-m.m13,m.m11)*180/Math.PI,s.transform,s.transformOrigin]});
   const tick=()=>{const pose=window.keyRoomRead(),last=window.keyRoomFrames.at(-1);if(pose.length){window.keyRoomLast={at:performance.now(),pose};if(JSON.stringify(pose)!==JSON.stringify(last?.pose))window.keyRoomFrames.push(window.keyRoomLast)}requestAnimationFrame(tick)};requestAnimationFrame(tick);
   // Observe the page's synchronous prepend; do not insert, resize, style or delay it.
   const original=Element.prototype.prepend,edges=e=>{const b=e.getBoundingClientRect();return[b.left,b.top,b.right,b.bottom]};
   Element.prototype.prepend=function(...nodes){const surface=nodes.find(n=>n instanceof HTMLCanvasElement);
    if(this.id!=='priorbeat-heart'||!surface)return original.apply(this,nodes);
    const hand=window.keyRoomHandover={boxBefore:edges(this),poseBefore:window.keyRoomRead()};original.apply(this,nodes);
    hand.boxAfter=edges(this);hand.surface=edges(surface);requestAnimationFrame(()=>{hand.poseAfter=window.keyRoomRead()})};
  });
  if(process.env.KEY_ROOM_NO_CANVAS)await page.route(/\/assets\/visitor-[a-zA-Z0-9_-]{8}\.js$/,route=>route.abort('failed'));
  const path=cfg.screens.find(s=>s.code===code).pattern.replace('{case}',patient);await page.goto(site.base+cfg.routes.app+path+'?studyFrame=19');
  if(noCanvas)await page.waitForFunction(()=>document.querySelector('#priorbeat-heart')?.textContent.includes('could not start'));
  else await page.waitForFunction(()=>document.querySelector('#priorbeat-heart')?.priorbeatReadout?.()?.frame?.atRest);
  await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(450);
  const rest=await page.evaluate(()=>window.keyRoomRead()),frames=await page.evaluate(()=>window.keyRoomFrames);
  if(signed){console.log(JSON.stringify({code,patient,width,height,reducedMotion,frames,last:await page.evaluate(()=>window.keyRoomLast)}));await page.close();continue}
  if(code==='FI-10'){
   const retained=await page.evaluate(()=>!document.querySelector('main [data-key-side],main[data-key-room],main[data-key-family]')&&document.querySelectorAll('[data-atlas-tool-glass] input[type=range]').length===3);
   console.log(JSON.stringify({code,patient,width,height,reducedMotion,report:{'retained joined caliper outside conversion':retained}}));failed||=!retained;await page.close();continue
  }
  const sides=code==='FI-10'?['left','left','right']:['left','right'];
  const rightPose=pose=>pose.length===sides.length&&pose.every(([side,yaw],i)=>side===sides[i]&&Math.abs(yaw-(side==='left'?16:-16))<.001);
  let hover=true,focus=true;const same=async()=>JSON.stringify(await page.evaluate(()=>window.keyRoomRead()))===JSON.stringify(rest);
  for(const [i,side] of sides.entries()){
   const loc=page.locator('main [data-room-glass="'+side+'"]').nth(sides.slice(0,i).filter(s=>s===side).length);await loc.hover();await page.waitForTimeout(350);hover=await same()&&await loc.evaluate(n=>n.matches(':hover'))&&hover;
   await page.mouse.move(1,1);let found=false;for(let k=0;k<90&&!found;k++){await page.keyboard.press('Tab');found=await loc.evaluate(n=>n.matches(':focus-within')&&document.activeElement.matches(':focus-visible'))}
   await page.waitForTimeout(350);focus=await same()&&found&&focus;
  }
  const tests=[frames.length>0&&frames.every(f=>rightPose(f.pose)&&JSON.stringify(f.pose)===JSON.stringify(rest)),rightPose(rest),rightPose(rest)&&hover,rightPose(rest)&&focus,...(reducedMotion==='reduce'?[rightPose(rest)&&hover&&focus]:[])];
  const hand=await page.evaluate(()=>window.keyRoomHandover||null);
  const report=Object.fromEntries(tests.map((v,i)=>[names[i],v]));
  report['every sampled interaction frame keeps the resting matrix and origin']=rightPose(rest)&&await page.evaluate(held=>window.keyRoomFrames.every(f=>JSON.stringify(f.pose)===JSON.stringify(held)),rest);
  // One Chromium layout grid unit on each physical box edge. Serialized matrices and origins must match exactly.
  if(noCanvas)report['no surface remains; never attached when renderer module unavailable']=(!process.env.KEY_ROOM_NO_CANVAS||!hand)&&await page.locator('#priorbeat-heart>canvas').count()===0;
  else report['same attachment box and unchanged pose across handover']=!!hand&&[hand.boxBefore,hand.boxAfter].every(box=>box.every((v,i)=>Math.abs(v-hand.surface[i])<=1/64))&&rightPose(hand.poseBefore)&&JSON.stringify(hand.poseBefore)===JSON.stringify(hand.poseAfter);
  const fallback=noCanvas?await page.locator('#priorbeat-heart').evaluate(h=>({text:h.innerText,box:h.getBoundingClientRect().toJSON(),pictures:h.querySelectorAll('img,svg,canvas,video,picture').length})):null;
  const fit=process.env.KEY_ROOM_GEOMETRY&&!noCanvas?await geometry(page,await reference(width,height)):null;
  if(fit)Object.assign(report,fit.report);
  console.log(JSON.stringify({code,patient,width,height,reducedMotion,report,frames,hand,fallback,fit}));failed||=Object.values(report).includes(false);
  await page.close();
  if(failed&&process.env.KEY_ROOM_STOP_RED)throw Error('Family gate red: '+[code,patient,width,height,reducedMotion].join(' '));
 }
}finally{await browser?.close();await site.close()}
if(failed)process.exitCode=1;
