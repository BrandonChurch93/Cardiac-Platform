import config from '../../config/showcase.json';
import {SceneCore} from './SceneCore';
import {makeAtlasHeart} from '../world/heart';
import {visitorBeat} from '../world/heart/visitor-profile';
import {mountVisitor} from './visitor-runtime';

const visitorAtlas:typeof makeAtlasHeart=(t,scene,cfg,options)=>makeAtlasHeart(t,scene,cfg,{...options,profile:visitorBeat});
type Level='low'|'balanced'|'high'|'ultra';
export function createProbeDriver(canvas:HTMLCanvasElement,level:Level){
  const core=new SceneCore(canvas,visitorAtlas,level==='ultra'||level==='high');
  core.setTier(level);core.size(canvas.width,canvas.height,'visitor');
  return {draw:(f:number)=>core.draw(f),info:()=>core.info(),dispose:()=>core.dispose()};
}
export function mountLiveHeart(host:HTMLElement){return mountVisitor(host,visitorAtlas);}
