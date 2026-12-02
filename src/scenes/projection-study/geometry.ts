// Continuous indexed triangle coverage, not a framebuffer mask. WebGL clip
// volume, GL CCW front faces; called only for positively oriented transforms.
import {Matrix4, Ray, Vector3, Vector4} from 'three';

export type Rect = Readonly<{left:number;top:number;width:number;height:number}>;
type Clip = readonly [number,number,number,number];
const distance = (v:Clip,k:number) => v[3] + (k%2 ? -1 : 1)*v[k>>1];
const clipped = (start:Clip[]) => {
  let poly=start;
  for(let k=0;k<6&&poly.length;k++){
    const dst:Clip[]=[];
    let a=poly[poly.length-1],da=distance(a,k);
    for(const b of poly){
      const db=distance(b,k);
      if((da<0)!==(db<0)){
        const t=da/(da-db);
        dst.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2]),a[3]+t*(b[3]-a[3])]);
      }
      if(db>=0)dst.push(b);
      a=b;da=db;
    }
    poly=dst;
  }
  return poly;
};

/** CSS top-left origin, continuous (not rounded to pixel centres). */
export function cssPoint(nx:number,ny:number,r:Rect){
  return {x:r.left+(nx+1)*.5*r.width,y:r.top+(1-ny)*.5*r.height};
}

/** Local vertices have already been deformed at the sample used by this MVP.
 * The bounding rectangle is the envelope of clipped, non-zero area, front
 * faces. Interior folds cannot enlarge it beyond their projected coverage. */
export function envelope(pos:Float64Array,idx:Uint32Array,mvp:Matrix4,rect:Rect){
  const clip:Clip[]=[],mask=new Uint8Array(pos.length/3),v=new Vector4();
  for(let i=0;i<mask.length;i++){
    v.set(pos[3*i],pos[3*i+1],pos[3*i+2],1).applyMatrix4(mvp);
    const p:Clip=[v.x,v.y,v.z,v.w];clip.push(p);
    for(let k=0;k<6;k++)if(distance(p,k)<0)mask[i]|=1<<k;
  }
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity,faces=0,partial=0;
  for(let f=0;f<idx.length;f+=3){
    const a=idx[f],b=idx[f+1],c=idx[f+2],ma=mask[a],mb=mask[b],mc=mask[c];
    if(ma&mb&mc)continue;
    const crossed=!!(ma|mb|mc),tri=[clip[a],clip[b],clip[c]];
    const poly=crossed?clipped(tri):tri;
    if(poly.length<3||poly.some(p=>!(p[3]>0)))continue;
    const first=poly[0],x=first[0]/first[3],y=first[1]/first[3];
    // Fan area after positive-w clipping; CCW in NDC (not CSS coordinates).
    let area=0;
    for(let i=2;i<poly.length;i++){
      const p=poly[i-1],q=poly[i];
      area+=(p[0]/p[3]-x)*(q[1]/q[3]-y)-(p[1]/p[3]-y)*(q[0]/q[3]-x);
    }
    if(!(area>0))continue;
    faces++;if(crossed)partial++;
    for(const p of poly){
      const nx=p[0]/p[3],ny=p[1]/p[3];
      x0=Math.min(x0,nx);y0=Math.min(y0,ny);x1=Math.max(x1,nx);y1=Math.max(y1,ny);
    }
  }
  if(!faces)return null;
  const lo=cssPoint(x0,y1,rect),hi=cssPoint(x1,y0,rect);
  return {left:lo.x,top:lo.y,right:hi.x,bottom:hi.y,faces,partial};
}

/** Continuous ray segment for this NDC point, bounded by the sample near/far
 * planes. Works off-axis too: no guess of eye distance or near distance. */
export function depthAt(pos:Float64Array,idx:Uint32Array,inverseMVP:Matrix4,
  nx:number,ny:number,local:Vector3,equivalent:ReadonlyArray<number>){
  const near=new Vector3(nx,ny,-1).applyMatrix4(inverseMVP),far=new Vector3(nx,ny,1).applyMatrix4(inverseMVP);
  const ray=new Ray(near,far.clone().sub(near).normalize()),end=near.distanceTo(far),at=near.distanceTo(local);
  const a=new Vector3(),b=new Vector3(),c=new Vector3(),hit=new Vector3();
  const eps=1e-7; // local mm; ambiguous/competing hit within tolerance is never accepted
  let nearest=Infinity,frontFace=-1,same=false,otherAtTarget=false;
  for(let f=0;f<idx.length;f+=3){
    a.fromArray(pos,idx[f]*3);b.fromArray(pos,idx[f+1]*3);c.fromArray(pos,idx[f+2]*3);
    if(!ray.intersectTriangle(a,b,c,true,hit))continue;
    const d=near.distanceTo(hit);if(d>end)continue;
    if(d<nearest){nearest=d;frontFace=f/3;}
    if(Math.abs(d-at)<=eps){
      if(equivalent.includes(f/3))same=true;else otherAtTarget=true;
    }
  }
  if(nearest<at-eps)return {ok:false as const,reason:'occluded' as const,detail:'nearer-front-face',frontFace};
  if(otherAtTarget)return {ok:false as const,reason:'occluded' as const,detail:'ambiguous-depth',frontFace};
  if(!same)return {ok:false as const,reason:'occluded' as const,detail:'no-front-facing-target-hit',frontFace};
  return {ok:true as const,frontFace};
}
