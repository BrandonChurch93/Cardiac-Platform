// Reads the product's own model for the hairline label sites. Nothing here is
// drawn and nothing is invented: every number comes from
//   - the conduction model: src/engine/index.mjs (inspectWall) on src/engine/wall.json,
//   - its chart-to-heart registration: src/engine/registration/surface.mjs with pin.json,
//   - the heart the product draws: src/world/heart/cardiac-atlas.glb,
//   - the beat formula: src/world/heart/beat.ts (handed in by the caller),
//   - the camera rule in src/core/SceneCore.ts (mirrored in defaultCamera; sites.test.mjs holds it to the real scene).
// Coordinates are the heart's own rest millimetres ("heart-local millimetres").
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import config from '../../config/showcase.json' with {type:'json'};
import wall from '../../src/engine/wall.json' with {type:'json'};
import pin from '../../src/engine/registration/pin.json' with {type:'json'};
import {inspectWall,caseId,fixturePaths} from '../../src/engine/index.mjs';
import {registerExterior} from '../../src/engine/registration/surface.mjs';

export {config,wall,pin,caseId};
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const len=a=>Math.hypot(a[0],a[1],a[2]);
export const unit=a=>mul(a,1/len(a));
export const dist=(a,b)=>len(sub(a,b));

/** Every mesh of the product's GLB, as typed arrays over the file's own bytes. */
export function readAtlasAll(){
  const b=readFileSync(new URL('../../src/world/heart/cardiac-atlas.glb',import.meta.url));
  const sha=createHash('sha256').update(b).digest('hex');
  if(sha!==pin.glbSha256)throw Error('The heart file is not the one the registration is pinned to');
  const n=b.readUInt32LE(12),doc=JSON.parse(b.subarray(20,20+n));
  const read=id=>{const a=doc.accessors[id],v=doc.bufferViews[a.bufferView],at=b.byteOffset+n+28+(v.byteOffset??0)+(a.byteOffset??0);
    if(v.byteStride)throw Error('Interleaved attribute');
    const k=a.type==='VEC3'?3:a.type==='VEC4'?4:1;
    // Copy: the file's offsets are not always aligned for a view.
    const bytes=b.buffer.slice(at,at+a.count*k*(a.componentType===5121?1:a.componentType===5123?2:4));
    return a.componentType===5126?new Float32Array(bytes):a.componentType===5125?new Uint32Array(bytes):a.componentType===5123?new Uint16Array(bytes):new Uint8Array(bytes);};
  const meshes=doc.meshes.map(m=>{const p=m.primitives[0];return {name:m.name,layer:m.extras.layer,positions:read(p.attributes.POSITION),
    indices:read(p.indices),normals:p.attributes.NORMAL===undefined?null:read(p.attributes.NORMAL)};});
  return {sha,meshes,exterior:meshes.find(m=>m.name===pin.mesh&&m.layer==='muscle')};
}

/** Closest point on triangle abc to p (Ericson). Returns the point and its barycentric weights. */
export function closestOnTriangle(p,a,b,c){
  const ab=sub(b,a),ac=sub(c,a),ap=sub(p,a),d1=dot(ab,ap),d2=dot(ac,ap);
  if(d1<=0&&d2<=0)return {point:a,bary:[1,0,0]};
  const bp=sub(p,b),d3=dot(ab,bp),d4=dot(ac,bp);
  if(d3>=0&&d4<=d3)return {point:b,bary:[0,1,0]};
  const vc=d1*d4-d3*d2;
  if(vc<=0&&d1>=0&&d3<=0){const v=d1/(d1-d3);return {point:add(a,mul(ab,v)),bary:[1-v,v,0]};}
  const cp=sub(p,c),d5=dot(ab,cp),d6=dot(ac,cp);
  if(d6>=0&&d5<=d6)return {point:c,bary:[0,0,1]};
  const vb=d5*d2-d1*d6;
  if(vb<=0&&d2>=0&&d6<=0){const w=d2/(d2-d6);return {point:add(a,mul(ac,w)),bary:[1-w,0,w]};}
  const va=d3*d6-d5*d4;
  if(va<=0&&d4-d3>=0&&d5-d6>=0){const w=(d4-d3)/((d4-d3)+(d5-d6));return {point:add(b,mul(sub(c,b),w)),bary:[0,1-w,w]};}
  const den=1/(va+vb+vc),v=vb*den,w=vc*den;
  return {point:add(a,add(mul(ab,v),mul(ac,w))),bary:[1-v-w,v,w]};
}

/** A mesh with a coarse grid over its triangles, for nearest-point and ray questions. `move` deforms a vertex. */
export function surface(mesh,cell=4,move=null){
  const P=mesh.positions,I=mesh.indices,nv=P.length/3,nf=I.length/3;
  const V=new Float64Array(P.length);
  for(let i=0;i<nv;i++){const q=move?move([P[3*i],P[3*i+1],P[3*i+2]]):[P[3*i],P[3*i+1],P[3*i+2]];V[3*i]=q[0];V[3*i+1]=q[1];V[3*i+2]=q[2];}
  const vert=i=>[V[3*i],V[3*i+1],V[3*i+2]];
  const tri=f=>[vert(I[3*f]),vert(I[3*f+1]),vert(I[3*f+2])];
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<nv;i++)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],V[3*i+k]);hi[k]=Math.max(hi[k],V[3*i+k]);}
  const dims=[0,1,2].map(k=>Math.max(1,Math.ceil((hi[k]-lo[k])/cell)+1));
  const key=(x,y,z)=>x+dims[0]*(y+dims[1]*z),bins=new Map();
  const cellOf=(p,k)=>Math.max(0,Math.min(dims[k]-1,Math.floor((p-lo[k])/cell)));
  for(let f=0;f<nf;f++){
    const t=tri(f),a=[0,1,2].map(k=>cellOf(Math.min(t[0][k],t[1][k],t[2][k]),k)),z=[0,1,2].map(k=>cellOf(Math.max(t[0][k],t[1][k],t[2][k]),k));
    for(let x=a[0];x<=z[0];x++)for(let y=a[1];y<=z[1];y++)for(let w=a[2];w<=z[2];w++){const id=key(x,y,w);let l=bins.get(id);if(!l)bins.set(id,l=[]);l.push(f);}
  }
  /** Nearest point of the surface to p. Searches outward one ring of cells at a time; a triangle not yet
   * searched after ring r is at least r cells away, so the search stops once the best hit is nearer than that.
   * With `within`, gives up (distance Infinity) once nothing nearer than `within` can exist. */
  function nearest(p,within=Infinity){
    let best={distance:Infinity};const c=[0,1,2].map(k=>cellOf(p[k],k)),seen=new Set();
    for(let r=0;r<=Math.max(...dims);r++){
      for(let x=Math.max(0,c[0]-r);x<=Math.min(dims[0]-1,c[0]+r);x++)for(let y=Math.max(0,c[1]-r);y<=Math.min(dims[1]-1,c[1]+r);y++)
        for(let z=Math.max(0,c[2]-r);z<=Math.min(dims[2]-1,c[2]+r);z++){
          if(Math.max(Math.abs(x-c[0]),Math.abs(y-c[1]),Math.abs(z-c[2]))!==r)continue;
          const l=bins.get(key(x,y,z));if(!l)continue;
          for(const f of l){if(seen.has(f))continue;seen.add(f);const h=closestOnTriangle(p,...tri(f)),d=dist(p,h.point);
            if(d<best.distance)best={distance:d,point:h.point,bary:h.bary,face:f};}
        }
      if(best.distance<=r*cell||r*cell>=within)break;
    }
    return best.distance<=within?best:{distance:Infinity};
  }
  /** First crossing of the segment from a to b with the surface, skipping one face; null when the way is clear. */
  function blocked(a,b,skip=-1){
    const d=sub(b,a);let first=null;
    for(let f=0;f<nf;f++){
      if(f===skip)continue;
      const [p0,p1,p2]=tri(f),e1=sub(p1,p0),e2=sub(p2,p0),h=cross(d,e2),det=dot(e1,h);
      if(Math.abs(det)<1e-12)continue;
      const s=sub(a,p0),u=dot(s,h)/det;if(u<0||u>1)continue;
      const q=cross(s,e1),v=dot(d,q)/det;if(v<0||u+v>1)continue;
      const t=dot(e2,q)/det;
      if(t>1e-6&&t<1-1e-6&&(!first||t<first.t))first={t,face:f};
    }
    return first;
  }
  const faceNormal=f=>{const [a,b,c]=tri(f);return unit(cross(sub(b,a),sub(c,a)));};
  const at=(f,bary)=>{const t=tri(f);return [0,1,2].map(k=>bary[0]*t[0][k]+bary[1]*t[1][k]+bary[2]*t[2][k]);};
  return {nearest,blocked,faceNormal,at,tri,vert,faces:nf,vertices:nv,lo,hi};
}

/** The engine's wall, the registration and the drawn heart, loaded once. */
export async function loadModel(){
  const atlas=readAtlasAll(),ext=atlas.exterior;
  const reg=await registerExterior({positions:ext.positions,indices:ext.indices});
  const w=inspectWall(caseId),[nx,ny,nz]=w.dimensions;
  const outer=nz-1; // README: layer 0 is the inside face, the last layer the outside face.
  const tissueAt=(u,v,layer=outer)=>w.tissue[u+nx*(v+ny*layer)];
  const speedAt=(u,v,layer=outer)=>w.speedsMmPerMs[tissueAt(u,v,layer)];
  return {atlas,ext,reg,wall:w,nx,ny,nz,outer,tissueAt,speedAt,fixturePaths,
    engineWallThicknessMm:w.layerSpacingMm*(nz-1)};
}

/**
 * The place a tissue class is most itself: among chart cells of that class that the registration
 * puts on the heart, the one farthest (in whole cells, any direction) from a cell of another class
 * or a cell with no place on the heart. Ties go to the cell nearest the class's centre, then the
 * lowest v, then the lowest u. No picture is consulted.
 */
export function deepestCell(model,code){
  const {nx,ny,tissueAt,reg}=model,ok=new Uint8Array(nx*ny);let n=0,cu=0,cv=0;
  for(let v=0;v<ny;v++)for(let u=0;u<nx;u++)if(tissueAt(u,v)===code&&reg.toSurface([u,v]).ok){ok[u+nx*v]=1;n++;cu+=u;cv+=v;}
  if(!n)return null;
  cu/=n;cv/=n;let best=null;
  for(let v=0;v<ny;v++)for(let u=0;u<nx;u++){
    if(!ok[u+nx*v])continue;
    let r=0;
    grow:for(;;r++){for(let dv=-r-1;dv<=r+1;dv++)for(let du=-r-1;du<=r+1;du++){
      if(Math.max(Math.abs(du),Math.abs(dv))!==r+1)continue;
      const x=u+du,y=v+dv;if(x<0||y<0||x>=nx||y>=ny||!ok[x+nx*y])break grow;}}
    const far=Math.hypot(u-cu,v-cv);
    if(!best||r>best.depthCells||(r===best.depthCells&&far<best.far-1e-9))best={u,v,depthCells:r,far};
  }
  return {u:best.u,v:best.v,depthCells:best.depthCells,cells:n,centre:[cu,cv]};
}

/** The camera the visitor's scene stands at before anyone turns the heart (src/core/SceneCore.ts, draw). */
export function defaultCamera(){
  const fov=config.camera.fovDeg.max,z=290*Math.tan(35*Math.PI/360)/Math.tan(fov*Math.PI/360);
  return {fovDeg:fov,position:[0,0,z],target:[0,0,0],azimuth:0,elevation:0};
}
/** The scale the scene gives the heart for a canvas of this width over height (src/world/heart/atlas-scene.ts, resize). */
export const organScale=aspect=>config.heart.lengthMm/120*Math.min(1,aspect/.79);

/** Where a point of the heart falls in a canvas box [left,top,width,height], CSS px, at the default camera. */
export function project(local,box,cam=defaultCamera()){
  const aspect=box[2]/box[3],s=organScale(aspect),p=mul(local,s),depth=cam.position[2]-p[2],t=Math.tan(cam.fovDeg*Math.PI/360);
  const x=p[0]/(depth*t*aspect),y=p[1]/(depth*t);
  return {screen:[box[0]+(x+1)/2*box[2],box[1]+(1-y)/2*box[3]],depth,inside:Math.abs(x)<=1&&Math.abs(y)<=1};
}
