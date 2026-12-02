import {config,demo,word} from './routes';
import type {PlanPaths} from '../engine/index.mjs';
import {flags,makeIntake,remainingFlags,selectedContour,validEvidence,type Decision,type Evidence,type Intake} from './intake';

const w=config.cases.wren;
export const attending=config.cases.people.find(person=>person.id===config.cases.signedInAs)!;
export const versions=w.versions.plan.map(p=>p.v as PlanVersion);
export const approvedPlan=w.versions.current.plan as PlanVersion;
export type PlanVersion='v1'|'v2';
export type PlanSelection=PlanVersion|'none'|'sketch';
export const planLabel=(v:PlanSelection)=>v==='none'?'No plan':v==='sketch'?'Wall sketch':'Plan '+v;
export type TwinStage='scan'|'review'|'signed';
export type Signature='record'|'sitting'|null;
export type ResultSummary={caseId:string,version:string,space:string,siteId:number|null,lineCount:number,lengthMm:number,pointCount:number,tested:number,loops:{name:string,ms:number}[]};
export type Session={
  caseId:string; startedAt:string; twin:TwinStage; twinSign:Signature; remaining:number; intake:Intake;
  selected:PlanSelection; sketch:PlanPaths|null; inspectedTwinVersion:string; signature:Signature; received:boolean;
  lastReceipt:{plan:PlanVersion,signature:Exclude<Signature,null>}|null; result:ResultSummary|null; baseline:ResultSummary|null;
};
export type Book={current:Session|null,past:Session[],future:Session[]};
export const emptyBook=():Book=>({current:null,past:[],future:[]});
export const recordSig=(id:string)=>w.signoffs.find(s=>s.id===id)!;
export const receivedLabel=()=>word('received').replace('{room}',w.handoff.room.value);
export const workingPlan=(s:Session)=>s.selected==='none'||s.selected==='sketch'?null:w.plans[s.selected];
export function preset(code:string):Session{
  const group=code.split('-')[0];
  const handoff=['HO','PO'].includes(group)||code==='SY-2';
  const hasPlan=handoff||group==='PL'&&code!=='PL-1';
  const twin:TwinStage=code==='TW-4'?'review':group==='TW'?'scan':'signed';
  return {caseId:demo.slug,startedAt:code,intake:makeIntake(code),twin,twinSign:twin==='signed'?'record':null,remaining:twin==='signed'?0:w.twinReview.toReview.value,selected:hasPlan?approvedPlan:'none',sketch:null,inspectedTwinVersion:twin==='signed'?w.versions.current.twin:w.versions.twin[0].v,signature:handoff&&code!=='HO-1'?'record':null,received:false,lastReceipt:null,result:null,baseline:null};
}
export type Action={type:'enter'|'restore'|'replay',code:string}|{type:'restoreBook',book:Book}|{type:'choose',version:PlanSelection}|{type:'editSketch',paths:PlanPaths}|{type:'inspectTwin',version:string}|{type:'engineResult',from:Session,version:PlanSelection,result:ResultSummary}|{type:'receive',identity:Identity}|{type:'slice',index:number}|{type:'focusFlag',id:string}|{type:'seen',e:Evidence}|{type:'decide',id:string,decision:Decision}|{type:'undo'|'redo'|'useMRI'|'openReview'|'signTwin'|'signPlan'|'loadTwinRecord'|'loadPlanRecord'};
export function exportBlock(s:Session):string|null{
  if(s.caseId!==demo.slug)return 'This handoff is available only for the featured demo case.';
  if(s.twin!=='signed')return 'Review and sign the twin before handoff.';
  if(s.selected==='none')return 'Select a plan before handoff.';
  if(s.selected==='sketch')return 'A wall sketch cannot be signed or exported. Select the approved recorded plan for handoff.';
  if(s.selected!==approvedPlan)return 'This is a historical comparison, not the approved handoff version.';
  if(!s.signature)return 'The plan is not signed. Review it before handoff.';
  return null;
}
export function sessionReducer(book:Book,a:Action):Book{
  const current=book.current;
  if(a.type==='restoreBook')return a.book;
  if(a.type==='enter')return current?book:{...book,current:preset(a.code)};
  if(a.type==='replay')return {current:preset(a.code),past:current?[...book.past,current]:[],future:[]};
  if(!current)return book;
  if(a.type==='undo')return book.past.length?{current:book.past.at(-1)!,past:book.past.slice(0,-1),future:[current,...book.future]}:book;
  if(a.type==='redo')return book.future.length?{current:book.future[0],past:[...book.past,current],future:book.future.slice(1)}:book;
  let next:Session=current;
  switch(a.type){
    case 'restore':next=preset(a.code);break;
    case 'useMRI':{if(current.twin!=='scan'||!current.intake.series){const start=preset('TW-1');next={...start,intake:{...start.intake,series:'mri'}}}break}
    case 'slice':if(current.intake.series&&a.index!==current.intake.slice&&Number.isInteger(a.index)&&a.index>=1&&a.index<=w.scans.mri.slices.value)next={...current,intake:{...current.intake,slice:a.index}};break;
    case 'openReview':if(current.twin==='scan'&&current.intake.series==='mri')next={...current,twin:'review'};break;
    case 'focusFlag':if(current.twin==='review'&&a.id!==current.intake.flag&&flags.some(f=>f.id===a.id))next={...current,intake:{...current.intake,flag:a.id}};break;
    case 'seen':{const i=current.intake;if(current.twin==='review'&&a.e.id===i.flag&&validEvidence(a.e)&&i.seen[a.e.id]?.hash!==a.e.hash)return {...book,current:{...current,intake:{...i,seen:{...i.seen,[a.e.id]:a.e}}}};break}
    case 'decide':{const i=current.intake,e=i.seen[a.id];if(current.twin!=='review'||i.flag!==a.id||!e||!validEvidence(e))break;
      const intake={...i,decisions:{...i.decisions,[a.id]:{decision:a.decision,evidence:e}}},left=remainingFlags(intake);
      intake.flag=left.find(f=>!intake.decisions[f.id])?.id??left.find(f=>f.id!==a.id)?.id??left[0]?.id??a.id;next={...current,intake,remaining:left.length};break}
    case 'signTwin':if(current.twin==='review'&&current.remaining===0)next={...current,twin:'signed',twinSign:'sitting',inspectedTwinVersion:w.versions.current.twin};break;
    case 'inspectTwin':if(current.inspectedTwinVersion!==a.version&&w.versions.twin.some(t=>t.v===a.version))next={...current,inspectedTwinVersion:a.version};break;
    case 'choose':if(current.selected!==a.version&&(a.version!=='sketch'||current.sketch))next={...current,selected:a.version,signature:null,received:false,result:null};break;
    case 'editSketch':next={...current,sketch:a.paths,selected:'sketch',signature:null,received:false,result:null};break;
    case 'signPlan':if(current.selected===approvedPlan&&current.twin==='signed'&&!current.signature)next={...current,signature:'sitting',received:false};break;
    case 'loadTwinRecord':if(current.twin==='review'&&current.remaining===0&&flags.every(f=>current.intake.decisions[f.id]?.decision==='correct'))next={...current,twin:'signed',twinSign:'record',inspectedTwinVersion:w.versions.current.twin};break;
    case 'loadPlanRecord':if(current.twin==='signed'&&current.twinSign==='record'&&current.selected===approvedPlan&&!current.signature)next={...current,signature:'record'};break;
    case 'receive':if(!current.received&&prepareHandoff(current,a.identity).ok)next={...current,received:true,lastReceipt:{plan:current.selected as PlanVersion,signature:current.signature!}};break;
    case 'engineResult':if(current===a.from&&current.selected===a.version&&current.caseId===a.result.caseId)next={...current,result:a.result,baseline:a.version==='none'&&a.result.siteId===null?a.result:current.baseline};break;
  }
  return next===current?book:{current:next,past:[...book.past,current],future:[]};
}
export function signatureText(s:Session){
  if(s.signature==='sitting')return 'Signed in this sitting. '+attending.name+'.';
  if(s.signature==='record'){const v=recordSig('plan-signed');return [v.what,v.who,v.when].join('. ')}
  return 'Not signed.';
}
export type Identity={name:string,id:string};
export function prepareHandoff(s:Session,typed:Identity){
  const blocked=exportBlock(s);if(blocked)return {ok:false as const,reason:blocked};
  // Both independent fields must match the immutable invented record. Never
  // echo a rejected value or serialize it to history, storage or the file.
  if(typed.name.trim()!==demo.patient||typed.id.trim()!==demo.id)return {ok:false as const,reason:'Name or case ID does not match the demo record. Nothing was downloaded.'};
  const selected=s.selected as PlanVersion,plan=w.plans[selected];
  const payload={
    schema:'priorbeat.demo-handoff/1',disclaimer:config.brand.footLine,
    destination:{facility:config.cases.hospital,room:w.handoff.room.value},
    identity:{name:demo.patient,caseId:demo.id},
    twin:{version:w.versions.current.twin,signoff:s.twinSign==='sitting'?{source:'this sitting',who:attending.name,what:'Signed in this sitting.',when:null}:{source:'recorded',...recordSig('twin-signed')},
      ...(Object.keys(s.intake.decisions).length?{syntheticOutlineReview:flags.map(f=>{const r=s.intake.decisions[f.id];return {id:f.id,slice:f.slice,structure:f.label,decision:r.decision,selectedContour:selectedContour(r)}})}:{})},
    plan:{version:selected,provenance:'recorded demo plan',lines:plan.lines.value,lengthMm:plan.length.value,points:plan.points?.value??null,targets:plan.lineList?.map(l=>({name:l.name,location:l.place,lengthMm:l.length.value,points:l.points.value}))??null,approach:w.plans.approach.value,recordedResult:plan.result.value},
    demoSafety:{nearestArteryMm:w.safety.nearestArtery.value,breathingNerveMm:w.safety.breathingNerve.value,clot:w.safety.clot.value},
    approval:s.signature==='record'?{source:'recorded',...recordSig('plan-signed')}:{source:'this sitting',who:attending.name,what:'Signed in this sitting.',when:null},
    transfer:{mode:'local demo download; no network transmission',receivedBy:w.handoff.room.value,by:attending.name,recordedTime:s.signature==='record'?w.handoff.sent.value:null}
  };
  return {ok:true as const,filename:[config.brand.name.toLowerCase(),demo.slug,selected,'demo-handoff'].join('-')+'.json',body:JSON.stringify(payload,null,2)+'\n',payload};
}
