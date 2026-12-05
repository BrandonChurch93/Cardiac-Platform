import {Matrix4,Vector3,type BufferGeometry,type Mesh,type PerspectiveCamera} from 'three';

/** The heart's envelope: the box that holds the heart's outline at every
 * frame of one beat, for one view. It does not move with the beat.
 *
 * How it is made: every drawn vertex is put through the beat at the time of
 * every frame of one beat and projected with the view's own matrices; the box
 * is the smallest that holds them all. Nothing is estimated. It is therefore
 * never smaller than the outline at any frame, and it is larger than the
 * union of those outlines only by rounding in the arithmetic.
 *
 * That is many points (vertices x frames of a beat), so the work can be done
 * in slices: `work(input, budgetMs)` does a little and says whether the box
 * for that view is ready. A different view starts the work again. Nothing
 * here starts a timer, draws, or touches the page. */

/** Normalised device coordinates, x right and y up. */
export interface NdcBox {minX:number;minY:number;maxX:number;maxY:number}
type Deform=(p:Vector3,seconds:number,out:Vector3)=>Vector3;
export interface EnvelopeInput {
  /** What tells one view, one mesh set and one beat from another. */
  key:string;
  meshes:readonly Mesh<BufferGeometry>[];
  deform:Deform;
  /** Seconds: one for each frame of one beat. */
  times:readonly number[];
  camera:PerspectiveCamera;
}

/** The time of every frame of one beat. The scene draws whole frames only, so
 * when a beat is a whole number of frames these are all the shapes the heart
 * is ever drawn in, and `exact` is true (30 frames a second and 72 beats a
 * minute: 25 frames). Otherwise the beat is cut into 48 even steps and the
 * envelope is only as fine as that. */
export function beatTimes(fps:number,bpm:number):{times:number[];exact:boolean}{
  if(!(fps>0)||!(bpm>0))return {times:[0],exact:false};
  const frames=fps*60/bpm,whole=Math.round(frames);
  if(Math.abs(frames-whole)<1e-9&&whole>=1&&whole<=240)return {times:Array.from({length:whole},(_,k)=>k/fps),exact:true};
  return {times:Array.from({length:48},(_,k)=>k*60/bpm/48),exact:false};
}

const numbers=(list:ArrayLike<number>)=>Array.prototype.join.call(list,',');
/** One string for everything the envelope depends on: the view (both camera matrices), the drawn meshes and where they
 * stand, and whatever the caller adds (the beat's rate). The canvas box is not part of it: the box is in device-free units. */
export function envelopeKey(meshes:readonly Mesh<BufferGeometry>[],camera:PerspectiveCamera,extra=''):string{
  let key=extra+'|'+numbers(camera.projectionMatrix.elements)+'|'+numbers(camera.matrixWorldInverse.elements);
  for(const mesh of meshes){
    const position=mesh.geometry.getAttribute('position');
    key+='|'+mesh.uuid+':'+mesh.geometry.uuid+':'+position.count+':'+((position as {version?:number}).version??0)+':'+numbers(mesh.matrixWorld.elements);
  }
  return key;
}

/** Times whose beat gives the same shape are kept once. Told apart by three fixed points. */
function distinct(times:readonly number[],deform:Deform){
  const probes=[new Vector3(31,22,9),new Vector3(-23,-31,14),new Vector3(8,36,-19)],out=new Vector3(),seen=new Set<string>(),kept:number[]=[];
  for(const time of times){
    const mark=probes.map(p=>{deform(p,time,out);return out.x+','+out.y+','+out.z;}).join(';');
    if(!seen.has(mark)){seen.add(mark);kept.push(time);}
  }
  return kept;
}

export function heartEnvelope(){
  let key:string|null=null,ready=false,times:number[]=[],mesh=0,time=0,vertex=0;
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  const rest=new Vector3(),moved=new Vector3(),matrix=new Matrix4();
  return {
    /** Works toward the envelope of this view for at most `budgetMs` (Infinity: until it is done). True when it is ready. */
    work(input:EnvelopeInput,budgetMs:number,clock:()=>number=()=>performance.now()):boolean{
      if(input.key!==key){
        key=input.key;ready=false;times=distinct(input.times,input.deform);mesh=time=vertex=0;
        minX=minY=Infinity;maxX=maxY=-Infinity;
      }
      if(ready)return true;
      const until=Number.isFinite(budgetMs)?clock()+budgetMs:Infinity,view=input.camera;
      for(;mesh<input.meshes.length;mesh++,time=0){
        const m=input.meshes[mesh],position=m.geometry.getAttribute('position');
        const e=matrix.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse).multiply(m.matrixWorld).elements;
        for(;time<times.length;time++,vertex=0){
          const seconds=times[time];
          for(;vertex<position.count;vertex++){
            rest.fromBufferAttribute(position,vertex);input.deform(rest,seconds,moved);
            const w=e[3]*moved.x+e[7]*moved.y+e[11]*moved.z+e[15];
            // Behind the eye a projection means nothing, and such a vertex is never drawn.
            if(w>0){
              const x=(e[0]*moved.x+e[4]*moved.y+e[8]*moved.z+e[12])/w,y=(e[1]*moved.x+e[5]*moved.y+e[9]*moved.z+e[13])/w;
              if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;
            }
            // Every call moves on by at least one vertex, whatever the budget.
            if((vertex&1023)===1023&&until!==Infinity&&clock()>=until){vertex++;return false;}
          }
        }
      }
      ready=true;
      return true;
    },
    /** The box for this view, or null: not ready, another view, or no vertex in front of the camera. Changes nothing. */
    read(forKey:string):NdcBox|null{
      if(!ready||forKey!==key||![minX,minY,maxX,maxY].every(Number.isFinite))return null;
      return {minX,minY,maxX,maxY};
    },
    /** True when the work for this view is finished, box or no box. */
    done:(forKey:string)=>ready&&forKey===key,
  };
}
