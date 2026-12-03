// Build-time projection, not a second model. Copy original accessors byte for
// byte and select only by the same visibility grouping as the live atlas.
import {readFileSync} from 'node:fs';
import {deflateSync,inflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {packField} from './pack-heart-fields.mjs';
const dir=new URL('../src/world/heart/',import.meta.url);
export function subset(glb,outer,order=[]){
  const len=glb.readUInt32LE(12),doc=JSON.parse(glb.toString('utf8',20,20+len)),bin=glb.subarray(28+len);
  const accessors=[],bufferViews=[],pieces=[];let size=0;
  const copy=id=>{
    order.push(id);
    const a=doc.accessors[id],v=doc.bufferViews[a.bufferView],pad=(4-size%4)%4;
    if(pad){pieces.push(Buffer.alloc(pad));size+=pad;}
    pieces.push(bin.subarray(v.byteOffset,v.byteOffset+v.byteLength));
    bufferViews.push({...v,byteOffset:size});size+=v.byteLength;
    return accessors.push({...a,bufferView:bufferViews.length-1})-1;
  };
  const meshes=doc.meshes.filter(m=>outer===!['cavity','vein','artery'].includes(m.extras.layer)).map(m=>({...m,
    primitives:m.primitives.map(p=>({...p,attributes:Object.fromEntries(Object.entries(p.attributes).map(([k,a])=>[k,copy(a)])),indices:copy(p.indices)}))}));
  const nodes=meshes.map((_,mesh)=>({mesh})),json=Buffer.from(JSON.stringify({...doc,scenes:[{nodes:nodes.map((_,i)=>i)}],nodes,meshes,accessors,bufferViews,buffers:[{byteLength:size}]}));
  const j=(json.length+3)&~3,b=(size+3)&~3,out=Buffer.alloc(28+j+b);
  out.write('glTF');out.writeUInt32LE(2,4);out.writeUInt32LE(out.length,8);out.writeUInt32LE(j,12);out.write('JSON',16);
  out.fill(32,20,20+j);json.copy(out,20);out.writeUInt32LE(b,20+j);out.write('BIN\0',24+j);Buffer.concat(pieces,size).copy(out,28+j);
  return out;
}
export function packedSubset(packed,outer){
  if(packed.toString('ascii',0,4)!=='BPG1')throw Error('Incorrect source packing');
  const n=packed.readUInt32LE(4),order=[],data=subset(inflateSync(packed.subarray(8+n)),outer,order);
  const head=Buffer.alloc(8+order.length);head.write('BPG1');head.writeUInt32LE(order.length,4);
  order.forEach((id,i)=>{head[8+i]=packed[8+id];});
  return Buffer.concat([head,deflateSync(data,{level:9})]);
}
// Same authored RGBA channels, four box-filtered mip steps; never remap
// values, replace the shader, or generate a likeness.
export function mip(field){
  let w=field.readUInt16LE(0),h=field.readUInt16LE(2),rgba=inflateSync(field.subarray(4));
  if(rgba.length!==4*w*h)throw Error('Bad source field');
  for(let level=0;level<4;level++){
    if(w%2||h%2)throw Error('Unexpected non-even source level');
    const small=Buffer.alloc(w*h);for(let y=0;y<h/2;y++)for(let x=0;x<w/2;x++)for(let c=0;c<4;c++){
      const i=(2*y*w+2*x)*4+c;small[(y*w/2+x)*4+c]=Math.round((rgba[i]+rgba[i+4]+rgba[i+4*w]+rgba[i+4*w+4])/4);
    }rgba=small;w/=2;h/=2;
  }
  const head=Buffer.alloc(4);head.writeUInt16LE(w,0);head.writeUInt16LE(h,2);return Buffer.concat([head,deflateSync(rgba)]);
}
export function bodyParts(outer,source){return [packedSubset(source('geometry'),outer),
  ...['membrane','vascular'].map(k=>{const f=source(k);return packField(outer?mip(f):f,k);})];}
export function firstHeartAssets(){
  let hosted=false;
  return {name:'first-heart-source-projections',configResolved(c){hosted=c.command==='build'},
    resolveId(id){if(['virtual:first-heart/light','virtual:first-heart/full'].includes(id))return '\0'+id;},
    load(id){if(!id.startsWith('\0virtual:first-heart/'))return;
      const key=id.split('/').pop(),parts=bodyParts(key==='light',name=>{
        const file=new URL(name+'.field',dir);this.addWatchFile(file.pathname);return readFileSync(file);
      }),body=Buffer.concat(parts),split=parts[0].length,split2=split+parts[1].length;
      let boot;
      if(hosted){
        const hash=createHash('sha256').update(body).digest('hex');
        const ref=this.emitFile({type:'asset',fileName:'assets/heart-'+key+'-'+hash+'.bin',source:body});
        boot='import {readStaticBody} from '+JSON.stringify(new URL('static-body.mjs',dir).pathname)+';const body=await readStaticBody(import.meta.ROLLUP_FILE_URL_'+ref+','+body.length+');';
      }else boot='const body=Uint8Array.from(atob('+JSON.stringify(body.toString('base64'))+'),c=>c.charCodeAt(0));';
      return boot+'export default [body.subarray(0,'+split+'),body.subarray('+split+','+split2+'),body.subarray('+split2+')];';
    }};
}
