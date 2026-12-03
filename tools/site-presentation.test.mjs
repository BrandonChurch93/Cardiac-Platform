const {test}=process.env.VITEST_WORKER_ID?await import('vitest'):await import('node:test');
import assert from 'node:assert/strict';
import {joinSitePresentation} from './site-presentation.mjs';
import {blankChecks} from './site-opening-compare.mjs';

const root=10,browser=11,viz=12,name='SubmitCompositorFrameToPresentationCompositorFrame';
function fixture(){
  const raw={navigation:{frameId:'root',loaderId:'N'},document:{href:'http://127.0.0.1/'},
    frames:[2500,6000,8000].map((t,i)=>({file:`${i}.png`,metadata:{monotonicTimestamp:t/1e6}}))};
  const frame={frame:'root',data:{navigationId:'N'}};
  const e=(name,ts,pid,args={},rest={})=>({name,ts,pid,tid:pid,args,...rest});
  const flow=(ts,ph,id,pid=root)=>e(name,ts,pid,{}, {ph,id2:{local:id}});
  const present=(t,seq)=>e('AnimationFrame::Presentation',t,root,{begin_frame_id:{source_id:42,sequence_number:seq}});
  const shot=(ts,expected,seq)=>e('Screenshot',ts,browser,{expected_display_time:expected,source_id:42,
    frame_sequence:seq,snapshot:'/9j/2Q=='}); // marker bytes suffice for this identity-only unit test
  const events=[...[['Renderer',root],['Browser',browser],['GPU Process',viz]]
    .map(([n,p])=>e('process_name',0,p,{name:n})),
    flow(900,'b','1'),e('navigationStart',1000,root,{...frame,data:{...frame.data,isOutermostMainFrame:true,documentLoaderURL:raw.document.href}}),
    e('CommitLoad',1500,root,{data:{frame:'root',isOutermostMainFrame:true,url:raw.document.href}}),
    e('Display::FrameDisplayed',2400,viz),flow(2400,'e','1'),shot(2600,2500,2),
    flow(5000,'b','1'),e('DrawFrame',5100,root,{frameSeqId:5}),e('Display::FrameDisplayed',7000,viz),
    flow(7000,'e','1'),e('firstPaint',7000,root,frame),e('firstContentfulPaint',7000,root,frame),
    present(7000,5),shot(7100,6000,5),shot(9200,8000,7)];
  return {raw,events};
}

test('one frame has distinct sample, submission and actual first presentation times',()=>{
  const {raw,events}=fixture(),r=joinSitePresentation(raw,events);
  assert.deepEqual(r.frames.map(f=>f.owner),['pre-site','site','unknown']);
  assert.equal(r.firstFile,'1.png');assert.equal(r.frames[1].expectedMs,5);
  assert.deepEqual([r.firstSubmitMs,r.firstDrawMs,r.firstPresentationMs],[4,4.1,6]);
});
test('deduplicates reused local IDs by process and by the last transition',()=>{
  const {raw,events}=fixture();
  events.find(e=>e.name===name&&e.ts===900).ts=1100;
  assert.equal(joinSitePresentation(raw,events).frames[0].owner,'unknown');
  events.find(e=>e.name===name&&e.ts===1100).pid=browser;
  assert.equal(joinSitePresentation(raw,events).frames[0].owner,'unknown');
});
test('a later FCP cannot override an earlier site-owned blank first paint',()=>{
  const {raw,events}=fixture();
  events.find(e=>e.name==='firstContentfulPaint').ts=8000;
  const p=joinSitePresentation(raw,events);
  assert.equal(p.firstContentfulPresentationMs,7);assert.equal(p.firstPresentationMs,6);
  assert.match(blankChecks([{ms:5,file:'1.png',solidRGB:[255,255,255]}],p).siteBlank,/^FAIL:/);
});
test('a possible earlier root submission leaves the white sample unattributed',()=>{
  const {raw,events}=fixture();
  events.push({name,ts:1700,pid:root,tid:root,ph:'b',id2:{local:'extra'},args:{}});
  const p=joinSitePresentation(raw,events);
  assert.equal(p.frames[0].owner,'unknown');assert.equal(p.firstFile,'1.png');
});
test('a pre-site white wait still fails no-blank across navigation; absence is never a pass',()=>{
  const {raw,events}=fixture(),p=joinSitePresentation(raw,events);
  const frames=[{ms:1.5,file:'0.png',solidRGB:[255,255,255]}];
  assert.match(blankChecks(frames,p).noBlank,/^FAIL:/);
  assert.match(blankChecks(frames,p).siteBlank,/^Not cleared/);
  assert.match(blankChecks(frames,null).siteBlank,/^Unknown:/);
  assert.match(blankChecks([],p).noBlank,/^Not cleared/);
});
for(const [label,breakJoin] of [
  ['different loader',r=>{r.navigation.loaderId='other'}],
  ['different frame',r=>{r.navigation.frameId='subframe'}],
  ['wrong navigation URL',r=>{r.document.href='http://elsewhere/'}],
  ['foreign presentation source',(_,a)=>{a.find(e=>e.name==='Screenshot'&&e.args.frame_sequence===5).args.source_id=1}],
  ['no display acknowledgement',(_,a)=>{a.find(e=>e.name==='Display::FrameDisplayed'&&e.ts===7000).ts++}],
  ['missing renderer submission',(_,a)=>{a.find(e=>e.name===name&&e.ts===7000).pid=browser}],
  ['wrong monotonic frame timestamp',r=>{r.frames[1].metadata.monotonicTimestamp+=0.000001}],
  ['two photographs for one expected time',(_,a)=>a.push(a.find(e=>e.name==='Screenshot'&&e.args.frame_sequence===5))],
]){
  test(`incomplete provenance is not credited: ${label}`,()=>{
    const {raw,events}=fixture();breakJoin(raw,events);assert.throws(()=>joinSitePresentation(raw,events));
  });
}
