import {chartFrame,inBox,type ChartFrame} from './tissue-chart';

/** Which of the heart's outside has a place on the wall's chart, and how far inside that patch each vertex is.
 *
 * THE REGISTRATION IS THE ONLY JUDGE of whether a place on the heart has a place on the chart
 * (src/engine/registration/surface.mjs, `fromRest`): the front sheet and not a wall behind it, not a face seen at a graze, not a
 * second sheet in the patch's slab, inside the patch. Nothing here, and nothing in the shader, forms a second opinion: each vertex
 * is asked of the registration once (`placedVertices`), and the shader is given the answer as a number on each vertex.
 *
 * THE NUMBER (`insideMm`) is how far inside the patch a vertex is, in millimetres along the mesh's edges:
 * - 0 on a vertex with no place, and on every vertex that shares a face with one (the patch's RIM). A face that touches tissue
 *   with no place is therefore 0 at all three corners, and 0 across its whole area: no layer is drawn on it;
 * - on every other vertex, the shortest way along edges to the rim, and no more than `reachMm`.
 * A layer's strength rises from 0 over this number (config look.layers.patchFadeMm), so where the chart runs off its patch a
 * layer fades and never ends on a hard edge. The rim is a rule of the mesh, not a typed width.
 *
 * No runtime is imported here, and no browser: the film's heart can take the same number. */
export type Registration={fromRest(p:number[]):{ok:boolean}};

/** One byte a vertex: 1 where the registration gives the vertex's place at rest a place on the chart. Only vertices inside the
 * pin's box are asked; outside it nothing is on the chart. */
export function placedVertices(reg:Registration,positions:Float32Array,frame:ChartFrame=chartFrame()):Uint8Array{
  const n=positions.length/3,placed=new Uint8Array(n);
  for(let i=0;i<n;i++){
    const p:[number,number,number]=[positions[3*i],positions[3*i+1],positions[3*i+2]];
    if(inBox(frame,p)&&reg.fromRest(p).ok)placed[i]=1;
  }
  return placed;
}

/** How far inside the patch each vertex is, in mm along the mesh's edges, 0 on the rim and outside, at most `reachMm`. */
export function insideMm(positions:Float32Array,indices:Uint32Array,placed:Uint8Array,reachMm:number):Float32Array{
  const n=positions.length/3,rim=new Uint8Array(n),inside=new Float32Array(n);
  // The rim: every vertex of a face that has a vertex with no place. Only faces with a placed vertex matter.
  for(let f=0;f<indices.length;f+=3){
    const a=indices[f],b=indices[f+1],c=indices[f+2],count=placed[a]+placed[b]+placed[c];
    if(count>0&&count<3){rim[a]=1;rim[b]=1;rim[c]=1;}
  }
  // The neighbours of each placed vertex, along the edges of faces whose three vertices are all placed.
  const degree=new Uint32Array(n+1);
  const whole=(f:number)=>placed[indices[f]]&&placed[indices[f+1]]&&placed[indices[f+2]];
  for(let f=0;f<indices.length;f+=3)if(whole(f))for(let k=0;k<3;k++)degree[indices[f+k]+1]+=2;
  for(let i=0;i<n;i++)degree[i+1]+=degree[i];
  const next=new Uint32Array(degree[n]),fill=degree.slice(0,n);
  for(let f=0;f<indices.length;f+=3)if(whole(f))for(let k=0;k<3;k++){const v=indices[f+k];next[fill[v]++]=indices[f+(k+1)%3];next[fill[v]++]=indices[f+(k+2)%3];}
  const length=(a:number,b:number)=>Math.hypot(positions[3*a]-positions[3*b],positions[3*a+1]-positions[3*b+1],positions[3*a+2]-positions[3*b+2]);
  // Shortest ways from the rim, nearest first (a heap of [distance, vertex]). A placed vertex the rim does not reach by edges of
  // whole faces stays at the reach: it is an island with no edge to fade from.
  const far=new Float64Array(n).fill(Infinity),heapD:number[]=[],heapV:number[]=[];
  const push=(d:number,v:number)=>{let i=heapD.length;heapD.push(d);heapV.push(v);
    while(i>0){const up=(i-1)>>1;if(heapD[up]<=heapD[i])break;[heapD[up],heapD[i]]=[heapD[i],heapD[up]];[heapV[up],heapV[i]]=[heapV[i],heapV[up]];i=up;}};
  const pop=()=>{const d=heapD[0],v=heapV[0],lastD=heapD.pop()!,lastV=heapV.pop()!;
    if(heapD.length){heapD[0]=lastD;heapV[0]=lastV;let i=0;
      for(;;){const l=2*i+1,r=l+1;let least=i;if(l<heapD.length&&heapD[l]<heapD[least])least=l;if(r<heapD.length&&heapD[r]<heapD[least])least=r;if(least===i)break;
        [heapD[least],heapD[i]]=[heapD[i],heapD[least]];[heapV[least],heapV[i]]=[heapV[i],heapV[least]];i=least;}}
    return [d,v] as const;};
  for(let i=0;i<n;i++)if(placed[i]&&rim[i]){far[i]=0;push(0,i);}
  while(heapD.length){
    const [d,v]=pop();if(d>far[v]||d>=reachMm)continue;
    for(let e=degree[v];e<degree[v+1];e++){const w=next[e],to=d+length(v,w);if(to<far[w]){far[w]=to;push(to,w);}}
  }
  for(let i=0;i<n;i++)inside[i]=placed[i]&&!rim[i]?Math.min(reachMm,far[i]):0;
  return inside;
}

/** The strength a layer is allowed at a depth inside the patch: 0 on the rim, 1 from `fadeMm` in, smooth between. The shader
 * works the same curve (src/core/tissue-term.ts). */
export function patchFade(insideMm:number,fadeMm:number){
  if(!(fadeMm>0))return insideMm>0?1:0;
  const t=Math.min(1,Math.max(0,insideMm/fadeMm));return t*t*(3-2*t);
}
