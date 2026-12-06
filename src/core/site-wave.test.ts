import {afterEach,expect,it,vi} from 'vitest';
import * as T from 'three';
import {mountVisitor} from './visitor-runtime';
import {forget} from './between-callbacks.double';
import config from '../../config/showcase.json';

type Wave={ms:number;changed:()=>void};
const calls=vi.hoisted(()=>[] as {screen?:string;section?:string;wave?:Wave}[]);
vi.mock('./SceneCore',async()=>{
  const {PerspectiveCamera}=await import('three');
  return {SceneCore:class{
    camera=new PerspectiveCamera(30,2,10,3000);azimuth=0;scene={};fixture:{dispose:()=>void};lastFrame=0;
    constructor(_:unknown,make:Function){this.fixture=make({},{},{},{heavy:false});}
    setBeat(){} setTier(){} size(){} draw(frame:number){this.lastFrame=frame;}
    info(){return {fixture:{id:'CPU'},frame:this.lastFrame,samples:1,visitorTier:'balanced'};} dispose(){this.fixture.dispose();}
  }};
});
vi.mock('./caseAtlasPreview',()=>({installCaseAtlasSource:()=>()=>{}}));
vi.mock('./between-callbacks',async()=>(await import('./between-callbacks.double')).double);
vi.mock('./tissue-layers',()=>({tissueLayers:()=>({ready:()=>true,cannot:()=>null,waveReason:()=>null,prepare(){},dispose(){},
  show(_:unknown,screen?:string,wave?:Wave,section?:string){calls.push({screen,wave,section});return wave?'wave scar channels':'scar channels';}})}));
class El extends EventTarget{
  style={};dataset:Record<string,string>={};width=800;height=400;setAttribute(){} prepend(){} remove(){}
  getBoundingClientRect(){return {left:0,top:0,width:800,height:400};}
}
const routes=[['','S-4',true],['','S-3',false],['','S-5',false],['FI-7','',false],['FI-4','',true]] as const;
afterEach(()=>{calls.length=0;forget();vi.unstubAllGlobals();});
it.each(routes)('visitor screen=%s section=%s requests the picture clock only where owed (%s)',(screen,section,allowed)=>{
  const h=new El();Object.assign(h.dataset,{screen,section,case:'c-0417',heartState:'wave'});
  vi.stubGlobal('location',{search:'?studyFrame=3'});vi.stubGlobal('devicePixelRatio',1);vi.stubGlobal('matchMedia',()=>({matches:true}));
  vi.stubGlobal('document',{hidden:false,createElement:()=>new El(),documentElement:{hasAttribute:()=>false}});
  vi.stubGlobal('requestAnimationFrame',()=>1);vi.stubGlobal('cancelAnimationFrame',()=>{});
  vi.stubGlobal('ResizeObserver',class{observe(){}disconnect(){}});vi.stubGlobal('IntersectionObserver',class{observe(){}disconnect(){}});
  const organ=new T.Group();
  const release=mountVisitor(h as unknown as HTMLElement,(()=>({organ,pointAtTime:(p:T.Vector3,_:number,o:T.Vector3)=>o.copy(p),describe:()=>({restBpm:72}),dispose(){}})) as never);
  try{const c=calls.at(-1)!;expect(!!c.wave).toBe(allowed);
    if(allowed){expect(c.wave!.ms).toBe(3*1000/config.film.fps);expect(c.screen??'').toBe(screen);expect(c.section??'').toBe(section);}
  }finally{release();}
});

it.each(routes)('tissue screen=%s section=%s gates worker load AND shader (%s)',async(screen,section,allowed)=>{
  const {tissueLayers}=await vi.importActual<typeof import('./tissue-layers')>('./tissue-layers');
  let loads=0,ended=0;
  vi.stubGlobal('Worker',class{onmessage?:Function;terminate(){ended++;}
    postMessage({caseId}:{caseId:string}){loads++;this.onmessage?.({data:{caseId,width:1,height:1,tickMs:.001,data:new Uint8Array(4)}});}});
  const organ=new T.Group(),g=new T.BufferGeometry(),mat=new T.MeshBasicMaterial(),mesh=new T.Mesh(g,mat);
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(9),3));g.setIndex(new T.BufferAttribute(new Uint32Array([0,1,2]),1));
  mesh.userData.layer='muscle';organ.add(mesh);
  const layers=tissueLayers(T,organ,{map:async()=>({width:1,height:1,data:new Uint8Array(4),member:()=>false,depthMm:()=>0}),
    worker:()=>{const w={onmessage:null as null|((e:{data:{inside:Float32Array}})=>void),
      postMessage(){w.onmessage?.({data:{inside:new Float32Array(3)}});},terminate(){}};
      return w as unknown as Worker;}});
  layers.prepare('c-0417',()=>{});await Promise.resolve();
  const levels={scar:1,channels:[1,1,1] as [number,number,number]},wave={ms:100,changed:()=>{}};
  try{
    layers.show(levels,screen,wave,section);expect.soft(loads).toBe(allowed?1:0);
    // Warm the asset on FI-4 too: an excluded route must not use a cached field.
    layers.show(levels,'FI-4',wave,'');expect(ended).toBe(1);
    const shown=layers.show(levels,screen,wave,section);expect.soft(shown.includes('wave')).toBe(allowed);
    expect(layers.uniforms.waveClock.value).toEqual([100,allowed ? .001 : 0]);expect(loads).toBe(1);
  }finally{layers.dispose();g.dispose();mat.dispose();}
});
