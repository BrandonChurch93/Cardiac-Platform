import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it,vi} from 'vitest';
import {addresses,demo} from './routes';
import {emptyBook} from './caseSession';
import {wallBookReducer} from './wallPoint';
import {CaseContext} from './SessionPanels';
import {Workspace} from './Workspace';

// The atlas store has an ordinary synchronous snapshot but no server callback.
vi.mock('react',async original=>{
  const react=await original<typeof import('react')>();
  return {...react,useSyncExternalStore:<T,>(sub:(cb:()=>void)=>()=>void,read:()=>T,server?:()=>T)=>
    react.useSyncExternalStore(sub,read,server??read)};
});
it('marks only actual wide glass, including alternate patient routes, not nested cards or bare containers',()=>{
  for(const [path,r] of addresses){
    if(r.kind!=='screen')continue;
    const code=r.screen.code,book=wallBookReducer(emptyBook(),{type:'enter',code});
    const html=renderToStaticMarkup(<CaseContext.Provider value={{book,dispatch:()=>{}}}><Workspace screen={r.screen} patient={r.patient}
      dockedTools={false} slot={()=>{}} open={()=>{}} play={()=>{}} previousStage=""/></CaseContext.Provider>);
    const tags=[...html.matchAll(/<[^<>]+data-room-glass="([^"]+)"[^<>]*>/g)];
    const sides=tags.map(m=>m[1]);
    if(code==='FI-4'&&r.patient?.data==='wren'){expect(sides,path).toEqual([]);continue}
    if(code==='IN-2'||code==='IN-3'){
      expect(sides,path).toEqual(['board']);expect(tags[0][0],path).toContain('id="panel-cases"');continue;
    }
    if(code==='FI-1'&&r.patient===demo){
      expect(sides,path).toEqual(['left']);expect(tags[0][0],path).not.toContain('id="panel-');continue;
    }
    if(code==='HO-2'&&r.patient===demo){expect(sides,path).toEqual(['left']);expect(tags[0][0],path).toContain('id="panel-views"');continue}
    expect(sides,path).toEqual(code==='FI-10'?['left','left','right']:['left','right']);
    expect(tags[0][0],path).toContain('id="panel-views"');expect(tags.at(-1)![0],path).toMatch(/id="panel-(?:record|working)"/);
    if(code==='FI-10')expect(tags[1][0],path).toContain('data-atlas-tool-glass="true"');
  }
});
