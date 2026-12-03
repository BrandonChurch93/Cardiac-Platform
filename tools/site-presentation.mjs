// Offline only. A screencast timestamp is an expected frame time, not evidence of display.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';

export function readPresentationTrace(path) {
  const file=readFileSync(path);
  const doc=JSON.parse(file[0]===0x1f&&file[1]===0x8b?gunzipSync(file):file);
  return Array.isArray(doc)?doc:doc.traceEvents;
}

function one(items,label) {
  assert.equal(items.length,1,`Expected one ${label}; got ${items.length}`);
  return items[0];
}

// Authenticate the native JSON/PNGs against their distribution with readSiteTrace first.
// Only attribute frames when all the trace joins we rely on are present. An unjoined
// frame stays unknown; this function never tries to recognize a heart from its colour.
export function joinSitePresentation(raw,events) {
  assert(Array.isArray(events));
  const named=n=>events.filter(e=>e.name===n);
  const {frameId,loaderId}=raw.navigation;
  assert(frameId&&loaderId&&raw.document.href);
  const matchFrame=e=>e.args?.frame===frameId&&e.args?.data?.navigationId===loaderId;
  const nav=one(named('navigationStart').filter(e=>matchFrame(e)&&e.args.data.isOutermostMainFrame
    &&e.args.data.documentLoaderURL===raw.document.href),'root navigation');
  const ms=t=>(t-nav.ts)/1000, renderer=nav.pid;
  const commit=one(named('CommitLoad').filter(e=>e.pid===renderer&&e.ts>=nav.ts
    &&e.args?.data?.isOutermostMainFrame&&e.args.data.frame===frameId
    &&e.args.data.url===raw.document.href),'document commit');
  const paint=n=>one(named(n).filter(e=>e.pid===renderer&&matchFrame(e)&&e.ts>=commit.ts),n);
  const fp=paint('firstPaint'),fcp=paint('firstContentfulPaint');
  assert(fcp.ts>=fp.ts,'FCP precedes first paint');
  const types=new Map(named('process_name').map(e=>[e.pid,e.args.name]));
  assert.equal(types.get(renderer),'Renderer');
  const flows=named('SubmitCompositorFrameToPresentationCompositorFrame');
  const ended=t=>flows.filter(e=>e.ph==='e'&&e.ts===t);
  function start(end) {
    if(!end.id2?.local)return null;
    // Local IDs can be reused. Pair with the last transition for that process and ID.
    const last=flows.filter(e=>e.pid===end.pid&&e.id2?.local===end.id2.local&&e.ts<end.ts)
      .sort((a,b)=>b.ts-a.ts)[0];
    return last?.ph==='b'?last:null;
  }
  const displays=named('Display::FrameDisplayed').sort((a,b)=>a.ts-b.ts);
  const presentations=named('AnimationFrame::Presentation').filter(e=>e.pid===renderer);
  const draws=named('DrawFrame').filter(e=>e.pid===renderer&&e.ts>=commit.ts);
  const shots=named('Screenshot').filter(e=>types.get(e.pid)==='Browser');
  const first=one(presentations.filter(e=>e.ts===fp.ts
    &&e.args?.begin_frame_id?.source_id&&e.args.begin_frame_id.sequence_number>0),'first-paint presentation');
  const firstKey=first.args.begin_frame_id;
  const firstDraw=one(draws.filter(d=>d.args?.frameSeqId===firstKey.sequence_number&&d.ts<=fp.ts),'first draw');
  const submitted=ended(fp.ts).filter(e=>e.pid===renderer).map(start);
  assert(submitted.length&&submitted.every(e=>e&&e.ts>=commit.ts&&e.ts<=firstDraw.ts),'Missing root submission interval');
  const firstSubmit=Math.min(...submitted.map(e=>e.ts));
  const firstDisplay=one(displays.filter(e=>e.ts===fp.ts),'first-paint display');
  // An old process can share the new document's PID. Earlier retirement only counts
  // as pre-site when every earlier display has named, paired submissions and none
  // comes from a renderer start at/after navigation. Never infer this from colour.
  const old=displays.filter(e=>e.pid===firstDisplay.pid&&e.tid===firstDisplay.tid&&e.ts>=nav.ts&&e.ts<fp.ts);
  const allOld=old.length>0&&old.every(display=>{
    const ends=ended(display.ts);
    return ends.length>0&&ends.every(e=>{
      const b=start(e);
      return b&&(types.get(e.pid)==='Browser'||(e.pid===renderer&&b.ts<nav.ts));
    });
  });
  const frames=raw.frames.map(f=>{
    const expected=Math.round(f.metadata.monotonicTimestamp*1e6);
    const hits=shots.filter(s=>s.args?.expected_display_time===expected);
    if(hits.length!==1)return {file:f.file,owner:'unknown'};
    const shot=hits[0],args=shot.args,seq=args.frame_sequence,source=args.source_id;
    const snap=Buffer.from(args.snapshot??'','base64');
    assert(snap.length>3&&snap[0]===0xff&&snap[1]===0xd8,'Missing trace JPEG');
    const base={file:f.file,sequence:seq,source,expectedMs:ms(expected),
      traceImageSHA256:createHash('sha256').update(snap).digest('hex')};
    if(allOld&&expected>=nav.ts&&expected<firstSubmit&&shot.ts<firstSubmit
      &&!draws.some(e=>e.ts<=shot.ts)
      &&!flows.some(e=>e.pid===renderer&&e.ph==='b'&&e.ts>=nav.ts&&e.ts<=shot.ts)
      &&old.some(e=>e.ts<=shot.ts))return {...base,owner:'pre-site'};
    const p=presentations.filter(e=>e.ts>=fp.ts&&e.ts<=shot.ts
      &&e.args?.begin_frame_id?.source_id===source&&e.args.begin_frame_id.sequence_number===seq);
    if(p.length!==1)return {...base,owner:'unknown'};
    const t=p[0].ts,d=draws.filter(e=>e.args?.frameSeqId===seq&&e.ts<=t);
    const displayed=displays.some(e=>e.pid===firstDisplay.pid&&e.tid===firstDisplay.tid&&e.ts===t);
    const rootSubmission=ended(t).filter(e=>e.pid===renderer).map(start)
      .some(b=>b&&b.ts>=commit.ts&&d.length===1&&b.ts<=d[0].ts);
    if(!displayed||!rootSubmission)return {...base,owner:'unknown'};
    return {...base,owner:'site',displayedMs:ms(t)};
  });
  const matched=one(frames.filter(f=>f.owner==='site'&&f.source===firstKey.source_id
    &&f.sequence===firstKey.sequence_number&&f.displayedMs===ms(fp.ts)),'first site photo');
  return {firstFile:matched.file,firstSequence:matched.sequence,firstSubmitMs:ms(firstSubmit),
    firstDrawMs:ms(firstDraw.ts),firstPresentationMs:ms(fp.ts),firstContentfulPresentationMs:ms(fcp.ts),
    priorDisplaysMs:old.map(e=>ms(e.ts)),allPriorDisplaysAccountedFor:allOld,frames};
}
