// Reads the meshes of an unpacked heart body and holds them to the registration's pin.
// Nothing here is drawn. A body is the bytes of a GLB as the product's own unpackGeometry gives them.
// The test beside this file (wall-bodies.test.mjs) says which bodies there are and what each must hold.
import {createHash} from 'node:crypto';

export const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');

const parts={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},sizes={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};
function read(glb){
  const view=new DataView(glb.buffer,glb.byteOffset,glb.byteLength);
  if(view.getUint32(0,true)!==0x46546c67)throw Error('Not a GLB');
  const n=view.getUint32(12,true);
  return {doc:JSON.parse(new TextDecoder().decode(glb.subarray(20,20+n))),bin:28+n};
}

/** Where one accessor's bytes lie in the body: [first byte, byte count]. */
export function accessorSpan(glb,id){
  const {doc,bin}=read(glb),a=doc.accessors[id],v=doc.bufferViews[a.bufferView];
  if(v.byteStride)throw Error('Interleaved attribute');
  if(!parts[a.type]||!sizes[a.componentType])throw Error('Unknown accessor form');
  return [bin+(v.byteOffset??0)+(a.byteOffset??0),a.count*parts[a.type]*sizes[a.componentType]];
}

/** Every mesh of a body: its name, its layer, and a hash of each of its attributes and of its triangles. */
export function meshesOf(glb){
  const {doc}=read(glb);
  return doc.meshes.map(m=>{
    if(m.primitives.length!==1)throw Error('A mesh with more than one part: '+m.name);
    const p=m.primitives[0],accessors={...p.attributes,indices:p.indices},hashes={};
    for(const [part,id] of Object.entries(accessors)){const [start,length]=accessorSpan(glb,id);hashes[part]=sha256(glb.subarray(start,start+length));}
    return {name:m.name,layer:m.extras?.layer,accessors,hashes};
  });
}

/** The mesh the registration is pinned to, by the registration's own rule: the pin's name, on the muscle layer. */
export const wallOf=(meshes,pin)=>meshes.find(m=>m.name===pin.mesh&&m.layer==='muscle')??null;

const word=part=>part==='POSITION'?'points':part==='indices'?'triangles':part==='NORMAL'?'normals':part;

/**
 * Holds one unpacked body to the pin. `reference` is meshesOf the pinned file.
 * `kind.wall`: the body must hold the registered wall (else it must hold none).
 * `kind.whole`: the body must be the pinned file, byte for byte.
 * The wall's points and triangles are held to the pin's own hashes; everything else to the pinned file.
 */
export function judgeBody(glb,pin,reference,kind){
  const faults=[],all=meshesOf(glb),key=m=>m.layer+'|'+m.name,by=new Map(reference.map(m=>[key(m),m])),seen=new Set();
  const wall=wallOf(all,pin);
  let wallHeld=!!wall;
  for(const m of all){
    if(seen.has(key(m))){faults.push(m.name+': in the body more than once');continue;}
    seen.add(key(m));
    const ref=by.get(key(m));
    if(!ref){faults.push(m.name+': not a mesh of the pinned file');continue;}
    for(const part of new Set([...Object.keys(ref.hashes),...Object.keys(m.hashes)])){
      const pinned=m===wall&&part==='POSITION'?pin.positionsSha256:m===wall&&part==='indices'?pin.indicesSha256:null;
      if(m.hashes[part]===(pinned??ref.hashes[part]))continue;
      if(m===wall)wallHeld=false;
      faults.push(m.name+': its '+word(part)+' are not '+(pinned?'the pin\'s':'the pinned file\'s'));
    }
  }
  if(kind.wall&&!wall)faults.push('the body holds no wall: "'+pin.mesh+'" is not in it');
  if(!kind.wall&&wall)faults.push('the body holds a wall of its own: "'+pin.mesh+'"');
  if(kind.whole&&!faults.length&&sha256(glb)!==pin.glbSha256)faults.push('the body is not the pinned file, byte for byte');
  return {faults,meshes:all.length,wall:!wall?'no wall':wallHeld?'the pinned wall':'a wall that is not the pinned wall'};
}
