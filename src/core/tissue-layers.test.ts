import {describe,expect,it} from 'vitest';
import * as T from 'three';
import config from '../../config/showcase.json';
import {accentOf,tissueLayers} from './tissue-layers';
import {PLACE_ATTRIBUTE,linearColor} from './tissue-term';
import {LAYER_REASONS,REASON_CLASS} from './tissue-reasons';
import type {TissueMap} from './tissue-map';
import type {PlaceAnswer,PlaceAsk} from './tissue-place.worker';

/** The glue with a heart of the test's own, a map of the test's own and a worker that answers when the test says. */
const SHADERS={vertexShader:'void main(){hFat=fatWeight;}',fragmentShader:'void main(){vec3 flesh=mix(muscle,lipid,fat);}'};
function heart(kind:'pinned'|'other'='pinned'){
  const organ=new T.Group(),g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(new Float32Array([0,0,0,1,0,0,0,1,0,1,1,0]),3));
  g.setIndex(new T.BufferAttribute(kind==='pinned'?new Uint32Array([0,1,2,1,3,2]):new Uint16Array([0,1,2,1,3,2]),1));
  const material=new T.MeshBasicMaterial(),muscle=new T.Mesh(g,material);muscle.userData.layer='muscle';
  const other=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial());other.userData.layer='cavity';
  organ.add(muscle,other);
  return {organ,muscle,material,other};
}
const map=():TissueMap=>({width:2,height:2,data:new Uint8Array(16),member:()=>false,depthMm:()=>0});
function loads(known=['a','b']){
  const workers:{asks:PlaceAsk[];answer(a:PlaceAnswer):void;ended:boolean;fail():void}[]=[],asked:string[]=[];
  return {workers,asked,from:{
    map:async(name:string)=>{asked.push(name);return known.includes(name)?map():null;},
    worker:()=>{
      const w={onmessage:null as null|((e:{data:PlaceAnswer})=>void),onerror:null as null|((e:{preventDefault():void})=>void),
        postMessage(ask:PlaceAsk){record.asks.push(ask);},terminate(){record.ended=true;}};
      const record={asks:[] as PlaceAsk[],ended:false,answer:(a:PlaceAnswer)=>w.onmessage?.({data:a}),fail:()=>w.onerror?.({preventDefault(){}})};
      workers.push(record);return w as unknown as Worker;
    }}};
}
const compile=(material:T.Material)=>{
  const shader={uniforms:{} as Record<string,unknown>,...SHADERS};material.onBeforeCompile(shader as never,undefined as never);return shader;
};
const settle=()=>new Promise<void>(done=>setTimeout(done));
const WHOLE={scar:1,channels:[.45,.45,.45] as [number,number,number]};

describe('the layers joined to a heart',()=>{
  it('puts the term in the muscle\'s program at the making, and in no other; nothing is loaded then',()=>{
    const h=heart(),l=loads(),layers=tissueLayers(T,h.organ,l.from);
    expect(layers.carried()).toBeNull();
    const shader=compile(h.material);
    expect(shader.fragmentShader).not.toBe(SHADERS.fragmentShader);expect(shader.uniforms.tissueOn).toBe(layers.uniforms.tissueOn);
    expect(layers.carried()).toBe(true);
    expect(compile(h.other.material as T.Material).fragmentShader).toBe(SHADERS.fragmentShader);
    expect(l.asked).toEqual([]);expect(l.workers).toEqual([]);expect(layers.ready()).toBe(false);
    // Nothing can be drawn: whatever is asked, the picture carries no layer and the term is off.
    expect(layers.show(WHOLE,'FI-2')).toBe('');expect(layers.uniforms.tissueOn.value).toBe(0);
    expect(layers.uniforms.tissueScar.value[3]).toBe(0);expect(layers.uniforms.tissueChannels.value).toEqual([0,0,0]);
  });
  it('loads the map, then starts the worker, once for a case; a layer can be drawn when both are in',async()=>{
    const h=heart(),l=loads(),layers=tissueLayers(T,h.organ,l.from);compile(h.material);let arrived=0;
    layers.prepare('a',()=>arrived++);layers.prepare('a',()=>arrived++);
    expect(l.workers.length).toBe(0);await settle();
    expect(l.asked).toEqual(['a']);expect(l.workers.length).toBe(1);expect(layers.ready()).toBe(false);expect(arrived).toBe(0);
    // The worker is given copies: the heart's own arrays stay with the heart.
    const ask=l.workers[0].asks[0],own=h.muscle.geometry.getAttribute('position').array;
    expect(ask.positions).not.toBe(own);expect(Array.from(ask.positions)).toEqual(Array.from(own));expect(ask.reachMm).toBe(config.look.layers.patchFadeMm);
    l.workers[0].answer({inside:new Float32Array([0,1,2,3])});
    expect(arrived).toBe(1);expect(layers.ready()).toBe(true);expect(l.workers[0].ended).toBe(true);expect(layers.why()).toBe('');
    expect(Array.from(h.muscle.geometry.getAttribute(PLACE_ATTRIBUTE).array)).toEqual([0,1,2,3]);
    expect(layers.uniforms.tissueSize.value).toEqual([2,2]);expect(layers.uniforms.tissueMap.value).not.toBeNull();
    expect(layers.show(WHOLE,'FI-2')).toBe('scar channels');expect(layers.uniforms.tissueOn.value).toBe(1);
    expect(layers.uniforms.tissueScar.value[3]).toBeCloseTo(config.look.layers.scar.amount,12);
    expect(layers.uniforms.tissueChannels.value[1]).toBeCloseTo(config.look.layers.channels.glow*.45,12);
    expect(layers.show({scar:0,channels:[0,0,0]},'FI-2')).toBe('');expect(layers.uniforms.tissueOn.value).toBe(0);
    expect(layers.show({scar:.2,channels:[0,0,0]},'FI-2')).toBe('scar');
  });
  it('draws no layer for a case the engine does not know, and starts no worker for it',async()=>{
    const h=heart(),l=loads(),layers=tissueLayers(T,h.organ,l.from);compile(h.material);let arrived=0;
    layers.prepare('z',()=>arrived++);await settle();
    expect(l.workers.length).toBe(0);expect(layers.ready()).toBe(false);expect(arrived).toBe(0);expect(layers.why()).not.toBe('');
    expect(layers.show(WHOLE,'FI-2')).toBe('');
  });
  it('draws no layer on a mesh the registration does not answer for, and says why',async()=>{
    const refused=heart(),l=loads(),layers=tissueLayers(T,refused.organ,l.from);compile(refused.material);
    layers.prepare('a',()=>{});await settle();l.workers[0].answer({failed:'Exterior geometry hash mismatch'});
    expect(layers.ready()).toBe(false);expect(layers.why()).toContain('Exterior geometry hash mismatch');expect(layers.show(WHOLE,'FI-2')).toBe('');
    expect(refused.muscle.geometry.getAttribute(PLACE_ATTRIBUTE)).toBeUndefined();
    // A mesh of another kind is not asked at all.
    const other=heart('other'),l2=loads(),layers2=tissueLayers(T,other.organ,l2.from);compile(other.material);
    layers2.prepare('a',()=>{});await settle();
    expect(l2.workers.length).toBe(0);expect(layers2.why()).not.toBe('');expect(layers2.show(WHOLE,'FI-2')).toBe('');
    // A worker that fails, or an answer that does not fit the mesh, is no answer.
    const h3=heart(),l3=loads(),layers3=tissueLayers(T,h3.organ,l3.from);layers3.prepare('a',()=>{});await settle();
    l3.workers[0].answer({inside:new Float32Array(3)});expect(layers3.ready()).toBe(false);expect(layers3.why()).not.toBe('');
    const h4=heart(),l4=loads(),layers4=tissueLayers(T,h4.organ,l4.from);layers4.prepare('a',()=>{});await settle();
    l4.workers[0].fail();expect(layers4.ready()).toBe(false);expect(l4.workers[0].ended).toBe(true);
  });
  it('draws nothing from one case\'s map on another case: the map is asked again, the places are kept',async()=>{
    const h=heart(),l=loads(),layers=tissueLayers(T,h.organ,l.from);compile(h.material);let arrived=0;
    layers.prepare('a',()=>arrived++);await settle();l.workers[0].answer({inside:new Float32Array(4)});
    layers.prepare('b',()=>arrived++);
    expect(layers.ready()).toBe(false);expect(layers.show(WHOLE,'FI-2')).toBe('');expect(layers.uniforms.tissueMap.value).toBeNull();
    await settle();
    expect(l.asked).toEqual(['a','b']);expect(l.workers.length).toBe(1);expect(layers.ready()).toBe(true);expect(arrived).toBe(2);
  });
  it('draws no layer when the heart\'s program does not carry the term',async()=>{
    const h=heart(),l=loads(),layers=tissueLayers(T,h.organ,l.from);
    const shader={uniforms:{},vertexShader:'void main(){}',fragmentShader:'void main(){}'};h.material.onBeforeCompile(shader as never,undefined as never);
    expect(layers.carried()).toBe(false);expect(shader.fragmentShader).toBe('void main(){}');
    layers.prepare('a',()=>{});await settle();l.workers[0].answer({inside:new Float32Array(4)});
    expect(layers.show(WHOLE,'FI-2')).toBe('');expect(layers.uniforms.tissueOn.value).toBe(0);
  });
  it('lights the channels in the accent of the screen\'s view; outside the views, the Rhythm view\'s',()=>{
    const accents=config.look.accents as unknown as Record<string,{color:string}>;
    const screens=config.screens as unknown as {code:string;view?:string}[];
    for(const s of screens)expect(accentOf(s.code),s.code).toEqual(linearColor(accents[s.view??'rhythm'].color));
    expect(accentOf(undefined)).toEqual(linearColor(accents.rhythm.color));expect(accentOf('no such screen')).toEqual(linearColor(accents.rhythm.color));
    const h=heart(),layers=tissueLayers(T,h.organ,loads().from);
    const flow=screens.find(s=>s.view==='flow')!;layers.show(WHOLE,flow.code);
    expect(layers.uniforms.tissueAccent.value).toEqual(linearColor(accents.flow.color));
  });
  it('after dispose: the worker is ended, late answers change nothing',async()=>{
    const h=heart(),l=loads(),layers=tissueLayers(T,h.organ,l.from);let arrived=0;
    layers.prepare('a',()=>arrived++);await settle();layers.dispose();
    expect(l.workers[0].ended).toBe(true);l.workers[0].answer({inside:new Float32Array(4)});
    expect(arrived).toBe(0);expect(layers.ready()).toBe(false);expect(layers.uniforms.tissueMap.value).toBeNull();
  });
});

describe('why no layer can be drawn: one code of the closed list for each way (tissue-reasons.ts), and `never` is called once',()=>{
  const made=(kind:'pinned'|'other'='pinned',known?:string[])=>{const h=heart(kind),l=loads(known),layers=tissueLayers(T,h.organ,l.from);return {h,l,layers,said:{arrived:0,never:0}};};
  const prepare=async(m:ReturnType<typeof made>,name='a')=>{m.layers.prepare(name,()=>m.said.arrived++,()=>m.said.never++);await settle();};
  it('every code of the glue is in the list, and the list holds no code twice',()=>{
    expect(new Set(LAYER_REASONS).size).toBe(LAYER_REASONS.length);
  });
  it('every code is of exactly one of the three classes: the two that pass are waiting, the two that owe nothing are absent, every other is a fault',()=>{
    expect(Object.keys(REASON_CLASS).sort()).toEqual([...LAYER_REASONS].sort());
    for(const code of LAYER_REASONS)expect(['waiting','absent','fault']).toContain(REASON_CLASS[code]);
    const of=(kind:string)=>LAYER_REASONS.filter(code=>REASON_CLASS[code]===kind).sort();
    expect(of('waiting')).toEqual(['loading','not-drawn-yet']);
    expect(of('absent')).toEqual(['no-wall','not-asked']);
    expect(of('fault')).toEqual(['map-failed','no-case','no-heart','no-mesh','no-registration','no-term','worker-failed']);
  });
  it('loading: before anything is asked, while the map is on its way, and while the worker has not answered; null once both are in',async()=>{
    const m=made();compile(m.h.material);expect(m.layers.cannot()).toBe('loading');
    m.layers.prepare('a',()=>m.said.arrived++,()=>m.said.never++);expect(m.layers.cannot()).toBe('loading');
    await settle();expect(m.layers.cannot()).toBe('loading');
    m.l.workers[0].answer({inside:new Float32Array(4)});expect(m.layers.cannot()).toBeNull();expect(m.said).toEqual({arrived:1,never:0});
  });
  it('no-wall: the engine holds no wall for the case',async()=>{
    const m=made();compile(m.h.material);await prepare(m,'z');expect(m.layers.cannot()).toBe('no-wall');expect(m.said).toEqual({arrived:0,never:1});
  });
  it('map-failed: the map\'s download fails',async()=>{
    const h=heart(),layers=tissueLayers(T,h.organ,{map:()=>Promise.reject(Error('offline')),worker:()=>{throw Error('not reached');}});compile(h.material);let never=0;
    layers.prepare('a',()=>{},()=>never++);await settle();expect(layers.cannot()).toBe('map-failed');expect(never).toBe(1);
  });
  it('no-mesh: the heart has no mesh of the kind the registration takes',async()=>{
    const m=made('other');compile(m.h.material);await prepare(m);expect(m.layers.cannot()).toBe('no-mesh');expect(m.l.workers.length).toBe(0);expect(m.said.never).toBe(1);
  });
  it('no-registration: the registration refuses the mesh, or its places do not fit it',async()=>{
    const refused=made();compile(refused.h.material);await prepare(refused);refused.l.workers[0].answer({failed:'Exterior geometry hash mismatch'});
    expect(refused.layers.cannot()).toBe('no-registration');expect(refused.said).toEqual({arrived:0,never:1});
    const misfit=made();compile(misfit.h.material);await prepare(misfit);misfit.l.workers[0].answer({inside:new Float32Array(3)});
    expect(misfit.layers.cannot()).toBe('no-registration');expect(misfit.said.never).toBe(1);
  });
  it('worker-failed: the worker fails, or cannot be started',async()=>{
    const failed=made();compile(failed.h.material);await prepare(failed);failed.l.workers[0].fail();
    expect(failed.layers.cannot()).toBe('worker-failed');expect(failed.said.never).toBe(1);
    const h=heart(),layers=tissueLayers(T,h.organ,{map:async()=>map(),worker:()=>{throw Error('no workers here');}});compile(h.material);let never=0;
    layers.prepare('a',()=>{},()=>never++);await settle();expect(layers.cannot()).toBe('worker-failed');expect(never).toBe(1);
  });
  it('no-term: the muscle\'s program does not carry the term, whatever else is in',async()=>{
    const m=made();m.h.material.onBeforeCompile({uniforms:{},vertexShader:'void main(){}',fragmentShader:'void main(){}'} as never,undefined as never);
    await prepare(m);m.l.workers[0].answer({inside:new Float32Array(4)});expect(m.layers.cannot()).toBe('no-term');
    // A heart with no muscle carries no term either.
    expect(tissueLayers(T,new T.Group(),loads().from).cannot()).toBe('no-term');
  });
  it('a new case starts again from loading',async()=>{
    const m=made();compile(m.h.material);await prepare(m,'z');expect(m.layers.cannot()).toBe('no-wall');
    m.layers.prepare('a',()=>m.said.arrived++,()=>m.said.never++);expect(m.layers.cannot()).toBe('loading');
  });
});

describe('what the first opening fetches',()=>{
  it('reaches the making of the map, the engine and the worker only by dynamic import',async()=>{
    const {readFileSync}=await import('node:fs');
    // Every module the runtime takes for the layers at its own loading, read as written. A type is no fetch.
    const LATE=/(tissue-map|tissue-wall|tissue-cells|placed-cells|tissue-place\.worker|\/engine\/index)/,early:string[]=[];
    for(const name of ['visitor-runtime.ts','tissue-layers.ts','tissue-term.ts','tissue-place.ts','tissue-levels.ts','tissue-fields.ts','tissue-chart.ts']){
      const text=readFileSync(new URL('./'+name,import.meta.url),'utf8');
      for(const [line,,from] of text.matchAll(/^import\s+(?!type\b)([^;]*?)\s+from\s+'([^']+)';?$/gm))if(LATE.test(from))early.push(name+': '+line);
    }
    expect(early).toEqual([]);
    expect(readFileSync(new URL('./tissue-layers.ts',import.meta.url),'utf8')).toMatch(/import\('\.\/tissue-wall'\)/);
  });
});
