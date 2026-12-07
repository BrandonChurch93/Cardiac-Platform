// Built-page family gate. KEY_ROOM_DIST can point at a preserved comparison build.
import {chromium} from 'playwright-core';
import {readFileSync,statfsSync} from 'node:fs';
import {serveBuilt} from '../src/app/smoke-server.mjs';
const cfg=JSON.parse(readFileSync('config/showcase.json')),all=cfg.cases.list.flatMap(p=>p.screens.filter(c=>c.startsWith('FI-')&&!(p.slug==='c-0417'&&['FI-4','FI-1'].includes(c))).map(c=>[c,p.slug]));
const site=await serveBuilt(process.env.KEY_ROOM_DIST||'dist',!!process.env.KEY_ROOM_DIST);
const names=['first visible frame holds both inward turns','both panels rest at 16 degrees inward','hover does not change either panel pose','focus within does not change either panel pose','reduced motion keeps both signed turns under hover and focus'];
let browser,failed=false;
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
  console.log(JSON.stringify({code,patient,width,height,reducedMotion,report,frames,hand,fallback}));failed||=Object.values(report).includes(false);
  await page.close();
 }
}finally{await browser?.close();await site.close()}
if(failed)process.exitCode=1;
