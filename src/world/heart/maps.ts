import type * as Three from 'three';
import {fieldData} from './field-source';
/** Decode two original, tightly packed local data maps. No image, worker or network call. */
export function bakedFields(T:typeof Three){
  const load=({w,h,a}:ReturnType<typeof fieldData>[number])=>{
    if(a.length!==w*h*4)throw Error('Incorrect heart field payload');
    const map=new T.DataTexture(a,w,h,T.RGBAFormat,T.UnsignedByteType);
    map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
    map.needsUpdate=true;return map;
  };
  const [membrane,vascular]=fieldData();return {membrane:load(membrane),vascular:load(vascular)};
}
