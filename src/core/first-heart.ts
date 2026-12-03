/// <reference path="../world/heart/first-assets.d.ts"/>
import body from 'virtual:first-heart/light';
import {makeAtlasWith} from '../world/heart/atlas-scene';
import {readProjection} from '../world/heart/read-projection';
import {readFields} from '../world/heart/read-fields';
import {mountVisitor} from './visitor-runtime';
import {detailAfterLight} from './first-detail-step';

export function mountFirstHeart(host:HTMLElement,firstLight?:()=>void){
  type Loader=typeof import('../world/heart/first-detail')['detail'];
  let live=true,refine:(loader:Loader)=>void;
  let dispose:()=>void;
  try{dispose=mountVisitor(host,(T,scene,cfg,options)=>{
    const atlas=makeAtlasWith(T,scene,cfg,options,readFields(T,body[1],body[2]),readProjection(T,body[0]));
    refine=loader=>atlas.refine(...loader(T));
    return atlas;
  },queue=>{
    // This callback follows an actual sized draw, not renderer creation. Keep
    // the outer mesh, scene, azimuth and running beat; upgrade maps in place.
    host.dataset.surfaceDetail='light';
    const failed=()=>{host.dataset.surfaceDetail='detail-unconfirmed';};
    void detailAfterLight(()=>import('../world/heart/first-detail'),()=>live,
      ({detail})=>queue({apply:()=>refine(detail),presented:()=>{host.dataset.surfaceDetail='full';},failed}),failed);
    if(firstLight)firstLight();
    else if(matchMedia('(prefers-reduced-motion: reduce)').matches)document.dispatchEvent(new Event('pb:first-resolved'));
  });}catch(error){live=false;throw error;}
  return ()=>{live=false;dispose();};
}
