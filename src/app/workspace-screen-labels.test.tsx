import React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {expect,it,vi} from 'vitest';
import {addresses,byCode,demo} from './routes';
import {emptyBook} from './caseSession';
import {wallBookReducer} from './wallPoint';
import {Workspace} from './Workspace';
import {CaseContext,SessionTools} from './SessionPanels';
import {Stage} from '../ui/chrome';

// The directory subscribes to an in-memory atlas. Read its ordinary snapshot
// for SSR without starting a browser, subscribing, or replacing its contents.
vi.mock('react',async original=>{
  const react=await original<typeof import('react')>();
  return {...react,useSyncExternalStore:<T,>(subscribe:(cb:()=>void)=>()=>void,read:()=>T,server?:()=>T)=>
    react.useSyncExternalStore(subscribe,read,server??read)};
});
const text=(h:string)=>h.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
const planning=/\b(?:IN|TW|FI|PL|HO|PO|SY)-\d+\b/;
it('keeps internal route tokens out of workspace prose and accessible labels, not out of identity or routing',()=>{
  for(const [path,r] of addresses){
    if(r.kind!=='screen')continue;
    const book=wallBookReducer(emptyBook(),{type:'enter',code:r.screen.code});
    const h=render(<CaseContext.Provider value={{book,dispatch:()=>{}}}><Workspace screen={r.screen} patient={r.patient}
      dockedTools={false} slot={()=>{}} open={()=>{}} play={()=>{}} previousStage=""/></CaseContext.Provider>);
    expect(h,path).toContain('data-screen="'+r.screen.code+'"');
    expect(text(h),path).not.toMatch(planning);
    for(const [,label] of h.matchAll(/\baria-label="([^"]*)"/g))expect(label,path).not.toMatch(planning);
    // The stage paints no caption: its state is in its accessible name. The call claims the stage on every
    // screen, the two case lists with the 36 (the lead's ruling of 6:22 PM MT, 5 December 2026, point 6).
    const figure=h.match(/<figure\b[^>]*\baria-label="Heart workspace, [^"]*"[\s\S]*?<\/figure>/)![0];
    expect(figure.match(/\baria-label="([^"]*)"/)![1],path).toBe('Heart workspace, '+r.screen.heartState);
    expect(figure,path).not.toContain('<figcaption');expect(text(figure),path).toBe('');
    expect(/^<figure\b[^>]*\bdata-layout-role="stage"/.test(figure),path).toBe(true);
    expect(h.match(/data-layout-role="stage"/g)??[],path).toHaveLength(1);
    if(r.patient)expect(text(h),path).toContain(r.patient.id);
    if(r.screen.code==='FI-4'&&r.patient?.slug===demo.slug)expect(text(h)).toContain('34 × 9 mm');
    if(r.screen.code==='PL-7'&&r.patient?.data==='calloway')expect(text(h)).toContain('Record / '+r.patient.patient);
    if(r.screen.code==='PL-5'&&r.patient?.slug===demo.slug)expect(text(h)).toContain('Working copy / Safety check');
  }
});
it.each(['PL-2','PL-5','HO-3'])('names the real Restore button, then dispatches the original preset for %s',code=>{
  const screen=byCode(code),book=wallBookReducer(emptyBook(),{type:'enter',code}),dispatch=vi.fn();
  // Capture the real button from its context-bound component; its ordinary text
  // supplies the accessible name (no aria-label/labelledby override).
  let click:(()=>void)|undefined;
  function Probe(){
    const tree=SessionTools({screen})!;
    function find(nodes:React.ReactNode){
      React.Children.forEach(nodes,n=>{
        if(!React.isValidElement<{children?:React.ReactNode,onClick?:()=>void}>(n))return;
        if(n.type==='button'&&text(render(n)).startsWith('Restore starting state:')){
          expect(render(n)).not.toMatch(/aria-label(?:ledby)?=/);
          expect(text(render(n))).toBe('Restore starting state: '+screen.name);
          click=n.props.onClick;
        }else find(n.props.children);
      });
    }
    find(tree);return tree;
  }
  render(<CaseContext.Provider value={{book,dispatch}}><Probe/></CaseContext.Provider>);
  expect(click).toBeTypeOf('function');click!();
  expect(dispatch.mock.calls).toEqual([[{type:'restore',code}]]);
});
it('claims no stage by itself: the call site claims',()=>{
  const bare=render(<Stage code="FI-4" state="wave" useSlot={()=>{}}/>),claimed=render(<Stage mark code="FI-4" state="wave" useSlot={()=>{}}/>);
  expect(bare).not.toContain('data-layout-role="stage"');expect(bare).not.toContain('<figcaption');expect(text(bare)).toBe('');
  expect(claimed).toMatch(/^<figure\b[^>]*\baria-label="Heart workspace, wave"[^>]*\bdata-layout-role="stage"/);
  expect(claimed.match(/data-layout-role="stage"/g)).toHaveLength(1);
  expect(render(<Stage nativeHero code="S-7" state="lines" useSlot={()=>{}}/>)).not.toContain('data-layout-role');
});
it('leaves the existing site stage caption alone',()=>{
  expect(text(render(<Stage nativeHero code="S-7" state="lines" useSlot={()=>{}}/>))).toBe('Scene S-7 lines / stand-in');
});
