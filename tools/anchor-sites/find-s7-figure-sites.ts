/** Developer finder, NEVER imported by the visitor. On the local Vite site's S-7
 * page, with the layout and resting eye agreed, run in the developer console:
 *   const f = await import('/tools/anchor-sites/find-s7-figure-sites.ts');
 *   console.log(JSON.stringify(await f.findOnPage(),null,2))
 * It reads the next real draw. On a held frame, resize the window back to the
 * agreed size AT that draw (or pass the view directly to survey). For a changed
 * composition pass an array of {id,px} in viewport CSS px as the argument.
 * The default registers the reference heart to the live heart at rest using
 * ONE scale and translation (no horizontal stretch). It aligns the upper and
 * lower silhouettes and their horizontal midline. Image px aim rays only.
 * A clear vertex outside the reference dot's radius is a proposal, NOT a match.
 */
import {BufferAttribute,BufferGeometry,DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector2,Vector3} from 'three';
import {anchorsOf,sitesSeen,type AnchorSite,type AnchorView} from '../../src/core/anchor-sites';
import {drawnHeartMeshes,type HeartSource,type ReadoutV2} from '../../src/core/scene-readout';
import {beatTimes} from '../../src/core/heart-envelope';
import config from '../../config/showcase.json';

type XY=[number,number];
export interface Target {id:string;px:XY}
const approved:Target[]=[
  {id:'s7-slices',px:[667.5,339.5]},{id:'s7-points',px:[706.6,498.1]},
  {id:'s7-loops',px:[734.1,612.1]},{id:'s7-lines',px:[933.3,401.0]},{id:'s7-after',px:[935.9,636.3]}];
// Native 1672x941 artwork: connected warm body of the heart, excluding the
// white leaders, detached floor reflection and letters (x 617..1046, y 156..736).
export function referenceAt(outline:readonly [number,number,number,number]){
  const [left,top,right,bottom]=outline,scale=(bottom-top)/(736-156),dx=(left+right)/2-scale*(617+1046)/2,dy=top-156*scale;
  return {scale,dx,dy,outline,targets:approved.map(({id,px:[x,y]})=>({id,px:[dx+x*scale,dy+y*scale] as XY}))};
}
type Tissue=Mesh<BufferGeometry>;
type Picked={mi:number;vertex:number;site:AnchorSite;screen:XY;snapPx:number};
const dist=(a:XY,b:XY)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
/** A CPU-only copy of the exact indexed draw, in ROOM space. Double precision
 * keeps the independent front-depth check from mistaking roundoff for tissue.
 * Treat both sides as occluders, just as the standing sitesSeen does. */
function pose(mesh:Tissue,at:number|null,view:AnchorView,material:MeshBasicMaterial){
  const g=mesh.geometry,position=g.getAttribute('position'),xyz=new Float64Array(position.count*3),p=new Vector3(),q=new Vector3();
  for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i);
    (at===null?q.copy(p):view.deform(p,at,q)).applyMatrix4(mesh.matrixWorld).toArray(xyz,i*3);
  }
  const posed=new BufferGeometry();posed.setAttribute('position',new BufferAttribute(xyz,3));posed.setIndex(g.index);
  return new Mesh(posed,material);
}
/** Exact drawn-vertex witness, and not an arbitrary point IN a triangle: nonlinear
 * deformation of an interior point need not equal the mix of the three moved corners.
 * Only a nearest vertex of the nearest struck triangle can be automatically fixed.
 * A miss, hidden vertex or excessive snap returns its nearest measured clear alternative. */
export function survey(view:AnchorView,meshes:Tissue[],targets:Target[],radiusPx:number){
  if(!view.box||!view.times.length||!(radiusPx>0)||!meshes.length)throw Error('Missing canvas, frames, radius or drawn tissue');
  const [l,t,w,h]=view.box,project=(world:Vector3):XY=>{
    const ndc=world.clone().project(view.camera);return [l+(1+ndc.x)*w/2,t+(1-ndc.y)*h/2];
  };
  const mat=new MeshBasicMaterial({side:DoubleSide});
  const rest=meshes.map(m=>pose(m,null,view,mat)),ray=new Raycaster(),eye=new Vector3().setFromMatrixPosition(view.camera.matrixWorld);
  const poses=new Map<number,Tissue[]>(),movedMeshes=(at:number)=>{
    let m=poses.get(at);if(!m){m=meshes.map(x=>pose(x,at,view,mat));poses.set(at,m);}return m;
  };
  function candidate(mi:number,vertex:number,target:Target):Picked{
    const m=meshes[mi],g=m.geometry,p=new Vector3().fromBufferAttribute(g.getAttribute('position'),vertex);
    // Both spaces must be the same for the standing reader (uses organ.matrixWorld).
    if(!view.organ.matrixWorld.equals(m.matrixWorld))throw Error('Unsupported mesh-to-organ transform: '+m.name);
    const norm=g.getAttribute('normal');if(!norm)throw Error('Missing tissue normal: '+m.name);
    const normal=new Vector3().fromBufferAttribute(norm,vertex).normalize(),screen=project(p.clone().applyMatrix4(m.matrixWorld));
    return {mi,vertex,screen,snapPx:dist(screen,target.px),site:{id:target.id,restMm:p.toArray(),normal:normal.toArray()}};
  }
  function verify(batch:Picked[]){
    const records=batch.map(b=>({site:b.site,mesh:meshes[b.mi].name,vertex:b.vertex,restPx:b.screen,snapPx:b.snapPx,
      facingFrames:0,throughFrames:0,seenFrames:0,clearFrames:0,onVertexFrames:0,worstVertexMm:0,worstFrontMm:0,travelPx:0,readerTravelPx:0,clear:false}));
    for(const seconds of view.times){
      const current={...view,seconds},anchors=anchorsOf(batch.map(x=>x.site),current),seen=sitesSeen(anchors,current,meshes),pose=movedMeshes(seconds);
      records.forEach((r,i)=>{
        const b=batch[i],a=anchors[i];
        if(!a.screen||!a.rest||a.travel===null)throw Error('Site did not project at '+seconds);
        const onMesh=new Vector3().fromBufferAttribute(pose[b.mi].geometry.getAttribute('position'),b.vertex);
        const onReader=view.deform(new Vector3(...a.scenePoint),seconds,new Vector3()).applyMatrix4(view.organ.matrixWorld);
        const err=onMesh.distanceTo(onReader);r.worstVertexMm=Math.max(r.worstVertexMm,err);
        if(err<1e-8)r.onVertexFrames++;
        // The incident vertex is itself a known ray hit; even if a point exactly on
        // the corner falls between triangle edge tests, it bounds the first depth.
        const depth=eye.distanceTo(onReader);ray.set(eye,onReader.clone().sub(eye).normalize());
        const nearest=ray.intersectObjects(pose,false)[0]?.distance??Infinity;
        const inFront=depth-Math.min(depth,nearest);
        r.worstFrontMm=Math.max(r.worstFrontMm,inFront);if(inFront<=1e-5)r.clearFrames++;
        if(a.facing)r.facingFrames++;if(a.visibleThroughBeat)r.throughFrames++;if(seen[i])r.seenFrames++;
        r.travelPx=Math.max(r.travelPx,dist(project(onMesh),b.screen));r.readerTravelPx=a.travel;
      });
    }
    for(const r of records)r.clear=[r.facingFrames,r.throughFrames,r.seenFrames,r.clearFrames,r.onVertexFrames].every(n=>n===view.times.length)&&Math.abs(r.travelPx-r.readerTravelPx)<1e-6;
    return records;
  }
  try{
    const picked=targets.map(target=>{
      ray.setFromCamera(new Vector2((target.px[0]-l)*2/w-1,1-(target.px[1]-t)*2/h),view.camera);
      const hit=ray.intersectObjects(rest,false)[0];
      if(!hit?.face)return {target,hit:null,chosen:null};
      const {a,b,c}=hit.face,mi=rest.indexOf(hit.object as typeof rest[number]);
      const choices=[a,b,c].map(vertex=>candidate(mi,vertex,target)).sort((a,b)=>a.snapPx-b.snapPx);
      return {target,hit:{mesh:meshes[mi].name,face:hit.faceIndex,hitLocalMm:hit.point.clone().applyMatrix4(meshes[mi].matrixWorld.clone().invert()).toArray()},chosen:choices[0]};
    });
    const tested=verify(picked.flatMap(x=>x.chosen?[x.chosen]:[]));
    return picked.map(({target,hit,chosen})=>{
      const measured=tested.find(x=>x.site.id===target.id)??null;
      if(hit&&measured?.clear&&measured.snapPx<=radiusPx)return {target,hit,accepted:true,measured};
      // Distance-ordered scan; stop only on the nearest clear vertex. Never
      // substitute that vertex into the product or silently change the target.
      const candidates=meshes.flatMap((m,mi)=>Array.from({length:m.geometry.getAttribute('position').count},(_,i)=>candidate(mi,i,target))).sort((a,b)=>a.snapPx-b.snapPx);
      for(const q of candidates){
        if(chosen&&q.mi===chosen.mi&&q.vertex===chosen.vertex&&!measured?.clear)continue;
        const [alternative]=verify([q]);if(alternative.clear)return {target,hit,accepted:false,measured,nearestClear:alternative};
      }
      return {target,hit,accepted:false,measured,nearestClear:null};
    });
  }finally{for(const list of [rest,...poses.values()])for(const mesh of list)mesh.geometry.dispose();mat.dispose();}
}
/** Diagnostic on a LOCAL development page only. Capture the fixture and eye of
 * the matching draw. Remove the hook before doing the survey (also on timeout).
 * A changed camera is read as-is; this never calls Home or resets the eye. */
export async function findOnPage(targets?:Target[],radiusPx?:number){
  const {SceneCore}=await import('../../src/core/SceneCore');
  const host=document.querySelector<HTMLElement & {priorbeatReadout():ReadoutV2}>('#priorbeat-heart');
  if(!host||host.priorbeatReadout()?.route.section!=='S-7')throw Error('Open chapter S-7 first');
  const canvas=host.querySelector('canvas'),prior=SceneCore.prototype.draw;
  const core=await new Promise<InstanceType<typeof SceneCore>>((resolve,reject)=>{
    const timer=setTimeout(()=>{SceneCore.prototype.draw=prior;reject(Error('No matching visitor draw. On a held frame resize back to the intended viewport.'));},20000);
    SceneCore.prototype.draw=function(...args){
      prior.apply(this,args);if(this.renderer.domElement===canvas&&this.format==='visitor'){
        clearTimeout(timer);SceneCore.prototype.draw=prior;resolve(this);
      }
    };
  });
  const read=host.priorbeatReadout(),box=read.canvas.cssBox;
  if(!box||read.route.section!=='S-7'||read.route.screen||!read.frame.settled)throw Error('Require the settled S-7 scene without an application screen');
  const heart=(core as unknown as {fixture:HeartSource}).fixture,bpm=heart.describe().restBpm;
  if(!bpm)throw Error('No beat');const {times,exact}=beatTimes(config.film.fps,bpm);
  if(!exact)throw Error('Beat does not evenly divide into frames');
  const meshes=drawnHeartMeshes(heart.organ),view={organ:heart.organ,camera:core.camera,box,deform:heart.pointAtTime,seconds:0,times};
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;const p=new Vector3();
  for(const m of meshes){const attr=m.geometry.getAttribute('position');for(let i=0;i<attr.count;i++){
    p.fromBufferAttribute(attr,i).applyMatrix4(m.matrixWorld).project(core.camera);
    const x=box[0]+(1+p.x)*box[2]/2,y=box[1]+(1-p.y)*box[3]/2;
    l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
  }}
  const registration=referenceAt([l,t,r,b]),radius=radiusPx??5*registration.scale;
  return {viewport:[innerWidth,innerHeight],box,eye:read.camera,cameraWorld:core.camera.matrixWorld.toArray(),projection:core.camera.projectionMatrix.toArray(),
    organWorld:heart.organ.matrixWorld.toArray(),bpm,fps:config.film.fps,frames:times.length,registration,radiusPx:radius,drawnMeshes:meshes.map(m=>m.name),records:survey(view,meshes,targets??registration.targets,radius)};
}
