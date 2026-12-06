import {afterEach,expect,it,vi} from 'vitest';
import {Group,Mesh,MeshBasicMaterial} from 'three';
import {flowCase,withFlowView,type FlowRoute} from './flow-view';
const route=(caseId='c-0417'):FlowRoute=>({caseId,screen:'FI-7',heartState:'flow',section:undefined});
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();});
it('offers only the app Flow view on a case with that finding',()=>{
  expect(flowCase(route())).toBe('c-0417');expect(flowCase(route('c-0419'))).toBe('c-0419');
  for(const a of [route('c-0415'),{...route(),screen:'FI-4'},{...route(),heartState:'wave'},{...route(),section:'s-5'}])expect(flowCase(a)).toBeUndefined();
});
function rig(){
  const organ=new Group(),make=(layer:string)=>{const m=new Mesh(undefined,new MeshBasicMaterial());m.userData.layer=layer;organ.add(m);return m.material;};
  const muscle=make('muscle'),vein=make('vein'),originalVein=vein.onBeforeCompile,original=muscle.onBeforeCompile,key=()=> 'skin';muscle.customProgramCacheKey=key;
  const read=()=>{const s={uniforms:{} as Record<string,{value:number}>,fragmentShader:'#include <alphamap_fragment>'};muscle.onBeforeCompile(s as never,null as never);return s;};
  let a=route(),held=false;const beforeSample=vi.fn(),dispose=vi.fn();
  const v=withFlowView(organ,{beforeSample,dispose},()=>a,()=>held);
  return {muscle,vein,originalVein,original,key,read,beforeSample,dispose,held:()=>{held=true;},exit:()=>{a={...route(),screen:'FI-4'};},enter:()=>{a=route();},
    sample:(f='visitor')=>v.beforeSample(null as never,null as never,f),end:v.dispose};
}
it('only patches arterial crowns, rejects venous coverage and leaves the other materials alone',()=>{
  const r=rig();r.sample();
  expect(r.read().fragmentShader).toContain('smoothstep(.075,.69,hC.r)*(1.-smoothstep(.035,.27,max(hC.g,vessel.g)))');
  expect(r.vein.onBeforeCompile).toBe(r.originalVein);r.end();expect(r.muscle.onBeforeCompile).toBe(r.original);expect(r.dispose).toHaveBeenCalledOnce();
});
it('withdraws the program on thumbnail, recorder and route exit; resumes or restarts only as appropriate',()=>{
  const t=vi.spyOn(performance,'now').mockReturnValue(100),r=rig();r.sample();const u=r.read().uniforms;
  expect(u.flowReveal.value).toBe(0);for(let n=1;n<=5;n++){t.mockReturnValue(100+n*115);r.sample();}
  expect(u.flowReveal.value).toBe(.5);expect(u.flowLive.value).toBe(1);
  for(const f of ['case-preview','preview','film']){r.sample(f);expect(r.muscle.customProgramCacheKey()).toBe('skin');expect(r.read().uniforms).toEqual({});}
  t.mockReturnValue(1300);r.sample();expect(u.flowReveal.value).toBeCloseTo(720/1150);
  for(let n=1;n<=4;n++){t.mockReturnValue(1300+n*115);r.sample();}
  expect(u.flowReveal.value).toBe(1);r.exit();r.sample();expect(r.read().fragmentShader).toBe('#include <alphamap_fragment>');
  r.enter();r.sample();expect(u.flowReveal.value).toBe(0);expect(r.beforeSample).toHaveBeenCalledTimes(16);
});
it('immediately shows a steady, complete crest in held and reduced-motion views',()=>{
  let r=rig();r.held();r.sample();expect(r.read().uniforms).toMatchObject({flowReveal:{value:1},flowLive:{value:0}});
  vi.stubGlobal('matchMedia',()=>({matches:true}));vi.stubGlobal('window',{matchMedia:()=>({matches:true})});
  r=rig();r.sample();expect(r.read().uniforms).toMatchObject({flowReveal:{value:1},flowLive:{value:0}});
});
it('removes unsupported crown in the auricular fold, not supported crown or a remote branch',()=>{
  const r=rig();r.sample();
  // Read the four smoothstep intervals from the material actually installed.
  // The evaluator below independently checks the gate at held-frame atlas samples.
  const source=r.read().fragmentShader.replace(/\s+/g,'');
  const code=source.slice(source.indexOf('floatrootFold='),source.indexOf('floatshown='));
  const ranges=[...code.matchAll(/smoothstep\(([-.\d]+),([-.\d]+),/g)].map(m=>[+m[1],+m[2]]);
  expect(code.replace(/smoothstep\([-.\d]+,[-.\d]+,/g,'S(')).toBe(
    'floatrootFold=(1.-S(hRest.x))*S(hRest.y)*S(max(hR.x,hR.z));crest*=1.-rootFold*(1.-S(vessel.r));');
  const s=(i:number,x:number)=>{const [a,b]=ranges[i],v=Math.min(1,Math.max(0,(x-a)/(b-a)));return v*v*(3-2*v);};
  const keep=(x:number,y:number,atrium:number,occlusion:number,chart:number)=>
    1-(1-s(0,x))*s(1,y)*s(2,Math.max(atrium,occlusion))*(1-s(3,chart));
  expect(keep(-26,14.1,.95,.99,0)).toBe(0);          // broad pale root
  expect(keep(-22.9,6,0,.65,.67)).toBe(1);           // narrow trunk
  expect(keep(-26,14.1,.95,.99,.8)).toBe(1);        // supported crown even within the fold
  expect(keep(-22,-25,0,.8,0)).toBe(1);             // distal crest independent of chart
  expect(keep(20,14.1,.95,.99,0)).toBe(1);          // opposite shoulder unaffected
  r.end();
});
