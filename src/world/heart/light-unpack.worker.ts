import {unpackGeometry} from './unpack';
// No network/file access, renderer, clock or scene. This is the same codec
// used by readProjection, on the geometry segment of the verified body only.
self.onmessage=({data}:{data:ArrayBuffer})=>{
  const glb=unpackGeometry(new Uint8Array(data));
  self.postMessage(glb,{transfer:[glb.buffer]});
};
