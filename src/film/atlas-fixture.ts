import type {SceneCore} from '../core/SceneCore';
import {makeAtlasHeart} from '../world/heart';
import {filmBeatCycles} from './beat-clock';

/** Opt-in SceneCore factory for the silent film only. No new renderer or heart.
 * The native atlas multiplies its input seconds by a fixed reference rate.
 * Convert both endpoints of the physical atrial lead into that same clock. */
export const makeFilmAtlas:ConstructorParameters<typeof SceneCore>[1]=(T,scene,cfg,options)=>{
  const {fps}=cfg.film,{restBpm,upperLeadMs}=cfg.heart.beat;
  const beat={...cfg.heart.beat}; // Instance-owned: never mutate visitor config.
  const atlas=makeAtlasHeart(T,scene,{...cfg,heart:{...cfg.heart,beat}},options);
  const update=(seconds:number)=>{
    const cycles=filmBeatCycles(seconds*fps);
    const ahead=filmBeatCycles((seconds+upperLeadMs/1000)*fps);
    beat.upperLeadMs=(ahead-cycles)*60000/restBpm;
    atlas.update(cycles*60/restBpm);
  };
  update(0);
  return {update,resize:atlas.resize,dispose:atlas.dispose,
    describe:()=>({...atlas.describe(),filmClock:'integrated-shutter-v1'})};
};
