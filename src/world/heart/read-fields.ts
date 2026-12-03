import type * as Three from 'three';
import {unzlibSync} from 'three/addons/libs/fflate.module.js';
import {unpackField} from './field-unfilter.mjs';
/** Decode two original, tightly packed local data maps. No image, worker or network call. */
export function readFields(T:typeof Three,membrane:Uint8Array,vascular:Uint8Array){
  const load=(bytes:Uint8Array)=>{
    const head=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    const w=head.getUint16(0,true),h=head.getUint16(2,true),a:Uint8Array<ArrayBuffer>=unpackField(bytes,unzlibSync);
    if(a.length!==w*h*4)throw Error('Incorrect heart field payload');
    const map=new T.DataTexture(a,w,h,T.RGBAFormat,T.UnsignedByteType);
    map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
    map.needsUpdate=true;return map;
  };
  return {membrane:load(membrane),vascular:load(vascular)};
}
