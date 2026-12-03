// Evidence only. From the repository root: node kit/evidence/2026-12-03-1641-check-atrial-edges.mjs
// Counts indexed edges in the file; never draws, edits, registers or labels anatomy.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const glb=readFileSync(process.argv[2]||'src/world/heart/cardiac-atlas.glb');
const sha256=createHash('sha256').update(glb).digest('hex');
assert.equal(sha256,'923b5b90832dcd5384cbc1b065825c1869e57fdee1b482d86bc3a893395ae6bc','Use the exact measured atlas');
assert.equal(glb.toString('ascii',0,4),'glTF');assert.equal(glb.readUInt32LE(8),glb.length);
const length=glb.readUInt32LE(12),doc=JSON.parse(glb.toString('utf8',20,20+length));
const la=doc.meshes.find(m=>m.name==='LA'),p=la.primitives[0];
assert.equal(la.extras.layer,'cavity');assert.equal(la.primitives.length,1);
const a=doc.accessors[p.indices],v=doc.bufferViews[a.bufferView],pa=doc.accessors[p.attributes.POSITION];
assert.equal(a.type,'SCALAR');assert.equal(a.componentType,5123);assert.equal(a.count%3,0);
const at=28+length+v.byteOffset+(a.byteOffset||0);
const indices=Array.from({length:a.count},(_,i)=>glb.readUInt16LE(at+2*i));
assert.ok(indices.every(i=>i<pa.count));
function inspect(faces){
  const edges=[];
  for(let i=0;i<faces.length;i+=3)for(let k=0;k<3;k++){
    const u=faces[i+k],v=faces[i+(k+1)%3];edges.push(Math.min(u,v)*65536+Math.max(u,v));
  }
  edges.sort((a,b)=>a-b);
  let unique=0,boundary=0,paired=0,overused=0;
  for(let p=0;p<edges.length;){let end=p+1;while(end<edges.length&&edges[end]===edges[p])end++;
    unique++;if(end-p===1)boundary++;else if(end-p===2)paired++;else overused++;p=end;}
  return {vertices:new Set(faces).size,faces:faces.length/3,unique,boundary,paired,overused};
}
const intact=inspect(indices),singleFaceRemovedInMemory=inspect(indices.slice(3));
assert.deepEqual(intact,{vertices:534,faces:1064,unique:1596,boundary:0,paired:1596,overused:0});
assert.deepEqual(singleFaceRemovedInMemory,{vertices:534,faces:1063,unique:1596,boundary:3,paired:1593,overused:0});
console.log(JSON.stringify({sha256,mesh:'LA',layer:la.extras.layer,intact,singleFaceRemovedInMemory,
  conclusion:'No open indexed rim on this cavity mesh; this says nothing about possible capped shapes or separately authored registration landmarks.'},null,2));
