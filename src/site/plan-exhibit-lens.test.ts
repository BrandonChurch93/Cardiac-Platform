import {act,createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {afterEach,expect,it,vi} from 'vitest';
import {PlanExhibit} from './PlanExhibit';
import {levelHorizon,slabLens,slabYaw} from '../app/roomLens';

afterEach(()=>vi.unstubAllGlobals());

it('reveals the fitted pair before paint and measures only when its geometry changes',async()=>{
  const win=Object.assign(new EventTarget(),{HTMLIFrameElement:class{}});
  const doc=Object.assign(new EventTarget(),{nodeType:9});
  const box=Object.assign(new EventTarget(),{nodeType:1,nodeName:'DIV',tagName:'DIV',ownerDocument:doc,namespaceURI:'http://www.w3.org/1999/xhtml'});
  vi.stubGlobal('window',win);vi.stubGlobal('document',doc);vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  const watches=()=>{const bindings=new Map<object,()=>void>();
    class Watch {
      constructor(private run:()=>void){}
      observe(target:object){bindings.set(target,this.run)}
      unobserve(target:object){bindings.delete(target)}
      disconnect(){for(const [target,run] of bindings)if(run===this.run)bindings.delete(target)}
    }
    return {Watch,fire:(target:object)=>bindings.get(target)?.()};
  };
  const size=watches(),mutation=watches();
  vi.stubGlobal('ResizeObserver',size.Watch);vi.stubGlobal('MutationObserver',mutation.Watch);
  const props=new Map<string,string>(),slots=new Map([['--case-y','24px'],['--case-h','240px']]);
  let ready=false,top=24,height=240,wingHeight=180,reads=0;
  const frame={hasAttribute:()=>ready,style:{getPropertyValue:(k:string)=>slots.get(k)??''}};
  const canvas={getBoundingClientRect:()=>{reads++;return {top,height}}};
  const host={closest:()=>frame,querySelector:()=>canvas};
  const wings=[{get offsetWidth(){reads++;return 240},get offsetHeight(){reads++;return wingHeight}},
    {get offsetWidth(){reads++;return 275},get offsetHeight(){reads++;return 135}}];
  const row={closest:()=>({querySelector:()=>host}),querySelectorAll:()=>wings,
    style:{setProperty:(k:string,v:string)=>props.set(k,v)},dataset:{} as Record<string,string>};
  const fit=()=>{
    const horizon=levelHorizon(top,height);
    expect(row.dataset.fitted).toBe('');
    expect(props.get('--plan-horizon')).toBe(horizon+'px');
    expect(props.get('--plan-lens')).toBe(Math.max(
      slabLens(240,horizon-wingHeight/2,horizon+wingHeight/2,horizon),
      slabLens(275,horizon-67.5,horizon+67.5,horizon))+'px');
    expect(props.get('--plan-yaw')).toBe(slabYaw+'deg');
  };
  // Run the exhibit (not a copy of the hook call) inside a real React
  // commit. Its actual floor ref receives the measured DOM double.
  function Exhibit(){const floor=PlanExhibit({active:true});floor.props.ref.current=row;return null}
  const root=createRoot(box as unknown as HTMLElement);
  try{
    await act(async()=>root.render(createElement(Exhibit)));
    expect(row.dataset.fitted).toBeUndefined();expect(reads).toBe(0);
    ready=true;mutation.fire(frame);fit();expect(reads).toBeGreaterThan(0);
    reads=0;
    for(let i=0;i<24;i++){win.dispatchEvent(new Event('scroll'));slots.set('--case-x',i+'px');mutation.fire(frame)}
    expect(reads).toBe(0);
    top+=15;slots.set('--case-y',top+'px');mutation.fire(frame);fit();expect(reads).toBeGreaterThan(0);
    const before=props.get('--plan-lens');
    reads=0;wingHeight+=220;size.fire(wings[0]);fit();expect(reads).toBeGreaterThan(0);expect(props.get('--plan-lens')).not.toBe(before);
  }finally{await act(async()=>root.unmount())}
  reads=0;size.fire(wings[0]);mutation.fire(frame);
  expect(row.dataset.fitted).toBeUndefined();expect(reads).toBe(0);
});
