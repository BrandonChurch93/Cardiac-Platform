import React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {Worker as Thread} from 'node:worker_threads';
import {afterEach,expect,it,vi} from 'vitest';
import {config,demo,resolveRoute,screenPath,byCode} from '../src/app/routes';
import {emptyBook} from '../src/app/caseSession';
import {wallBookReducer as reduce,type WallAction,type WallBook} from '../src/app/wallPoint';
import {WallSketch} from '../src/app/WallSketch';
import {LocalStudy} from '../src/app/LocalStudy';
import {CaseContext,SessionPanel} from '../src/app/SessionPanels';

type El=React.ReactElement<Record<string,any>>;
function* nodes(n:React.ReactNode):Generator<El>{
  for(const a of React.Children.toArray(n))if(React.isValidElement<Record<string,any>>(a)){
    yield a;yield* nodes(a.props.children);
  }
}
afterEach(()=>vi.unstubAllGlobals());
it('keeps three loops but owns a nonempty off-channel line on the real PL-4 comparison',async()=>{
  const submissions:unknown[]=[];
  // Only bridge the event API. Neither the engine, client nor worker reply is mocked.
  class BrowserWorker{
    worker:Thread;onmessage?:(e:{data:unknown})=>void;onerror?:(e:Error)=>void;
    constructor(url:URL){
      expect(url.pathname.endsWith('/src/engine/worker.mjs')).toBe(true);
      this.worker=new Thread(`const {parentPort,workerData}=require('node:worker_threads');
        globalThis.self={postMessage:(v,t)=>parentPort.postMessage(v,t)};
        import(workerData).then(()=>parentPort.on('message',data=>self.onmessage({data})))`,
        {eval:true,execArgv:[],workerData:url.href});
      this.worker.on('message',data=>this.onmessage?.({data}));this.worker.on('error',e=>this.onerror?.(e));
    }
    postMessage(m:unknown){submissions.push(structuredClone(m));this.worker.postMessage(m)}
    terminate(){void this.worker.terminate()}
  }
  vi.stubGlobal('Worker',BrowserWorker);
  let book:WallBook=emptyBook();
  const dispatch=(a:WallAction)=>{book=reduce(book,a)};
  function visit(path:string){
    const r=resolveRoute(path);if(r.kind!=='screen'||r.patient?.id!=='C-0417')throw Error('wrong case route '+path);
    dispatch({type:'enter',code:r.screen.code});return r.screen.code;
  }
  function panel(code:string){return render(<CaseContext.Provider value={{book,dispatch}}><SessionPanel screen={byCode(code)}/></CaseContext.Provider>)}
  async function study(code:string){
    let run!:()=>Promise<void>;
    function Probe(){const body=LocalStudy({session:book.current!,code,dispatch});
      run=[...nodes(body)].find(e=>e.props['data-guide-target']==='run-study')!.props.onClick;return body}
    render(<Probe/>);await run();
  }
  const start=visit('/app/case/c-0417/plan/start/');expect(book.current!.selected).toBe('none');await study(start);
  const before=book.current!.baseline!;
  const loops=[{name:'Loop 1',ms:410},{name:'Loop 2',ms:365},{name:'Loop 3',ms:452}];
  expect(before).toMatchObject({siteId:null,tested:26,lineCount:0,lengthMm:0,pointCount:0,loops});
  visit(screenPath('PL-2',demo));
  // SSR drives only real React handlers, not browser focus or a pointer visit.
  // Open the chart and use the exact Editor element returned by WallSketch.
  let editor!:El,runPath='';
  function Open(){const tree=WallSketch({book,session:book.current!,dispatch});
    const els=[...nodes(tree)],child=els.find(e=>e.props.session===book.current&&e.props.dispatch===dispatch);
    if(child)editor=child;else els.find(e=>e.props['data-guide-target']==='open-chart')!.props.onClick();return null}
  render(<Open/>);
  let step=0;
  function EnterLine(){
    const [,advance]=React.useReducer(n=>n+1,0);
    const tree=(editor.type as React.FunctionComponent<Record<string,any>>)({...editor.props,book,session:book.current}) as React.ReactNode;
    const els=[...nodes(tree)];
    if(step===0){els.find(e=>e.props['data-guide-target']==='edit-chart')!.props.onClick({detail:1});step++;advance()}
    else if(step===1){
      const inputs=els.filter(e=>e.type==='input'&&e.props.type==='number');expect(inputs).toHaveLength(4);
      inputs.forEach((e,i)=>e.props.onChange({target:{value:['2','2','8','8'][i]}}));step++;
    }else if(step===2){
      expect(els.filter(e=>e.type==='input').map(e=>e.props.value)).toEqual(['2','2','8','8']);
      const add=els.find(e=>e.props.children==='Add line to sketch')!;
      els.find(e=>e.type==='form'&&e.props.id===add.props.form)!.props.onSubmit({preventDefault(){}});step++;
    }else{
      expect(els.find(e=>e.type==='polyline')?.props.points).toBe('2,2 8,8');
      runPath=els.find(e=>e.type==='a'&&e.props.children==='Test this sketch →')!.props.href;
    }return tree;
  }
  render(<EnterLine/>);expect(book.current!.sketch).toEqual([[[2,2],[8,8]]]);
  expect(book.current!.result).toBeNull();expect(book.current!.baseline).toBe(before);
  const run=visit(runPath);expect(run).toBe('PL-3');await study(run);
  expect(submissions).toEqual([[],[[[2,2],[8,8]]]].map(paths=>expect.objectContaining({type:'run',caseId:demo.slug,paths,options:{siteId:null,mapSiteId:11}})));
  const html=panel(visit(screenPath('PL-4',demo)));
  expect(html).toContain('No recorded plan values apply.');expect(html).not.toContain('Recorded result</dt>');
  expect(html).toContain('Before · 3 loops from 26 sites with no treatment lines.');
  expect(book.current!.selected).toBe('sketch');expect(book.current!.baseline).toBe(before);
  const comparison=html.split('<div data-computed-study')[1].split('</section>')[0];
  // Ordinary generic heading or the truthful sketch-specific wording; never a recorded plan.
  expect(comparison).toMatch(/<h3>(?:Last completed calculation|After · Calculated for the applied sketch)<\/h3>/);
  const rows=Object.fromEntries([...comparison.matchAll(/<dt>([^<]+)<\/dt><dd>([^<]+)<\/dd>/g)].map(m=>[m[1],m[2]]));
  const length=Math.hypot(8-2,8-2),points=1+Math.ceil(length/config.plan.maxPointGapMm);
  expect(points).toBe(4);
  // The actual calculation is exact. A visitor's label can legitimately be
  // rounded to a tenth without changing which geometry owns this result.
  expect(book.current!.result).toMatchObject({siteId:null,lineCount:1,lengthMm:length,pointCount:points,tested:26,loops});
  const {Length:shownLength,...otherRows}=rows;
  expect([length+' mm',Number(length.toFixed(1))+' mm']).toContain(shownLength);
  expect(otherRows,'An empty baseline copy has identical loops but cannot own the applied sketch measurements').toEqual({
    Pacing:'All sites','Sites tested':'26','Loops found':'3',Lines:'1',Points:String(points)});
  expect([...comparison.matchAll(/<li>([^<]+)<\/li>/g)].map(m=>m[1])).toEqual(loops.map(l=>l.name+' · '+l.ms+' ms'));
  expect(comparison).not.toMatch(/improved|successful treatment|no loops|fewer loops/i);
});
