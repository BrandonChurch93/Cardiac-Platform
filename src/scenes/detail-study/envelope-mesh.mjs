// CPU-only dry metrology. No renderer, DOM, raster images, runtime or network requests.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {transformWithOxc} from 'vite'; // MIT; development-only, see ASSETS.md
import {Box3,Ray,Triangle,Vector3 as V} from 'three'; // MIT; already cleared
const read=p=>readFileSync(p),sha=b=>createHash('sha256').update(b).digest('hex');
export const config=JSON.parse(read('config/showcase.json'));
for(const k of config.keys)assert.equal(sha(read(k.file)),k.sha256);
// Execute the actual project's CPU mirrors, not a second approximation of the beat or unpacker.
async function loadTS(path){
  let js=(await transformWithOxc(String(read(path)),path,{lang:'ts',sourcemap:false})).code;
  js=js.replace('three/addons/libs/fflate.module.js',import.meta.resolve('three/addons/libs/fflate.module.js'));
  return import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
}
const {unpackGeometry}=await loadTS('src/world/heart/unpack.ts');
const {beatSignals,deformPoint}=await loadTS('src/world/heart/beat.ts');
export const {samples}=await loadTS('src/core/sampling.ts');
export const data=Buffer.from(unpackGeometry(read('src/world/heart/geometry.field'))), glbSha=sha(data);
assert.equal(glbSha,'923b5b90832dcd5384cbc1b065825c1869e57fdee1b482d86bc3a893395ae6bc');
assert.equal(glbSha,sha(read('src/world/heart/cardiac-atlas.glb')));
const len=data.readUInt32LE(12),doc=JSON.parse(data.subarray(20,20+len)),base=28+len;
const visible=doc.meshes.filter(m=>!['vein','artery','cavity'].includes(m.extras.layer));
assert.equal(visible.length,1);export const meshName=visible[0].name;
const p=visible[0].primitives[0];
function arr(i,Type,components){const a=doc.accessors[i],b=doc.bufferViews[a.bufferView];assert(!b.byteStride);return new Type(data.buffer,data.byteOffset+base+(a.byteOffset??0)+(b.byteOffset??0),a.count*components);}
const coords=arr(p.attributes.POSITION,Float32Array,3),idx=arr(p.indices,Uint32Array,1);
export const stats={visibleMesh:meshName,positionCount:coords.length/3,triangleCount:idx.length/3,hiddenMeshes:doc.meshes.length-visible.length};
assert.equal(stats.triangleCount,149500);assert.equal(config.heart.lengthMm,120);
const verts=Array.from({length:coords.length/3},(_,i)=>new V().fromArray(coords,3*i));
const cent=Array.from({length:idx.length/3},(_,i)=>new V().add(verts[idx[3*i]]).add(verts[idx[3*i+1]]).add(verts[idx[3*i+2]]).multiplyScalar(1/3));
const order=Array.from({length:cent.length},(_,i)=>i), nodes=[];
function topology(lo,hi){
  const ni=nodes.length,node={lo,hi,l:-1,r:-1};nodes.push(node);if(hi-lo<=10)return ni;
  const b=new Box3();for(let i=lo;i<hi;i++)b.expandByPoint(cent[order[i]]);
  const size=b.getSize(new V()),axis=size.x>size.y&&size.x>size.z?'x':size.y>size.z?'y':'z';
  const sub=order.slice(lo,hi).sort((a,b)=>cent[a][axis]-cent[b][axis]);
  for(let i=0;i<sub.length;i++)order[lo+i]=sub[i];
  const mid=(lo+hi)>>1;node.l=topology(lo,mid);node.r=topology(mid,hi);return ni;
}
topology(0,order.length);
export class Surface {
  pts=verts.map(p=>p.clone()); boxes=nodes.map(()=>new Box3()); ray=new Ray(); tmp=new V();stack=[];
  constructor(cycle){this.refit(cycle);}
  track(rest,face,point){
    const [a,b,c]=idx.subarray(3*face,3*face+3),w=Triangle.getBarycoord(point,rest.pts[a],rest.pts[b],rest.pts[c],new V());
    assert(w&&Math.min(w.x,w.y,w.z)>-1e-5);
    return new V().addScaledVector(this.pts[a],w.x).addScaledVector(this.pts[b],w.y).addScaledVector(this.pts[c],w.z);
  }
  refit(cycle){
    const b=config.heart.beat,s=beatSignals(cycle*60/b.restBpm,b);
    for(let i=0;i<verts.length;i++)deformPoint(verts[i],b,s,this.pts[i]);
    for(let j=nodes.length-1;j>=0;j--){
      const n=nodes[j],box=this.boxes[j].makeEmpty();
      if(n.l>=0)box.union(this.boxes[n.l]).union(this.boxes[n.r]);
      else for(let i=n.lo;i<n.hi;i++){const k=3*order[i];box.expandByPoint(this.pts[idx[k]]).expandByPoint(this.pts[idx[k+1]]).expandByPoint(this.pts[idx[k+2]]);}
    }
    return this;
  }
  hit(origin,direction,first=false,rayNear=0){
    const r=this.ray;r.set(origin,direction);
    this.stack.length=0;this.stack.push(0);let best=Infinity,tri=-1;
    while(this.stack.length){
      const j=this.stack.pop(),n=nodes[j];if(!r.intersectsBox(this.boxes[j]))continue;
      if(n.l>=0){this.stack.push(n.l,n.r);continue;}
      for(let i=n.lo;i<n.hi;i++){const t=order[i],k=3*t;
        if(!r.intersectTriangle(this.pts[idx[k]],this.pts[idx[k+1]],this.pts[idx[k+2]],true,this.tmp))continue;
        const dist=this.tmp.distanceTo(origin);if(dist<rayNear)continue;if(first)return true;
        if(dist<best){best=dist;tri=t;}
      }
    }
    return first?false:tri<0?null:{point:r.at(best,new V()),triangle:tri,rayDistance:best};
  }
}
