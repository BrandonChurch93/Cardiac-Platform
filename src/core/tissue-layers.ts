import type * as Three from 'three';
import config from '../../config/showcase.json';
import {chartFrame} from './tissue-chart';
import {PLACE_ATTRIBUTE,carryTerm,chartUniform,edgeMm,linearColor,termUniforms} from './tissue-term';
import {shownNames,type Levels} from './tissue-levels';
import type {TissueMap} from './tissue-fields';
import type {PlaceAnswer,PlaceAsk} from './tissue-place.worker';
import type {LayerReason} from './tissue-reasons';
import type {WaveAnswer} from './wave-arrival.worker';
import {KEY_ENVELOPE,STORY_ENVELOPE} from './wave-look';
import {opticalStudy} from './wave-optical-study';

/** The layers in the tissue, joined to a heart: the term carried in the muscle's program from the making, and what it reads.
 *
 * `carry` is called once, when the heart is made and before its first picture: it puts the term in the muscle's own program
 * (tissue-term.ts) and costs nothing more. Nothing is loaded then.
 * `prepare` is called when the heart carries a case and its first picture is done: the engine's wall and the map come by a
 * download of their own, off the first screen's path; the worker that asks the registration starts when the engine knows the case. Until they are in, no layer is drawn
 * and `show` says so.
 * `show` is called for each picture: it sets what the program reads and answers which layers that picture carries.
 *
 * The looks are config look.layers and look.accents. This file imports no runtime: the film's heart can call `carry` too. */
type T3=typeof Three;
const LOOK=config.look.layers;
/** The accent outside the views is the Rhythm view's (kit/02-SUBJECT.md line 66: "warm amber in Rhythm and outside the views"). */
const OUTSIDE_VIEWS='rhythm';
/** Numbers to a vertex's position. */
const VERTEX=3;
// Placement has no progress protocol. Allow five minutes for a single cold ask,
// not the address pass's sampling interval; a silent worker is not known to be dead.
export const PLACEMENT_DEADLINE_MS=5*60_000;
const accents=config.look.accents as unknown as Record<string,{color:string}>;
const screens=config.screens as unknown as readonly {code:string;view?:string}[];
const visitorScreens=new Set(screens.map(s=>s.code));
/** The accent of the view a screen belongs to, as the program counts colour. */
export const accentOf=(screen:string|undefined)=>linearColor((accents[screens.find(s=>s.code===screen)?.view??OUTSIDE_VIEWS]??accents[OUTSIDE_VIEWS]).color);

type Loads={
  /** The map of a case, or null when the engine holds none. */
  map:(caseName:string)=>Promise<TissueMap|null>;
  /** A worker that answers one `PlaceAsk`. */
  worker:()=>Worker;
};
const loads:Loads={
  map:async caseName=>(await import('./tissue-wall')).caseMap(caseName),
  worker:()=>new Worker(new URL('./tissue-place.worker.ts',import.meta.url),{type:'module'}),
};

export function tissueLayers(T:T3,organ:Three.Object3D,from:Loads=loads){
  const uniforms=termUniforms(),frame=chartUniform(chartFrame()),scar=linearColor(LOOK.scar.color);
  uniforms.tissueChartU.value=frame.u;uniforms.tissueChartV.value=frame.v;
  uniforms.tissueEdge.value=[edgeMm(LOOK.scar.edgeMm),edgeMm(LOOK.channels.edgeMm),edgeMm(LOOK.patchFadeMm)];
  // The heart's muscle: the meshes the heart's own making marks so (src/world/heart/atlas-scene.ts, userData.layer).
  const muscle:Three.Mesh[]=[];
  organ.traverse(o=>{if((o as Three.Mesh).isMesh&&o.userData.layer==='muscle')muscle.push(o as Three.Mesh);});
  let visitorFlank=false;
  const materials=[...new Set(muscle.map(m=>m.material as Three.Material))];
  const carried=materials.map(m=>carryTerm(m as never,uniforms,{patch:LOOK.patchFadeCurve,scar:LOOK.scar.edgeCurve,channels:LOOK.channels.edgeCurve},()=>visitorFlank));
  // `asked`: the case last prepared for. `mapFor`: the case the map in hand belongs to. A layer is drawn only when they agree.
  let texture:Three.DataTexture|undefined,worker:Worker|undefined,placed=false,asked='',mapFor='',why='',failed:LayerReason|null=null,live=true,accentFor:string|undefined,accent=accentOf(undefined);
  let deadline:ReturnType<typeof setTimeout>|undefined;
  let unreadable:EventListener|undefined;
  type PlaceProblem={code:'no-registration'|'worker-failed';words:string};
  let reportPlace:((problem?:PlaceProblem)=>void)|undefined;
  const end=()=>{
    if(deadline!==undefined){clearTimeout(deadline);deadline=undefined;}
    const w=worker;worker=undefined;
    if(w){if(unreadable)w.removeEventListener?.('messageerror',unreadable);w.onmessage=null;w.onerror=null;w.terminate();}
    unreadable=undefined;
  };
  let waveWorker:Worker|undefined,waveTexture:Three.DataTexture|undefined,waveTick=0,waveFailed=false;
  let optics:ReturnType<typeof opticalStudy>|undefined;
  const endWave=()=>{if(waveWorker){waveWorker.onmessage=null;waveWorker.onerror=null;waveWorker.terminate();waveWorker=undefined;}};
  const clearWave=()=>{endWave();optics?.dispose();optics=undefined;uniforms.waveOptics.value=null;waveTexture?.dispose();waveTexture=undefined;waveTick=0;waveFailed=false;uniforms.waveArrival.value=null;};
  function loadWave(caseId:string,changed:()=>void){
    if(waveWorker||waveTexture||waveFailed)return;
    const fail=()=>{endWave();waveFailed=true;changed();};
    try{
      waveWorker=new Worker(new URL('./wave-arrival.worker.ts',import.meta.url),{type:'module'});
      waveWorker.onmessage=({data:f}:MessageEvent<WaveAnswer>)=>{
        endWave();
        if(!live||mapFor!==caseId)return;
        if(f.caseId!==caseId||f.width!==uniforms.tissueSize.value[0]||f.height!==uniforms.tissueSize.value[1]||
          f.data.length!==4*f.width*f.height||!(f.tickMs>0)){fail();return;}
        waveTexture=new T.DataTexture(f.data,f.width,f.height,T.RGBAFormat,T.UnsignedByteType);
        waveTexture.magFilter=waveTexture.minFilter=T.NearestFilter;waveTexture.needsUpdate=true;
        if(texture){optics=opticalStudy(T,f.data,f.width,f.height,f.tickMs,texture.image.data as Uint8Array);uniforms.waveOptics.value=optics.map;}
        uniforms.waveArrival.value=waveTexture;waveTick=f.tickMs;changed();
      };
      waveWorker.onerror=e=>{e.preventDefault();fail();};
      waveWorker.postMessage({caseId});
    }catch{fail();}
  }
  return {
    uniforms,
    waveReason:():LayerReason|null=>waveFailed?'worker-failed':waveTexture?null:'loading',
    /** True when the term is in every muscle program compiled so far; null before the first picture. */
    carried:()=>carried.length===0?false:carried.some(c=>c.carried()===false)?false:carried.every(c=>c.carried()===true)?true:null,
    /** True when the map and the places are in: a layer can be drawn. */
    ready:()=>!!texture&&placed&&mapFor===asked,
    /** Loads what the layers read for the case the heart carries. Once for a case; `arrived` is called when a layer can first be
     * drawn, `never` when it is known that none can be (`cannot` then says why). */
    prepare(caseName:string,arrived:()=>void,never?:()=>void){
      if(!live||!caseName||asked===caseName)return;asked=caseName;failed=null;why='';
      const fail=(code:LayerReason,words:string)=>{failed=code;why=words;if(live&&asked===caseName)never?.();};
      // Another case's map is not this case's: nothing is drawn from it.
      if(mapFor!==caseName){clearWave();mapFor='';uniforms.tissueMap.value=null;texture?.dispose();texture=undefined;}
      const done=()=>{if(live&&texture&&placed&&mapFor===asked)arrived();};
      // The place belongs to the mesh and can outlive a case change. Notify the
      // current mapped case, not the callback that happened to start the worker.
      reportPlace=problem=>{if(mapFor===caseName){if(problem)fail(problem.code,problem.words);else done();}};
      void from.map(caseName).then(map=>{
        if(!live||asked!==caseName)return;
        if(!map){fail('no-wall','the engine holds no wall for this case');return;}
        texture?.dispose();texture=new T.DataTexture(map.data,map.width,map.height,T.RGBAFormat,T.UnsignedByteType);mapFor=caseName;
        texture.magFilter=texture.minFilter=T.LinearFilter;texture.needsUpdate=true;
        uniforms.tissueMap.value=texture;uniforms.tissueSize.value=[map.width,map.height];
        // The worker starts only now: the heart carries a case the engine knows.
        place();done();
      },()=>{if(live&&asked===caseName)fail('map-failed','the map could not be loaded');});
      function place(){
        if(placed||worker)return;
        // The registration takes the pinned mesh and no other: a mesh of another kind is not asked, and no layer is drawn on it.
        const mesh=muscle.find(m=>m.geometry.getAttribute('position')?.array instanceof Float32Array&&m.geometry.index?.array instanceof Uint32Array);
        if(!mesh){fail('no-mesh','the heart has no mesh the registration can take');return;}
        const positions=mesh.geometry.getAttribute('position').array as Float32Array,indices=mesh.geometry.index!.array as Uint32Array;
        try{
          const w=worker=from.worker();
          const fault=(words:string)=>{if(worker!==w)return;end();reportPlace?.({code:'worker-failed',words});};
          w.onmessage=({data}:{data:PlaceAnswer})=>{
            if(worker!==w)return;end();
            if(!('inside' in data)){reportPlace?.({code:'no-registration',words:'the registration does not answer for this mesh: '+data.failed});return;}
            if(data.inside.length!==positions.length/VERTEX){reportPlace?.({code:'no-registration',words:'the places do not fit this mesh'});return;}
            mesh.geometry.setAttribute(PLACE_ATTRIBUTE,new T.BufferAttribute(data.inside,1));
            placed=true;reportPlace?.();
          };
          w.onerror=e=>{e.preventDefault();fault('the worker failed');};
          // Use the event, not an expando: some Workers have no onmessageerror property.
          unreadable=()=>fault('the placement reply could not be read');
          w.addEventListener?.('messageerror',unreadable);
          // Copies: the heart's own arrays stay with the heart.
          const ask:PlaceAsk={positions:positions.slice(),indices:indices.slice(),reachMm:LOOK.patchFadeMm};
          deadline=setTimeout(()=>fault('no placement reply within '+PLACEMENT_DEADLINE_MS+' ms'),PLACEMENT_DEADLINE_MS);
          w.postMessage(ask,[ask.positions.buffer,ask.indices.buffer]);
        }catch{end();fail('worker-failed','the worker could not start');}
      }
    },
    /** Why no layer can be drawn, in words; empty when one can, or when nothing has gone wrong yet. */
    why:()=>why,
    /** Why no layer can be drawn, as one of the list's codes; null when one can. */
    cannot:():LayerReason|null=>failed??(carried.length===0||carried.some(c=>c.carried()===false)?'no-term':texture&&placed&&mapFor===asked?null:'loading'),
    /** Sets what the next picture's program reads. Answers the layers that picture carries: lower case, in the kit's order, one
     * space between, empty when none (or when nothing can be drawn yet). */
    show(levels:Levels,screen:string|undefined,wave?:{ms:number;changed:()=>void},section?:string):string{
      const visitor=section?/^S-[1-8]$/.test(section):screen!==undefined&&visitorScreens.has(screen);
      if(visitor!==visitorFlank){visitorFlank=visitor;for(const m of materials)m.needsUpdate=true;}
      const can=!!texture&&placed&&mapFor===asked&&carried.every(c=>c.carried()!==false);
      const shown:Levels=can?levels:{scar:0,channels:[0,0,0]},names=shownNames(shown);
      const waveRoute=screen==='FI-4'||section==='S-4';
      uniforms.waveEnvelope.value=(section?section==='S-4':screen==='FI-4')?STORY_ENVELOPE:KEY_ENVELOPE;
      uniforms.restingWeave.value=(section?section==='S-4':screen==='FI-4')?1:0;
      if(can&&wave&&waveRoute)loadWave(mapFor,wave.changed);
      const active=!!(can&&wave&&waveRoute&&waveTexture);
      if(active&&wave)optics?.draw(wave.ms);
      uniforms.waveClock.value[0]=wave?.ms??0;uniforms.waveClock.value[1]=active?waveTick:0;
      uniforms.tissueOn.value=names||active?1:0;
      uniforms.tissueScar.value=[scar[0],scar[1],scar[2],LOOK.scar.amount*shown.scar];
      uniforms.tissueChannels.value=[LOOK.channels.glow*shown.channels[0],LOOK.channels.glow*shown.channels[1],LOOK.channels.glow*shown.channels[2]];
      if(screen!==accentFor){accentFor=screen;accent=accentOf(screen);}
      uniforms.tissueAccent.value=accent;
      return active?('wave '+names).trimEnd():names;
    },
    dispose(){live=false;end();reportPlace=undefined;clearWave();texture?.dispose();texture=undefined;uniforms.tissueMap.value=null;uniforms.tissueOn.value=0;},
  };
}
