import {describe,expect,it,vi} from 'vitest';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {Worker} from 'node:worker_threads';
import type {Result} from '../engine/index.mjs';
import {createFilmCaseStudy} from './case-state';
import {deriveFilmIntakeEvidence} from './intake-preflight';
import {approvedPlan,emptyBook,prepareHandoff,preset,sessionReducer as reduce} from '../app/caseSession';
import {demo} from '../app/routes';
import * as slicer from '../app/sliceMesh';

const atlasPath='src/world/heart/cardiac-atlas.glb',atlas=readFileSync(atlasPath);
const seek=await createFilmCaseStudy(atlas),s=(f:number,lane?:'keep-visitor-sketch')=>seek(f,lane).workspace!;
const sha=(data:string|Uint8Array)=>createHash('sha256').update(data).digest('hex');
// Retained source oracles from 0e159e4; the frozen 86c5a82 reducer replaces
// the old 6eb60a7e... (see cut/CASE-STATE.md). Never regenerate at test time.
const pins:Record<string,string>={
 'config/showcase.json':'d639340982e2dc94e14e180a532bb83331e4c3d7d5b0f3375f5969775e14bf94',
 'cut/DEFAULT-GRID.json':'df83a8d077ccb523dd07a3e6f70b0f504c71abd3c9b82794855861eb87f1fdf6',
 // Shared, unwrapped fractional-frame integral; both historical seek transcripts remain pinned.
 'src/film/timeline.ts':'439e067de8fdc9b2ef89703bda2da640af469ee4d349526cd7753ec564251e87',
 'src/film/blocking.ts':'b2cfa7816718f7d77797d0f0dcff93fd5a0b122061f0809bc24aef3036e6d735',
 'src/app/routes.ts':'d6469bda1dd7435f774605f45d1615445bbcc6df4304ab5776d5a02e2f2cbaaa',
 'src/app/caseSession.ts':'c22cb0364e18f35cf7f5117260e5394c6712471b421d73fedbbe4e84a9f79476',
 'src/app/intake.ts':'c4a65f920bf568aa1879a2559a083aea6c4275cf63e8cd9c0f610f565c028a53',
 'src/app/sliceMesh.ts':'279eeb7ba62d8d78e86556b2a21b8752625e0d167c8e070c113c4eac383141d0',
 'src/app/TwinIntake.tsx':'4ee9ff3964a39d985258659ebd6c4de1b979fd16ca8de580b093bf786cb83953',
 [atlasPath]:'923b5b90832dcd5384cbc1b065825c1869e57fdee1b482d86bc3a893395ae6bc',
 'src/app/guideActions.ts':'ced227676bced22d16f307749a894737e915b1b3d160fa548e719114a4c9a70d',
 'src/copy/record.ts':'b19ef2882fe07b9b133a116bb8cbd38b8a0d38ec6c7fe59f03446ad0d3b0c416',
 'src/engine/README.md':'d04d7d9c9b7bc130fe845880cf5ca9cbd1844e8e8e4d0ae5d9bcfaea5bedb740',
 'src/engine/index.mjs':'d6b8a78f84d7a644dc2eb706a39330924da377fef6dea2663e29b1856373b2e3',
 'src/engine/worker.mjs':'b984a7cc439c4b4cf6d9c311e8dad47da26d9af77f49d9403fea1ce71901a711',
 'src/engine/grid.mjs':'799561900145f25ed30563dfcb74a00d50cb8092e3d21fad5b0c74ffa9f5f2ce',
 'src/engine/geometry.mjs':'4c2ba8ee76f1c696d42a7d34f3e5b2dca9d10c72bc85b5a8936e5f05a8177afe',
 'src/engine/wall.json':'175ee87205a2acde11334ebe54438b07f833de08c79abe7e1e915a1bba6090ac',
 'src/scenes/route-audit/80c3eef-worker-and-routes.md':'bc38b8e2bab680b6cd87567e263192fb390924c78a016bc66295554ccb2d6fe0',
 'references/approved/Cardiac Platform - Round 4 R4-F - 1666x2182.png':'076f5980a0ac13289148c25ab87590e65328e1ce4540010a31c8139ed94c1063',
 'references/approved/Cardiac Platform - Round 5 K1 - 1672x941.png':'fab1ba64cb6ca33b7d9161cf8b81ee0e768c6d2dd5120ef74c84a45a8f1a49c3'
};
// Independent transport uses the unchanged production worker (not a call to the
// adapter's engine). The full-result oracles below predate this adapter: see
// src/engine/README.md. They include every transferred site-0 arrival cell.
async function worker(strokes:number[][][]):Promise<Result>{
  const thread=new Worker(`
    const {parentPort,workerData}=require('node:worker_threads');
    globalThis.self={postMessage:(v,transfer)=>parentPort.postMessage(v,transfer)};
    import(workerData).then(()=>parentPort.on('message',data=>self.onmessage({data})));
  `,{eval:true,workerData:pathToFileURL(resolve('src/engine/worker.mjs')).href});
  try{
    return await new Promise<Result>((ok,no)=>{
      let progress=0;
      thread.once('error',no);
      thread.once('exit',code=>no(Error('Worker exited before a result: '+code)));
      thread.on('message',m=>{
        if(m.requestId!=='independent')return no(Error('Unexpected request'));
        if(m.type==='progress'){if(m.done!==++progress||m.total!==26)return no(Error('Progress gap'));return;}
        if(m.type!=='result'||progress!==26)return no(Error('Incomplete worker protocol'));
        ok(m.result);
      });
      thread.postMessage({type:'run',requestId:'independent',caseId:'c-0417',paths:strokes,options:{mapSiteId:0}});
    });
  }finally{await thread.terminate();}
}
describe('frame-seekable fictional case: no browser or renderer',()=>{
  it('matches the pre-presentation-change transcript for every seek in both lanes',()=>{
    const transcript=(lane:'recorded-replay'|'keep-visitor-sketch')=>{
      const digest=createHash('sha256');
      for(let f=0;f<2700;f++)digest.update(JSON.stringify(seek(f,lane))+'\n');
      return digest.digest('hex');
    };
    expect([transcript('recorded-replay'),transcript('keep-visitor-sketch')]).toEqual([
      'f52a12e83958ebc77b299a48d44c141315c5f723c23c2cd236b6ef44e4a064e6',
      'ad88f4b541cb457181d3702b39fc6433d20e5911297638645b02ac8f9ff951fe']);
  });
  it('keeps actual hold/keep/correct history, signatures and identity-gated payload independent of contact styling',async()=>{
    const {evidence}=await deriveFilmIntakeEvidence(atlas),[a,b]=evidence;
    let book=reduce(reduce(emptyBook(),{type:'enter',code:'TW-3'}),{type:'openReview'});
    const act=(action:Parameters<typeof reduce>[1])=>{book=reduce(book,action)};
    const refused=(action:Parameters<typeof reduce>[1])=>expect(reduce(book,action)).toBe(book);
    refused({type:'decide',id:a.id,decision:'correct'});refused({type:'seen',e:b});
    act({type:'seen',e:a});refused({type:'decide',id:b.id,decision:'correct'});
    act({type:'decide',id:a.id,decision:'hold'});refused({type:'loadTwinRecord'});
    expect(book.current!.remaining).toBe(4);
    for(const e of evidence.slice(1)){act({type:'seen',e});act({type:'decide',id:e.id,decision:'correct'})}
    expect(book.current!.remaining).toBe(1);
    act({type:'decide',id:a.id,decision:'keep'});expect(book.current!.remaining).toBe(0);
    refused({type:'loadTwinRecord'}); // zero remaining with a kept proposal is not four corrections
    act({type:'decide',id:a.id,decision:'correct'});
    expect(book.current!.intake.decisions[a.id]).toEqual({evidence:a,decision:'correct',history:['hold','keep','correct']});
    act({type:'loadTwinRecord'});act({type:'choose',version:approvedPlan});
    const identity={name:demo.patient,id:demo.id};
    const cold=prepareHandoff(preset('HO-3'),identity);
    if(!cold.ok)throw Error('Missing cold recorded handoff');
    expect([Buffer.byteLength(cold.body),sha(cold.body)]).toEqual([
      1401,'a9cd6771f475077b03b956a975b3b0c744481c83ef366e7b234d153818d29fdd']);
    expect(prepareHandoff(book.current!,identity).ok).toBe(false);act({type:'loadPlanRecord'});
    expect(prepareHandoff(book.current!,{...identity,id:'wrong'}).ok).toBe(false);
    const prepared=prepareHandoff(book.current!,identity);expect(prepared.ok).toBe(true);
    if(!prepared.ok)throw Error('Missing in-memory record');
    expect(book.current).toMatchObject({twinSign:'record',signature:'record',received:false,lastReceipt:null});
    expect([Buffer.byteLength(prepared.body),sha(prepared.body)]).toEqual([
      2324,'b29e3cb468c3ad95690594badaaac1c12570404212eacb8bc4e67e4ab8d24ec8']);
    act({type:'editSketch',paths:[]});expect(prepareHandoff(book.current!,identity).ok).toBe(false);
  });
  it('rejects a complete substitute contour receipt and an equal-length synthetic byte stream',async()=>{
    const {evidence}=await deriveFilmIntakeEvidence(atlas);
    const altered=evidence.map(e=>({...e,segments:e.segments+1}));
    for(const fake of [evidence,altered,new Uint8Array(atlas.length)])
      await expect(createFilmCaseStudy(fake as Uint8Array)).rejects.toThrow(/GLB/);
  });
  it('refuses manufactured geometry even after the original atlas SHA passes',async()=>{
    // Both substitutions pass the intake reducer's shape check. The film guard
    // must compare actual contour results against its independent crossing oracle.
    const section=slicer.section;
    for(const mode of ['offset','substitute'] as const){
      const hook=vi.spyOn(slicer,'section').mockImplementationOnce((...args)=>{
        const s=section(...args),lv=s.lines.LV;
        const lines=mode==='substitute'?[[0,0,1,1] as slicer.Segment]:
          lv.map(([a,b,c,d]):slicer.Segment=>[a+.25,b,c+.25,d]);
        return {...s,lines:{...s.lines,LV:lines}};
      });
      try{await expect(createFilmCaseStudy(atlas)).rejects.toThrow('Changed numeric contour or proposal for A')}
      finally{hook.mockRestore()}
    }
  });
  it('pins inputs without regenerating expected hashes',()=>{
    for(const [path,digest] of Object.entries(pins))expect(sha(readFileSync(path)),path).toBe(digest);
  });
  it('refuses missing, truncated, substituted and changed inputs before preparation',async()=>{
    const changed=new Uint8Array(atlas);changed[changed.length-1]^=1;
    for(const bad of [undefined,atlas.subarray(0,-1),{id:'A',hash:'4b1f8c99'},changed])
      await expect(createFilmCaseStudy(bad as Uint8Array)).rejects.toThrow(/GLB/);
  });
  it('rehearses only a measured, focused decision; numeric evidence never attests to paint',()=>{
    // Independent crossing witness: python3 src/film/intake-oracle.py.
    const exterior='Fused epicardium and outflow walls';
    const golden=[
      {id:'A',slice:97,mesh:'LV',segments:89,hash:'4b1f8c99',proposalHash:'93890971'},
      {id:'B',slice:142,mesh:exterior,segments:997,hash:'e9a97f15',proposalHash:'d65934f5'},
      {id:'C',slice:177,mesh:'RV',segments:108,hash:'4d640331',proposalHash:'b0d38521'},
      {id:'D',slice:212,mesh:exterior,segments:1256,hash:'3b051f5d',proposalHash:'f61e3b4d'}
    ];
    for(const [i,e] of golden.entries()){
      const f=[998,1010,1023,1035][i];
      expect(s(f-1).twin.intake.simulatedSeen[e.id]).toBeUndefined();
      expect(s(f).twin).toMatchObject({stage:'review',unreviewed:4-i,signoff:null,intake:{
        simulatedFocusedFlag:e.id,simulatedSeen:{[e.id]:e},filmPaintVerified:false,actualReviewActions:0}});
      expect(s(f).twin.intake.simulatedDecisions[e.id]).toBeUndefined();
      expect(s(f+1).twin).toMatchObject({unreviewed:3-i,signoff:null,intake:{simulatedDecisions:{
        [e.id]:{decision:'correct',history:['correct'],evidence:e}}}});
      expect(seek(f).missing).toContain('film-intake-painter-and-on-screen-review-witness');
    }
    expect(s(2534,'keep-visitor-sketch').twin.intake).toEqual(s(2219).twin.intake);
  });
  it('checks two actual sequential worker runs against independent frozen bytes and visible metrics',async()=>{
    const cases=[
      {paths:[],hash:'b9dc15a798b5a470ddc6c7131620afc5f6dfa006a598e7fd4cd57bb3d426a32c',
       computed:s(1800).tests.baseline.result,metrics:[3,0,0,0]},
      {paths:[[[34,22],[34,50]],[[64,17],[64,35]]],hash:'b8a001d599ebcba91f0181c6846f91ae58256c41ce9df7f67882373d37c130a3',
       computed:s(2100).tests.workingSketch.result,metrics:[0,2,46,14]},
    ];
    for(const c of cases){
      const actual=await worker(c.paths);
      expect(sha(JSON.stringify(actual,(_,v)=>ArrayBuffer.isView(v)?Array.from(v as Int32Array):v))).toBe(c.hash);
      expect(actual.tested).toHaveLength(26);expect(actual.tested.every(v=>v.sourceAlive)).toBe(true);
      expect(new Set(actual.tested.map(p=>p.site.id)).size).toBe(26);
      expect([actual.loops.length,actual.lines.length,actual.totalLengthMm,actual.pointCount]).toEqual(c.metrics);
      expect(c.computed).toMatchObject({tested:26,siteId:null,
        loops:actual.loops.map(l=>({name:l.name,ms:l.ms})),lineCount:actual.lines.length,
        lengthMm:actual.totalLengthMm,pointCount:actual.pointCount,space:actual.space});
    }
  });
  it('fits recorded review guards and real chart points to the exact film cues',()=>{
    expect(seek(0)).toMatchObject({scope:'blocked-macro',workspace:null});
    expect(seek(839)).toMatchObject({landmarks:['landing'],workspace:null});
    expect(s(840).twin).toMatchObject({stage:'scan',unreviewed:4,signoff:null});
    expect(s(990).twin).toMatchObject({stage:'review',unreviewed:4,signoff:null});
    expect(s(1079).twin).toMatchObject({stage:'signed',unreviewed:0,version:'v3',signoff:{source:'recorded',when:'Mon 16:10'}});
    expect(s(1739).tests.baseline.phase).toBe('not-started');
    expect(s(1740).tests.baseline).toEqual({phase:'pending-editorial-reveal',result:null});
    expect(s(1799).tests.baseline.result).toBeNull();expect(s(1800).tests.baseline.result?.loops).toHaveLength(3);
    expect(s(1920).plan).toMatchObject({selected:'sketch',recordedNumbers:null,workingSketch:[],selectedCalculation:null});
    expect(s(1979).plan.workingSketch).toEqual([[[34,22],[34,50]]]);expect(s(1979).plan.pendingEndpoint).toEqual([64,17]);
    expect(s(1980).plan.workingSketch).toEqual([[[34,22],[34,50]],[[64,17],[64,35]]]);
    expect(s(2039).tests.workingSketch.phase).toBe('not-started');
    expect(s(2040).tests.workingSketch.phase).toBe('pending-editorial-reveal');
    expect(s(2099).plan.selectedCalculation).toBeNull();
    expect(seek(2100).landmarks).toEqual(['wave-stops']);
    expect(s(2100).plan.selectedCalculation).toMatchObject({tested:26,loops:[],lineCount:2,lengthMm:46,pointCount:14});
    expect(s(2145).stage).toBe('PL');expect(seek(2145).screen).toBe('PL-4');
    expect(s(2220).recordedPanel).toMatchObject({source:'recorded-demo-panel',measuredOnAtlas:false,
      rows:expect.arrayContaining([{key:'Nearest artery',value:'11 mm'},{key:'Breathing nerve',value:'23 mm'}])});
    expect(s(2475).recordedPanel).toBeNull();
  });
  it('does not convert matching sketch geometry into a signed record or leak stale results across reselection',()=>{
    expect(s(2219).plan.selected).toBe('sketch');expect(s(2219).handoff.status).toBe('held');
    expect(s(2220).plan).toMatchObject({selected:'v2',recordedVersion:'v2',recordedNumbers:{lines:2,lengthMm:46,points:14},
      signoff:null,selectedCalculation:null});
    expect(s(2220).tests.workingSketch.result).not.toBeNull();
    expect(s(2355).handoff.status).toBe('held');
    expect(s(2400).plan.signoff).toEqual({source:'recorded',id:'plan-signed',when:'Tue 16:49'});
    expect(s(2474).handoff.historicalDelivery).toBeNull();
    expect(s(2475).handoff).toMatchObject({status:'recorded-plan-eligible',requiresIdentityBeforeAnyManualDownload:true,
      historicalDelivery:{source:'historical-record',time:'Tue 16:52',destination:'Room 2'},workingReceipt:null,downloaded:false,transmitted:false});
    const alt=s(2534,'keep-visitor-sketch');
    expect(alt.plan.selected).toBe('sketch');expect(alt.plan.recordedNumbers).toBeNull();expect(alt.plan.signoff).toBeNull();
    expect(alt.plan.workingSketch).toEqual(s(2534).plan.workingSketch);
    expect(alt.handoff).toMatchObject({status:'held',historicalDelivery:null,workingReceipt:null,downloaded:false,transmitted:false});
    expect(alt.handoff.heldBecause).toMatch(/sketch/i);
    expect(seek(2535).workspace).toBeNull();expect(seek(2699).landmarks).toEqual(['last-frame']);
  });
  it('replays both lanes for all frames forward, shuffled and backwards, without a clock or consumer mutation',()=>{
    const frames=Array.from({length:2700},(_,i)=>i);let x=16841;
    for(let i=frames.length-1;i>0;i--){x=(Math.imul(x,1664525)+1013904223)>>>0;const j=x%(i+1);[frames[i],frames[j]]=[frames[j],frames[i]];}
    for(const lane of ['recorded-replay','keep-visitor-sketch'] as const){
      const expected=Array.from({length:2700},(_,f)=>{
        const out=seek(f,lane);
        if(out.workspace?.twin.signedInThisSitting||out.workspace?.plan.signedInThisSitting||out.workspace?.handoff.workingReceipt)throw Error('Local signature or receipt');
        return JSON.stringify(out);
      });
      const poisoned=seek(2400,lane);poisoned.workspace!.plan.workingSketch![0][0][0]=-999;
      poisoned.workspace!.tests.workingSketch.result!.loops.push({name:'invalid',ms:-999});
      for(const f of frames)if(JSON.stringify(seek(f,lane))!==expected[f])throw Error('Shuffled seek: '+f);
      for(let f=2699;f>=0;f--)if(JSON.stringify(seek(f,lane))!==expected[f])throw Error('Reverse seek: '+f);
    }
    for(const f of [-1,2700,1.5,NaN])expect(()=>seek(f)).toThrow();
    expect(()=>seek(2400,'patient-input' as never)).toThrow();
  });
});
