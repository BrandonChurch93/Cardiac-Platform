import config from '../../config/showcase.json';
import {SceneCore} from './SceneCore';
import {makeAtlasHeart} from '../world/heart';
import {mountVisitor} from './visitor-runtime';

type Level='low'|'balanced'|'high'|'ultra';
export function createProbeDriver(canvas:HTMLCanvasElement,level:Level){
  const core=new SceneCore(canvas,makeAtlasHeart,level==='ultra'||level==='high');
  core.setTier(level);core.size(canvas.width,canvas.height,'visitor');
  return {draw:(f:number)=>core.draw(f),info:()=>core.info(),dispose:()=>core.dispose()};
}
export function mountLiveHeart(host:HTMLElement){return mountVisitor(host,makeAtlasHeart);}
