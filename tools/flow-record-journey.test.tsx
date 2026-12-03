import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {describe, expect, it} from 'vitest';
import {Workspace} from '../src/app/Workspace';
import {CaseCard} from '../src/app/CaseRail';
import {config, demo, patients, resolveRoute, screenPath} from '../src/app/routes';

// These are ordinary React views and actual link destinations. They establish
// neither a browser visit nor an interactive flow pin or stent.
const osei=patients.find(p=>p.data==='osei')!;
const quiet=()=>{};
function page(path:string) {
  const route=resolveRoute(path);
  if(route.kind!=='screen')throw Error('Not a case screen: '+path);
  const markup=renderToStaticMarkup(<Workspace screen={route.screen} patient={route.patient}
    previousStage="" dockedTools={false} slot={quiet} open={quiet} play={quiet}/>);
  return {route,markup};
}
const words=(s:string)=>s.replace(/<[^>]*>/g,' ').replace(/&#x27;/g,"'").replace(/&quot;/g,'"')
  .replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
function anchors(markup:string) {
  return [...markup.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map(([,attrs,body])=>({
    href:attrs.match(/\bhref="([^"]+)"/)?.[1],label:words(body)
  }));
}
function follow(markup:string,matches:(label:string)=>boolean) {
  const links=anchors(markup).filter(a=>matches(a.label));
  expect(links).toHaveLength(1);
  return page(links[0].href!);
}
function pairs(markup:string,title:string) {
  const card=markup.split(`aria-label="${title}"`)[1]?.split('</section>')[0];
  if(!card)throw Error('Missing titled case record: '+title);
  const list=card.match(/<dl\b[^>]*>([\s\S]*?)<\/dl>/)?.[1];
  if(!list)throw Error('Missing case values: '+title);
  return [...list.matchAll(/<dt>([^<]*)<\/dt><dd>([^<]*)<\/dd>/g)].map(m=>[words(m[1]),words(m[2])]);
}
function identity(p:ReturnType<typeof page>,code:string,person=osei) {
  expect(p.route.screen.code).toBe(code);
  expect(p.route.patient?.id).toBe(person.id);
  expect(p.markup).toContain(person.patient);
  expect(words(p.markup)).toContain(person.id);
  expect(words(p.markup)).toContain('Demo data');
}
const o=config.cases.osei,w=config.cases.wren;
const units=(v:{value:number,display?:string,unit:string})=>
  `${v.display??v.value}${v.unit==='%'?'':' '}${v.unit}`;

describe('recorded flow across two fictional cases',()=>{
  it('follows the Osei card and both real workflow links without borrowing Wren values',()=>{
    // The full gallery subscribes to a browser-only canvas snapshot. Exercise
    // its actual case-card component, without mocking that store or claiming a
    // server-rendered gallery is a browser journey.
    const upcoming=patients.filter(p=>p.group==='upcoming');
    expect(upcoming).toContain(osei);
    const card=renderToStaticMarkup(<CaseCard item={osei} index={upcoming.indexOf(osei)}/>);
    const map=follow(card,s=>s.includes(osei.patient)&&s.includes(osei.procedure));
    identity(map,'FI-7');
    expect(pairs(map.markup,'Flow map')).toEqual([
      ['Lowest score',String(o.flow.score.value)],['Demo threshold',o.flow.line.display],
      ['Narrowings',String(o.narrowing.count.value)]]);
    const detail=follow(map.markup,s=>s==='Flow: narrowing');
    identity(detail,'FI-8');
    expect(pairs(detail.markup,'Narrowing dimensions')).toEqual([
      ['Narrowing',units(o.narrowing.percent)],['Length',units(o.narrowing.length)],
      ['Narrowest width',units(o.narrowing.widthNarrowest)],['Plaque volume',units(o.plaque.total)]]);
    const stent=follow(detail.markup,s=>s==='Flow: try a stent');
    identity(stent,'PL-6');
    expect(pairs(stent.markup,'Stent study')).toEqual([
      ['Before',String(o.flow.score.value)],['With stent',String(o.flow.withStent.value)],
      ['Diameter',units(o.stent.diameter)],['Length',units(o.stent.length)]]);
    const previous=follow(stent.markup,s=>s==='Flow: narrowing');
    identity(previous,'FI-8');expect(pairs(previous.markup,'Narrowing dimensions')).toEqual(pairs(detail.markup,'Narrowing dimensions'));
  });
  it('keeps Wren’s own flow marker and excludes the stent route from that case',()=>{
    const wren=page(screenPath('FI-7',demo));
    identity(wren,'FI-7',demo);
    expect(pairs(wren.markup,'Flow map')).toEqual([
      ['Lowest score',String(w.flow.lowestFlowScore.value)],['Demo threshold',w.flow.line.display],
      ['Finding',w.flow.underTheLine.value]]);
    expect(anchors(wren.markup).map(a=>a.href)).not.toContain(screenPath('PL-6',osei));
    expect(()=>screenPath('PL-6',demo)).toThrow(/not offered/);
    expect(resolveRoute(screenPath('PL-6',osei).replace(osei.slug,demo.slug))).toEqual({kind:'unknown'});
  });
});
