// From this directory, after root npm ci:
// npm ci --ignore-scripts && SCREEN_AUDIT_DIST=/absolute/path/to/existing/dist npm test
// Without a built dist only the physical-document check is skipped.
// CPU geometry fixtures: injected rectangles and center-hit responses, never pixels.
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {JSDOM} from 'jsdom';
import {afterEach,expect,it,vi} from 'vitest';
import {Story} from '../../../site/Story';
import {Workspace} from '../../../app/Workspace';
import {byCode,config,demo,sections,word} from '../../../app/routes';
import {geometry} from '../screen-geometry.mjs';
const chip=word('demo-data'),siteChip=word('demo-data-site'),noop=()=>{};
const site=(i:number)=>renderToStaticMarkup(<Story active={sections[i]} nativeOpening slot={noop} open={noop} play={noop}/>);
const app=()=>renderToStaticMarkup(<Workspace screen={byCode('FI-1')} patient={demo} dockedTools={false} slot={noop} open={noop} play={noop} previousStage=""/>);
const full={left:10,top:10,right:170,bottom:54},empty={left:0,top:0,right:0,bottom:0};
const missing='Demo data chip is not visible',occluded='Demo data chip is occluded';
// Playwright serializes this function by value. Exercise that boundary: a
// future dependency on a module-scope helper must fail here, not in a sweep.
const evaluate=Function('return ('+geometry.toString()+')')();
let dom:JSDOM;afterEach(()=>{dom?.window.close();vi.unstubAllGlobals()});
function probe(code='S-1',builtHTML?:string){
 const isSite=code.startsWith('S-'),section=sections.find(s=>s.code===code),screen=!isSite?byCode(code):null;
 dom=new JSDOM(builtHTML??'<div id="product">'+(isSite?site(sections.indexOf(section!)):app())+'</div>');
 const w=dom.window,d=w.document;
 // This locator is only for setting fixture geometry and applying damage.
 const control=isSite&&code==='S-1'?d.querySelector('details[data-native-demo] > summary')!:
   [...d.querySelectorAll('button')].find(e=>e.textContent===chip)!;
 if(control.matches('summary')&&!builtHTML)(control.lastElementChild as HTMLElement).style.display='none';
 for(const [k,v] of Object.entries({document:d,NodeFilter:w.NodeFilter,getComputedStyle:w.getComputedStyle.bind(w),innerHeight:1194,innerWidth:834}))vi.stubGlobal(k,v);
 w.Element.prototype.getBoundingClientRect=function(){return (this.hasAttribute('data-zero')?empty:full) as DOMRect};
 w.Range.prototype.getClientRects=()=>[] as unknown as DOMRectList;
 let center:Element|null=control;d.elementFromPoint=(x,y)=>{expect([x,y]).toEqual([90,32]);return center};
 const run=()=>{const r=evaluate({target:{kind:isSite?'site':'app',code,name:section?.headline??screen!.name,state:section?.heartState??screen!.heartState},brand:config.brand.name,chip,siteChip});
   return {faults:r.faults.filter((m:string)=>m.startsWith('Demo data chip')),size:r.chipPx};};
 return {d,control,run,hit:(at:Element|null)=>center=at};
}
it.each(['short','light'])('accepts the real opening summary: %s notice',mode=>{
 const {d,control,run,hit}=probe();if(mode==='light'){d.documentElement.setAttribute('data-opening-light','');(control.querySelector('span') as HTMLElement).style.display='none';(control.lastElementChild as HTMLElement).style.display='inline';}
 hit(mode==='light'?control.lastElementChild:control.querySelector('span'));expect(run()).toEqual({faults:[],size:[160,44]});
});
it.each(['S-2','FI-1'])('accepts the current emitted dialog button on %s',code=>expect(probe(code).run()).toEqual({faults:[],size:[160,44]}));
it.each(['S-1','FI-1'])('does not replace a missing notice with chapter copy or a stray button on %s',code=>{
 const {d,control,run,hit}=probe(code);control.remove();
 const section=d.querySelector('section')!;section.insertAdjacentHTML('beforeend','<p>'+siteChip+'</p><button aria-haspopup="dialog">'+chip+'</button>');hit(section.lastElementChild);expect(run().faults).toEqual([missing]);
});
it.each(['S-1','S-2','FI-1'])('rejects a notice for an inactive root on %s',code=>{
 const {d,run}=probe(code);const attr=code==='FI-1'?'data-screen':'data-active-section';d.querySelector('main')!.setAttribute(attr,'other');expect(run().faults).toEqual([missing]);
});
it.each(['S-1','FI-1'])('rejects hidden and zero-area notices on %s',code=>{
 const {control,run}=probe(code);(control.parentElement as HTMLElement).style.display='none';expect(run().faults).toEqual([missing]);(control.parentElement as HTMLElement).style.display='';control.setAttribute('data-zero','');expect(run().faults).toEqual([missing]);
});
it.each(['S-1','FI-1'])('retains the original center occlusion verdict on %s',code=>{
 const {d,run,hit}=probe(code);hit(d.body);expect(run()).toEqual({faults:[occluded],size:[160,44]});
});
it('cannot pass on concealed short text if the displayed long text is wrong',()=>{
 const {d,control,run}=probe();d.documentElement.setAttribute('data-opening-light','');(control.querySelector('span') as HTMLElement).style.display='none';const shown=control.lastElementChild as HTMLElement;shown.style.display='inline';shown.textContent='Other';expect(run().faults).toEqual([missing]);
});
it('does not accept an opening disclosure relocated into another chapter',()=>{
 const {d,control,run}=probe();d.querySelector('#s-7')!.append(control.parentElement!);expect(run().faults).toEqual([missing]);
});
it('does not accept a button-equivalent or unrelated summary without its native disclosure owner',()=>{
 const {control,run}=probe();control.parentElement!.removeAttribute('data-native-demo');expect(run().faults).toEqual([missing]);
});
it('does not count an aria-hidden duplicate or a dialog trigger in the workspace body',()=>{
 const {d,control,run}=probe('FI-1');control.setAttribute('aria-hidden','true');d.querySelector('main')!.append(control.cloneNode(true));expect(run().faults).toEqual([missing]);
});
it.skipIf(!process.env.SCREEN_AUDIT_DIST)('reads both notice modes from preserved physical landing HTML and its linked rules',()=>{
 const dist=process.env.SCREEN_AUDIT_DIST!,{d,run}=probe('S-1',readFileSync(join(dist,'index.html'),'utf8'));
 const css=readFileSync(join(dist,d.querySelector('link[data-first-site-style]')!.getAttribute('href')!),'utf8');
 const rules=[...css.matchAll(/[^{}]*_(?:lightNotice|shortNotice)_[^{}]*\{[^}]+\}/g)].map(m=>m[0]);expect(rules).toHaveLength(3);
 const style=d.createElement('style');style.textContent=rules.join('\n');d.head.append(style);
 d.documentElement.setAttribute('data-first-site','');
 for(const lit of [false,true]){d.documentElement.toggleAttribute('data-opening-light',lit);expect(run()).toEqual({faults:[],size:[160,44]});}
});
