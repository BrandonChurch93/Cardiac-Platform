// CPU controls for the phone probe's wait. A hand-built stand-in for the page:
// no browser, no layout engine, no pixels. What only a real browser can prove
// is listed at the foot of this file.
const {test}=process.env.VITEST_WORKER_ID?await import('vitest'):await import('node:test');
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {settleBox,rowState,sweepFigures,unprovenEntry,touchTravel,touchLine,stillPx,stillHoldMs,stillLimitMs,strokeHoldMs,coastLimitPx,provisional,maxSwipes,safeBottom} from './phone-fold.mjs';

// A link whose box is read once per picture; tops gives its top at each reading,
// the last value repeating. A clock that moves only when a picture is taken.
function stand(tops,{msPerPicture=100}={}){
  let n=-1,clock=0,pictures=0;
  const box=()=>{const top=tops[Math.min(n,tops.length-1)];return [303,top,374,top+44];};
  return {page:{screenshot:async()=>{pictures++;n++;clock+=msPerPicture;return Buffer.alloc(0);}},
    target:{evaluate:async()=>box()},now:()=>clock,box,get pictures(){return pictures;}};
}

test('the wait is 0.1 px over pictures spanning 250 ms, bounded at 5 s; the finger holds 100 ms; 2 px of coast; each of the three says provisional',()=>{
  assert.equal(stillPx,.1);assert.equal(stillHoldMs,250);assert.equal(stillLimitMs,5000);assert.equal(strokeHoldMs,100);assert.equal(coastLimitPx,2);
  assert.deepEqual(provisional,{settleHoldMs:250,strokeHoldMs:100,coastLimitPx:2,word:'provisional',source:'the lead, 4 December 2026, no kit source'});
});
test('a still link settles once its pictures span 250 ms and gives the box it held',async()=>{
  // Pictures 100 ms apart: the first at 100, the fourth at 400, 300 ms after the first.
  const s=stand([700]),r=await settleBox(s.page,s.target,{now:s.now});
  assert.deepEqual(r,{settled:true,box:[303,700,374,744],lastTwoBoxes:[[303,700,374,744],[303,700,374,744]],pictures:4,waitedMs:400,holdMs:250,heldMs:300});
  // Pictures 250 ms apart: the second is enough. 249 ms apart: a third is needed.
  const a=stand([700],{msPerPicture:250}),b=stand([700],{msPerPicture:249});
  assert.equal((await settleBox(a.page,a.target,{now:a.now})).pictures,2);assert.equal((await settleBox(b.page,b.target,{now:b.now})).pictures,3);
});
test('a moving link is waited for, and the box returned is where it stopped',async()=>{
  const s=stand([900,820,760,731,731]),r=await settleBox(s.page,s.target,{now:s.now});
  assert.equal(r.settled,true);assert.equal(r.pictures,7);assert.equal(r.heldMs,300);assert.deepEqual(r.box,[303,731,374,775]);assert.deepEqual(r.lastTwoBoxes,[r.box,r.box]);
});
test('a link that stops for 100 ms and moves again is not settled during the stop',async()=>{
  // Pictures 50 ms apart. At 700 for three pictures (100 ms), then on to 720, where it stays.
  const s=stand([700,700,700,710,720],{msPerPicture:50}),r=await settleBox(s.page,s.target,{now:s.now});
  assert.equal(r.settled,true);assert.deepEqual(r.box,[303,720,374,764]);assert.equal(r.pictures,10);assert.equal(r.heldMs,250);
  // A stop of 200 ms (five pictures) is not enough either; the two-picture rule would have called both settled at 700.
  const t=stand([700,700,700,700,700,720],{msPerPicture:50}),q=await settleBox(t.page,t.target,{now:t.now});
  assert.deepEqual(q.box,[303,720,374,764]);assert.equal(q.pictures,11);
});
test('a slow drift, each picture within 0.1 px of the one before, is not still',async()=>{
  const s=stand(Array.from({length:200},(_,i)=>700+i/16)),r=await settleBox(s.page,s.target,{now:s.now});
  assert.equal(r.settled,false);assert(r.heldMs<stillHoldMs);
});
// Boxes come in 64ths of a px, so the stand-in uses values a float holds exactly.
test('within 0.1 px of where the span began is still; more is not',async()=>{
  const near=stand([700,700.09375]),a=await settleBox(near.page,near.target,{now:near.now});
  assert.equal(a.settled,true);assert.equal(a.pictures,4);
  const far=stand([700,700.125,700.125]),b=await settleBox(far.page,far.target,{now:far.now});
  assert.equal(b.settled,true);assert.equal(b.pictures,5);
  // Any one edge counts, not only the top.
  let k=0;const wide={evaluate:async()=>[303,700,374+(k++),744]},page={screenshot:async()=>Buffer.alloc(0)};let t=0;
  assert.equal((await settleBox(page,wide,{now:()=>t+=1000})).settled,false);
});
test('a link that never stops is given up at the limit with its last two boxes',async()=>{
  const tops=Array.from({length:200},(_,i)=>700+i),s=stand(tops),r=await settleBox(s.page,s.target,{now:s.now});
  assert.equal(r.settled,false);assert(r.waitedMs>=stillLimitMs);assert(r.waitedMs<stillLimitMs+200);
  assert.equal(r.pictures,s.pictures);assert.equal(r.lastTwoBoxes[1][1]-r.lastTwoBoxes[0][1],1);assert.deepEqual(r.box,r.lastTwoBoxes[1]);
  const e=unprovenEntry('FI-4 Model limits touch','swipe 2',r);
  assert.deepEqual(Object.keys(e),['check','after','reason','lastTwoBoxes','pictures','waitedMs']);
  assert.equal(e.reason,"The link's box did not hold within 0.1 px over pictures spanning 250 ms (provisional) in 5000 ms");
  assert.deepEqual(e.lastTwoBoxes,r.lastTwoBoxes);
});
test('three states: a fault outranks unproven, unproven outranks clear',()=>{
  assert.equal(rowState({faults:[],unproven:[]}),'clear');assert.equal(rowState({faults:[]}),'clear');
  assert.equal(rowState({faults:[],unproven:[{}]}),'unproven');
  assert.equal(rowState({faults:['x'],unproven:[{}]}),'fault');assert.equal(rowState({faults:['x'],unproven:[]}),'fault');
});

// The whole touch pass over a stand-in panel. The link's top comes from tops, one
// value per picture; the findings are all in view; a tap is recorded, not made.
function panel(tops,{linkInView=true,opens=true,turnsAfter=-1,turn=0}={}){
  const s=stand(tops),taps=[],sent=[];
  const footer={evaluate:s.target.evaluate,innerText:async()=>'Model limits'};
  const page={screenshot:s.page.screenshot,waitForTimeout:async()=>{},touchscreen:{tap:async(x,y)=>{taps.push([x,y]);}},goBack:async()=>{},
    locator:q=>q.endsWith(' dt')?{allTextContents:async()=>['Channel 1','Scar']}:q.endsWith('footer a')?{first:()=>footer}:{isVisible:async()=>opens&&taps.length>0,waitFor:async()=>{}},
    evaluate:async(fn,arg)=>{if(arg!==safeBottom)return undefined;const [l,t,r,b]=s.box();
      const turned=s.pictures>=turnsAfter&&turnsAfter>0?turn:0;
      return {pairs:['Channel 1','Scar'],link:linkInView?{x:(l+r)/2,y:(t+b)/2+turned,w:r-l,h:b-t}:null,box:[l,t+turned,r,b+turned],y:0,w:390,h:844,list:{at:0,top:643.25,bottom:810,tallest:44}};}};
  return {page,cdp:{send:async(m,p)=>{sent.push(p.type);}},taps,sent,now:s.now};
}
test('a settled link is tapped at the centre of the box that held still',async()=>{
  const p=panel([900,760,731,731]),r=await touchTravel(p.page,p.cdp,44,{now:p.now});
  assert.deepEqual(r.faults,[]);assert.deepEqual(r.unproven,[]);assert.equal(r.openedModelLimits,true);
  assert.deepEqual(p.taps,[[338.5,753]]);assert.deepEqual(r.target,{x:338.5,y:753,w:71,h:44});
  assert.deepEqual(r.settles,[{after:'arrival',settled:true,box:[303,731,374,775],pictures:6,waitedMs:600,holdMs:250,heldMs:300}]);
  assert.deepEqual(r.strokes,[]);assert.equal(r.provisional,provisional);
});
test('a link that never settles is unproven: no tap, no fault, the last two boxes kept',async()=>{
  const p=panel(Array.from({length:200},(_,i)=>700+i)),r=await touchTravel(p.page,p.cdp,44,{now:p.now});
  assert.deepEqual(p.taps,[]);assert.deepEqual(r.faults,[]);assert.equal(r.openedModelLimits,false);assert.equal(r.unproven.length,1);
  const u=r.unproven[0];assert.equal(u.check,'FI-4 Model limits touch');assert.equal(u.after,'arrival');assert.equal(u.lastTwoBoxes.length,2);
  assert.equal(rowState({faults:r.faults,unproven:r.unproven}),'unproven');
});
test('unsettled after a swipe is unproven and names the swipe',async()=>{
  // Still on arrival (four pictures and the one before the panel is read), link out of view so the probe swipes, then it never stops.
  const p=panel([700,700,700,700,700,...Array.from({length:200},(_,i)=>701+i)],{linkInView:false}),r=await touchTravel(p.page,p.cdp,44,{now:p.now});
  assert.equal(r.swipes,1);assert.equal(p.sent[0],'touchStart');assert.equal(r.unproven.length,1);assert.equal(r.unproven[0].after,'swipe 1');
  assert.deepEqual(r.faults,[]);assert.deepEqual(p.taps,[]);
});
test('pictures that agree while the link turns round are unproven: the box read with the panel must be the settled one',async()=>{
  // Still over four pictures, then 0.125 px away in the next picture, when the panel is read: no tap.
  const p=panel([731],{turnsAfter:5,turn:.125}),r=await touchTravel(p.page,p.cdp,44,{now:p.now});
  assert.deepEqual(p.taps,[]);assert.deepEqual(r.faults,[]);assert.equal(r.unproven.length,1);assert.equal(r.unproven[0].after,'arrival');
  assert.deepEqual(r.unproven[0].lastTwoBoxes,[[303,731,374,775],[303,731.125,374,775.125]]);assert.equal(r.settles[0].settled,false);
  // 0.09375 px away is within the 0.1 px: tapped.
  const q=panel([731],{turnsAfter:5,turn:.09375}),ok=await touchTravel(q.page,q.cdp,44,{now:q.now});
  assert.deepEqual(ok.unproven,[]);assert.deepEqual(q.taps,[[338.5,753]]);
});
test('the box is read again only after one more picture',async()=>{
  // Four agreeing pictures, a jump in the fifth: caught, because the fifth is taken before the panel is read.
  const p=panel([731,731,731,731,745]),r=await touchTravel(p.page,p.cdp,44,{now:p.now});
  assert.deepEqual(p.taps,[]);assert.equal(r.unproven.length,1);assert.deepEqual(r.unproven[0].lastTwoBoxes,[[303,731,374,775],[303,745,374,789]]);
});
test('a settled tap that opens nothing is still a fault, not unproven',async()=>{
  const p=panel([731],{opens:false}),r=await touchTravel(p.page,p.cdp,44,{now:p.now});
  assert.deepEqual(r.faults,['Real touch tap did not open Model limits']);assert.deepEqual(r.unproven,[]);assert.equal(p.taps.length,1);
});
// A stand-in list that scrolls under a finger. Ten rows of 32.5 px and the link
// below them, in a window from top to the safe bottom. The list follows the
// finger exactly; on lifting it may coast (coast px), and it may be dragged past
// its end while the finger is down (over px), springing back when it lifts.
// endsAt: where the end of the list stands when it is scrolled as far as it rests.
const names=['Channel 1','Pumping strength','Scar','Dense scar','Border zone','Channels','Speed in channel','Thinnest wall','Recorded rhythm','Nearest artery'];
function list({top=643.25,screen=844,endsAt=800,coast=0,over=0,rowPx=32.5,opens=true}={}){
  const safe=screen-safeBottom,linkTop=names.length*rowPx+5,end=linkTop+44,max=end-(endsAt-top);
  let at=0,finger=null,clock=0,pictures=0;const log=[],taps=[],passing=new Set();
  const whole=(a,b)=>top+a-at>=top&&top+b-at<=safe;
  const pairs=()=>names.filter((_,i)=>whole(i*rowPx,(i+1)*rowPx)),link=()=>[303,top+linkTop-at,374,top+end-at];
  const footer={evaluate:async()=>link(),innerText:async()=>'Model limits'};
  const page={screenshot:async()=>{pictures++;clock+=100;return Buffer.alloc(0);},waitForTimeout:async ms=>{log.push(['wait',ms]);},touchscreen:{tap:async(x,y)=>{taps.push([x,y]);}},goBack:async()=>{},
    locator:q=>q.endsWith(' dt')?{allTextContents:async()=>names}:q.endsWith('footer a')?{first:()=>footer}:{isVisible:async()=>opens&&taps.length>0,waitFor:async()=>{}},
    evaluate:async(fn,arg)=>{if(arg!==safeBottom)return undefined;const [l,t,r,b]=link(),seen=whole(linkTop,end);
      return {pairs:pairs(),link:seen?{x:(l+r)/2,y:(t+b)/2,w:r-l,h:b-t}:null,box:[l,t,r,b],y:0,w:390,h:screen,list:{at,top,bottom:Math.min(screen,safe),tallest:44}};}};
  const cdp={send:async(m,p)=>{const y=p.touchPoints[0]?.y;log.push([p.type,y]);
    if(p.type==='touchStart')finger=y;
    if(p.type==='touchMove'){at=Math.max(0,Math.min(max+over,at+finger-y));finger=y;for(const n of pairs())passing.add(n);if(whole(linkTop,end))passing.add('Model limits');}
    if(p.type==='touchEnd')at=Math.max(0,Math.min(max,at+coast));}};
  return {page,cdp,log,taps,passing,now:()=>clock,get at(){return at;},max};
}
test('a stroke ends still: it moves, holds 100 ms, lifts; its length is the rows\' window less the tallest row, read from the page',async()=>{
  const p=list(),r=await touchTravel(p.page,p.cdp,44,{now:p.now});
  // Window 643.25 to 810: 166.75 px. Less the 44 px link: 122 px. From one px inside the safe bottom.
  assert.deepEqual(r.window,{topPx:643.25,bottomPx:810,heightPx:166.75,tallestRowPx:44,strokePx:122});
  const first=p.log.slice(0,p.log.findIndex(e=>e[0]==='touchEnd')+1);
  assert.deepEqual(first[0],['touchStart',809]);assert.deepEqual(first.filter(e=>e[0]==='touchMove').at(-1),['touchMove',687]);
  assert.deepEqual(first.slice(-3),[['wait',22],['wait',strokeHoldMs],['touchEnd',undefined]]);
  // Every swipe moved the list by the stroke and no more, until the end was near; each is in the row.
  assert.equal(r.swipes,r.strokes.length);assert(r.swipes<maxSwipes);
  for(const s of r.strokes){assert.equal(s.strokePx,122);assert(s.listMovedPx<=122);assert(s.heldMs>=0);}
  assert.deepEqual(r.strokes.slice(0,-1).map(s=>s.listMovedPx),Array(r.swipes-1).fill(122));
  // Every row stood whole at some rest reading, and the link was tapped where it held.
  assert.deepEqual(r.faults,[]);assert.deepEqual(r.unproven,[]);assert.deepEqual([...r.seen].sort(),[...names].sort());assert.equal(p.taps.length,1);assert.equal(r.openedModelLimits,true);
  assert.equal(p.at,p.max);
  // A shorter window gives a shorter stroke: the length is the page's, not a number in the probe.
  const q=list({top:510.625,screen:667,endsAt:623}),short=await touchTravel(q.page,q.cdp,44,{now:q.now});
  assert.equal(short.window.strokePx,78);assert.deepEqual(q.log[0],['touchStart',632]);assert.deepEqual(short.faults,[]);assert.deepEqual(short.unproven,[]);
});
test('a list whose last row is whole only in passing is a fault',async()=>{
  // The list rests with its last row and its link under the safe bottom; a finger can drag them whole into view, and they spring back.
  const p=list({endsAt:880,over:80}),r=await touchTravel(p.page,p.cdp,44,{now:p.now});
  assert(p.passing.has('Nearest artery')&&p.passing.has('Model limits'));
  assert.deepEqual(r.faults,['Unreached findings after touch scroll: Nearest artery','Model limits not reachable through normal touch scrolling']);
  assert.deepEqual(r.unproven,[]);assert.deepEqual(p.taps,[]);assert.equal(rowState({faults:r.faults,unproven:r.unproven}),'fault');
  // The same list resting whole above the safe bottom is clear.
  const ok=list({endsAt:810,over:80}),fine=await touchTravel(ok.page,ok.cdp,44,{now:ok.now});assert.deepEqual(fine.faults,[]);assert.equal(ok.taps.length,1);
});
test('a swipe that moves the list more than 2 px further than the stroke is unproven (coast seen), not clear',async()=>{
  const p=list({coast:30}),r=await touchTravel(p.page,p.cdp,44,{now:p.now});
  assert.equal(r.swipes,1);assert.deepEqual(r.strokes.map(s=>[s.swipe,s.strokePx,s.listMovedPx]),[[1,122,152]]);assert.deepEqual(r.faults,[]);assert.deepEqual(p.taps,[]);
  assert.equal(r.unproven.length,1);const u=r.unproven[0];
  assert.deepEqual(Object.keys(u),['check','after','reason','lastTwoBoxes','pictures','waitedMs','strokePx','listMovedPx']);
  assert.equal(u.after,'swipe 1');assert.equal(u.reason,'The list moved 152 px on a stroke of 122 px, more than 2 px further (provisional): coast seen');
  assert.equal(rowState({faults:r.faults,unproven:r.unproven}),'unproven');
  // 2 px further is within the limit; 2.5 px is not.
  const a=list({coast:2}),within=await touchTravel(a.page,a.cdp,44,{now:a.now});assert.deepEqual(within.unproven,[]);assert.deepEqual(within.faults,[]);assert.equal(a.taps.length,1);
  const b=list({coast:2.5}),beyond=await touchTravel(b.page,b.cdp,44,{now:b.now});assert.equal(beyond.unproven.length,1);assert.equal(beyond.unproven[0].listMovedPx,124.5);
});
test('a window no taller than the tallest row is a fault: no stroke can bring each row whole into it',async()=>{
  const p=list({top:770}),r=await touchTravel(p.page,p.cdp,44,{now:p.now});
  assert.equal(r.swipes,0);assert.equal(r.faults[0],"The rows' window is 40 px high and the tallest row 44 px: no stroke can bring each row whole into it");
});
test('the line for a reader carries the strokes, the list, the waits, and provisional beside each of the lead\'s figures',async()=>{
  const p=list({coast:30}),line=touchLine('phone',await touchTravel(p.page,p.cdp,44,{now:p.now}));
  assert(line.startsWith("phone FI-4 touch: 1 swipes, stroke 122 px (rows' window 166.75 px less tallest row 44 px), list moved [152] px, finger held ["));
  assert(line.includes('ms of 100 ms (provisional), coast limit 2 px (provisional), settle holdMs 250 (provisional) held [300, 300] ms in [4, 4] pictures'));
});
// A row as the sweep writes it, made by the real touch pass over a stand-in
// panel whose link never stops. This is the unproven row, whole.
async function unprovenRow(){
  const p=panel(Array.from({length:200},(_,i)=>700+i)),touch=await touchTravel(p.page,p.cdp,44,{now:p.now});
  const row={size:'phone',viewport:{width:390,height:844},code:'FI-4',path:'/app/stand-in',faults:[...touch.faults],unproven:[...touch.unproven],png:'phone/FI-4.png',firstFold:{touch}};
  return {row,figures:sweepFigures([row],1,[])};
}
test('the unproven row, whole: its fields, its state, and a sweep that cannot pass with it',async()=>{
  const {row,figures}=await unprovenRow();
  assert.deepEqual(Object.keys(row),['size','viewport','code','path','faults','unproven','png','firstFold','state']);
  assert.equal(row.state,'unproven');assert.deepEqual(row.faults,[]);
  assert.deepEqual(row.unproven,[{check:'FI-4 Model limits touch',after:'arrival',reason:"The link's box did not hold within 0.1 px over pictures spanning 250 ms (provisional) in 5000 ms",
    lastTwoBoxes:[[303,748,374,792],[303,749,374,793]],pictures:50,waitedMs:5000}]);
  // PRINT_UNPROVEN_ROW=1 node --test this file: prints the row for a reader.
  if(process.env.PRINT_UNPROVEN_ROW)console.log(JSON.stringify({row,figures}));
  assert.deepEqual(figures,{captured:1,clean:0,unproven:1,passed:false});
  // The same row with nothing unproven is clear and the sweep passes; with a fault it is a fault.
  assert.deepEqual(sweepFigures([{...row,unproven:[]}],1,[]),{captured:1,clean:1,unproven:0,passed:true});
  const both={...row,faults:['x']};assert.deepEqual(sweepFigures([both],1,[]),{captured:1,clean:0,unproven:1,passed:false});assert.equal(both.state,'fault');
  // One unproven row among clear ones stops the sweep; so does a row without a picture, or an error.
  const clear=()=>({faults:[],unproven:[],png:'x.png'});
  assert.deepEqual(sweepFigures([clear(),clear(),{...row}],3,[]),{captured:3,clean:2,unproven:1,passed:false});
  assert.equal(sweepFigures([clear(),clear()],2,[]).passed,true);assert.equal(sweepFigures([clear(),{faults:[],unproven:[]}],2,[]).passed,false);
  assert.equal(sweepFigures([clear()],1,[{error:'x'}]).passed,false);assert.equal(sweepFigures([clear()],2,[]).passed,false);
});
test('the sweep takes its figures from the rows and writes unproven on every row',()=>{
  const audit=readFileSync('src/scenes/route-audit/screens.mjs','utf8');
  assert(audit.includes("const {captured,clean,unproven,passed}=sweepFigures(rows,meta.expected,errors);"));
  assert(audit.includes("attempted:rows.length,captured,clean,unproven,passed,sheets,errors,rows};"));
  assert(audit.includes("row.unproven.push(...row.firstFold.unproven)"));
  assert(audit.includes("faults:[...addresses[t.path.split('#')[0]].failures],unproven:[]}"));
});
// Not provable here, real browser only: that a finger held 100 ms before it
// lifts leaves this browser's list where the finger left it; that a real screenshot makes Chromium
// draw between two readings; that a rising sheet or a coasting list is caught
// by the link's box; that the tap at the settled centre lands on the link; how
// long a real phone takes to settle.
