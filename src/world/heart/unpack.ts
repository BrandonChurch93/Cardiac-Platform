import {unzlibSync} from 'three/addons/libs/fflate.module.js';
/** Inverts the offline per-accessor byte-lane packing, without changing any float or triangle. */
export function unpackGeometry(p:Uint8Array){
  const dv=new DataView(p.buffer,p.byteOffset,p.byteLength);
  if(dv.getUint32(0)!==0x42504731)throw Error('Incorrect heart packing');
  const n=dv.getUint32(4,true),b=unzlibSync(p.subarray(8+n)),h=new DataView(b.buffer,b.byteOffset,b.byteLength),jl=h.getUint32(12,true);
  const doc=JSON.parse(new TextDecoder().decode(b.subarray(20,20+jl))),start=28+jl;
  if(doc.accessors.length!==n)throw Error('Incorrect packed accessor count');
  for(let i=0;i<n;i++){
    const op=p[8+i];if(op===0)continue;
    const a=doc.accessors[i],v=doc.bufferViews[a.bufferView],offset=start+v.byteOffset,w=v.byteLength/a.count;
    const src=b.slice(offset,offset+v.byteLength);if(op!==1&&op!==2)throw Error('Unknown geometry packing');
    for(let k=0;k<w;k++){let prev=0;for(let j=0;j<a.count;j++){
      const z=src[k*a.count+j];prev=op===2?(prev+z)&255:z;b[offset+j*w+k]=prev;
    }}
  }
  return b;
}
