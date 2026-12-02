// Local, rest-space plane sections of the existing authored atlas; never DICOM.
export type Mesh={name:string,xyz:Float32Array,idx:Uint32Array|Uint16Array};
export const outside='Fused epicardium and outflow walls';
export type Segment=[number,number,number,number];
export function readSliceMeshes(bytes:Uint8Array):Mesh[]{
  const h=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),n=h.getUint32(12,true);
  if(h.getUint32(0,true)!==0x46546c67||h.getUint32(8,true)!==bytes.length)throw Error('Missing local atlas');
  const d=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+n))),base=bytes.byteOffset+n+28;
  const array=(id:number)=>{const a=d.accessors[id],v=d.bufferViews[a.bufferView],offset=base+(v.byteOffset??0)+(a.byteOffset??0);
    if(v.byteStride)throw Error('Unsupported atlas packing');
    return a.componentType===5126?new Float32Array(bytes.buffer,offset,a.count*3).slice():a.componentType===5125?new Uint32Array(bytes.buffer,offset,a.count).slice():new Uint16Array(bytes.buffer,offset,a.count).slice()};
  const meshes:Mesh[]=[];for(const m of d.meshes){if(m.name!==outside&&m.extras?.layer!=='cavity')continue;
    const p=m.primitives[0],xyz=array(p.attributes.POSITION),idx=array(p.indices);
    if(!(xyz instanceof Float32Array)||idx instanceof Float32Array)throw Error('Unsupported local mesh');
    meshes.push({name:m.name,xyz,idx});
  }if(!meshes.some(m=>m.name===outside))throw Error('Missing exterior');return meshes;
}
export function bounds(meshes:Mesh[]){const outer=meshes.find(m=>m.name===outside)!;
  let low=Infinity,high=-Infinity,rad=0;for(let i=0;i<outer.xyz.length;i+=3){low=Math.min(low,outer.xyz[i+1]);high=Math.max(high,outer.xyz[i+1]);rad=Math.max(rad,Math.abs(outer.xyz[i]),Math.abs(outer.xyz[i+2]))}
  return {low,high,rad:Math.ceil(rad*1.1)};
}
export function section(meshes:Mesh[],index:number,count:number){
  if(!Number.isInteger(index)||index<1||index>count)throw RangeError('Slice outside local series');
  const {low,high,rad}=bounds(meshes),y=low+(index-.5)*(high-low)/count,lines:Record<string,Segment[]>={};
  for(const m of meshes){const out:Segment[]=[],p=m.xyz,ix=m.idx;for(let i=0;i<ix.length;i+=3){
    const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3,ay=p[a+1],by=p[b+1],cy=p[c+1];
    if(Math.min(ay,by,cy)>y||Math.max(ay,by,cy)<=y)continue;
    const pt:number[]=[];const cross=(j:number,k:number)=>{const d=p[j+1],e=p[k+1];if((d<=y)===(e<=y))return;const t=(y-d)/(e-d);pt.push(p[j]+t*(p[k]-p[j]),p[j+2]+t*(p[k+2]-p[j+2]))};
    cross(a,b);cross(b,c);cross(c,a);if(pt.length===4)out.push(pt as Segment);
  }lines[m.name]=out}
  return {index,y,rad,lines};
}
export type Slice=ReturnType<typeof section>;
// The intensity image is scan-converted from section segments. Candidate and
// reference outlines do not alter the underlying silhouette or cavity pixels.
export function pixels(s:Slice,size=144){
  const out=new Uint8ClampedArray(size*size*4),d=2*s.rad/size,rows=Object.entries(s.lines);
  for(let j=0;j<size;j++){const z=-s.rad+(j+.5)*d,mask=new Uint8Array(size);
    for(const [name,lines] of [...rows].sort(([a],[b])=>Number(b===outside)-Number(a===outside))){
      const xs:number[]=[];for(const [x0,z0,x1,z1] of lines)if((z0<=z)!==(z1<=z))xs.push(x0+(z-z0)*(x1-x0)/(z1-z0));xs.sort((a,b)=>a-b);
      for(let k=1;k<xs.length;k+=2)for(let i=Math.max(0,Math.ceil((xs[k-1]+s.rad)/d-.5));i<size&&-s.rad+(i+.5)*d<xs[k];i++)if(name===outside)mask[i]=1;else if(mask[i])mask[i]=2;
    }
    for(let i=0;i<size;i++){const hash=Math.imul(i+1,73856093)^Math.imul(j+1,19349663)^Math.imul(s.index,83492791),v=mask[i]===1?116+(hash>>>27):mask[i]===2?43+(hash>>>29):18;
      const o=(j*size+i)*4;out[o]=out[o+1]=out[o+2]=v;out[o+3]=255;}
  }return out;
}
export function contourId(segments:Segment[]){let h=2166136261;for(const line of segments)for(const v of line)h=Math.imul(h^Math.round(v*1000),16777619);return (h>>>0).toString(16).padStart(8,'0')}
