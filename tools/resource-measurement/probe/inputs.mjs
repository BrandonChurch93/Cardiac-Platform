import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {reviewedVisibility} from './visibility.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
export function versionedInputs(subject){
  assert(/^[a-f0-9]{40}$/.test(subject),'Full immutable product pin required.');
  const get=n=>execFileSync('git',['show',subject+':src/world/heart/'+n],{maxBuffer:48e6});
  return inspectInputs(get);
}
/** Independent inverse based on the pack file layout, not an import of the product decoder. */
export function inspectInputs(get){
  const decode=get('decode.ts').toString(),index=get('index.ts'),scene=get('atlas-scene.ts'),policy=reviewedVisibility(scene);
  assert.equal(sha(index),'5d27ad15ce95c2251e3a4db6cb74107f4461b3da69c63c85377345448e96dbbb');
  assert.equal(sha(scene),'85e7f067f11e7701e64cc84c915fcfc2e8802d40c2f0bab31ab9c14011468353');
  assert.equal(sha(decode),'7144052f18b71ec2cf7381a064a58f48f0b555af95257d1aee26280e0335fce9');
  assert.equal(sha(get('read-atlas.ts')),'91374869ab59b3bce255b4046ab926a4a723cbf5e99fc53154aa425c5ee0b423');
  const master=get('cardiac-atlas.glb');
  let b=master,packed=null;
  if(decode.includes("import {geometryBytes} from './geometry-source'")){
    assert(decode.includes("import {unpackGeometry} from './unpack'")&&decode.includes('readAtlas(T,unpackGeometry(geometryBytes()))'));
    const p=get('geometry.field');assert.equal(p.subarray(0,4).toString(),'BPG1');
    const count=p.readUInt32LE(4);assert(count>0&&count<100000&&8+count<p.length);
    const bytes=inflateSync(p.subarray(8+count));assert.equal(bytes.length,master.length);
    const doc=glbDocument(bytes),offset=28+bytes.readUInt32LE(12);assert.equal(doc.accessors.length,count);
    const histogram=[0,0,0],seen=new Set();
    doc.accessors.forEach((a,i)=>{
      const op=p[8+i];assert(op<=2);histogram[op]++;
      const view=doc.bufferViews[a.bufferView];assert(!seen.has(a.bufferView),'Unexpected overlapping packed accessor view');seen.add(a.bufferView);
      assert.equal(a.byteOffset??0,0);const pos=offset+(view.byteOffset??0),stride=view.byteLength/a.count;
      assert(Number.isInteger(stride)&&stride>0&&view.byteLength>=a.count&&pos+view.byteLength<=bytes.length);
      if(!op)return;
      const planes=Buffer.from(bytes.subarray(pos,pos+view.byteLength));
      for(let lane=0;lane<stride;lane++){
        let value=0;for(let row=0;row<a.count;row++){
          const next=planes[lane*a.count+row];value=op===1?next:(value+next)&255;bytes[pos+row*stride+lane]=value;
        }
      }
    });
    assert(bytes.equals(master),'Production packed geometry differs byte-for-byte from retained ordinary GLB');
    packed={path:'geometry.field',format:'BPG1',fileBytes:p.length,packedSha256:sha(p),inverseSha256:sha(bytes),
      libraryDecoderSourceSha256:sha(get('unpack.ts')),accessors:count,operationHistogram:histogram,equalsRetainedGlb:true};
    b=bytes;
  }else assert(decode.includes("'./cardiac-atlas.glb?url&inline'"),'Unknown production geometry input');
  const document=glbDocument(b),groups={},parts=[];
  for(const m of document.meshes){assert.equal(m.primitives.length,1,'Production decode handles one primitive per mesh');
    const p=m.primitives[0],a=document.accessors[p.indices];assert.equal(p.mode??4,4);assert.equal(a.type,'SCALAR');assert.equal(a.count%3,0);
    const layer=m.extras.layer,g=groups[layer]??={primitives:0,triangles:0};g.primitives++;g.triangles+=a.count/3;parts.push({name:m.name,layer,triangles:a.count/3});}
  const visible=parts.filter(p=>!policy.hidden.includes(p.layer));
  const fields=policy.fields.map(name=>{
    const f=get(name+'.field'),w=f.readUInt16LE(0),h=f.readUInt16LE(2),rgba=inflateSync(f.subarray(4));assert.equal(rgba.length,w*h*4);
    let W=w,H=h,mips=0,bytes=0;while(true){mips++;bytes+=4*W*H;if(W===1&&H===1)break;W=Math.max(1,W>>1);H=Math.max(1,H>>1);}
    return {name,width:w,height:h,format:'RGBA8',fileSha256:sha(f),texelSha256:sha(rgba),expectedLevels:mips,expectedMipBytes:bytes};
  });
  return {productionImport:packed?'geometry.field':'cardiac-atlas.glb',decoderSourceSha256:sha(decode),sceneSourceSha256:policy.hash,
    glbSha256:sha(b),retainedGlbBytes:master.length,packed,hiddenLayers:policy.hidden,layerCounts:groups,
    visiblePrimitives:visible.length,visibleTriangles:visible.reduce((n,p)=>n+p.triangles,0),allTriangles:parts.reduce((n,p)=>n+p.triangles,0),parts,fields};
}
function glbDocument(b){assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(4),2);
  assert.equal(b.readUInt32LE(8),b.length);assert.equal(b.readUInt32LE(16),0x4e4f534a);return JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){const {parts,...p}=versionedInputs(process.argv[2]);console.log(JSON.stringify(p,null,2));}
