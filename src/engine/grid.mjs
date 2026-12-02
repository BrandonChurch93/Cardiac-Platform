// Finite-volume toy patch. Each branch has a wide isthmus and a distinct
// exterior return. Both are cells in the same graph as the pacing sites.
import {cutMask} from './geometry.mjs';
export function makeGrid(config,spec,paths) {
  const demo=config.cases.wren, [nx,ny,nz]=spec.size, plane=nx*ny, n=plane*nz;
  const id=(x,y,z=0)=>x+y*nx+z*plane;
  const tissue=new Uint8Array(n), channel=new Uint8Array(n);
  const speeds=[0,demo.speeds.healthyMuscle.value,spec.weakSpeedMmPerMs,demo.speeds.channel1Entrance.value,
    ...demo.channels.map((_,i)=>demo.speeds['channel'+(i+1)].value)];
  const set=(x,y,t,c=0)=>{for(let z=0;z<nz;z++){const i=id(x,y,z); tissue[i]=t;channel[i]=c;}};
  for(let y=0;y<ny;y++)for(let x=0;x<=spec.healthySlabLastX;x++)set(x,y,1);
  const circuits=spec.channels.map(({start:[x0,y0],returnY,weakCells,entranceCells},k)=>{
    const length=demo.channels[k].length.value,width=demo.channels[k].width.value;
    const ylo=y0-Math.floor(width/2), left=x0-1,right=x0+length;
    for(let x=x0;x<right;x++) for(let y=ylo;y<ylo+width;y++)
      set(x,y,x-x0<entranceCells ? 3 : 4+k,k+1);
    for(let x=spec.healthySlabLastX+1;x<=left;x++)set(x,y0,1);
    const route=[[left,y0]];
    for(const [tx,ty] of [[left-2,y0],[left-2,returnY],[right+2,returnY],[right+2,y0],[right,y0]]){
      let [x,y]=route.at(-1);
      while(x!==tx || y!==ty){x+=Math.sign(tx-x);y+=Math.sign(ty-y);route.push([x,y]);}
    }
    // Both gates are healthy. A fixed extent of weak tissue on the return
    // determines its delay; no reference loop time enters this computation.
    const fraction=weakCells%1;
    const mixed=speeds.push(1/(fraction/speeds[2]+(1-fraction)/speeds[1]))-1;
    for(let j=0;j<route.length;j++)set(...route[j],j>0&&j<=weakCells ? 2 :
      j===Math.ceil(weakCells)&&fraction ? mixed : 1);
    return {name:demo.channels[k].name,ordinal:k+1,left:id(left,y0),right:id(right,y0),
      footprint:{x0,y0:ylo,lengthMm:length,widthMm:width}};
  });
  const blocked=cutMask(paths,spec);
  for(let i=0;i<n;i++)if(blocked[i%plane])tissue[i]=0;
  const dz=demo.wall.thinnest.value/(nz-1);
  const edgeTicks=[spec.cellMm,dz].map(step=>speeds.map(a=>speeds.map(b=>
    a&&b ? Math.round(step*(1/a+1/b)/(2*spec.tickMs)) : 0)));
  return {nx,ny,nz,plane,n,tissue,channel,circuits,edgeTicks,dz,id,blocked,speeds};
}

// Weighted six-neighbour Dijkstra with integer event times and a stable
// (time,index) heap. -1 denotes a dead or unreachable cell.
export function arrival(g,source,allowed=()=>true,end=-1,predecessors=null) {
  const dist=new Int32Array(g.n).fill(-1), heap=[], weights=[];
  const less=(t,node,pos)=>t<weights[pos] || (t===weights[pos]&&node<heap[pos]);
  function push(v,t){let i=heap.length;while(i){const p=(i-1)>>1;if(!less(t,v,p))break;
    heap[i]=heap[p];weights[i]=weights[p];i=p;}heap[i]=v;weights[i]=t;}
  if(!g.tissue[source]||!allowed(source))return dist;
  push(source,0);dist[source]=0;
  while(heap.length){
    const v=heap[0],t=weights[0],last=heap.pop(),wt=weights.pop();
    if(heap.length){let i=0;while(i*2+1<heap.length){let j=i*2+1;
      if(j+1<heap.length&&less(weights[j+1],heap[j+1],j))j++;
      if(weights[j]>wt || (weights[j]===wt&&heap[j]>=last))break;
      heap[i]=heap[j];weights[i]=weights[j];i=j;} heap[i]=last;weights[i]=wt;}
    if(dist[v]!==t)continue;
    if(v===end)break;
    const relax=(w,axis)=>{if(!g.tissue[w]||!allowed(w))return;
      const nt=t+g.edgeTicks[axis][g.tissue[v]][g.tissue[w]];
      if(dist[w]===-1||nt<dist[w]){dist[w]=nt;if(predecessors)predecessors[w]=v;push(w,nt);}};
    const x=v%g.nx,y=Math.floor(v/g.nx)%g.ny;
    if(x>0)relax(v-1,0); if(x+1<g.nx)relax(v+1,0);
    if(y>0)relax(v-g.nx,0);if(y+1<g.ny)relax(v+g.nx,0);
    if(v>=g.plane)relax(v-g.plane,1);if(v+g.plane<g.n)relax(v+g.plane,1);
  }
  return dist;
}
