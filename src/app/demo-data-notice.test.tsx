import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {afterEach,expect,it,vi} from 'vitest';
import {mountProduct} from './entry';
import {Workspace} from './Workspace';
import {Dialog} from '../ui/chrome';
import {addresses,config,sectionPath,sections} from './routes';

// Capture the product element instead of mounting a root. Use read-only server
// snapshots. Only the title tests invoke shell layout callbacks on inert stubs.
const capture=vi.hoisted(()=>vi.fn());
const layout=vi.hoisted(()=>({reads:null as React.EffectCallback[]|null}));
vi.mock('react-dom/client',()=>({createRoot:()=>({render:capture,unmount(){}})}));
vi.mock('react',async original=>{
  const react=await original<typeof import('react')>();
  return {...react,useLayoutEffect:(fn:React.EffectCallback,deps?:React.DependencyList)=>{
    layout.reads?.push(fn);react.useLayoutEffect(fn,deps);
  },useSyncExternalStore:<T,>(listen:(cb:()=>void)=>()=>void,read:()=>T,server?:()=>T)=>
    react.useSyncExternalStore(listen,read,server??read)};
});
function* elements(tree:React.ReactNode):Generator<React.ReactElement<Record<string,any>>>{
  for(const n of React.Children.toArray(tree))if(React.isValidElement<Record<string,any>>(n)){
    yield n;yield* elements(n.props.children);
  }
}
function productAt(path:string){
  vi.stubGlobal('window',{matchMedia:()=>({matches:false}),scrollTo(){}});
  vi.stubGlobal('location',new URL(path,'http://localhost'));
  // Physical direct-route shells retain the attribute but no native Story child.
  mountProduct({hasAttribute:(name:string)=>name==='data-static-site',firstElementChild:null} as HTMLElement);
  return capture.mock.lastCall![0] as React.ReactElement<{hooks:{}}>;
}
function openNotice(){
  const product=productAt('/app/case/c-0417/findings/');
  function Probe(){
    const body=(product.type as (props:typeof product.props)=>React.ReactNode)(product.props);
    const nodes=[...elements(body)];
    // Enter the real product's open-dialog state through its Workspace callback.
    // React rerenders this probe before serializing the actual dialog element.
    if(!nodes.some(el=>el.type===Dialog))nodes.find(el=>el.type===Workspace)!.props.open('demo',{} as HTMLButtonElement);
    return body;
  }
  const html=renderToStaticMarkup(<Probe/>);
  const dialog=html.match(/<dialog\b[^>]*aria-label="Demo data"[^>]*>([\s\S]*?)<\/dialog>/)?.[1];
  if(!dialog)throw Error('Missing product Demo data dialog');
  return dialog;
}
afterEach(()=>{layout.reads=null;capture.mockClear();vi.unstubAllGlobals()});
it('preserves the first paragraph verbatim and the original Credits destination',()=>{
  const d=openNotice();
  expect([...d.matchAll(/<p>(.*?)<\/p>/g)][0][1]).toBe(config.brand.footLine);
  expect(config.brand.footLine).toBe('A design showcase. Every patient and number is invented. Not a medical device.');
  expect(d).toMatch(/<a\b[^>]*href="\/credits\/"[^>]*>Credits and licences <span aria-hidden="true">→<\/span><\/a>/);
  expect(d).toContain('<h2>Demo data</h2>');
});
it('distinguishes the case record from testing a sketch without claiming a patient prediction',()=>{
  const paragraphs=[...openNotice().matchAll(/<p>(.*?)<\/p>/g)].map(m=>m[1]);
  expect(paragraphs).toEqual([config.brand.footLine,'The case record is invented. Your sketch is tested for electrical loops in a simplified heart wall model. The result does not predict patient outcomes.']);
});
it.each([
  ['/app/case/c-0417/plan/result/','Before and after'],
  [sectionPath(sections[0].code),sections[0].headline],
  ['/not-an-app-route/','Screen not found'],
])('writes the visitor tab title on %s', (path,label)=>{
  const product=productAt(path),doc={title:'',getElementById:()=>null};vi.stubGlobal('document',doc);
  const effects:React.EffectCallback[]=[];layout.reads=effects;
  // Capture only the shell's callbacks, not any child view or heart effects.
  function Probe(){(product.type as (props:typeof product.props)=>React.ReactNode)(product.props);return null}
  renderToStaticMarkup(<Probe/>);layout.reads=null;
  for(const fn of effects)fn();
  expect(doc.title).toBe(label+' | '+config.brand.name);
});
const prose=(html:string)=>html.replace(/<(script|style|svg|code|pre|math)\b[^>]*>[\s\S]*?<\/\1>/gi,'').replace(/<[^>]*>/g,' ');
const forbidden=/—|!(?!=)/;
it('checks emitted visitor prose on every case address and the site, not code or mathematical operators',()=>{
  expect(prose('<p>34 × 9 mm · −2 != 3</p><math><mn>5</mn><mo>!</mo></math><code>!ready</code>')).not.toMatch(forbidden);
  expect(prose('<p>Plan approved!</p>')).toMatch(forbidden);
  expect(prose('<p>Case — result</p>')).toMatch(forbidden);
  for(const path of [...addresses.keys(),sectionPath(sections[0].code)]){
    const text=prose(renderToStaticMarkup(productAt(path)));
    expect(text,path).not.toMatch(forbidden);
  }
  expect(prose(openNotice())).not.toMatch(forbidden);
});
