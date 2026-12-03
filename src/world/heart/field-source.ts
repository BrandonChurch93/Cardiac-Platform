// Used by the standalone device file, CPU tests and unbundled development.
import membrane from './membrane.field?url&inline';
import vascular from './vascular.field?url&inline';
import {unzlibSync} from 'three/addons/libs/fflate.module.js';
export function fieldData(){
  return [membrane,vascular].map(url=>{
    const bytes=Uint8Array.from(atob(url.slice(url.indexOf(',')+1)),c=>c.charCodeAt(0));
    const header=new DataView(bytes.buffer);
    return {w:header.getUint16(0,true),h:header.getUint16(2,true),a:unzlibSync(bytes.subarray(4))};
  });
}
