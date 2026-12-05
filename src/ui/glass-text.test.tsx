import {readdirSync,readFileSync} from 'node:fs';
import {parse,type Rule} from 'postcss';
import React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {beforeEach,expect,it,vi} from 'vitest';
import {addresses,config} from '../app/routes';
import {emptyBook} from '../app/caseSession';
import {wallBookReducer} from '../app/wallPoint';
import type {Band} from '../app/panelLayout';
import {glassWeightVar,sentence} from './glass-text';

let band:Band='wide';
vi.mock('../app/useBand',()=>({useBand:()=>band}));
vi.mock('react',async original=>{
  const react=await original<typeof import('react')>();
  return {...react,useSyncExternalStore:<T,>(subscribe:(cb:()=>void)=>()=>void,read:()=>T,server?:()=>T)=>
    react.useSyncExternalStore(subscribe,read,server??read)};
});
const {Workspace}=await import('../app/Workspace');
const {CaseContext}=await import('../app/SessionPanels');
beforeEach(()=>{band='wide'});

function screen(path:string){
  const r=addresses.get(path)!;if(r.kind!=='screen')throw Error(path);
  const book=wallBookReducer(emptyBook(),{type:'enter',code:r.screen.code});
  return render(<CaseContext.Provider value={{book,dispatch:()=>{}}}><Workspace screen={r.screen} patient={r.patient}
    dockedTools={false} slot={()=>{}} open={()=>{}} play={()=>{}} previousStage=""/></CaseContext.Provider>);
}
// Text runs of a server-rendered page, each with the classes of the element that
// holds it and the layout role of the nearest marked ancestor.
const empty=new Set(['br','hr','img','input','meta','link','path','circle','rect','line','ellipse','polyline','polygon','use','stop','source','col','area','wbr']);
function runs(html:string){
  // "undrawn" is text the browser lays out no box for as the page is served: the options of
  // a closed select, and what a closed disclosure holds besides its summary.
  const out:{text:string,classes:string,role:string,undrawn:boolean}[]=[],stack:{classes:string,role:string,tag:string,open:boolean,undrawn:boolean}[]=[];
  for(const [token] of html.matchAll(/<[^>]+>|[^<]+/g)){
    if(token.startsWith('</'))stack.pop();
    else if(token.startsWith('<')){
      const tag=/^<([\w-]+)/.exec(token)![1],role=/data-layout-role="(\w+)"/.exec(token)?.[1]??stack.at(-1)?.role??'';
      const up=stack.at(-1),undrawn=!!up?.undrawn||tag==='option'||(up?.tag==='details'&&!up.open&&tag!=='summary');
      if(!token.endsWith('/>')&&!empty.has(tag))stack.push({classes:/\bclass="([^"]*)"/.exec(token)?.[1]??'',role,tag,open:/\sopen(=|\s|>)/.test(token),undrawn});
    }else if(token.trim())out.push({text:token.replace(/&amp;/g,'&').replace(/&#x27;/g,"'").replace(/&quot;/g,'"').trim(),classes:stack.at(-1)?.classes??'',role:stack.at(-1)?.role??'',undrawn:!!stack.at(-1)?.undrawn});
  }
  expect(stack).toEqual([]);
  return out;
}
const glass=(role:string)=>role!==''&&role!=='chrome';


// 1. Weight: one rule, fed from config, that nothing else in the sheets can outrank.
const sheets=[
  ...readdirSync('src/ui').filter(f=>f.endsWith('.module.css')).map(f=>'src/ui/'+f),
  ...readdirSync('src/app').filter(f=>f.endsWith('.module.css')).map(f=>'src/app/'+f),
];
const onGlass='.product [data-layout-role]:not([data-layout-role=chrome])';
// Class-level weight of a selector (classes, attributes, pseudo-classes), and whether it names an id.
const classLevel=(selector:string)=>(selector.replace(/::[\w-]+/g,'').match(/\.[\w-]+|\[[^\]]*\]|:(?!is\(|not\(|where\(|has\()[\w-]+/g)??[]).length;

it('applies the configured weight and no letter-case transform to every surface with a layout role, and all inside it',()=>{
  const found:Record<string,string>[]=[];
  parse(readFileSync('src/ui/room.module.css','utf8')).walkRules(rule=>{
    if(rule.selectors.join()===[onGlass,onGlass+' *'].join())
      found.push(Object.fromEntries(rule.nodes.flatMap(n=>n.type==='decl'?[[n.prop,n.value+(n.important?' !important':'')]]:[])));
  });
  expect(found).toEqual([{'font-weight':'var('+glassWeightVar+') !important','text-transform':'none !important'}]);
  expect(classLevel(onGlass+' *')).toBe(3);
});

it.each(sheets)('%s: no other rule can outrank the weight and case set on glass',file=>{
  parse(readFileSync(file,'utf8')).walkDecls(/^(font-weight|text-transform|font)$/,d=>{
    const rule=d.parent as Rule;
    if(!d.important||rule.selectors[0]===onGlass)return;
    for(const selector of rule.selectors){
      expect(selector,'an id outranks the glass rule').not.toMatch(/#[\w-]/);
      expect(classLevel(selector),selector).toBeLessThan(classLevel(onGlass+' *'));
    }
  });
});

const capture=vi.hoisted(()=>vi.fn());
vi.mock('react-dom/client',()=>({createRoot:()=>({render:capture,unmount(){}}),hydrateRoot:()=>({render:capture,unmount(){}})}));
it('hands the configured weight to the style sheet on the product root',async()=>{
  expect(config.layout.text.weightOnGlass).toBe(500);
  const {mountProduct}=await import('../app/entry');
  vi.stubGlobal('window',{matchMedia:()=>({matches:false}),scrollTo(){}});
  vi.stubGlobal('location',new URL('/app/case/c-0417/findings/','http://localhost'));
  mountProduct({hasAttribute:()=>false,firstElementChild:null} as unknown as HTMLElement);
  const product=capture.mock.lastCall![0] as React.ReactElement<object>;
  const styles:Record<string,unknown>[]=[];
  function Probe(){
    const body=(product.type as (props:object)=>React.ReactNode)(product.props);
    (function walk(node:React.ReactNode){
      for(const n of React.Children.toArray(node))if(React.isValidElement<{style?:Record<string,unknown>,children?:React.ReactNode}>(n)){
        if(n.props.style)styles.push(n.props.style);walk(n.props.children);
      }
    })(body);
    return null;
  }
  render(<Probe/>);vi.unstubAllGlobals();
  expect(styles.map(s=>s[glassWeightVar])).toContain(config.layout.text.weightOnGlass);
});

// 2. Sentence case, in the text itself.
it('writes sentence case into the words',()=>{
  expect(['rhythm','upper chamber','Flow','',' x'].map(sentence)).toEqual(['Rhythm','Upper chamber','Flow','',' x']);
});

it('shows no label in lower case on any glass surface of any screen',()=>{
  let checked=0,labels=0;
  for(const b of ['wide','medium','sheet'] as Band[])for(const [path,r] of addresses){
    if(r.kind!=='screen')continue;band=b;
    const html=screen(path),all=runs(html);
    checked+=all.filter(t=>glass(t.role)).length;
    // Every label a letter-case style used to transform starts with a capital letter or a figure.
    for(const m of html.matchAll(/<(\w+)\b[^>]*class="[^"]*_(?:eyebrow|instrument|wingHeading|cardEmblem)_[^"]*"[^>]*>(.*?)<\/\1>/g)){
      const words=m[2].replace(/<[^>]+>/g,' ').trim();
      if(words){labels++;expect(words,b+' '+path).toMatch(/^[A-Z0-9]/);}
    }
    for(const m of html.matchAll(/class="[^"]*_navList_[^"]*">(.*?)<\/div>/g))
      for(const [,name] of m[1].matchAll(/<span>([^<]+)<\/span>/g)){labels++;expect(name,b+' '+path).toMatch(/^[A-Z0-9]/);}
  }
  expect(checked).toBeGreaterThan(1000);expect(labels).toBeGreaterThan(300);
});

// A word written in capitals shouts. The judge's rule (tools/layoutcheck/judge.mjs,
// caseFaults) lets one pass only where the config itself writes it so, as it does a name
// name. This holds the same for every text run on glass that is drawn as the page is served,
// at every band and address; text with no box (see "undrawn" above) is not read here, as the
// judge's census does not read it. Found by the layout map of 5 December 2026: the slice frame's
// "SYNTHETIC" on TW-3 and TW-4 (the lead's order of 1:16 AM MT: "Synthetic").
const configText=readFileSync('config/showcase.json','utf8');
const shouted=(text:string)=>(text.match(/[A-Za-z][A-Za-z'’-]*/g)??[]).filter(w=>
  w.length>=2&&w===w.toUpperCase()&&!new RegExp('(^|[^A-Za-z])'+w.replace(/[-]/g,'\\$&')+'($|[^A-Za-z])').test(configText));

it('reads a word in capitals as the judge does',()=>{
  expect(shouted('Atlas section SYNTHETIC')).toEqual(['SYNTHETIC']);
  expect(shouted('Atlas section Synthetic')).toEqual([]);
  expect(shouted('A v2 plan, 46 mm')).toEqual([]);
  // A name the config writes in capitals passes; one it does not write fails.
  const name=/"[^"]*\b([A-Z]{2,})\b[^"]*"/.exec(configText)![1];
  expect(shouted('The '+name+' wall')).toEqual([]);
  expect(shouted('The QQZX wall')).toEqual(['QQZX']);
});

it('draws no word in capitals on any glass surface unless the config writes it so',()=>{
  const found=new Set<string>();let checked=0;
  for(const b of ['wide','medium','sheet'] as Band[])for(const [path,r] of addresses){
    if(r.kind!=='screen')continue;band=b;
    for(const t of runs(screen(path)).filter(t=>glass(t.role)&&!t.undrawn)){checked++;for(const w of shouted(t.text))found.add(r.screen.code+': '+w+' in "'+t.text.slice(0,40)+'"')}
  }
  expect(checked).toBeGreaterThan(1000);
  expect([...found]).toEqual([]);
});
