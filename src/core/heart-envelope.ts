import {Matrix4,Vector3,type BufferGeometry,type Mesh,type PerspectiveCamera} from 'three';

/** The heart's envelope: the box that holds the heart's outline at every
 * frame of one beat, for one view. It does not move with the beat.
 *
 * What it is: every drawn vertex, put through the beat at the time of every
 * frame of one beat and projected with the view's own matrices; the box is
 * the smallest that holds them all. Nothing is estimated. It is never smaller
 * than the outline at any frame, and it is larger than the union of those
 * outlines only by rounding in the arithmetic. `envelopeOfEveryVertex` is
 * that definition written plainly; the tests hold the fast way to it.
 *
 * The fast way, same box. The work is in two parts.
 * 1. The shape, once for a set of meshes and a beat, whatever the view: the
 *    vertices are sorted into small cells, and for each cell and each frame
 *    of the beat a ball is kept that holds the cell's vertices at that frame
 *    (and one ball that holds them at every frame).
 * 2. The view: a ball that projects wholly inside the box found so far cannot
 *    widen it, so its vertices are skipped. Only cells at the edge of the
 *    outline are put through the beat and projected, vertex by vertex, with
 *    the same arithmetic as the plain way. A skipped vertex is proven inside,
 *    so the box is the same box.
 *
 * Both parts can be done in slices: `work(input, budgetMs)` does a little
 * and says whether the box for that view is ready. It looks at the clock
 * after every cell (lead, 10:56 AM MT, 5 December 2026: "A named bound must
 * hold. A clock read at every cell"), so a slice runs past its budget by one
 * cell's work at most; no cell is split. Two steps are not cells and are not
 * split either: sorting one mesh's vertices into cells, and the first four
 * cells of a view. Nothing here starts a timer, draws, or touches the page. */

/** Normalised device coordinates, x right and y up. */
export interface NdcBox {minX:number;minY:number;maxX:number;maxY:number}
type Deform=(p:Vector3,seconds:number,out:Vector3)=>Vector3;
export interface EnvelopeInput {
  /** What tells one view, one mesh set and one beat from another: `envelopeKey`. */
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
const PROBES=[new Vector3(31,22,9),new Vector3(-23,-31,14),new Vector3(8,36,-19)];
const probed=new Vector3();
/** Where the beat puts three fixed points at one time: two times with the same mark are the same shape. */
const mark=(deform:Deform,seconds:number)=>PROBES.map(p=>{deform(p,seconds,probed);return probed.x+','+probed.y+','+probed.z;}).join(';');
const geometryKey=(mesh:Mesh<BufferGeometry>)=>{
  const position=mesh.geometry.getAttribute('position');
  return mesh.uuid+':'+mesh.geometry.uuid+':'+position.count+':'+((position as {version?:number}).version??0);
};
/** What the shape depends on: the meshes' vertices and the beat itself (its rate, its strength, its formula), read
 * from where it puts three fixed points at each time. Not the view, and not where the meshes stand. */
export function shapeKey(meshes:readonly Mesh<BufferGeometry>[],deform:Deform,times:readonly number[]):string{
  return meshes.map(geometryKey).join('|')+'#'+times.map(t=>mark(deform,t)).join('/');
}
/** The part of a key that names the meshes drawn (the layers), and nothing of the beat or the view. */
const layersOf=(key:string)=>key.slice(0,key.indexOf('#'));
/** One string for everything the envelope depends on: the shape, the view (both camera matrices) and where the meshes
 * stand. The canvas box is not part of it: the box is in units of the canvas, not px. */
export function envelopeKey(meshes:readonly Mesh<BufferGeometry>[],camera:PerspectiveCamera,deform:Deform,times:readonly number[]):string{
  return shapeKey(meshes,deform,times)+'@'+numbers(camera.projectionMatrix.elements)+'|'+numbers(camera.matrixWorldInverse.elements)+
    meshes.map(mesh=>'|'+numbers(mesh.matrixWorld.elements)).join('');
}

/** Times whose beat gives the same shape are kept once. */
function distinct(times:readonly number[],deform:Deform){
  const seen=new Set<string>(),kept:number[]=[];
  for(const time of times){const m=mark(deform,time);if(!seen.has(m)){seen.add(m);kept.push(time);}}
  return kept;
}

/** The definition, written plainly: every vertex, every time. Slow; the tests hold `heartEnvelope` to it. */
export function envelopeOfEveryVertex(input:EnvelopeInput):NdcBox|null{
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  const rest=new Vector3(),moved=new Vector3(),matrix=new Matrix4(),view=input.camera;
  for(const mesh of input.meshes){
    const position=mesh.geometry.getAttribute('position');
    const e=matrix.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse).multiply(mesh.matrixWorld).elements;
    for(const seconds of input.times)for(let vertex=0;vertex<position.count;vertex++){
      rest.fromBufferAttribute(position,vertex);input.deform(rest,seconds,moved);
      const w=e[3]*moved.x+e[7]*moved.y+e[11]*moved.z+e[15];
      // Behind the eye a projection means nothing, and such a vertex is never drawn.
      if(!(w>0))continue;
      const x=(e[0]*moved.x+e[4]*moved.y+e[8]*moved.z+e[12])/w,y=(e[1]*moved.x+e[5]*moved.y+e[9]*moved.z+e[13])/w;
      if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;
    }
  }
  return [minX,minY,maxX,maxY].every(Number.isFinite)?{minX,minY,maxX,maxY}:null;
}

/** One mesh's vertices in cells. `order` lists vertex numbers cell by cell; cell c is order[start[c]] to order[start[c+1]-1].
 * `balls` has, for each cell and each time, a centre and a radius in the mesh's own space after the beat; `whole` has one
 * ball for each cell that holds it at every time. A ball is never too small: its radius is rounded up. */
interface Cells {order:Uint32Array;start:Uint32Array;count:number;balls:Float32Array;whole:Float32Array}
/** Vertices to a cell, about. Small cells mean small balls, so fewer vertices to work exactly, but more balls to test. */
const PER_CELL=6;
/** A ball's radius is stored a little large, to cover the rounding of its own numbers (mm). */
const SLACK_MM=1e-3;

function cellsOf(mesh:Mesh<BufferGeometry>,times:number):Cells{
  const position=mesh.geometry.getAttribute('position'),n=position.count;
  let lx=Infinity,ly=Infinity,lz=Infinity,hx=-Infinity,hy=-Infinity,hz=-Infinity;
  for(let i=0;i<n;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    if(x<lx)lx=x;if(x>hx)hx=x;if(y<ly)ly=y;if(y>hy)hy=y;if(z<lz)lz=z;if(z>hz)hz=z;
  }
  // The vertices lie on a surface: a cell of side s holds about s*s of it. The surface is taken as the bounding box's.
  const dx=Math.max(hx-lx,0),dy=Math.max(hy-ly,0),dz=Math.max(hz-lz,0),area=2*(dx*dy+dy*dz+dz*dx);
  const side=Math.max(Math.sqrt(area*PER_CELL/Math.max(n,1)),Math.max(dx,dy,dz)/1000,1e-6);
  const ids=new Map<number,number>(),cell=new Uint32Array(n),sizes:number[]=[];
  for(let i=0;i<n;i++){
    const key=Math.floor((position.getX(i)-lx)/side)+1024*(Math.floor((position.getY(i)-ly)/side)+1024*Math.floor((position.getZ(i)-lz)/side));
    let id=ids.get(key);
    if(id===undefined){id=sizes.length;ids.set(key,id);sizes.push(0);}
    cell[i]=id;sizes[id]++;
  }
  const count=sizes.length,start=new Uint32Array(count+1);
  for(let c=0;c<count;c++)start[c+1]=start[c]+sizes[c];
  const fill=start.slice(0,count),order=new Uint32Array(n);
  for(let i=0;i<n;i++)order[fill[cell[i]]++]=i;
  return {order,start,count,balls:new Float32Array(count*times*4),whole:new Float32Array(count*4)};
}

export function heartEnvelope(){
  // The shape: what does not depend on the view.
  let shape:string|null=null,shaped=false,times:number[]=[],cells:Cells[]=[],shapeMesh=0,shapeCell=0;
  // The view.
  let key:string|null=null,ready=false,mesh=0,cell=0,seeded=false;
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  /** How many vertex-times the last finished view worked exactly; for tests and measurement. */
  let exactWork=0;
  const rest=new Vector3(),moved=new Vector3(),matrix=new Matrix4();
  let scratch=new Float64Array(3*64);
  // The last box a finished view had, and the layers it was of (`kept`).
  let last:{box:NdcBox;layers:string}|null=null;

  /** One cell, every time: its balls. */
  function ballsOf(input:EnvelopeInput,m:number,c:number){
    const position=input.meshes[m].geometry.getAttribute('position'),{order,start,balls,whole}=cells[m],from=start[c],size=start[c+1]-from,T=times.length;
    if(scratch.length<3*size)scratch=new Float64Array(3*size);
    let wx=0,wy=0,wz=0;
    for(let t=0;t<T;t++){
      let cx=0,cy=0,cz=0;
      for(let k=0;k<size;k++){
        rest.fromBufferAttribute(position,order[from+k]);input.deform(rest,times[t],moved);
        scratch[3*k]=moved.x;scratch[3*k+1]=moved.y;scratch[3*k+2]=moved.z;cx+=moved.x;cy+=moved.y;cz+=moved.z;
      }
      const at=(c*T+t)*4;
      // The centre is read back as it was stored, so the radius is measured from the stored centre.
      balls[at]=cx/size;balls[at+1]=cy/size;balls[at+2]=cz/size;
      let far=0;
      for(let k=0;k<size;k++){const d=Math.hypot(scratch[3*k]-balls[at],scratch[3*k+1]-balls[at+1],scratch[3*k+2]-balls[at+2]);if(d>far)far=d;}
      balls[at+3]=far*(1+1e-6)+SLACK_MM;
      wx+=balls[at];wy+=balls[at+1];wz+=balls[at+2];
    }
    whole[4*c]=wx/T;whole[4*c+1]=wy/T;whole[4*c+2]=wz/T;
    let far=0;
    for(let t=0;t<T;t++){const at=(c*T+t)*4,d=Math.hypot(balls[at]-whole[4*c],balls[at+1]-whole[4*c+1],balls[at+2]-whole[4*c+2])+balls[at+3];if(d>far)far=d;}
    whole[4*c+3]=far*(1+1e-6)+SLACK_MM;
  }
  /** One cell at one time, vertex by vertex, into the box. The same arithmetic as `envelopeOfEveryVertex`. */
  function exact(input:EnvelopeInput,m:number,c:number,t:number,e:ArrayLike<number>){
    const position=input.meshes[m].geometry.getAttribute('position'),{order,start}=cells[m],seconds=times[t];
    for(let k=start[c];k<start[c+1];k++){
      rest.fromBufferAttribute(position,order[k]);input.deform(rest,seconds,moved);
      const w=e[3]*moved.x+e[7]*moved.y+e[11]*moved.z+e[15];
      if(!(w>0))continue;
      const x=(e[0]*moved.x+e[4]*moved.y+e[8]*moved.z+e[12])/w,y=(e[1]*moved.x+e[5]*moved.y+e[9]*moved.z+e[13])/w;
      if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;
    }
    exactWork+=start[c+1]-start[c];
  }
  /** Can a ball reach outside the box found so far? True unless it is proven inside. `n` are the lengths of the
   * matrix's x, y and w rows: a point within r of the centre moves each of those sums by at most r times the length. */
  function reaches(b:ArrayLike<number>,at:number,e:ArrayLike<number>,nx:number,ny:number,nw:number){
    const x=b[at],y=b[at+1],z=b[at+2],r=b[at+3];
    const w=e[3]*x+e[7]*y+e[11]*z+e[15],rw=r*nw,near=w-rw,far=w+rw;
    if(!(far>0))return false; // wholly behind the eye: none of it is drawn
    if(!(near>1e-9))return true; // crosses the eye's plane: no bound, work it exactly
    const cx=e[0]*x+e[4]*y+e[8]*z+e[12],cy=e[1]*x+e[5]*y+e[9]*z+e[13],rx=r*nx,ry=r*ny;
    const hx=cx+rx,lx=cx-rx,hy=cy+ry,ly=cy-ry;
    // The greatest x/w: the greatest x over the nearest w if x is positive, over the farthest if negative. And so on.
    return (hx>=0?hx/near:hx/far)>maxX||(lx>=0?lx/far:lx/near)<minX||(hy>=0?hy/near:hy/far)>maxY||(ly>=0?ly/far:ly/near)<minY;
  }

  return {
    /** Works toward the envelope of this view for at most `budgetMs` (Infinity: until it is done). True when it is ready. */
    work(input:EnvelopeInput,budgetMs:number,clock:()=>number=()=>performance.now()):boolean{
      if(input.key===key&&ready)return true;
      const until=Number.isFinite(budgetMs)?clock()+budgetMs:Infinity,spent=()=>until!==Infinity&&clock()>=until;
      const wanted=input.key.slice(0,input.key.indexOf('@'));
      if(wanted!==shape){
        shape=wanted;shaped=false;times=distinct(input.times,input.deform);cells=[];shapeMesh=shapeCell=0;key=null;
      }
      if(!shaped){
        for(;shapeMesh<input.meshes.length;shapeMesh++,shapeCell=0){
          if(cells.length===shapeMesh){cells.push(cellsOf(input.meshes[shapeMesh],times.length));if(spent())return false;}
          const {count}=cells[shapeMesh];
          while(shapeCell<count){
            ballsOf(input,shapeMesh,shapeCell++);
            if(spent())return false;
          }
        }
        shaped=true;
        if(spent())return false;
      }
      if(input.key!==key){key=input.key;ready=false;mesh=cell=0;seeded=false;minX=minY=Infinity;maxX=maxY=-Infinity;exactWork=0;}
      const view=input.camera,T=times.length;
      for(;mesh<input.meshes.length;mesh++,cell=0,seeded=false){
        const e=matrix.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse).multiply(input.meshes[mesh].matrixWorld).elements;
        const nx=Math.hypot(e[0],e[4],e[8]),ny=Math.hypot(e[1],e[5],e[9]),nw=Math.hypot(e[3],e[7],e[11]),{count,balls,whole}=cells[mesh];
        if(!seeded){
          // A good first box makes every later test sharp: the four cells whose centres project farthest out are worked first.
          let left=-1,right=-1,low=-1,high=-1,lv=Infinity,rv=-Infinity,dv=Infinity,uv=-Infinity;
          for(let c=0;c<count;c++){
            const x=whole[4*c],y=whole[4*c+1],z=whole[4*c+2],w=e[3]*x+e[7]*y+e[11]*z+e[15];
            if(!(w>0))continue;
            const px=(e[0]*x+e[4]*y+e[8]*z+e[12])/w,py=(e[1]*x+e[5]*y+e[9]*z+e[13])/w;
            if(px<lv){lv=px;left=c;}if(px>rv){rv=px;right=c;}if(py<dv){dv=py;low=c;}if(py>uv){uv=py;high=c;}
          }
          for(const c of new Set([left,right,low,high]))if(c>=0)for(let t=0;t<T;t++)exact(input,mesh,c,t,e);
          seeded=true;
          if(spent())return false;
        }
        while(cell<count){
          const c=cell++;
          if(reaches(whole,4*c,e,nx,ny,nw))for(let t=0;t<T;t++)if(reaches(balls,(c*T+t)*4,e,nx,ny,nw))exact(input,mesh,c,t,e);
          if(spent())return false;
        }
      }
      ready=true;
      if([minX,minY,maxX,maxY].every(Number.isFinite))last={box:{minX,minY,maxX,maxY},layers:layersOf(input.key)};
      return true;
    },
    /** The box for this view, or null: not ready, another view, or no vertex in front of the camera. Changes nothing. */
    read(forKey:string):NdcBox|null{
      if(!ready||forKey!==key||![minX,minY,maxX,maxY].every(Number.isFinite))return null;
      return {minX,minY,maxX,maxY};
    },
    /** The last box a finished view had (this view's own, once it is finished), where the meshes drawn are the ones `forKey` names:
     * another view of the same layers, or another beat of them. Null before any view is finished, and for other layers. A view
     * that finished with no box leaves it as it was. Changes nothing; what is given is the caller's own copy. */
    kept(forKey:string):NdcBox|null{
      return last&&layersOf(forKey)===last.layers?{...last.box}:null;
    },
    /** True when the work for this view is finished, box or no box. */
    done:(forKey:string)=>ready&&forKey===key,
    /** True when the shape this view needs is ready, so only the view's own (small) work is left. */
    shaped:(forKey:string)=>shaped&&forKey.slice(0,forKey.indexOf('@'))===shape,
    /** The balls that hold each cell through the whole beat, mesh by mesh in the order the view gave them: x, y, z and radius,
     * four numbers a ball, in the mesh's own space. Null until the shape this view needs is ready. Not to be written to. */
    whole:(forKey:string):readonly Float32Array[]|null=>shaped&&forKey.slice(0,forKey.indexOf('@'))===shape?cells.map(c=>c.whole):null,
    /** For measurement: the cells kept, and how many vertex-times the last finished view worked exactly. */
    cost:()=>({cells:cells.reduce((n,c)=>n+c.count,0),times:times.length,exact:exactWork}),
  };
}
