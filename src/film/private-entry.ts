import {SceneCore} from '../core/SceneCore';
import {makeFilmAtlas} from './atlas-fixture';
import {prepareAtlasPose} from './atlas-camera';
import {filmState,type FilmState} from './timeline';

type FrameRequest={frame:number;purpose:'private-blockout';output:'metadata'|'atlas-frame'};
function blockers(s:FilmState){
  const width=s.camera.fieldWidthMm;
  const reasons=[...s.delivery.missing];
  // The rejected 80 mm native field is a hold, not an approved minimum.
  if(s.shot==='F-01'||s.delivery.macroGate!==null||s.camera.status!=='blockout-pose'||
    width===null||!Number.isFinite(width)||width<=80)reasons.push('uncleared-field');
  if(s.heart.overlayRequired||s.heart.requestedState!=='rest')reasons.push('unavailable-tissue-state');
  if(s.chrome!=='hidden')reasons.push('unavailable-product-composite');
  return reasons;
}

/** Separate local module, never a public route, URL parameter, or window API.
 * Open/metadata/refusal do not allocate a SceneCore, size a canvas or draw.
 * Caller receives neither the raw core nor any override for delivery gates. */
export function openPrivateFilm(canvas:HTMLCanvasElement){
  let core:SceneCore|undefined,closed=false;
  return {
    dispatch(q:FrameRequest){
      if(closed)throw Error('Closed private film session');
      if(!q||typeof q!=='object'||Reflect.ownKeys(q).length!==3||
        !['frame','purpose','output'].every(k=>Object.hasOwn(q,k)))throw TypeError('Explicit frame, purpose and output required');
      const {frame,purpose,output}=q;
      if(purpose!=='private-blockout'||(output!=='metadata'&&output!=='atlas-frame'))throw TypeError('Unsupported film purpose or output');
      const state=filmState(frame),reasons=blockers(state);
      const result={frame,purpose,output,shot:state.shot,reasons};
      if(output==='metadata')return {...result,status:'metadata',drawn:false,state} as const;
      if(reasons.length)return {...result,status:'blocked',drawn:false} as const;
      if(!core){
        const fresh=new SceneCore(canvas,makeFilmAtlas,true);
        try{fresh.setFormat('preview');fresh.setTier('review');}catch(error){fresh.dispose();throw error;}
        core=fresh;
      }
      const pose=prepareAtlasPose(core,frame);
      if(!pose.applied)return {...result,status:'blocked',drawn:false,reasons:reasons.concat(pose.reason)} as const;
      core.draw(frame);
      return {...result,status:'private-blockout-only',drawn:true} as const;
    },
    dispose(){closed=true;core?.dispose();core=undefined;}
  };
}
