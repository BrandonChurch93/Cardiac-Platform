import {Vector3,type BufferGeometry,type Mesh,type Object3D,type PerspectiveCamera} from 'three';
import {hitTriangle} from './tissue-hit';

/** The anchor reader (lead, 10:55 PM MT, 4 December 2026): where each site a case names in config is drawn.
 *
 * Config, as the survey proposes it (tools/anchor-sites/sites.json on agent/anchor-sites): `cases.<data>.sites.list`, where
 * `<data>` is the `data` word of the entry of `cases.list` whose `slug` is the case on the heart's element (`data-case`). Of each
 * site three things are read: `id`; `restMm`, the site in the heart's own millimetres at rest; `normal`, the way the tissue faces
 * there, in the same space. The rest of a site (value, chart, holdsWithinMm, face, bary) is the survey's proof and is not read.
 * A site that is not whole (no id, a point or a normal that is not three numbers, a normal of no length, an id already used) is
 * left out. Nothing is guessed.
 *
 * What is said of a site is `ReadoutAnchor`, written here and given on by the readout (scene-readout.ts) under the same name.
 * This file takes nothing from the readout's module: only the file that installs the readout imports it.
 * - screen: the site moved as the beat moves it at the picture's time, then by the heart's place in the room, then through the
 *   eye; CSS px of the page, as heart.outline is. Null behind the eye.
 * - depth: mm in front of the eye along its view axis, the unit of heart.depth. Under 0 behind the eye.
 * - rest: the same place with the heart at rest. travel: the greatest distance in CSS px between where the site is drawn and
 *   `rest` over the frames of one beat, for the view as it is. Null when `rest` is, or when a frame of the beat puts the site
 *   behind the eye.
 * - facing: the tissue at the site faces the eye. The normal moves with the tissue: the site and two points NORMAL_STEP_MM from it
 *   along the surface are moved by the beat, and the normal is what stands on the three. A site that faces the eye behind other
 *   tissue still says facing; whether it is hidden is `sitesSeen` below, worked only when a read of the readout asks for it.
 * - visibleThroughBeat (lead, 10:56 and 11:05 AM MT, 5 December 2026): true only if the site is `facing` now and at every frame
 *   of the beat, for this picture's eye. It says nothing of tissue in front.
 * - placesThroughBeat: projected page CSS coordinates at each supplied beat time, in order, for this same picture's view.
 *   A frame that cannot project is null; without a sized canvas, heart, eye or frame the list is empty.
 *   The samples do not certify clearance between them: playback and seeks can draw at fractional times. */
export interface AnchorSite {id:string;restMm:[number,number,number];normal:[number,number,number]}
/** What the scene says of one site (the readout's `anchors`, and the drawn event's without `scenePoint`). */
export interface ReadoutAnchor {id:string;scenePoint:[number,number,number];screen:[number,number]|null;depth:number|null;facing:boolean;
  rest:[number,number]|null;travel:number|null;visibleThroughBeat:boolean;placesThroughBeat:([number,number]|null)[]}
/** How far from the site the two points stand that the moved normal is felt with, in mm. A stand-in, named here only. */
export const NORMAL_STEP_MM=.5;

type Deform=(p:Vector3,seconds:number,out:Vector3)=>Vector3;
const finite=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n);
const three=(v:unknown):[number,number,number]|null=>Array.isArray(v)&&v.length===3&&v.every(finite)?[v[0],v[1],v[2]]:null;
const record=(v:unknown):Record<string,unknown>|null=>typeof v==='object'&&v!==null&&!Array.isArray(v)?v as Record<string,unknown>:null;

const read=new WeakMap<object,Map<string,AnchorSite[]>>();
const NONE:AnchorSite[]=[];
/** The sites of the case with this slug, from `cases` (config.cases). The same list each time for the same config and case. */
export function caseSites(cases:unknown,slug:string|undefined):AnchorSite[]{
  const all=record(cases);
  if(!all||typeof slug!=='string'||slug==='')return NONE;
  let known=read.get(all);if(!known)read.set(all,known=new Map());
  const before=known.get(slug);if(before)return before;
  const out:AnchorSite[]=[];
  const entry=Array.isArray(all.list)?all.list.map(record).find(e=>e?.slug===slug):null;
  const data=typeof entry?.data==='string'?record(all[entry.data]):null,list=record(data?.sites)?.list;
  if(Array.isArray(list))for(const item of list){
    const site=record(item),restMm=three(site?.restMm),normal=three(site?.normal);
    if(!site||typeof site.id!=='string'||site.id===''||!restMm||!normal||!normal.some(n=>n!==0)||out.some(s=>s.id===site.id))continue;
    out.push({id:site.id,restMm,normal});
  }
  known.set(slug,out);return out;
}

export interface AnchorView {
  organ:Object3D;deform:Deform;camera:PerspectiveCamera;
  /** The canvas on the page: left, top, width, height in CSS px. Null when it has no size. */
  box:readonly [number,number,number,number]|null;
  /** The picture's time in the beat, s. */
  seconds:number;
  /** The time of every frame of one beat, s (heart-envelope.ts, `beatTimes`). */
  times:readonly number[];
}
const unknown=(site:AnchorSite):ReadoutAnchor=>({id:site.id,scenePoint:[site.restMm[0],site.restMm[1],site.restMm[2]],screen:null,depth:null,facing:false,rest:null,travel:null,visibleThroughBeat:false,placesThroughBeat:[]});
/** The sites with nothing known of them: a scene with no heart, no eye or no picture yet. */
export const anchorsUnknown=(sites:readonly AnchorSite[]):ReadoutAnchor[]=>sites.map(unknown);

/** Reads matrices as the last render left them. Updates none. */
export function anchorsOf(sites:readonly AnchorSite[],view:AnchorView):ReadoutAnchor[]{
  if(!sites.length)return [];
  const {organ,deform,camera,box,seconds,times}=view;
  const sized=box!==null&&box[2]>0&&box[3]>0;
  const p=camera.projectionMatrix.elements,v=camera.matrixWorldInverse.elements,w=camera.matrixWorld.elements;
  const rest=new Vector3(),moved=new Vector3(),room=new Vector3(),a=new Vector3(),b=new Vector3(),n=new Vector3(),t1=new Vector3(),t2=new Vector3();
  /** A point of the heart at rest, moved by the beat at `at` (null: not moved), into the room. */
  const place=(point:Vector3,at:number|null,out:Vector3)=>{if(at===null)out.copy(point);else deform(point,at,out);return out.applyMatrix4(organ.matrixWorld);};
  /** Where a point of the room is drawn, CSS px of the page; null behind the eye or with no canvas box. */
  const drawn=(q:Vector3):[number,number]|null=>{
    if(!box)return null;
    const ex=v[0]*q.x+v[4]*q.y+v[8]*q.z+v[12],ey=v[1]*q.x+v[5]*q.y+v[9]*q.z+v[13],ez=v[2]*q.x+v[6]*q.y+v[10]*q.z+v[14],ew=v[3]*q.x+v[7]*q.y+v[11]*q.z+v[15];
    const cw=p[3]*ex+p[7]*ey+p[11]*ez+p[15]*ew;
    if(!(cw>0))return null;
    const x=(p[0]*ex+p[4]*ey+p[8]*ez+p[12]*ew)/cw,y=(p[1]*ex+p[5]*ey+p[9]*ez+p[13]*ew)/cw;
    const out:[number,number]=[box[0]+(x+1)/2*box[2],box[1]+(1-y)/2*box[3]];
    return finite(out[0])&&finite(out[1])?out:null;
  };
  return sites.map(site=>{
    const out=unknown(site);
    rest.set(site.restMm[0],site.restMm[1],site.restMm[2]);
    place(rest,seconds,room);
    const depth=-(v[2]*room.x+v[6]*room.y+v[10]*room.z+v[14]);
    out.depth=finite(depth)?depth:null;out.screen=drawn(room);
    // Two ways along the surface at rest, at right angles to the normal and to each other, so that the first crossed with the
    // second is the normal. The site and a step along each are moved with the tissue; what stands on the three is the moved normal.
    n.set(site.normal[0],site.normal[1],site.normal[2]).normalize();
    t1.set(Math.abs(n.x)<.9?1:0,Math.abs(n.x)<.9?0:1,0).cross(n).normalize();t2.crossVectors(n,t1);
    /** Does the tissue at the site face the eye with the beat at `at`? `centre`: the site at that time, in the room. */
    const faces=(at:number,centre:Vector3)=>{
      place(a.copy(rest).addScaledVector(t1,NORMAL_STEP_MM),at,a).sub(centre);place(b.copy(rest).addScaledVector(t2,NORMAL_STEP_MM),at,b).sub(centre);
      n.crossVectors(a,b);
      const toward=n.x*(w[12]-centre.x)+n.y*(w[13]-centre.y)+n.z*(w[14]-centre.z);
      return finite(toward)&&toward>0;
    };
    out.facing=faces(seconds,room);
    out.rest=drawn(place(rest,null,room));
    // Keep the projections already used for travel. Do not lose phase alignment after a frame behind the eye.
    let most:number|null=out.rest?0:null,through=out.facing;
    for(const at of times){
      if(!box&&!through)break;
      place(rest,at,moved);
      if(box){
        const q=drawn(moved);if(sized)out.placesThroughBeat.push(q);
        if(most!==null)most=q?Math.max(most,Math.hypot(q[0]-out.rest![0],q[1]-out.rest![1])):null;
      }
      if(through)through=faces(at,moved);
    }
    out.travel=most!==null&&finite(most)?most:null;
    out.visibleThroughBeat=through;
    return out;
  });
}

/** How much nearer to the eye than the site a piece of tissue must be, on the eye's line to the site, to hide it, in mm. The site
 * lies on the surface, so its own triangle is met at the site itself. A stand-in, named here only. */
export const SEEN_SLACK_MM=1;
/** WHICH SITES ARE SEEN (the readout's anchors[].visible, worked only when a read asks for it): true for a site that faces the eye
 * (`facing`, as `anchorsOf` said it) with no drawn tissue of the heart nearer than it on the straight line from the eye to it, the
 * tissue moved with the beat at `seconds`. Every drawn triangle is moved and tried against every site's line: nothing is kept
 * between reads. Whether the site is inside the picture is not asked here (`screen` says where it is drawn).
 * Reads matrices as the last render left them. Updates none. */
export function sitesSeen(sites:readonly Pick<ReadoutAnchor,'scenePoint'|'facing'>[],view:Pick<AnchorView,'organ'|'deform'|'camera'|'seconds'>,
    meshes:readonly Mesh<BufferGeometry>[]):boolean[]{
  const {organ,deform,camera,seconds}=view,w=camera.matrixWorld.elements,eye:[number,number,number]=[w[12],w[13],w[14]];
  const rest=new Vector3(),moved=new Vector3();
  // The line from the eye to each site that faces it, and how far along it (1 is the site) tissue hides the site.
  const lines=sites.map(site=>{
    if(!site.facing)return null;
    deform(rest.set(site.scenePoint[0],site.scenePoint[1],site.scenePoint[2]),seconds,moved).applyMatrix4(organ.matrixWorld);
    const to:[number,number,number]=[moved.x-eye[0],moved.y-eye[1],moved.z-eye[2]],length=Math.hypot(to[0],to[1],to[2]);
    return finite(length)&&length>SEEN_SLACK_MM?{to,before:1-SEEN_SLACK_MM/length}:null;
  });
  const seen=lines.map(line=>line!==null);
  if(!seen.some(Boolean))return seen;
  const triangle=new Float32Array(9);
  for(const mesh of meshes){
    const position=mesh.geometry.getAttribute('position'),index=mesh.geometry.index;
    if(!position)continue;
    const corners=Math.floor((index?index.count:position.count)/3)*3;
    for(let k=0;k<corners;k+=3){
      for(let c=0;c<3;c++){
        deform(rest.fromBufferAttribute(position,index?index.getX(k+c):k+c),seconds,moved).applyMatrix4(mesh.matrixWorld);
        triangle[c*3]=moved.x;triangle[c*3+1]=moved.y;triangle[c*3+2]=moved.z;
      }
      for(let i=0;i<lines.length;i++){const line=lines[i];if(line&&seen[i]&&hitTriangle(triangle,0,eye,line.to)<line.before)seen[i]=false;}
    }
  }
  return seen;
}
