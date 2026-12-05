import {readFileSync} from 'node:fs';

/** For tests only: the outside of the heart at rest, as the pinned asset holds it (src/world/heart/cardiac-atlas.glb, the mesh
 * whose layer is "muscle"). The registration takes exactly these positions and indices; it checks their hashes itself. */
type Accessor={bufferView:number;byteOffset?:number;count:number;type:string};
let kept:{positions:Float32Array;indices:Uint32Array}|undefined;
export function muscle(){
  if(kept)return kept;
  const glb=readFileSync(new URL('../world/heart/cardiac-atlas.glb',import.meta.url)),HEADER=12,CHUNK=8,jsonLength=glb.readUInt32LE(HEADER);
  const doc=JSON.parse(glb.subarray(HEADER+CHUNK,HEADER+CHUNK+jsonLength).toString()) as {meshes:{extras:{layer:string};primitives:{attributes:{POSITION:number};indices:number}[]}[];accessors:Accessor[];bufferViews:{byteOffset?:number}[]};
  const bin=HEADER+CHUNK+jsonLength+CHUNK,part=doc.meshes.find(m=>m.extras.layer==='muscle')!.primitives[0];
  const bytes=(id:number,width:number,size:number)=>{const a=doc.accessors[id],at=glb.byteOffset+bin+(doc.bufferViews[a.bufferView].byteOffset??0)+(a.byteOffset??0);
    return glb.buffer.slice(at,at+a.count*width*size);};
  kept={positions:new Float32Array(bytes(part.attributes.POSITION,3,Float32Array.BYTES_PER_ELEMENT)),indices:new Uint32Array(bytes(part.indices,1,Uint32Array.BYTES_PER_ELEMENT))};
  return kept;
}
