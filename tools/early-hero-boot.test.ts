import {runInNewContext} from 'node:vm';
import {readFileSync} from 'node:fs';
import {expect,it,vi} from 'vitest';
import {addresses,sections} from '../src/app/routes';
import type {HeartHooks} from '../src/core/early-hero';
const inline=readFileSync('index.html','utf8').match(/<body>\s*<script>([\s\S]*?)<\/script>/)![1];
// Run both real bootstraps. Replace only expensive entries and UI, keeping
// the app promise blocked to test whether the light path actually starts.
async function route(path:string,hasSlot=true,userSkipped=true){
  vi.resetModules();
  const win=new EventTarget(),doc=new EventTarget(),url=new URL(path,'https://local.invalid');
  const marks=new Set<string>();let staticSite=true,host:unknown,removed=false;
  const slot={dataset:{firstHeartSlot:'native-css'},appendChild:(h:unknown)=>host=h};
  const target={querySelector:()=>hasSlot?slot:null,hasAttribute:()=>staticSite,replaceWith(){},replaceChildren(){},removeAttribute:()=>{staticSite=false}};
  const fresh=()=>({isConnected:true,setAttribute(){},remove(){}});
  Object.assign(doc,{documentElement:{setAttribute:(s:string)=>marks.add(s),hasAttribute:(s:string)=>marks.has(s)},createElement:fresh,
    getElementById:(id:string)=>id==='product'?target:{remove(){removed=true}},
    querySelector:()=>({content:{cloneNode:()=>({})}})});
  runInNewContext(inline,{document:doc,window:win,location:url,URLSearchParams,AbortController,Event});
  if(userSkipped&&marks.has('data-first-site'))win.dispatchEvent(new Event('pointerdown'));
  vi.stubGlobal('matchMedia',()=>({matches:false}));
  vi.stubGlobal('window',win);vi.stubGlobal('document',doc);vi.stubGlobal('location',url);
  let release!:()=>void;const gate=new Promise<void>(r=>release=r);
  const light=vi.fn(()=>()=>{}),ordinary=vi.fn(()=>()=>{}),probe=vi.fn(),capture=vi.fn(),lightImport=vi.fn();
  const product=vi.fn((_target:unknown,h:HeartHooks)=>{if(!h.earlyHero)h.onHeartMount?.(fresh() as unknown as HTMLElement)});
  vi.doMock('../src/core/first-heart',()=>{lightImport();return {mountFirstHeart:light}});
  vi.doMock('../src/app/entry',async()=>{await gate;return {mountProduct:product}});
  vi.doMock('../src/core/visitor',()=>({mountLiveHeart:ordinary,createProbeDriver:vi.fn()}));
  vi.doMock('../src/probe/entry',()=>({mountProbe:probe}));
  vi.doMock('../src/main',()=>{capture();return {}});
  try{
    await import('../src/bootstrap');
    const opening=['/','/#s-1'].includes(path);
    if(opening&&hasSlot&&userSkipped){
      await vi.waitFor(()=>expect(light).toHaveBeenCalledOnce(),{interval:1,timeout:1000});
      expect(light.mock.calls[0]).toEqual([host,expect.any(Function)]);expect(product).not.toHaveBeenCalled();expect(removed).toBe(true);
    }
    release();await vi.dynamicImportSettled();
    const cap=url.searchParams.has('fixture')||url.searchParams.get('mode')==='capture';
    const lab=!cap&&(url.pathname==='/probe/'||url.searchParams.get('mode')==='probe');
    expect(product,path).toHaveBeenCalledTimes(cap||lab?0:1);expect(probe,path).toHaveBeenCalledTimes(lab?1:0);
    expect(capture,path).toHaveBeenCalledTimes(cap?1:0);expect(lightImport,path).toHaveBeenCalledTimes(opening?1:0);
    expect(light,path).toHaveBeenCalledTimes(opening&&userSkipped?1:0);expect(ordinary,path).toHaveBeenCalledTimes(!cap&&!lab&&!opening?1:0);
  }finally{release();await vi.dynamicImportSettled();vi.unstubAllGlobals()}
}
it('starts actual root registration while app import is held and honors a genuine pre-bootstrap input even without the native slot',async()=>{
  await route('/');await route('/#s-1');await route('/',false);
});
it('missing native reveal layers without input do not silently authorize an early root heart',async()=>{
  await route('/',true,false);await route('/',false,false);
});
it('does not request the early atlas on any canonical application address, non-opening chapter, capture, fixture, probe, or unknown route',async()=>{
  for(const path of [...addresses.keys(),'/app/',...sections.slice(1).map(s=>'/#'+s.code.toLowerCase()),'/?mode=capture','/?fixture=atlas','/?mode=probe','/probe/','/unknown/'])await route(path);
},15000);
