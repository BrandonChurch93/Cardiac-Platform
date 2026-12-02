// Offline verification only. The browser passes its already-decoded exterior.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import pin from './pin.json' with {type:'json'};
export function readPinnedExterior() {
  const b=readFileSync(new URL('../../world/heart/cardiac-atlas.glb',import.meta.url));
  if(createHash('sha256').update(b).digest('hex')!==pin.glbSha256)throw Error('Atlas GLB does not match registration pin');
  const n=b.readUInt32LE(12),doc=JSON.parse(b.subarray(20,20+n));
  const mesh=doc.meshes.find(m=>m.name===pin.mesh&&m.extras.layer==='muscle');
  const p=mesh.primitives[0];
  const read=id=>{const a=doc.accessors[id],v=doc.bufferViews[a.bufferView],offset=b.byteOffset+n+28+(v.byteOffset??0)+(a.byteOffset??0);
    if(v.byteStride)throw Error('Interleaved atlas attribute not supported by this pin');
    return a.componentType===5126 ? new Float32Array(b.buffer,offset,a.count*3) : new Uint32Array(b.buffer,offset,a.count);};
  return {positions:read(p.attributes.POSITION),indices:read(p.indices)};
}
