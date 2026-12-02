// Local metrology only. All lengths are scene millimetres, not clinical measurements.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import * as T from 'three';

export function atlasAt(revision,frame=18){
  const asset='src/world/heart/cardiac-atlas.glb';
  const read=p=>execFileSync('git',['show',revision+':'+p],{maxBuffer:32*1024*1024});
  const cfg=JSON.parse(read('config/showcase.json')),bytes=read(asset);
  for(const key of cfg.keys)if(createHash('sha256').update(readFileSync(key.file)).digest('hex')!==key.sha256)throw Error('Approved master mismatch');
  const sha=createHash('sha256').update(bytes).digest('hex');
  if(!['46772bbd59234e983ca81731f7e67ca95e4fb54e63c97e489a5d65d76f39292e','4562c2989dd5db5b0c2fa0849b8fa2423ecc023cd6e5f86ef6c966184dc24d75'].includes(sha))
    throw Error('New geometry: verify decoder, visible layers, resting deformation and anchor before another study.');
  const doc=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12))),bin=28+bytes.readUInt32LE(12);
  const aspect=cfg.formats.final.width/cfg.formats.final.height;
  const scale=cfg.heart.lengthMm/120*Math.min(1,aspect/.79),meshes=[];
  const halfOpen=.5*cfg.capture.shutterDeg/360;
  // beat.ts clamps sine to its endpoint past 0.53/0.38, residual <= 1e-24.
  const phases=[frame-halfOpen,frame+halfOpen].map(f=>f/cfg.film.fps*cfg.heart.beat.restBpm/60);
  for(const [lead,end] of [[0,.53],[cfg.heart.beat.upperLeadMs*cfg.heart.beat.restBpm/60000,.38]]){
    const [a,b]=phases.map(x=>x+lead);
    if(Math.floor(a)!==Math.floor(b)||a%1<=end)throw Error('Shutter not fully inside atlas rest interval');
  }
  function attribute(i){
    const a=doc.accessors[i],b=doc.bufferViews[a.bufferView],off=bytes.byteOffset+bin+(b.byteOffset??0)+(a.byteOffset??0);
    if(b.byteStride)throw Error('Unexpected interleaved atlas');
    const n=a.type==='VEC3'?3:1;
    const Type={5126:Float32Array,5123:Uint16Array,5125:Uint32Array}[a.componentType];
    return new T.BufferAttribute(new Type(bytes.buffer,off,a.count*n),n);
  }
  for(const m of doc.meshes){
    if(m.extras.layer==='cavity')continue;
    const p=m.primitives[0],g=new T.BufferGeometry();
    // Both checked derivatives store POSITION as float VEC3, indices as SCALAR.
    // New _REGION is a shader colour/mask attribute, not displacement or topology.
    if(doc.accessors[p.attributes.POSITION].type!=='VEC3'||doc.accessors[p.attributes.POSITION].componentType!==5126||doc.accessors[p.indices].type!=='SCALAR')throw Error('Unknown geometry layout');
    g.setAttribute('position',attribute(p.attributes.POSITION));g.setIndex(attribute(p.indices));
    const mesh=new T.Mesh(g,new T.MeshBasicMaterial({side:T.FrontSide}));mesh.name=m.name;
    mesh.userData.layer=m.extras.layer;mesh.scale.setScalar(scale);mesh.updateMatrixWorld(true);meshes.push(mesh);
  }
  const at=(x,y)=>hit(new T.Vector3(x,y,1000),new T.Vector3(0,0,-1));
  function hit(origin,direction){
    const h=new T.Raycaster(origin,direction.clone().normalize()).intersectObjects(meshes,false)[0];
    if(!h)return null;return {point:h.point.toArray(),mesh:h.object.name,layer:h.object.userData.layer,triangle:h.faceIndex};
  }
  return {cfg,at,hit,scale,sha,phases,aspect};
}

if(process.argv[1]?.endsWith('/geometry.mjs')){
  const g=atlasAt(process.argv[2]??'HEAD');
  if(process.argv.length>=5)console.log(g.at(+process.argv[3],+process.argv[4]));
  else{const glyph={artery:'A',vein:'V',muscle:'.',atrium:'u',outflow:'o'};
    for(let y=34;y>=-45;y-=2){
      let row='';for(let x=-44;x<=44;x+=2)row+=glyph[g.at(x,y)?.layer]??' ';
      console.log(y.toString().padStart(3),row);
    }
  }
}
