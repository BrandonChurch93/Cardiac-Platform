import type * as Three from 'three';
import {unzlibSync} from 'three/addons/libs/fflate.module.js';
import membrane from './membrane.field?url&inline';
import vascular from './vascular.field?url&inline';
/** Decode two original, tightly packed local data maps. No image, worker or network call. */
export function bakedFields(T:typeof Three){
  const load=(u:string)=>{
    const raw=atob(u.slice(u.indexOf(',')+1)),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0)),head=new DataView(bytes.buffer);
    const w=head.getUint16(0,true),h=head.getUint16(2,true),a=unzlibSync(bytes.subarray(4));
    if(a.length!==w*h*4)throw Error('Incorrect heart field payload');
    const map=new T.DataTexture(a,w,h,T.RGBAFormat,T.UnsignedByteType);
    map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
    map.needsUpdate=true;return map;
  };
  return {membrane:load(membrane),vascular:load(vascular)};
}
