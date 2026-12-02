import {describe,expect,it,vi} from 'vitest';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {CaseCard} from '../app/CaseRail';
import {patients,screenPath} from '../app/routes';
describe('shared visitor case atlas',()=>{
 it('does not draw until both the real renderer and rail exist; captures once across remounts',async()=>{
   vi.resetModules();const p=await import('./caseAtlasPreview'),draw=vi.fn(async()=>new Blob(['frame'],{type:'image/png'}));
   const off=p.installCaseAtlasSource(draw);expect(draw).not.toHaveBeenCalled();const a=p.watchCaseAtlas(()=>{}),b=p.watchCaseAtlas(()=>{});
   await vi.waitFor(()=>expect(p.readCaseAtlas().state).toBe('ready'));const url=p.readCaseAtlas().url;
   expect(url).toMatch(/^blob:/);a();b();off();const c=p.watchCaseAtlas(()=>{});p.installCaseAtlasSource(draw);await Promise.resolve();
   expect(p.readCaseAtlas().url).toBe(url);expect(draw).toHaveBeenCalledTimes(1);c();
 });
 it('allows rail first; unavailable renderer and failed encoding leave the genuine links and data intact',async()=>{
   for(const fail of ['renderer','encode']){
     vi.resetModules();const p=await import('./caseAtlasPreview');const stop=p.watchCaseAtlas(()=>{});
     if(fail==='renderer')p.unavailableCaseAtlas();else p.installCaseAtlasSource(async()=>{throw Error('encoding unavailable')});
     await vi.waitFor(()=>expect(p.readCaseAtlas().state).toBe('unavailable'));
     for(const [index,item]of patients.filter(x=>x.group==='upcoming').entries()){
       const html=renderToStaticMarkup(React.createElement(CaseCard,{index,item,arc:true,atlas:p.readCaseAtlas()}));
       expect(html).toContain('href="'+screenPath(item.opensOn,item)+'"');expect(html).toContain(item.patient);expect(html).toContain(item.status);expect(html).not.toContain('<img');expect(html).toContain('data-atlas-state="unavailable"');
     }stop();
   }
 });
});
