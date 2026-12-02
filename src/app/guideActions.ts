import {config,guide} from './routes';
import {approvedPlan} from './caseSession';
import {fixturePaths} from '../engine/index.mjs';
import type {PlanPaths,WallPoint} from '../engine/index.mjs';

type Verb='point'|'click'|'open'|'select'|'chart-point';
type Cue={fraction:number,selector:string,verb:Verb,value?:string,uv?:WallPoint};
const key=(name:string)=>'[data-guide-target="'+name+'"]';
const point=(fraction:number,selector:string):Cue=>({fraction,selector,verb:'point'});
const control=(fraction:number,name:string,verb:Verb='click',value?:string):Cue=>({fraction,selector:key(name),verb,value});
const row=(index:number)=>'[aria-label] dl > div:nth-child('+index+')';
const n=config.cases.wren.twinReview.toReview.value;
// This chart accepts two endpoints per straight line. The authored case
// intentionally uses two straight strokes; never drop intermediate vertices.
const paths=fixturePaths(approvedPlan);
export const matchesGuidedChart=(sketch:PlanPaths|null)=>sketch!==null&&JSON.stringify(sketch)===JSON.stringify(paths);
const endpoints=paths.flat();
// This is an allow-list of ordinary controls, never a sequence of state writes.
// The identity form and download action deliberately have no cue.
export const tape:Record<string,Cue[]>={
  'TW-3':[control(.28,'open-review')],
  'TW-4':[...Array.from({length:n},(_,i)=>control(.1+i*.56/Math.max(1,n),'review-item')),control(.83,'load-twin-record')],
  'FI-2':[point(.21,row(1)),point(.57,row(2))],
  'FI-3':config.cases.wren.channels.map((_,i,a)=>point(.14+i*.7/a.length,row(i+1))),
  'FI-4':[point(.16,'[aria-label="Wave findings"] [data-highlight="true"]'),point(.60,'[aria-label="Wave findings"] [data-highlight="true"] dd')],
  'PL-1':[control(.18,'run-study'),point(.77,'[data-computed-study]')],
  'PL-2':[control(.09,'open-chart'),control(.21,'edit-chart'),...endpoints.map((uv,i):Cue=>({fraction:.33+i*.55/Math.max(1,endpoints.length-1),selector:key('wall-chart'),verb:'chart-point',uv}))],
  'PL-3':[control(.18,'run-study'),point(.77,'[data-computed-study]')],
  'PL-4':[point(.17,key('computed-before')),point(.55,'[data-computed-study]')],
  'PL-5':[control(.13,'plan-version','select',approvedPlan),point(.38,row(1)),point(.68,row(2))],
  'HO-2':[control(.18,'load-plan-record'),control(.57,'inspect-lines','open')],
  'HO-3':[control(.21,'recorded-delivery','open'),point(.64,'[data-guide-target="recorded-delivery"] + p + p + p')]
};
export const cuesFor=(index:number)=>tape[guide[index].code].map(c=>({...c,at:c.fraction*guide[index].ms}));
// The two irreversible/public-facing actions (signature creation in this
// sitting and file saving) are intentionally absent. Recorded sign-offs load
// the original signed record only after its review/selection guard succeeds.
export function chartScreenPoint(el:Element,c:Cue){
  if(!(el instanceof SVGSVGElement)||!c.uv)return null;
  const m=el.getScreenCTM();return m?new DOMPoint(...c.uv).matrixTransform(m):null;
}
export function operate(el:Element,c:Cue){
  if(c.verb==='point')return true;
  if(c.verb==='chart-point'){
    const p=chartScreenPoint(el,c);if(!p)return false;
    el.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,button:0,isPrimary:true,pointerType:'mouse',clientX:p.x,clientY:p.y}));return true;
  }
  if(c.verb==='select'){
    if(!(el instanceof HTMLSelectElement)||el.disabled||![...el.options].some(o=>o.value===c.value))return false;
    el.value=c.value!;el.dispatchEvent(new Event('change',{bubbles:true}));return true;
  }
  if(c.verb==='open'){
    if(!(el instanceof HTMLElement)||el.tagName!=='SUMMARY'||!(el.parentElement instanceof HTMLDetailsElement))return false;
    if(!el.parentElement.open)el.click();return true;
  }
  if(!(el instanceof HTMLButtonElement)||el.disabled||el.form)return false;
  el.click();return true;
}
