/// <reference path="../world/heart/first-assets.d.ts"/>
import body from 'virtual:first-heart/light';
import {makeAtlasWith} from '../world/heart/atlas-scene';
import {visitorBeat} from '../world/heart/visitor-profile';
import {readProjection} from '../world/heart/read-projection';
import {readAtlas} from '../world/heart/read-atlas';
import {startLightPrep} from './light-prep';
import {readFields} from '../world/heart/read-fields';
import {mountVisitor} from './visitor-runtime';
import {detailAfterLight} from './first-detail-step';
import {reducedMotion} from './reduced-motion';

export function prepareFirstHeart(){
  if(reducedMotion()||document.documentElement.hasAttribute('data-opening-skipped'))
    return {mountFirstHeart,dispose(){}};
  const prep=startLightPrep(body[0]);
  return {mountFirstHeart:(host:HTMLElement,firstLight?:()=>void)=>mountWith(host,firstLight,prep.take()),dispose:prep.dispose};
}
export function mountFirstHeart(host:HTMLElement,firstLight?:()=>void){return mountWith(host,firstLight);}
function mountWith(host:HTMLElement,firstLight?:()=>void,raw?:Uint8Array){
  type Loader=typeof import('../world/heart/first-detail')['detail'];
  let live=true,refine:(loader:Loader)=>void;
  let dispose:()=>void;
  try{dispose=mountVisitor(host,(T,scene,cfg,options)=>{
    const fields=readFields(T,body[1],body[2]);
    let geometry;
    if(raw)try{geometry=readAtlas(T,raw);}catch{/* Unusable optional result; original body is intact. */}
    const atlas=makeAtlasWith(T,scene,cfg,{...options,profile:visitorBeat},fields,geometry??readProjection(T,body[0]));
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
    else if(reducedMotion())document.dispatchEvent(new Event('pb:first-resolved'));
  });}catch(error){live=false;throw error;}
  return ()=>{live=false;dispose();};
}
