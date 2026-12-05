// CPU controls for the phone probe's wait. A hand-built stand-in for the page:
// no browser, no layout engine, no pixels. What only a real browser can prove
// is listed at the foot of this file.
const {test}=process.env.VITEST_WORKER_ID?await import('vitest'):await import('node:test');
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {settleBox,rowState,sweepFigures,unprovenEntry,touchTravel,stillPx,stillLimitMs,safeBottom} from './phone-fold.mjs';

// A link whose box is read once per picture; tops gives its top at each reading,
// the last value repeating. A clock that moves only when a picture is taken.
function stand(tops,{msPerPicture=100}={}){
  let n=-1,clock=0,pictures=0;
  const box=()=>{const top=tops[Math.min(n,tops.length-1)];return [303,top,374,top+44];};
  return {page:{screenshot:async()=>{pictures++;n++;clock+=msPerPicture;return Buffer.alloc(0);}},
    target:{evaluate:async()=>box()},now:()=>clock,box,get pictures(){return pictures;}};
}

test('the wait is 0.1 px over two pictures, bounded at 5 s',()=>{assert.equal(stillPx,.1);assert.equal(stillLimitMs,5000);});
test('a still link settles on its second picture and gives the box it held',async()=>{
  const s=stand([700]),r=await settleBox(s.page,s.target,{now:s.now});
  assert.deepEqual(r,{settled:true,box:[303,700,374,744],lastTwoBoxes:[[303,700,374,744],[303,700,374,744]],pictures:2,waitedMs:200});
});
test('a moving link is waited for, and the box returned is where it stopped',async()=>{
  const s=stand([900,820,760,731,731]),r=await settleBox(s.page,s.target,{now:s.now});
  assert.equal(r.settled,true);assert.equal(r.pictures,5);assert.deepEqual(r.box,[303,731,374,775]);assert.deepEqual(r.lastTwoBoxes,[r.box,r.box]);
});
// Boxes come in 64ths of a px, so the stand-in uses values a float holds exactly.
test('within 0.1 px between two pictures is still; more is not',async()=>{
  const near=stand([700,700.09375]),a=await settleBox(near.page,near.target,{now:near.now});
  assert.equal(a.settled,true);assert.equal(a.pictures,2);
  const far=stand([700,700.125,700.125]),b=await settleBox(far.page,far.target,{now:far.now});
  assert.equal(b.settled,true);assert.equal(b.pictures,3);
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
  assert.equal(e.reason,"The link's box did not hold within 0.1 px over two pictures in 5000 ms");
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
      return {pairs:['Channel 1','Scar'],link:linkInView?{x:(l+r)/2,y:(t+b)/2+turned,w:r-l,h:b-t}:null,box:[l,t+turned,r,b+turned],y:0,w:390,h:844};}};
  return {page,cdp:{send:async(m,p)=>{sent.push(p.type);}},taps,sent,now:s.now};
}
test('a settled link is tapped at the centre of the box that held still',async()=>{
  const p=panel([900,760,731,731]),r=await touchTravel(p.page,p.cdp,44,{now:p.now});
  assert.deepEqual(r.faults,[]);assert.deepEqual(r.unproven,[]);assert.equal(r.openedModelLimits,true);
  assert.deepEqual(p.taps,[[338.5,753]]);assert.deepEqual(r.target,{x:338.5,y:753,w:71,h:44});
  assert.deepEqual(r.settles,[{after:'arrival',settled:true,box:[303,731,374,775],pictures:4,waitedMs:400}]);
});
test('a link that never settles is unproven: no tap, no fault, the last two boxes kept',async()=>{
  const p=panel(Array.from({length:200},(_,i)=>700+i)),r=await touchTravel(p.page,p.cdp,44,{now:p.now});
  assert.deepEqual(p.taps,[]);assert.deepEqual(r.faults,[]);assert.equal(r.openedModelLimits,false);assert.equal(r.unproven.length,1);
  const u=r.unproven[0];assert.equal(u.check,'FI-4 Model limits touch');assert.equal(u.after,'arrival');assert.equal(u.lastTwoBoxes.length,2);
  assert.equal(rowState({faults:r.faults,unproven:r.unproven}),'unproven');
});
test('unsettled after a swipe is unproven and names the swipe',async()=>{
  // Still on arrival (two pictures), link out of view so the probe swipes, then it never stops.
  const p=panel([700,700,700,...Array.from({length:200},(_,i)=>701+i)],{linkInView:false}),r=await touchTravel(p.page,p.cdp,44,{now:p.now});
  assert.equal(r.swipes,1);assert.equal(p.sent[0],'touchStart');assert.equal(r.unproven.length,1);assert.equal(r.unproven[0].after,'swipe 1');
  assert.deepEqual(r.faults,[]);assert.deepEqual(p.taps,[]);
});
test('two pictures that agree while the link turns round are unproven: the box read with the panel must be the settled one',async()=>{
  // Still over two pictures, then 0.125 px away in the next picture, when the panel is read: no tap.
  const p=panel([731],{turnsAfter:3,turn:.125}),r=await touchTravel(p.page,p.cdp,44,{now:p.now});
  assert.deepEqual(p.taps,[]);assert.deepEqual(r.faults,[]);assert.equal(r.unproven.length,1);assert.equal(r.unproven[0].after,'arrival');
  assert.deepEqual(r.unproven[0].lastTwoBoxes,[[303,731,374,775],[303,731.125,374,775.125]]);assert.equal(r.settles[0].settled,false);
  // 0.09375 px away is within the 0.1 px: tapped.
  const q=panel([731],{turnsAfter:3,turn:.09375}),ok=await touchTravel(q.page,q.cdp,44,{now:q.now});
  assert.deepEqual(ok.unproven,[]);assert.deepEqual(q.taps,[[338.5,753]]);
});
test('the box is read again only after one more picture',async()=>{
  // Two agreeing pictures, a jump in the third: caught, because the third is taken before the panel is read.
  const p=panel([731,731,745]),r=await touchTravel(p.page,p.cdp,44,{now:p.now});
  assert.deepEqual(p.taps,[]);assert.equal(r.unproven.length,1);assert.deepEqual(r.unproven[0].lastTwoBoxes,[[303,731,374,775],[303,745,374,789]]);
});
test('a settled tap that opens nothing is still a fault, not unproven',async()=>{
  const p=panel([731],{opens:false}),r=await touchTravel(p.page,p.cdp,44,{now:p.now});
  assert.deepEqual(r.faults,['Real touch tap did not open Model limits']);assert.deepEqual(r.unproven,[]);assert.equal(p.taps.length,1);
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
  assert.deepEqual(row.unproven,[{check:'FI-4 Model limits touch',after:'arrival',reason:"The link's box did not hold within 0.1 px over two pictures in 5000 ms",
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
// Not provable here, real browser only: that a real screenshot makes Chromium
// draw between two readings; that a rising sheet or a coasting list is caught
// by the link's box; that the tap at the settled centre lands on the link; how
// long a real phone takes to settle.
