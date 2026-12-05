/** Where a ray meets the heart's drawn surface, for the pointer's light.
 *
 * The kit (kit/02-SUBJECT.md, "The pointer"): "Over tissue the ring lies on
 * the surface and lights it softly."
 *
 * The triangles are sorted once into a grid of boxes; a ray then tests only
 * the triangles in the boxes it passes through, nearest first. Everything is
 * in one space (the heart's own rest space, mm) and nothing here knows of a
 * renderer, a camera or a page. */

export type Point=readonly [number,number,number];
export interface TissueGrid {
  /** Nine numbers a triangle: x, y, z of its three corners. */
  triangles:Float32Array;
  /** The grid's low corner, the size of one box, and the number of boxes along each axis. */
  min:[number,number,number];cell:[number,number,number];cells:[number,number,number];
  /** Box b holds the triangles `items[start[b]]` to `items[start[b+1]-1]`. */
  start:Uint32Array;items:Uint32Array;
  /** One mark a triangle, so that a triangle lying in several boxes is tested once a ray. */
  seen:Uint32Array;ray:number;
}

const AXES=[0,1,2] as const;
const boxOf=(grid:Pick<TissueGrid,'min'|'cell'|'cells'>,axis:0|1|2,value:number)=>
  Math.min(grid.cells[axis]-1,Math.max(0,Math.floor((value-grid.min[axis])/grid.cell[axis])));

/** Sort triangles (nine numbers each) into about `boxes` boxes. Triangles with a number that is not finite are left out. */
export function tissueGrid(triangles:Float32Array,boxes=32768):TissueGrid|null{
  const count=Math.floor(triangles.length/9),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  const whole=new Uint8Array(count);let any=false;
  for(let t=0;t<count;t++){
    let ok=true;for(let k=0;k<9;k++)if(!Number.isFinite(triangles[t*9+k])){ok=false;break;}
    if(!ok)continue;
    whole[t]=1;any=true;
    for(let k=0;k<9;k++){const v=triangles[t*9+k]!,a=k%3;if(v<lo[a]!)lo[a]=v;if(v>hi[a]!)hi[a]=v;}
  }
  if(!any)return null;
  // A thin margin, so that a flat set of triangles still has boxes with a thickness.
  const span=AXES.map(a=>hi[a]!-lo[a]!),longest=Math.max(span[0]!,span[1]!,span[2]!,1e-6),pad=longest*1e-4;
  const min:[number,number,number]=[lo[0]!-pad,lo[1]!-pad,lo[2]!-pad],size=span.map(s=>s+2*pad);
  // Boxes as near to cubes as the shape allows.
  const side=Math.cbrt(size[0]!*size[1]!*size[2]!/Math.max(1,boxes));
  const cells=size.map(s=>Math.max(1,Math.min(128,Math.round(s/Math.max(side,1e-9))))) as [number,number,number];
  const cell=AXES.map(a=>size[a]!/cells[a]) as [number,number,number];
  const grid={min,cell,cells},total=cells[0]*cells[1]*cells[2],start=new Uint32Array(total+1);
  const range=new Int32Array(6);
  const reach=(t:number)=>{
    for(const a of AXES){
      const p=triangles[t*9+a]!,q=triangles[t*9+3+a]!,r=triangles[t*9+6+a]!;
      range[a]=boxOf(grid,a,Math.min(p,q,r));range[3+a]=boxOf(grid,a,Math.max(p,q,r));
    }
  };
  const each=(visit:(box:number)=>void)=>{
    for(let z=range[2]!;z<=range[5]!;z++)for(let y=range[1]!;y<=range[4]!;y++)for(let x=range[0]!;x<=range[3]!;x++)visit(x+cells[0]*(y+cells[1]*z));
  };
  for(let t=0;t<count;t++)if(whole[t]){reach(t);each(box=>{start[box+1]!++;});}
  for(let b=0;b<total;b++)start[b+1]!+=start[b]!;
  const items=new Uint32Array(start[total]!),next=start.slice(0,total);
  for(let t=0;t<count;t++)if(whole[t]){reach(t);each(box=>{items[next[box]!++]=t;});}
  return {triangles,min,cell,cells,start,items,seen:new Uint32Array(count),ray:0};
}

/** Distance along the ray to triangle `t`, either face; Infinity when it misses. `direction` need not have length 1. */
export function hitTriangle(triangles:Float32Array,t:number,origin:Point,direction:Point){
  const i=t*9,ax=triangles[i]!,ay=triangles[i+1]!,az=triangles[i+2]!;
  const e1x=triangles[i+3]!-ax,e1y=triangles[i+4]!-ay,e1z=triangles[i+5]!-az,e2x=triangles[i+6]!-ax,e2y=triangles[i+7]!-ay,e2z=triangles[i+8]!-az;
  const [dx,dy,dz]=direction,px=dy*e2z-dz*e2y,py=dz*e2x-dx*e2z,pz=dx*e2y-dy*e2x,det=e1x*px+e1y*py+e1z*pz;
  if(Math.abs(det)<1e-12)return Infinity;
  const inv=1/det,tx=origin[0]-ax,ty=origin[1]-ay,tz=origin[2]-az,u=(tx*px+ty*py+tz*pz)*inv;
  if(u<0||u>1)return Infinity;
  const qx=ty*e1z-tz*e1y,qy=tz*e1x-tx*e1z,qz=tx*e1y-ty*e1x,v=(dx*qx+dy*qy+dz*qz)*inv;
  if(v<0||u+v>1)return Infinity;
  const along=(e2x*qx+e2y*qy+e2z*qz)*inv;
  return along>=0?along:Infinity;
}

/** The nearest point of the surface along the ray from `origin`, or null. `along` is in units of `direction`'s length;
 * `triangle` is the one met, counted as `grid.triangles` counts them. */
export function hitTissue(grid:TissueGrid,origin:Point,direction:Point):{along:number;point:[number,number,number];triangle:number}|null{
  if(![...origin,...direction].every(Number.isFinite)||(direction[0]===0&&direction[1]===0&&direction[2]===0))return null;
  // Where the ray is inside the grid's own box.
  let enter=0,leave=Infinity;
  for(const a of AXES){
    const low=grid.min[a],high=low+grid.cell[a]*grid.cells[a],d=direction[a],o=origin[a];
    if(d===0){if(o<low||o>high)return null;continue;}
    const t1=(low-o)/d,t2=(high-o)/d;
    enter=Math.max(enter,Math.min(t1,t2));leave=Math.min(leave,Math.max(t1,t2));
  }
  if(enter>leave)return null;
  const at=[0,0,0],step=[0,0,0],nextAt=[Infinity,Infinity,Infinity],perBox=[Infinity,Infinity,Infinity];
  for(const a of AXES){
    const d=direction[a],here=origin[a]+d*enter;
    at[a]=boxOf(grid,a,here);
    if(d===0)continue;
    step[a]=d>0?1:-1;perBox[a]=grid.cell[a]/Math.abs(d);
    const wall=grid.min[a]+grid.cell[a]*(at[a]!+(d>0?1:0));
    nextAt[a]=(wall-origin[a])/d;
  }
  if(++grid.ray>=0xffffffff){grid.seen.fill(0);grid.ray=1;}
  let best=Infinity,met=-1;
  for(;;){
    const box=at[0]!+grid.cells[0]*(at[1]!+grid.cells[1]*at[2]!);
    for(let k=grid.start[box]!;k<grid.start[box+1]!;k++){
      const t=grid.items[k]!;
      if(grid.seen[t]===grid.ray)continue;
      grid.seen[t]=grid.ray;
      const along=hitTriangle(grid.triangles,t,origin,direction);
      if(along<best){best=along;met=t;}
    }
    const a=nextAt[0]!<=nextAt[1]!?(nextAt[0]!<=nextAt[2]!?0:2):(nextAt[1]!<=nextAt[2]!?1:2),out=nextAt[a]!;
    // A hit before this box ends is the nearest: every triangle nearer lies in a box already passed.
    if(best<=out||out>leave)break;
    at[a]!+=step[a]!;
    if(at[a]!<0||at[a]!>=grid.cells[a])break;
    nextAt[a]=out+perBox[a]!;
  }
  if(best===Infinity)return null;
  return {along:best,point:[origin[0]+direction[0]*best,origin[1]+direction[1]*best,origin[2]+direction[2]*best],triangle:met};
}
