import {Matrix4,Vector3,Vector4} from 'three';
import cfg from '../../../config/showcase.json';
import {beatSignals,deformPoint} from '../../world/heart/beat';
import {caseId,fixturePaths,pacingSites} from '../../engine/index.mjs';
import {registerExterior,registrationPin} from '../../engine/registration/surface.mjs';
import {cssPoint,depthAt,envelope,type Rect} from './geometry';

type Screen='FI-4'|'PL-2';
export type Stamp=Readonly<{
  canvasId:string;drawId:number;frame:number;layoutEpoch:number;selectionRevision:number;
  caseId:string;screen:Screen;selection:string;
}>;
export type Sample=Readonly<{
  provenance:'offline-fixture';stamp:Stamp;index:number;count:number;t:number;
  // Three.Matrix4.toArray(), at the same sample, prior to clearing jitter.
  projection:readonly number[];view:readonly number[];model:readonly number[];
  // No unknown/visible mesh may be omitted. This oracle supports one opaque
  // FrontSide draw of the whole pinned shell, no scissors/cut planes/overlays.
  drawPolicy:'full-opaque-front-shell';visibleMeshes:readonly string[];
  raster:readonly [number,number];contentBox:Rect;
  mechanics:readonly [number,number,number,number,number]; // shader order, radians/mm
  bpm:number;strength:number;vent:number;atrial:number;
}>;
export type Target=Readonly<{
  stamp:Stamp;mesh:string;space:string;surfaceHash:string;registrationHash:string;
  ref:Readonly<{kind:'plan-vertex';version:'v1'|'v2';line:number;vertex:number}>
    |Readonly<{kind:'pacing-site';id:number}>
    |Readonly<{kind:'fixture-chart-uv';uv:readonly [number,number]}>
    |Readonly<{kind:'finding';name:string}>;
}>;
export type Reason='missing-input'|'unregistered'|'occluded'|'stale'|'wrong-surface'
  |'unsupported-sample'|'invalid-input'|'outside-view';
export type Failure=Readonly<{ok:false;reason:Reason;detail:string}>;
const fail=(reason:Reason,detail:string):Failure=>({ok:false,reason,detail});
const int=(n:number)=>Number.isSafeInteger(n)&&n>=0;
const finite=(v:readonly number[]|undefined,n:number)=>v?.length===n&&Array.from(v).every(Number.isFinite);
const stampKeys=['canvasId','drawId','frame','layoutEpoch','selectionRevision','caseId','screen','selection'] as const;
function validity(s:Stamp|undefined):Failure|null{
  if(!s)return fail('missing-input','frame stamp');
  if(!s.canvasId||typeof s.canvasId!=='string'||!s.selection||typeof s.selection!=='string'||
    ![s.drawId,s.frame,s.layoutEpoch,s.selectionRevision].every(int))return fail('invalid-input','incomplete frame identity');
  if(s.caseId!==caseId)return fail('wrong-surface','case does not own this Wren registration');
  if(s.screen!=='FI-4'&&s.screen!=='PL-2')return fail('invalid-input','unsupported route');
  return null;
}
function match(a:Stamp,b:Stamp):Failure|null{
  const invalid=validity(a)??validity(b);if(invalid)return invalid;
  const key=stampKeys.find(k=>a[k]!==b[k]);return key?fail('stale',key):null;
}

const bc=cfg.heart.beat;
const mechanics=[bc.tipTurnDeg*Math.PI/180,bc.baseTurnDeg*Math.PI/180,bc.longAxisShortening,
  bc.ringToTipMm.septum,bc.ringToTipMm.sideWall];
const affine=(e:readonly number[])=>e[3]===0&&e[7]===0&&e[11]===0&&e[15]===1;
const pinned=registrationPin;
// SHA-256 of exact pin.json followed by surface.mjs bytes. The separately
// measured intrinsic candidate shares the GLB and wall units, not this map.
export const registrationHash='e356c16ef85c066872f83087882cda68478be49754a448b1305dcb2fafb675fc';
/** Each instance privately snapshots and hashes real rest buffers. No render
 * objects or mutable mesh arrays are exposed to the layout consumer. */
export async function verifyExterior(input:{positions:Float32Array;indices:Uint32Array}|null){
  if(!input?.positions||!input.indices)return fail('missing-input','indexed rest buffers');
  if(!(input.positions instanceof Float32Array)||!(input.indices instanceof Uint32Array))
    return fail('wrong-surface','unexpected accessor type');
  const pos=input.positions.slice(),idx=input.indices.slice();
  let reg:Awaited<ReturnType<typeof registerExterior>>;
  try{reg=await registerExterior({positions:pos,indices:idx});}
  catch(e){return fail('wrong-surface',e instanceof Error?e.message:'registration refused buffers');}
  return {ok:true as const,sample};

  function sample(expected:Stamp,s:Sample|null){
    if(!s)return fail('missing-input','no same-presentation sample');
    const mismatch=match(expected,s.stamp);if(mismatch)return mismatch;
    if(s.provenance!=='offline-fixture')return fail('unsupported-sample','no authenticated product transport');
    if(s.count!==1||s.index!==0)return fail('unsupported-sample','one exact sample required, not an accumulation');
    if(!Number.isFinite(s.t)||Math.abs(s.t-s.stamp.frame/cfg.film.fps)>1e-12)
      return fail('stale','time does not match the single-sample frame');
    if(!s.visibleMeshes||!s.drawPolicy)return fail('missing-input','complete draw set and policy');
    if(s.drawPolicy!=='full-opaque-front-shell')return fail('unsupported-sample','unsupported draw policy');
    if(s.visibleMeshes.length!==1||s.visibleMeshes[0]!==pinned.mesh)
      return fail('wrong-surface','hidden, absent or additional visible surface; nearest cannot be certified');
    if(!s.contentBox||!s.raster||!s.projection||!s.view||!s.model)
      return fail('missing-input','projection/view/model, content box and drawing-buffer size required');
    const {left,top,width,height}=s.contentBox;
    if(!finite([left,top,width,height],4)||width<=0||height<=0||
      !finite(s.raster,2)||!s.raster.every(n=>int(n)&&n>0))return fail('invalid-input','viewport geometry');
    if(!finite(s.projection,16)||!finite(s.view,16)||!finite(s.model,16)||
      !affine(s.view)||!affine(s.model))return fail('invalid-input','matrix shape or non-finite elements');
    // Positive determinant excludes mirrored front-face conventions. Admit
    // standard Three/WebGL finite perspective, including off-axis windows.
    const p=s.projection;
    if(p[0]<=0||p[5]<=0||p[11]!==-1||p[15]!==0||p[10]>=-1||p[14]>=0||
      [1,2,3,4,6,7,12,13].some(i=>p[i]!==0))
      return fail('unsupported-sample','not standard WebGL finite forward-depth perspective');
    const aspect=s.raster[0]/s.raster[1];
    if(Math.abs(p[5]/p[0]-aspect)>1e-10*Math.max(1,aspect))
      return fail('stale','projection aspect and full drawing-buffer aspect disagree');
    const P=new Matrix4().fromArray(p),V=new Matrix4().fromArray(s.view),M=new Matrix4().fromArray(s.model);
    if(!(V.determinant()>0&&M.determinant()>0))return fail('unsupported-sample','singular or reflected transform');
    if(!finite(s.mechanics,5)||!s.mechanics.every((x,i)=>Math.abs(x-mechanics[i])<1e-10))
      return fail('unsupported-sample','beat mechanics differ from pinned CPU mirror');
    if(!finite([s.bpm,s.strength,s.vent,s.atrial],4)||s.bpm<=0||s.strength<0)
      return fail('invalid-input','invalid beat state');
    const beat=beatSignals(s.t,bc,s.bpm,s.strength);
    if(Math.abs(s.vent-beat.vent)>1e-10||Math.abs(s.atrial-beat.atrial)>1e-10)
      return fail('stale','supplied signal does not match this sample time/rate/strength');

    const mvp=P.clone().multiply(V).multiply(M),inverse=mvp.clone().invert();
    if(!finite(mvp.elements,16)||!finite(inverse.elements,16)||mvp.determinant()===0)
      return fail('invalid-input','degenerate combined transform');
    const deformed=new Float64Array(pos.length),v=new Vector3();
    for(let i=0;i<pos.length;i+=3){
      v.fromArray(pos,i);deformPoint(v,bc,beat,v);v.toArray(deformed,i);
    }
    // Capture plain data before returning closures; the caller can later
    // resize/reuse/mutate every input array without modifying this packet.
    const stamp=Object.freeze({...s.stamp}),rect=Object.freeze({left,top,width,height});
    const raster=Object.freeze([...s.raster]),provenance='offline-fixture' as const;
    const copy=(m:Matrix4)=>Object.freeze(m.toArray());
    const metadata=Object.freeze({provenance,stamp,contentBox:rect,raster,sampleIndex:s.index,sampleTime:s.t,
      projection:copy(P),view:copy(V),model:copy(M),vent:beat.vent,atrial:beat.atrial,
      surfaceHash:pinned.glbSha256,registrationHash,mesh:pinned.mesh,triangles:idx.length/3});
    const bounds=envelope(deformed,idx,mvp,rect);
    function silhouette(current:Stamp){
      const stale=match(current,stamp);if(stale)return stale;
      return bounds?{ok:true as const,provenance,stamp,kind:'continuous-geometric-envelope' as const,...bounds}
        :fail('outside-view','no nondegenerate front-face coverage in viewport');
    }
    function locate(current:Stamp,target:Target|null){
      const stale=match(current,stamp);if(stale)return stale;
      if(!target?.ref)return fail('missing-input','no selected registered target');
      const targetStamp=match(stamp,target.stamp);if(targetStamp)return targetStamp;
      if(target.mesh!==pinned.mesh||target.space!==pinned.space||target.surfaceHash!==pinned.glbSha256||
        target.registrationHash!==registrationHash)
        return fail('wrong-surface','target names another mesh, pin, chart space or chart construction');
      const ref=target.ref;let uv:readonly number[];
      if(ref.kind==='finding')return fail('unregistered','no authored FI-4 row-to-triangle binding');
      if(ref.kind==='plan-vertex'){
        if(stamp.screen!=='PL-2'||stamp.selection!==ref.version)return fail('stale','route or selected plan version');
        if(!['v1','v2'].includes(ref.version)||!int(ref.line)||!int(ref.vertex))return fail('invalid-input','plan path address');
        const path=fixturePaths(ref.version)[ref.line];if(!path?.[ref.vertex])return fail('unregistered','absent authored vertex');
        uv=path[ref.vertex];
      }else if(ref.kind==='pacing-site'){
        const site=pacingSites().find(x=>x.id===ref.id);
        if(!site)return fail('unregistered','unknown fixture pacing site');
        uv=[site.u,site.v];
      }else if(ref.kind==='fixture-chart-uv')uv=ref.uv;
      else return fail('unregistered','unknown target kind');
      const a=reg.toSurface(uv);if(!a.ok)return fail('unregistered',a.reason);
      // Interpolate the ORIGINAL indexed vertices after deformation; do not
      // apply the nonlinear beat to the weighted rest point.
      const vs=a.indices.map(i=>new Vector3().fromArray(deformed,3*i));
      const local=new Vector3().addScaledVector(vs[0],a.bary[0]).addScaledVector(vs[1],a.bary[1]).addScaledVector(vs[2],a.bary[2]);
      const clip=new Vector4(local.x,local.y,local.z,1).applyMatrix4(mvp);
      if(!(clip.w>0)||Math.max(Math.abs(clip.x),Math.abs(clip.y),Math.abs(clip.z))>clip.w)
        return fail('outside-view','target clipped or behind camera');
      const nx=clip.x/clip.w,ny=clip.y/clip.w,hit=depthAt(deformed,idx,inverse,nx,ny,local,a.equivalentFaces);
      if(!hit.ok)return hit;
      return {ok:true as const,provenance,stamp,kind:'registered-exterior-point' as const,
        face:a.faceIndex,indices:a.indices,bary:a.bary,uv:a.uv,localMm:local.toArray(),world:local.clone().applyMatrix4(M).toArray(),
        css:cssPoint(nx,ny,rect),raster:[(nx+1)*raster[0]/2,(1-ny)*raster[1]/2],
        ndcDepth:clip.z/clip.w,frontFace:hit.frontFace};
    }
    return Object.freeze({ok:true as const,metadata,silhouette,locate});
  }
}
