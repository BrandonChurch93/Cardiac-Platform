import type * as Three from 'three';
import type {Painter,Part,Studio} from './contract';
import {reducedMotion} from '../../core/reduced-motion';
import {beatGLSL} from '../../world/heart/beat';

type Loaders=Record<string,()=>Promise<{default:Painter}>>;
// The device-only esbuild bundle has neither a site nor Vite's module glob.
const discover=():Loaders=>{try{return import.meta.glob<{default:Painter}>('./S-*.painter.ts')}catch{return {}}};
const catalog=discover(),clamp=(n:number)=>Math.max(0,Math.min(1,n));
type T3=typeof Three;
type Atlas={organ:Three.Group;cavities:Three.Group;vessels:Three.Group};
type Fixture={update:(s:number)=>void;beforeSample:(r:Three.WebGLRenderer,c:Three.PerspectiveCamera,format:string)=>void;dispose:()=>void};
type Mesh=Three.Mesh<Three.BufferGeometry,Three.Material|Three.Material[]>;

function studio(T:T3,atlas:Atlas,chapter:string,caseId:string,signal:AbortSignal){
  const group=new T.Group();group.name='Story '+chapter;atlas.organ.add(group);
  const native=new Map<string,Mesh>(),parts:Part[]=[];
  atlas.organ.traverse(obj=>{
    const m=obj as Mesh;if(!m.isMesh||m.userData.restSpace!=='heart-local millimetres')return;
    const pos=m.geometry.getAttribute('position'),ix=m.geometry.index?.array;
    if(!(pos?.array instanceof Float32Array)||!(ix instanceof Uint32Array||ix instanceof Uint16Array))return;
    const xyz=pos.array;native.set(m.name,m);
    parts.push({id:m.name,layer:String(m.userData.layer),snapshot:()=>({xyz:xyz.slice(),index:ix.slice()})});
  });
  const leases=new Map<Three.Object3D,{old:boolean;next:boolean}>();
  const resources:(()=>void)[]=[];
  let beat:Record<string,{value:unknown}>|undefined,poster=false;
  const idleSignal=new T.Vector2(),idleMechanics=new T.Vector4();
  const lease=(obj:Three.Object3D,on:boolean)=>{let l=leases.get(obj);if(!l){l={old:obj.visible,next:on};leases.set(obj,l)}l.next=on;obj.visible=on;};
  const api:Studio={chapter,caseId,group,parts,signal,
    own(x){resources.push(()=>x.dispose());return x;},
    visible(id,on){
      const m=native.get(id);if(!m)throw Error('Unknown chapter part '+id);
      if(on&&(m.parent===atlas.vessels||m.parent===atlas.cavities)){
        // A single member can be leased, without showing all its siblings.
        if(!leases.has(m.parent)){for(const sibling of m.parent.children)lease(sibling,false);lease(m.parent,true);}
      }
      lease(m,on);
    },
    cutSkin(id,normal,backWall=false){
      const mesh=native.get(id);if(!mesh||Array.isArray(mesh.material))throw Error('Missing single-material cut surface '+id);
      const source=mesh.material,material=api.own(source.clone()),plane={value:new T.Vector4(...normal,0)};
      if(backWall)material.side=T.DoubleSide;
      material.onBeforeCompile=(shader,renderer)=>{
        // Three does not clone custom callbacks. Run the actual live chain
        // first (including today's tissue fields), then add only a plane.
        source.onBeforeCompile.call(source,shader,renderer);
        if(shader.uniforms.heartSignal){
          const liveSignal=shader.uniforms.heartSignal;
          shader.uniforms.heartSignal={get value(){return poster?idleSignal:liveSignal.value}};
          beat=shader.uniforms;
        }
        shader.uniforms.chapterCutPlane=plane;
        shader.vertexShader='varying vec3 chapterCutRest;\n'+shader.vertexShader.replace('#include <project_vertex>',
          'chapterCutRest=position;\n#include <project_vertex>');
        shader.fragmentShader='varying vec3 chapterCutRest;uniform vec4 chapterCutPlane;\n'+shader.fragmentShader
          .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(dot(chapterCutRest,chapterCutPlane.xyz)>chapterCutPlane.w)discard;');
      };
      material.customProgramCacheKey=()=>source.customProgramCacheKey()+'/chapter-cut-rest-v1';
      group.add(new T.Mesh(mesh.geometry,material));
      return depth=>{plane.value.w=depth;};
    },
    followTissueBeat(material,arteryId){
      const donor=arteryId===undefined?undefined:native.get(arteryId);
      if(arteryId&&(!donor||donor.userData.layer!=='artery'||Array.isArray(donor.material)))throw Error('Missing beat donor '+arteryId);
      const make=material.onBeforeCompile,key=material.customProgramCacheKey();
      material.onBeforeCompile=function(shader,renderer){
        // Ask the artery's real material recipe for its beat on an isolated
        // compile descriptor. Its geometry, material, cache key and uniforms
        // on the native program are never written. This also follows a beat
        // changed by the visitor; the story has no clock of its own.
        let live=beat;
        if(donor){const source=donor.material as Three.Material,scratch={...shader,uniforms:{}} as typeof shader;
          source.onBeforeCompile.call(source,scratch,renderer);live=scratch.uniforms;}
        make.call(this,shader,renderer);
        // The canonical deformation field, driven by the live tissue's own
        // uniform objects. No second clock or reconstructed pose parameters.
        shader.uniforms.heartSignal={get value(){return (donor?live:beat)?.heartSignal?.value??idleSignal}};
        shader.uniforms.heartMechanics={get value(){return (donor?live:beat)?.heartMechanics?.value??idleMechanics}};
        shader.uniforms.heartSideMm={get value(){return (donor?live:beat)?.heartSideMm?.value??0}};
        shader.vertexShader=beatGLSL+'\n'+shader.vertexShader.replace('#include <project_vertex>',
          'transformed=heartDeform(position);\n#include <project_vertex>');
      };
      material.customProgramCacheKey=()=>key+'/chapter-native-beat-v1'+(donor?'/artery':'');
    },
    skin(id,ordered){
      const mesh=native.get(id);if(!mesh)throw Error('Unknown chapter skin '+id);
      const original=mesh.geometry,g=new T.BufferGeometry();
      for(const [key,attribute] of Object.entries(original.attributes))g.setAttribute(key,attribute);
      g.setIndex(new T.BufferAttribute(ordered,1));g.setDrawRange(0,0);g.boundingSphere=original.boundingSphere;
      const copy=new T.Mesh(g,mesh.material);group.add(copy);
      // The index is ours. Native attributes and the shared tissue material
      // remain owned by the atlas (including their GPU buffers).
      resources.push(()=>{for(const key of Object.keys(g.attributes))g.deleteAttribute(key);g.dispose()});
      return count=>g.setDrawRange(0,Math.min(ordered.length,3*Math.max(0,Math.floor(count))));
    }};
  return {api,still(on:boolean){poster=on;},show(on:boolean){group.visible=on;for(const [obj,l] of leases)obj.visible=on?l.next:l.old;},
    release(){group.removeFromParent();for(const [obj,l] of leases)obj.visible=l.old;
      for(const fn of resources.reverse())try{fn()}catch{/* A broken disposer must not strand the rest. */}}};
}
// One installation at fixture creation. Inactive routes keep the actual
// original update and beforeSample function identities, not per-draw wrappers.
export function withChapterPainters<F extends Fixture>(T:T3,host:HTMLElement,atlas:Atlas,fixture:F,bpm:number,held:()=>boolean,files:Loaders=catalog){
  const original={update:fixture.update,before:fixture.beforeSample,dispose:fixture.dispose};
  let release:(()=>void)|undefined,key='',dead=false;
  const select=(event?:Event)=>{
    const detail=(event as CustomEvent<{section?:string;case?:string}>|undefined)?.detail;
    const section=detail?.section??host.dataset.section??'',caseId=detail?.case??host.dataset.case??'';
    const load=section!=='S-1'&&/^S-[1-9]\d*$/.test(section)?files['./'+section+'.painter.ts']:undefined;
    const next=load?section+'/'+caseId:'';
    if(dead||next===key)return;release?.();release=undefined;key=next;
    if(!load)return;
    const el=host.closest?.('main[data-active-section]')?.querySelector<HTMLElement>('#'+section.toLowerCase());
    if(!el){key='';return;}
    const controller=new AbortController();let painter:Painter|undefined,room:ReturnType<typeof studio>|undefined;
    let entered:ReturnType<Painter['enter']>|undefined,t=0,prior:number|undefined;
    const oldDescription=host.getAttribute('aria-description');
    const exit=()=>{
      controller.abort();fixture.update=original.update;fixture.beforeSample=original.before;
      try{entered?.leave?.();}catch{/* An optional painter may fail; the next route must still enter. */}finally{room?.release();delete host.dataset.chapterPainter;
        if(oldDescription===null)host.removeAttribute('aria-description');else host.setAttribute('aria-description',oldDescription);}
    };
    const fail=()=>{if(!controller.signal.aborted){exit();release=undefined;}};
    release=exit;
    // Loading never requests a draw. A held page is allowed to stay held;
    // the result is installed on its next already-authorized visitor picture.
    void load().then(mod=>{if(!controller.signal.aborted)painter=mod.default;},fail);
    fixture.update=(s:number)=>{t=s;original.update(s)};
    fixture.beforeSample=(r,c,format)=>{
      if(format!=='visitor'){room?.show(false);original.before(r,c,format);return;}
      try{
        const fullDetail=atlas.cavities.children.length>0;
        if(painter&&(!painter.fullDetail||fullDetail)){
          if(!entered){room=studio(T,atlas,section,caseId,controller.signal);entered=painter.enter(room.api);}
          room!.show(true);
          const reduced=reducedMotion(),rect=el.getBoundingClientRect();
          room!.still(reduced);
          const progress=reduced?clamp(painter.poster):clamp((innerHeight*.48-rect.top)/Math.max(1,rect.height));
          const seconds=reduced?0:t,delta=reduced||prior===undefined?0:Math.max(0,seconds-prior);prior=seconds;
          entered.update({progress,seconds,delta,beatPhase:((seconds*bpm/60)%1+1)%1,reduced,held:held(),fullDetail});
          if(host.dataset.chapterPainter!==section){host.dataset.chapterPainter=section;host.setAttribute('aria-description',painter.description);}
        }
      }catch{fail();}
      original.before(r,c,format);
    };
  };
  host.addEventListener('priorbeat:scene',select);select();
  fixture.dispose=()=>{dead=true;host.removeEventListener('priorbeat:scene',select);try{release?.();}finally{original.dispose();}};
  return fixture;
}
