/// <reference path="../world/heart/first-assets.d.ts"/>
import body from 'virtual:first-heart/light';
import {makeAtlasWith} from '../world/heart/atlas-scene';
import {readProjection} from '../world/heart/read-projection';
import {readFields} from '../world/heart/read-fields';
import {mountVisitor} from './visitor-runtime';
import {detailAfterLight} from './first-detail-step';

export function mountFirstHeart(host:HTMLElement){
  type Loader=typeof import('../world/heart/first-detail')['detail'];
  let live=true,refine:(loader:Loader)=>void;
  const dispose=mountVisitor(host,(T,scene,cfg,options)=>{
    const atlas=makeAtlasWith(T,scene,cfg,options,readFields(T,body[1],body[2]),readProjection(T,body[0]));
    refine=loader=>atlas.refine(...loader(T));
    return atlas;
  },draw=>{
    // This callback follows an actual sized draw, not renderer creation. Keep
    // the outer mesh, scene, azimuth and running beat; upgrade maps in place.
    host.dataset.surfaceDetail='light';
    const line=document.getElementById('pb-first-line');
    const reveal=async()=>{
      if(!line)return;
      if(matchMedia('(prefers-reduced-motion: reduce)').matches){line.remove();return;}
      // The line may have finished during a cold download. Never replay it
      // or hold a ready canvas behind a timer.
      await Promise.allSettled(line.querySelector('.beat')?.getAnimations().map(a=>a.finished)??[]);
      if(!line.isConnected)return;
      line.dataset.resolve='true';
      await Promise.allSettled(line.getAnimations().map(a=>a.finished));line.remove();
    };
    const revealed=reveal().finally(()=>document.dispatchEvent(new Event('pb:first-resolved')));
    detailAfterLight(requestAnimationFrame,()=>import('../world/heart/first-detail'),revealed,()=>live,
      ({detail})=>{refine(detail);draw();host.dataset.surfaceDetail='full';},
      ()=>{host.dataset.surfaceDetail='light-only';});
  });
  return ()=>{live=false;dispose();};
}
