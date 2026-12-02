import {config,byCode,demo} from '../app/routes';
import {record as panelRecord} from '../copy/record';
import {approvedPlan,emptyBook,exportBlock,recordSig,sessionReducer,type Book,type ResultSummary,type Session} from '../app/caseSession';
import {tape} from '../app/guideActions';
import {caseId,engine,fixturePaths,type PlanPaths,type Result,type WallPoint} from '../engine/index.mjs';
import {filmState} from './timeline';

type Lane='recorded-replay'|'keep-visitor-sketch';
type TestPhase='not-started'|'pending-editorial-reveal'|'completed';
type Study={phase:TestPhase, result:ResultSummary|null};
const study=(phase:TestPhase='not-started',result:ResultSummary|null=null):Study=>({phase,result});
const record=config.cases.wren;
const allowedShots=new Set(['F-06','F-07','F-08','F-09','F-10','F-11','F-12']);
const chartSpace='wren-demo-wall-mm/v1';
// Only non-identifying static chart panels. Never request an identity, export
// payload, patient summary or an invented numerical substitute for a missing painter.
const panelScreens=new Set(['TW-3','TW-4','FI-2','FI-3','FI-4','FI-9','PL-5']);
function assert(ok:unknown,why:string):asserts ok {if(!ok)throw Error('Film case study: '+why);}
function summarize(r:Result):ResultSummary{
  assert(r.space===chartSpace && r.tested.every(s=>s.sourceAlive),'unexpected chart or disconnected pacing site');
  return {caseId:r.caseId,version:String(r.version),space:r.space,siteId:null,
    lineCount:r.lines.length,lengthMm:r.totalLengthMm,pointCount:r.pointCount,tested:r.tested.length,
    loops:r.loops.map(l=>({name:l.name,ms:l.ms}))};
}

/** Explicit offline preparation: two solves using the same function as the shipping
 * worker. Not an import-time job or a UI-thread render hook. Only the closed fixture
 * is accepted: no patient/identity input, arbitrary paths or network. */
export function createFilmCaseStudy(){
  const paths=fixturePaths(approvedPlan);
  const baseline=summarize(engine(caseId,[],{mapSiteId:0}));
  const sketch=summarize(engine(caseId,paths,{mapSiteId:0}));
  const bodyLength=config.film.fps*config.film.length.planningSeconds;
  const cues=new Map<string,{first:number,out:number,route:string}>();
  const routes=new Map<string,{first:number,out:number}>();
  for(let f=0;f<bodyLength;){
    const s=filmState(f), key=s.shot+':'+s.cue.index;
    cues.set(key,{first:f,out:s.cue.out,route:s.route.code});
    if(allowedShots.has(s.shot)){
      const old=routes.get(s.route.code);
      if(old)assert(old.out===f,'cannot map separated visits to the same guide control');
      routes.set(s.route.code,{first:old?.first??f,out:s.cue.out});
    }
    f=s.cue.out;
  }
  function at(shot:string,index:number,route:string){
    const c=cues.get(shot+':'+index);assert(c?.route===route,'cue no longer matches '+route);return c.first;
  }
  // Recorded app controls determine the order and guard. Their fractions are
  // fitted to the film's actual route span, not the separate guided tour clock.
  function controls(code:string,name:string){const r=routes.get(code)!;
    const list=tape[code].filter(c=>c.selector==='[data-guide-target="'+name+'"]');
    assert(list.length>0,'missing recorded guide control '+name);
    return list.map(c=>r.first+Math.round(c.fraction*(r.out-r.first-1)));
  }
  const enter=at('F-06',0,'TW-3'),close=at('F-13',0,'S-1');
  const baselineStart=at('F-09',1,'PL-1'),baselineReveal=at('F-09',2,'PL-1');
  const drawing=at('F-10',0,'PL-2'),complete=at('F-10',1,'PL-2');
  const planStart=at('F-10',2,'PL-3'),stop=at('F-10',3,'PL-3');
  assert(filmState(stop).landmarks.includes('wave-stops'),'wrong result landmark');
  const reselect=at('F-11',0,'PL-5'),receipt=at('F-12',2,'HO-3');
  const points=tape['PL-2'].filter(c=>c.verb==='chart-point');
  assert(JSON.stringify(points.map(c=>c.uv))===JSON.stringify(paths.flat())&&paths.every(p=>p.length===2),'guide/fixture strokes changed');
  type State={session:Session;pending:WallPoint|null;before:Study;after:Study;historicalReceipt:boolean};
  type Change=(s:State)=>void;
  function sequence(lane:Lane){
    const events=new Map<number,Change[]>();
    const event=(f:number,change:Change)=>events.set(f,[...(events.get(f)??[]),change]);
    // Whitelist only non-signing actions. Never allow signTwin, signPlan,
    // receive, prepareHandoff(), identity entry or file creation in this adapter.
    type SafeAction=Extract<Parameters<typeof sessionReducer>[1],{type:'choose'|'editSketch'|'engineResult'}>|
      {type:'openReview'|'reviewOne'|'loadTwinRecord'|'loadPlanRecord'};
    const apply=(s:State,action:SafeAction)=>{
      s.session=sessionReducer({current:s.session,past:[],future:[]},action).current!;
    };
    const entered:Book=sessionReducer(emptyBook(),{type:'enter',code:'TW-3'});
    let s:State={session:entered.current!,pending:null,before:study(),after:study(),historicalReceipt:false};
    for(const [name,type] of [['open-review','openReview'],['review-item','reviewOne'],['load-twin-record','loadTwinRecord']] as const){
      for(const f of controls(name==='open-review'?'TW-3':'TW-4',name))event(f,s=>apply(s,{type}));
    }
    event(baselineStart,s=>{s.before=study('pending-editorial-reveal')});
    event(baselineReveal,s=>{
      assert(s.session.selected==='none','baseline selection');
      apply(s,{type:'engineResult',from:s.session,version:'none',result:baseline});
      s.before=study('completed',s.session.baseline);
    });
    event(drawing,s=>apply(s,{type:'editSketch',paths:[]}));
    // The last real chart point lands on the cut plan's second-line cue. The
    // exact four points come from the guide's ordinary chart-input tape.
    points.forEach((p,i)=>{
      const f=drawing+Math.round((complete-drawing)*p.fraction/points.at(-1)!.fraction);
      event(f,s=>{
        const q:WallPoint=[...p.uv!];
        if(i%2===0)s.pending=q;
        else{
          assert(s.pending,'line missing its first endpoint');
          const next:PlanPaths=[...(s.session.sketch??[]),[s.pending,q]];
          apply(s,{type:'editSketch',paths:next});s.pending=null;
        }
      });
    });
    event(planStart,s=>{
      assert(s.session.selected==='sketch'&&JSON.stringify(s.session.sketch)===JSON.stringify(paths),'refuse stale chart solve');
      s.after=study('pending-editorial-reveal');
    });
    event(stop,s=>{
      apply(s,{type:'engineResult',from:s.session,version:'sketch',result:sketch});
      s.after=study('completed',s.session.result);
    });
    if(lane==='recorded-replay'){
      event(reselect,s=>apply(s,{type:'choose',version:approvedPlan}));
      for(const f of controls('HO-2','load-plan-record'))event(f,s=>apply(s,{type:'loadPlanRecord'}));
      event(receipt,s=>{
        assert(s.session.signature==='record'&&!exportBlock(s.session),'historical receipt without recorded inputs');
        s.historicalReceipt=true;
      });
    }
    const keys=[enter,...events.keys()].sort((a,b)=>a-b);
    return keys.map(f=>{
      // Copy the projection once per changed cue. The reducer is immutable.
      s={...s};for(const fn of events.get(f)??[])fn(s);
      assert(s.session.twinSign!=='sitting'&&s.session.signature!=='sitting'&&!s.session.received&&!s.session.lastReceipt,'forbidden provenance');
      return {first:f,s};
    });
  }
  const table={'recorded-replay':sequence('recorded-replay'),'keep-visitor-sketch':sequence('keep-visitor-sketch')};
  const signed=(id:string,loaded:Session['signature'])=>loaded==='record'?
    {source:'recorded' as const,id,when:recordSig(id).when}:null;
  return function filmCaseState(frame:number,lane:Lane='recorded-replay'){
    const film=filmState(frame);
    if(!Object.hasOwn(table,lane))throw new RangeError('Unsupported film case study lane');
    const base={frame,shot:film.shot,route:film.route.href,screen:film.route.code,landmarks:film.landmarks,
      missing:[...film.delivery.missing],productFootage:false as const};
    if(frame<enter||frame>=close)return {...base,scope:film.camera.status==='blocked-macro'?'blocked-macro' as const:'outside-workspace' as const,workspace:null};
    const t=table[lane];let i=t.length-1;while(t[i].first>frame)i--;
    const s=t[i].s,work=s.session;
    const selectedRecord=work.selected===approvedPlan;
    const hold=exportBlock(work);
    // Deep copy ensures callers cannot mutate either lane's retained solver or session.
    return {...base,scope:'numeric-chart-only' as const,workspace:structuredClone({
      lane,stage:byCode(film.route.code).group,moment:film.caseMoment,chartSpace,
      recordedPanel:panelScreens.has(film.route.code)?{source:'recorded-demo-panel',measuredOnAtlas:false,
        ...panelRecord(film.route.code,demo)}:null,
      twin:{stage:work.twin,version:work.inspectedTwinVersion,unreviewed:work.remaining,
        signoff:signed('twin-signed',work.twinSign),signedInThisSitting:false},
      plan:{selected:work.selected,recordedVersion:selectedRecord?approvedPlan:null,
        recordedNumbers:selectedRecord?{lines:record.plans[approvedPlan].lines.value,lengthMm:record.plans[approvedPlan].length.value,
          points:record.plans[approvedPlan].points?.value??null}:null,
        workingSketch:work.sketch,pendingEndpoint:s.pending,signoff:signed('plan-signed',work.signature),
        signedInThisSitting:false,selectedCalculation:work.result},
      tests:{baseline:s.before,workingSketch:s.after},
      handoff:{status:hold?'held':'recorded-plan-eligible',heldBecause:hold,requiresIdentityBeforeAnyManualDownload:true,
        historicalDelivery:s.historicalReceipt?{source:'historical-record',time:record.handoff.sent.value,destination:record.handoff.room.value}:null,
        workingReceipt:null,downloaded:false,transmitted:false}
    })};
  };
}
