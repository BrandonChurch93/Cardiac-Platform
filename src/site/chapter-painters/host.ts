import type * as Three from 'three';
import type {Painter,Part,ProjectStation,Studio} from './contract';
import {reducedMotion} from '../../core/reduced-motion';
import {createSectionSkin} from '../../core/atlas-section-skin';
import {askForPicture} from '../../core/drawn-time';

type Loaders=Record<string,()=>Promise<{default:Painter}>>;
// The device-only esbuild bundle has neither a site nor Vite's module glob.
const discover=():Loaders=>{try{return import.meta.glob<{default:Painter}>('./S-*.painter.ts')}catch{return {}}};
const catalog=discover(),clamp=(n:number)=>Math.max(0,Math.min(1,n));
type T3=typeof Three;
type Atlas={organ:Three.Group;cavities:Three.Group;vessels:Three.Group;pointAtTime?:(at:Three.Vector3,time:number,out:Three.Vector3)=>Three.Vector3};
type Fixture={update:(s:number)=>void;beforeSample:(r:Three.WebGLRenderer,c:Three.PerspectiveCamera,format:string)=>void;dispose:()=>void};
type Mesh=Three.Mesh<Three.BufferGeometry,Three.Material|Three.Material[]>;

function stationSample(T:T3,atlas:Atlas,time:()=>number){
  // Sample time stays the atlas's even on a reduced-motion chapter poster.
  // The painter gets CSS pixels, never the active camera or the renderer.
  let eye:Three.PerspectiveCamera|undefined;
  const view=new T.Matrix4(),normal=new T.Matrix3(),point=new T.Vector3(),n=new T.Vector3(),ray=new T.Vector3();
  const projectStation:ProjectStation=(at,box)=>{
    if(!eye||!atlas.pointAtTime)return null;
    eye.updateWorldMatrix(true,false);atlas.organ.updateWorldMatrix(true,false);
    view.multiplyMatrices(eye.matrixWorldInverse,atlas.organ.matrixWorld);
    atlas.pointAtTime(at,time(),point).applyMatrix4(view);
    if(point.z>=-eye.near)return null;
    const facing=T.MathUtils.smoothstep(n.set(at.x,(at.y+6)*.58,at.z).applyNormalMatrix(normal.getNormalMatrix(view)).dot(ray.copy(point).negate().normalize()),.03,.24);
    point.applyMatrix4(eye.projectionMatrix);
    return {x:(.5+.5*point.x)*box.width,y:(.5-.5*point.y)*box.height,facing};
  };
  return {projectStation,wrap:(sample:Fixture['beforeSample']):Fixture['beforeSample']=>
    (r,c,format)=>{eye=c;try{sample(r,c,format)}finally{eye=undefined;}}};
}

// Where the full title clears the reading window, not where the section
// crosses the route threshold. Only S-3 uses this early stretch of its wheel.
function cutEntrance(el:HTMLElement){
  const title=el.querySelector?.('h2'),foot=el.querySelector?.('.pb-chapter-foot');
  if(!title||!foot)return;
  const ink=el.ownerDocument.createRange();ink.selectNodeContents(title);
  const copy=title.parentElement!,nav=el.closest('main')?.querySelector('.pb-navbar');
  return (p:number,height:number)=>{
    const text=ink.getBoundingClientRect(),bottom=Math.min(innerHeight,foot.getBoundingClientRect().top)-4;
    const top=nav?.getBoundingClientRect().bottom??0;
    if(text.bottom>bottom||text.height>bottom-top)return 0;
    // On tall phones the copy is docked and already in view on entry.
    const fixed=getComputedStyle(copy).position==='fixed';
    const start=fixed?0:clamp(p+(text.bottom-bottom)/height);
    if(fixed&&text.top<top)return 0;
    const meet=Math.max(.24,start+.12);
    return p>=meet?p:meet*clamp((p-start)/(meet-start));
  };
}

function studio(T:T3,atlas:Atlas,chapter:string,caseId:string,signal:AbortSignal,projectStation?:ProjectStation){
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
  let poster=false;
  const sectionSkin=createSectionSkin(T,()=>poster);
  const lease=(obj:Three.Object3D,on:boolean)=>{let l=leases.get(obj);if(!l){l={old:obj.visible,next:on};leases.set(obj,l)}l.next=on;obj.visible=on;};
  const api:Studio={chapter,caseId,group,parts,signal,...(projectStation?{projectStation}:{}),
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
      const {material,setDepth}=sectionSkin.cutSkin(mesh.material,normal,backWall);
      group.add(new T.Mesh(mesh.geometry,api.own(material)));
      return setDepth;
    },
    followTissueBeat(material,arteryId){
      const donor=arteryId===undefined?undefined:native.get(arteryId);
      if(arteryId&&(!donor||donor.userData.layer!=='artery'||Array.isArray(donor.material)))throw Error('Missing beat donor '+arteryId);
      sectionSkin.followTissueBeat(material,donor?.material as Three.Material|undefined);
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
type Opening=typeof import('./opening-set');
type OpeningPicture={owed:boolean;settled:boolean};
const openings=new WeakMap<HTMLElement,OpeningPicture>();
export function openingPicture(host:HTMLElement):Readonly<OpeningPicture>|undefined{return openings.get(host);}
export function withChapterPainters<F extends Fixture>(T:T3,host:HTMLElement,atlas:Atlas,fixture:F,bpm:number,held:()=>boolean,files:Loaders=catalog,loadOpening:()=>Promise<Opening>=()=>import('./opening-set')){
  const original={update:fixture.update,before:fixture.beforeSample,dispose:fixture.dispose};
  const picture={owed:false,settled:false};
  const ready=()=>{if(!dead&&key==='opening')picture.owed=true;};
  let starting=false,make:Opening['create']|undefined,set:ReturnType<Opening['create']>|undefined;
  let release:(()=>void)|undefined,key='',dead=false;
  const select=(event?:Event)=>{
    const detail=(event as CustomEvent<{section?:string;case?:string}>|undefined)?.detail;
    const section=detail?.section??host.dataset.section??'',caseId=detail?.case??host.dataset.case??'';
    if(section==='S-1'&&host.closest?.('main[data-active-section]')?.hasAttribute?.('data-opening-set')){
      if(dead||key==='opening')return;release?.();key='opening';
      picture.owed=false;picture.settled=false;openings.set(host,picture);
      const frame=new URLSearchParams(host.ownerDocument?.defaultView?.location.search).get('studyFrame');
      const numbered=frame!==null&&Number.isFinite(Number(frame));
      const appearance={time:()=>performance.now(),instant:()=>numbered||reducedMotion(),next:()=>askForPicture(host)};
      release=()=>{openings.delete(host);fixture.beforeSample=original.before;set?.hide();};
      fixture.beforeSample=(r,c,format)=>{
        if(format==='visitor'){
          picture.owed=false;const doc=host.ownerDocument;
          if(!starting&&(!doc?.getElementById('pb-first-line')||doc.documentElement.hasAttribute('data-opening-light'))){
            starting=true;void loadOpening().then(m=>{if(!dead){make=m.create;ready();}},e=>{if(!dead)console.error('S-1 opening set unavailable:',e);});
          }
          try{if(!set&&make)set=make(T,atlas.organ,ready,appearance);picture.settled=set?.sample(r,c)===true;}
          catch(e){set?.dispose();set=undefined;make=undefined;picture.settled=false;console.error('S-1 opening set unavailable:',e);}
        }else set?.hide();
        original.before(r,c,format);
      };return;
    }
    const load=section!=='S-1'&&/^S-[1-9]\d*$/.test(section)?files['./'+section+'.painter.ts']:undefined;
    const next=load?section+'/'+caseId:'';
    if(dead||next===key)return;release?.();release=undefined;key=next;
    if(!load)return;
    const el=host.closest?.('main[data-active-section]')?.querySelector<HTMLElement>('#'+section.toLowerCase());
    if(!el){key='';return;}
    const entrance=section==='S-3'?cutEntrance(el):undefined;
    const controller=new AbortController();let painter:Painter|undefined,room:ReturnType<typeof studio>|undefined;
    let entered:ReturnType<Painter['enter']>|undefined,t=0,prior:number|undefined;
    const station=section==='S-5'?stationSample(T,atlas,()=>t):undefined;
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
          if(!entered){room=studio(T,atlas,section,caseId,controller.signal,station?.projectStation);entered=painter.enter(room.api);}
          room!.show(true);
          const reduced=reducedMotion(),rect=el.getBoundingClientRect();
          room!.still(reduced);
          const height=Math.max(1,rect.height),raw=clamp((innerHeight*.48-rect.top)/height);
          const progress=reduced?clamp(painter.poster):(entrance?.(raw,height)??raw);
          const seconds=reduced?0:t,delta=reduced||prior===undefined?0:Math.max(0,seconds-prior);prior=seconds;
          entered.update({progress,seconds,delta,beatPhase:((seconds*bpm/60)%1+1)%1,reduced,held:held(),fullDetail});
          if(host.dataset.chapterPainter!==section){host.dataset.chapterPainter=section;host.setAttribute('aria-description',painter.description);}
        }
      }catch{fail();}
      original.before(r,c,format);
    };
    if(station)fixture.beforeSample=station.wrap(fixture.beforeSample);
  };
  host.addEventListener('priorbeat:scene',select);select();
  fixture.dispose=()=>{dead=true;host.removeEventListener('priorbeat:scene',select);try{release?.();set?.dispose();}finally{original.dispose();}};
  return fixture;
}
