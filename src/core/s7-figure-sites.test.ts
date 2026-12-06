import {readFileSync} from 'node:fs';
import {describe,expect,it,vi} from 'vitest';
import * as T from 'three';
import config from '../../config/showcase.json';
import {caseSites,sitesSeen,anchorsOf,type AnchorView} from './anchor-sites';
import {drawnDetail,readScene,type DrawnDetail,type ReadoutSources,type ReadoutV2} from './scene-readout';
import {mountVisitor} from './visitor-runtime';
import {s7FigureSites,sitesForFigureRoute} from './s7-figure-sites';
import {referenceAt,survey} from '../../tools/anchor-sites/find-s7-figure-sites';
import {readAtlas} from '../world/heart/read-atlas';
import {beatSignals,deformPoint} from '../world/heart/beat';
import {beatTimes} from './heart-envelope';

const ids=['s7-slices','s7-points','s7-loops','s7-lines','s7-after'];
const story={section:'S-7',screen:'',caseId:config.cases.list[0].slug};
// Renderless mounted visitor. The route and event plumbing below are production;
// this substitutes only the GPU owner and the cards' asynchronous gallery.
vi.mock('./SceneCore',async()=>{
  const {PerspectiveCamera}=await import('three');
  return {SceneCore:class{
    camera=new PerspectiveCamera(30,2,1,1600);azimuth=0;lastFrame=NaN;scene={};
    constructor(_canvas:unknown,factory:Function){factory({},{},{},{heavy:false});}
    size(){} setTier(){} setBeat(){} dispose(){} setView(){return {center:[0,0,0]};}
    info(){return {fixture:{id:'CPU'},samples:1,visitorTier:'balanced'};}
    draw(frame:number){this.camera.position.z=341;this.camera.updateMatrixWorld(true);this.lastFrame=frame;}
  }};
});
vi.mock('./caseAtlasPreview',()=>({installCaseAtlasSource:()=>()=>{}}));
function view():AnchorView{
  const camera=new T.PerspectiveCamera(42,1,.1,1000);camera.position.z=30;camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
  return {camera,organ:new T.Group(),box:[0,0,200,200],seconds:0,times:[0,.25,.5],deform:(p,s,out)=>out.copy(p).addScaledVector(new T.Vector3(1,.5,0),s)};
}
describe('S-7 story-only figure marks',()=>{
  it('only serves an explicit chapter seven with no application screen; no cached route leaks on return',()=>{
    const cases=config.cases,base=caseSites(cases,story.caseId);
    for(const ask of [story,{...story,screen:undefined}])expect(sitesForFigureRoute(ask,cases)).toBe(s7FigureSites);
    for(const ask of [{...story,screen:'FI-4'},{...story,screen:'IN-2'},{...story,section:'S-6'},{...story,section:'S-8'},
      {...story,section:'',screen:'FI-4'},{...story,section:undefined},story,{...story,section:'S-1'}])
      expect(sitesForFigureRoute(ask,cases)).toBe(ask===story?s7FigureSites:base);
    for(const {slug} of cases.list)expect(caseSites(cases,slug).some(s=>s.id.startsWith('s7-'))).toBe(false);
    // The configuration also drives application label-value joins; these IDs cannot be one.
    for(const id of ids)expect(JSON.stringify(config)).not.toContain('"'+id+'"');
  });
  it('carries five registered triples on the drawn event, identically in the readout, and drops them on entry to the app',()=>{
    expect(s7FigureSites.map(s=>s.id)).toEqual(ids);
    for(const s of s7FigureSites){expect(Object.keys(s).sort()).toEqual(['id','normal','restMm']);expect(Math.hypot(...s.normal)).toBeCloseTo(1,8);}
    const v=view();let ask={...story};
    const src:ReadoutSources={canvas:{width:200,height:200,getBoundingClientRect:()=>({left:0,top:0,width:200,height:200})},fps:30,
      core:{camera:v.camera,lastFrame:15},heart:()=>({organ:v.organ,pointAtTime:v.deform,describe:()=>({restBpm:72})}),
      sites:()=>sitesForFigureRoute(ask,config.cases),floor:()=>undefined,quality:()=>({pixelRatio:1,log:[],minFps:30,stepBelowFps:28}),frozen:()=>true};
    const sent=()=>drawnDetail(src,500).anchors;
    for(const route of [story,{...story,section:'',screen:'FI-4'},story]){
      ask=route;const event=sent(),wanted=route===story?ids:caseSites(config.cases,route.caseId).map(s=>s.id);
      expect(event.map(s=>s.id)).toEqual(wanted);
      expect(event).toEqual(readScene(src).anchors.map(({scenePoint,visible,...a})=>a));
    }
  });
  it('switches the mounted visitor event and its real readout back to case sites together on a route event',()=>{
    class El extends EventTarget{
      dataset:Record<string,string>={...story,case:story.caseId};style={};width=800;height=400;tabIndex=-1;
      onkeydown:((e:{key:string;preventDefault():void})=>void)|null=null;
      setAttribute(){} prepend(){} remove(){} getBoundingClientRect(){return {left:0,top:0,width:800,height:400};}
    }
    const host=new El(),canvas=new El(),organ=new T.Group();let last:DrawnDetail|undefined,dispose:(()=>void)|undefined;
    vi.stubGlobal('location',{search:'?studyFrame=18'});vi.stubGlobal('devicePixelRatio',1);
    vi.stubGlobal('document',{hidden:false,createElement:()=>canvas});
    vi.stubGlobal('requestAnimationFrame',()=>1);vi.stubGlobal('cancelAnimationFrame',()=>{});
    const obs=class{observe(){}disconnect(){}};vi.stubGlobal('ResizeObserver',obs);vi.stubGlobal('IntersectionObserver',obs);
    host.addEventListener('priorbeat:drawn',e=>{last=(e as CustomEvent<DrawnDetail>).detail});
    try{
      dispose=mountVisitor(host as unknown as HTMLElement,(()=>({organ,pointAtTime:(p:T.Vector3,_s:number,out:T.Vector3)=>out.copy(p),describe:()=>({restBpm:72}),dispose(){}})) as never);
      const read=()=>(host as unknown as {priorbeatReadout():ReadoutV2}).priorbeatReadout();
      const expectedCase=caseSites(config.cases,story.caseId).map(s=>s.id);
      for(const [section,screen,wanted] of [['S-7','',ids],['','FI-4',expectedCase],['S-7','FI-4',expectedCase],['S-8','',expectedCase],['S-7','',ids]] as const){
        host.dispatchEvent(new CustomEvent('priorbeat:scene',{detail:{section,screen,case:story.caseId}}));
        canvas.onkeydown!({key:'Home',preventDefault(){}});
        expect(last!.anchors.map(s=>s.id)).toEqual(wanted);
        expect(last!.anchors).toEqual(read().anchors.map(({scenePoint,visible,...a})=>a));
      }
    }finally{dispose?.();vi.unstubAllGlobals();}
  });
  it('casts through a real face; an off-surface ray can only report a nearest clear alternative',()=>{
    const v=view(),g=new T.PlaneGeometry(10,10,2,2),m=new T.Mesh(g);
    v.organ.add(m);v.organ.updateMatrixWorld(true);
    const [on,off]=survey(v,[m],[{id:'on',px:[100.1,100.1]},{id:'off',px:[195,195]}],1);
    expect(on.accepted).toBe(true);expect(on.measured?.onVertexFrames).toBe(3);expect(on.measured?.seenFrames).toBe(3);
    expect(on.measured?.worstFrontMm).toBeLessThan(1e-5);expect(on.measured?.travelPx).toBeGreaterThan(0);
    expect(off.accepted).toBe(false);expect(off.hit).toBeNull();expect(off.nearestClear?.snapPx).toBeGreaterThan(1);
    expect(referenceAt([617,156,1046,736]).targets[0].px).toEqual([667.5,339.5]);
  });
  it('rejects a point covered later in the beat, even though its normal still faces the eye',()=>{
    const v=view(),g=new T.PlaneGeometry(10,10,2,2),m=new T.Mesh(g),front=new T.Mesh(new T.PlaneGeometry(2,2,2,2));
    front.geometry.translate(7,0,1);v.organ.add(m,front);v.organ.updateMatrixWorld(true);
    v.deform=(p,s,out)=>out.copy(p).addScaledVector(new T.Vector3(-14,0,0),p.z===1?s:0);
    const [bad]=survey(v,[m,front],[{id:'later-hidden',px:[100.1,100.1]}],1);
    expect(bad.accepted).toBe(false);expect(bad.measured?.facingFrames).toBe(3);
    expect(bad.measured?.clearFrames).toBe(2);expect(bad.measured?.worstFrontMm).toBeCloseTo(1);
    expect(bad.nearestClear?.snapPx).toBeGreaterThan(1);
  });
  it('registers real vertices of the drawn GLB and stays in sight through every configured frame at the front eye',()=>{
    expect(s7FigureSites).toHaveLength(5);
    const bytes=readFileSync(new URL('../world/heart/cardiac-atlas.glb',import.meta.url));
    const model=readAtlas(T,bytes),meshes=model.filter(m=>!['cavity','artery','vein'].includes(m.layer)).map(({g})=>new T.Mesh(g));
    const v=view();v.organ.add(...meshes);v.organ.scale.setScalar(config.heart.lengthMm/120);v.organ.updateMatrixWorld(true);
    const fov=config.camera.fovDeg.max;v.camera.fov=fov;v.camera.updateProjectionMatrix();v.camera.position.z=290*Math.tan(35*Math.PI/360)/Math.tan(fov*Math.PI/360);v.camera.updateMatrixWorld(true);
    v.times=beatTimes(config.film.fps,config.heart.beat.restBpm).times;
    const beat=config.heart.beat;v.deform=(p,s,out)=>deformPoint(p,beat,beatSignals(s,beat),out);
    const point=new T.Vector3(),matches=new Set<string>();
    for(const m of meshes){const attr=m.geometry.getAttribute('position');for(let i=0;i<attr.count;i++){
      point.fromBufferAttribute(attr,i);for(const s of s7FigureSites)if(point.x===s.restMm[0]&&point.y===s.restMm[1]&&point.z===s.restMm[2])matches.add(s.id);
    }}
    expect([...matches].sort()).toEqual([...ids].sort());
    for(const seconds of v.times){
      const current={...v,seconds},a=anchorsOf(s7FigureSites,current);
      expect(a.every(x=>x.facing&&x.visibleThroughBeat&&x.travel!==null&&x.travel>0)).toBe(true);
      expect(sitesSeen(a,current,meshes)).toEqual(ids.map(()=>true));
    }
  },60000);
});
