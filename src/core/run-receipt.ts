import type {WaveAnswer} from './wave-pack';

export type ReplaySelection='none'|'v1'|'v2'|'sketch';
export type RunKey={caseId:string;selection:ReplaySelection;revision:number;siteId:number|null};
export type RunReceipt={id:number;key:RunKey;mapSiteId:number;tested:number;field:WaveAnswer};
export const replaySite=(siteId:number|null)=>siteId??11;
export const replayHeading=(r:Pick<RunReceipt,'mapSiteId'|'tested'>)=>
  'Replay: Site '+(r.mapSiteId+1)+'; '+r.tested+(r.tested===1?' site tested':' sites tested');
export const planScreen=(screen?:string)=>screen==='PL-3'||screen==='PL-4';
const revisions=new WeakMap<object,number>(),resultIds=new WeakMap<object,number>();let revision=0;
const pathRevision=(paths:object|null|undefined)=>{
  if(!paths)return 0;let id=revisions.get(paths);if(id===undefined){id=++revision;revisions.set(paths,id);}return id;
};
export const runKey=(s:{caseId:string;selected:ReplaySelection;sketch?:object|null},siteId:number|null):RunKey=>
  ({caseId:s.caseId,selection:s.selected,revision:s.selected==='sketch'?pathRevision(s.sketch):0,siteId});
export function attachResult<T extends object>(summary:T,id:number){resultIds.set(summary,id);return summary;}
const same=(a:RunKey,b:RunKey)=>a.caseId===b.caseId&&a.selection===b.selection&&a.revision===b.revision&&a.siteId===b.siteId;
/** One newest run, plus the last actual no-cut baseline. Session/undo objects carry opaque IDs, not textures. */
export function receiptStore(){
  let serial=0,pending:{id:number;key:RunKey}|null=null,last:RunReceipt|null=null,base:RunReceipt|null=null;
  let version=0,before=false;const listeners=new Set<()=>void>();
  const notify=()=>{version++;for(const tell of listeners)tell();};
  return {
    listen:(tell:()=>void)=>{listeners.add(tell);return ()=>{listeners.delete(tell);};},snapshot:()=>version,
    isBefore:()=>before,compare(value:boolean){if(before!==value){before=value;notify();}},
    begin(key:RunKey){last=null;before=false;pending={id:++serial,key:{...key}};notify();return serial;},
    cancel(){pending=null;last=null;before=false;notify();},
    finish(id:number,key:RunKey,mapSiteId:number,tested:number,field:WaveAnswer){
      if(!pending||pending.id!==id||!same(pending.key,key)||field.caseId!==key.caseId||mapSiteId!==replaySite(key.siteId)||
        !Number.isInteger(tested)||tested<1||(key.siteId!==null&&tested!==1))return null;
      pending=null;last={id,key:{...key},mapSiteId,tested,field};
      if(key.selection==='none')base=last;
      notify();
      return last;
    },
    get(id:number|undefined,key:RunKey){return last&&last.id===id&&same(key,last.key)?last:null;},
    baseline(id:number|undefined,after:RunReceipt){return last===after&&after.key.selection!=='none'&&base&&base.id===id&&
      base.key.caseId===after.key.caseId&&base.mapSiteId===after.mapSiteId&&base.key.siteId===after.key.siteId?base:null;},
  };
}
export const runReceipts=receiptStore();
type Summary={siteId:number|null};
type Sitting={caseId:string;selected:ReplaySelection;sketch?:object|null;intake:object;result:Summary|null;baseline:Summary|null};
export function replayOf(s:Sitting|null,past:readonly Sitting[]=[]){
  const after=s?.result?runReceipts.get(resultIds.get(s.result),runKey(s,s.result.siteId)):null;
  // The numeric all-sites summary is the reducer's alone. A same-single-site no-cut run
  // must be an accepted result in this sitting's own past, never another sitting or an undone future.
  const saved=after&&s?(after.key.siteId===null?s.baseline:past.findLast(p=>p.intake===s.intake&&p.caseId===s.caseId&&p.selected==='none'&&p.result?.siteId===after.key.siteId)?.result):null;
  const baseline=after&&saved?runReceipts.baseline(resultIds.get(saved),after):null;
  return {after,baseline,shown:baseline&&runReceipts.isBefore()?baseline:after};
}
// The app attaches a validated receipt to this particular host and screen; the scene retrieves it on every draw.
const visible=new WeakMap<object,{screen:string;receipt:RunReceipt}>();
export function bindReplay(host:EventTarget,screen:string,receipt:RunReceipt|null){
  const old=visible.get(host);if(!old&&!receipt||old?.screen===screen&&old?.receipt===receipt)return;
  if(receipt&&planScreen(screen))visible.set(host,{screen,receipt});else visible.delete(host);
  host.dispatchEvent(new Event('priorbeat:plan-replay'));
}
export function visibleReplay(host:object,screen:string|undefined,caseId:string|undefined){
  const v=visible.get(host);return v&&v.screen===screen&&v.receipt.key.caseId===caseId?v.receipt:null;
}
