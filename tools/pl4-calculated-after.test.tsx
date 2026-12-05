import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {Worker as Thread} from 'node:worker_threads';
import {afterEach,expect,it,vi} from 'vitest';
import {LocalStudy} from '../src/app/LocalStudy';
import {CaseContext,SessionPanel} from '../src/app/SessionPanels';
import {byCode,demo} from '../src/app/routes';
import {Workspace} from '../src/app/Workspace';
import {emptyBook} from '../src/app/caseSession';
import {wallBookReducer as reduce,type WallAction,type WallBook} from '../src/app/wallPoint';
import {fixturePaths} from '../src/engine/index.mjs';

// Only adapt the event API; exercise the shipping client, worker and UI handler.
class ModuleWorker{
  t:Thread;onmessage?:(e:{data:unknown})=>void;onerror?:(e:Error)=>void;
  constructor(url:URL){
    expect(url.pathname.endsWith('/src/engine/worker.mjs')).toBe(true);
    this.t=new Thread(`const {parentPort,workerData}=require('node:worker_threads');
      globalThis.self={postMessage:(v,t)=>parentPort.postMessage(v,t)};
      import(workerData).then(()=>parentPort.on('message',data=>self.onmessage({data})))`,
      {eval:true,workerData:url.href,execArgv:[]});
    this.t.on('message',data=>this.onmessage?.({data}));this.t.on('error',e=>this.onerror?.(e));
  }
  postMessage(x:unknown){this.t.postMessage(x)}terminate(){void this.t.terminate()}
}
// Where the calculation stands. On PL-4 it is the pane's first block since 5 December 2026
// (the lead's orders of 12:13 and 12:36 AM MT: the answer stands first, the Before line
// directly above it); on PL-1 and PL-3 it is the last part of the study section. So the
// reader finds it by its own hooks wherever it stands: the Before line, then the result's
// card or the line that says none is saved. The record is the pane without those.
const calcParts=/<p data-guide-target="computed-before">[^<]*<\/p>|<div data-computed-study[^>]*>[\s\S]*?<\/p><\/div>|<p>No calculation saved for this selection\.[\s\S]*?<\/p>/g;
function calculation(html:string){
  const found=html.match(calcParts)??[],results=found.filter(part=>!part.startsWith('<p data-guide-target='));
  // One result, the card or the line, never both; at most one Before line, and it stands directly above the result.
  expect(results.length).toBe(1);expect(found.length-results.length).toBeLessThanOrEqual(1);
  expect(html).toContain(found.join(''));
  const record=html.replace(calcParts,'');
  // The hooks took the calculation and nothing more: the record still holds the state line,
  // the plan select and the study section's own heading.
  expect(record).toMatch(/<div class="_state_[^"]*">[^<]+<b>\/<\/b>/);
  expect(record).toContain('data-guide-target="plan-version"');expect(record).toContain('aria-label="Local wall study"><h3>Local wall study</h3>');
  return {record,local:found.join('')};
}
function* nodes(n:React.ReactNode):Generator<React.ReactElement<Record<string,any>>>{
  for(const a of React.Children.toArray(n))if(React.isValidElement<Record<string,any>>(a)){
    yield a;yield* nodes(a.props.children);
  }
}
function rig(){
  vi.stubGlobal('Worker',ModuleWorker);
  let b:WallBook=reduce(emptyBook(),{type:'enter',code:'PL-1'});
  const dispatch=(a:WallAction)=>{b=reduce(b,a)};
  function run(site:number|null=null,code='PL-1'){
    dispatch({type:'enter',code});let click!:()=>Promise<void>;
    function Probe(){const body=LocalStudy({session:b.current!,code,dispatch}),els=[...nodes(body)];
      const sel=els.find(x=>x.type==='select');if(sel&&site!==null&&sel.props.value!==String(site-1))sel.props.onChange({target:{value:String(site-1)}});
      click=els.find(x=>x.props['data-guide-target']==='run-study')!.props.onClick;return body}
    renderToStaticMarkup(<Probe/>);return click();
  }
  function read(code='PL-4'){
    dispatch({type:'enter',code});
    const html=renderToStaticMarkup(<CaseContext.Provider value={{book:b,dispatch}}><SessionPanel screen={byCode(code)}/></CaseContext.Provider>);
    const {record:history,local}=calculation(html);
    const rows=(s:string)=>Object.fromEntries([...s.matchAll(/<dt>([^<]+)<\/dt><dd>([^<]+)<\/dd>/g)].map(m=>[m[1],m[2]]));
    const out={selection:b.current!.selected,before:local.match(/Before · [^<]+/)?.[0]??null,record:rows(history),computed:rows(local),
      heading:local.match(/<div data-computed-study[^>]*><h3>([^<]+)<\/h3>/)?.[1]??null,
      resultNote:local.match(/<div data-computed-study[^>]*>[\s\S]*?<p>([^<]+)<\/p>/)?.[1]??null,
      empty:local.includes('No calculation saved for this selection.'),single:local.match(/This result covers Site \d+ only\./)?.[0]??null};
    expect(history).not.toContain('After ·');
    if(!out.heading)expect(local).not.toContain('After ·');
    console.info(JSON.stringify({code,...out}));return out;
  }
  function workspace(){
    dispatch({type:'enter',code:'PL-4'});
    return renderToStaticMarkup(<CaseContext.Provider value={{book:b,dispatch}}><Workspace
      screen={byCode('PL-4')} patient={demo} dockedTools={false} slot={()=>{}} open={()=>{}} play={()=>{}} previousStage="Plan"/></CaseContext.Provider>);
  }
  return {dispatch,run,read,workspace};
}
const before='Before · 3 loops from 26 sites with no treatment lines.';
const selected='Result for the selected drawing on a simplified demo wall model.';
const untreated='Result for a simplified demo wall model with no treatment lines.';
afterEach(()=>vi.unstubAllGlobals());
it('keeps the completed featured comparison and every closed plan option within the Words rule',async()=>{
  const h=rig();await h.run();h.dispatch({type:'editSketch',paths:fixturePaths('v2')});
  h.dispatch({type:'choose',version:'v2'});await h.run(null,'PL-3');
  const html=h.workspace();
  const all=html.match(/<select\b[^>]*data-guide-target="plan-version"[^>]*>(.*?)<\/select>/s)?.[1];
  if(!all)throw Error('Missing plan version control');
  expect([...all.matchAll(/<option([^>]*)>([^<]+)<\/option>/g)].map(([,attrs,label])=>[label,attrs.includes('selected=')])).toEqual([
    ['No plan selected',false],['Plan v1, recorded comparison',false],
    ['Plan v2, recorded approved version',true],['Wall sketch, this sitting only',false],
  ]);
  expect(html).toContain(before);expect(html).toContain(selected);
  expect(html).toContain('After · Calculated for plan v2');expect(html).toContain('Demo data');
  expect(html.replace(/<[^>]*>/g,' ')).not.toMatch(/—|!(?!=)/);
});
it('distinguishes recorded plan facts from a new all-site or single-site After',async()=>{
  const h=rig();await h.run();expect(h.read()).toMatchObject({heading:'Last completed calculation',resultNote:untreated,before:null});
  for(const [version,site,loops,lines,length,points] of [['v2',null,'0','2','46 mm','14'],['v1',7,'1','3','61 mm','19']] as const){
    h.dispatch({type:'choose',version});const empty=h.read();
    expect(empty).toMatchObject({before,heading:null,resultNote:null,empty:true,computed:{}});expect(empty.record['Recorded result']).toBe(version==='v2'?'0 loops':'Loop 2 still starts');
    await h.run(site,site===null?'PL-3':'PL-1');
    expect(h.read(site===null?'PL-3':'PL-1')).toMatchObject({heading:'Last completed calculation',resultNote:'Computed from the selected coordinates by the local demo worker.'});
    const done=h.read();expect(done.before).toBe(before);
    expect(done.computed).toEqual({Pacing:site===null?'All sites':'Site 7','Sites tested':site===null?'26':'1','Loops found':loops,Lines:lines,Length:length,Points:points});
    expect.soft(done.heading).toBe('After · Calculated for plan '+version);
    expect.soft(done.single).toBe(site===null?null:'This result covers Site 7 only.');
    expect(done.resultNote).toBe(selected+(site===null?'':' This result covers Site 7 only.'));
    if(version==='v1')expect(done.record.Points).toBe('Not in record');
  }
});
it('identifies only the applied sketch result, with or without a full Before',async()=>{
  const h=rig();await h.run(26);const single=h.read();
  expect(single).toMatchObject({before:null,heading:'Last completed calculation',resultNote:untreated,computed:{Pacing:'Site 26','Sites tested':'1'}});
  const paths=fixturePaths('v2').slice(0,1);h.dispatch({type:'editSketch',paths});
  expect(h.read()).toMatchObject({before:null,heading:null,empty:true,record:{}});
  await h.run(null,'PL-3');const sketch=h.read();
  expect(sketch).toMatchObject({before:null,record:{},resultNote:selected,computed:{Pacing:'All sites','Sites tested':'26','Loops found':'1',Lines:'1',Length:'28 mm',Points:'8'}});
  expect.soft(sketch.heading).toBe('After · Calculated for the applied sketch');
  h.dispatch({type:'choose',version:'none'});await h.run();
  expect(h.read()).toMatchObject({heading:'Last completed calculation',before:null,computed:{'Loops found':'3'}});
  h.dispatch({type:'choose',version:'sketch'});expect(h.read()).toMatchObject({heading:null,before,empty:true});
  await h.run(2);const again=h.read();expect(again.before).toBe(before);
  expect.soft(again.heading).toBe('After · Calculated for the applied sketch');expect.soft(again.single).toBe('This result covers Site 2 only.');
  expect(again.resultNote).toBe(selected+' This result covers Site 2 only.');
});
it('keeps After absent while the chosen calculation is pending or a stale worker finishes',async()=>{
  const h=rig();h.dispatch({type:'choose',version:'v2'});const task=h.run(null,'PL-3');
  expect(h.read()).toMatchObject({heading:null,resultNote:null,empty:true,record:{'Recorded result':'0 loops'}});
  h.dispatch({type:'choose',version:'v1'});await task;
  expect(h.read()).toMatchObject({heading:null,resultNote:null,before:null,empty:true,computed:{},record:{'Recorded result':'Loop 2 still starts'}});
});
