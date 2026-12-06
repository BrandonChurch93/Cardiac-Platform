import {outside,type Mesh,type Slice} from '../app/sliceMesh';

type Triangles={xyz:Float32Array;index:Uint16Array|Uint32Array};
// (across, depth, up) in a single oblique section frame. Depth increases
// toward the viewer. The clipping program, section contours and glass plane
// must use the same basis; none of them reads the camera or renderer.
const angle=.72, nx=Math.sin(angle),nz=Math.cos(angle);
export const sectionNormal=Object.freeze([nx,0,nz] as const);
export function sectionMesh(name:string,{xyz,index}:Triangles):Mesh {
  const p=new Float32Array(xyz.length);
  for(let i=0;i<xyz.length;i+=3){
    p[i]=nz*xyz[i]-nx*xyz[i+2];p[i+1]=nx*xyz[i]+nz*xyz[i+2];p[i+2]=xyz[i+1];
  }
  return {name,xyz:p,idx:index};
}

type Edge={layer:number;y0:number;y1:number;x0:number;slope:number};
const xAt=(e:Edge,y:number)=>e.x0+(y-e.y0)*e.slope;
// Horizontal bands have real triangle-plane intersections at both ends.
// Fill shell parity minus the union of cavity parities. Split again wherever
// edges cross within a band. The perimeter is vector geometry, not texels.
export function sectionBands(s:Slice){
  const starts=new Map<number,Edge[]>(),ends=new Map<number,Edge[]>(),levels=new Set<number>();
  const names=[outside,...Object.keys(s.lines).filter(id=>id!==outside)];
  for(const [layer,id] of names.entries())for(let [x0,y0,x1,y1] of s.lines[id]){
    if(y0===y1)continue;
    if(y1<y0){[y0,y1]=[y1,y0];[x0,x1]=[x1,x0];}
    const e={layer,y0,y1,x0,slope:(x1-x0)/(y1-y0)};
    if(!starts.has(y0))starts.set(y0,[]);if(!ends.has(y1))ends.set(y1,[]);
    starts.get(y0)!.push(e);ends.get(y1)!.push(e);levels.add(y0);levels.add(y1);
  }
  const ys=[...levels].sort((a,b)=>a-b),active=new Set<Edge>();
  const pos:number[]=[],uv:number[]=[],rim:number[]=[];
  function vertex(x:number,y:number,l:Edge,r:Edge){
    pos.push(nz*x+nx*s.y,y,-nx*x+nz*s.y);uv.push(x/19,y/19);
    rim.push(Math.max(0,(x-xAt(l,y))/Math.hypot(1,l.slope)),Math.max(0,(xAt(r,y)-x)/Math.hypot(1,r.slope)));
  }
  for(let i=0;i<ys.length-1;i++){
    const a=ys[i],b=ys[i+1];for(const e of ends.get(a)??[])active.delete(e);for(const e of starts.get(a)??[])active.add(e);
    if(b-a<1e-8)continue;
    const edges=[...active],rows=[a,b];
    for(let j=0;j<edges.length;j++)for(let k=j+1;k<edges.length;k++){
      const e=edges[j],f=edges[k],d=f.slope-e.slope;if(Math.abs(d)<1e-12)continue;
      const h=a+(xAt(e,a)-xAt(f,a))/d;if(h>a+1e-8&&h<b-1e-8)rows.push(h);
    }
    rows.sort((u,v)=>u-v);
    for(let k=1;k<rows.length;k++){
      const y0=rows[k-1],y1=rows[k];if(y1-y0<1e-8)continue;
      const mid=(y0+y1)/2;edges.sort((e,f)=>xAt(e,mid)-xAt(f,mid));
      const inside=new Uint8Array(names.length);let holes=0,left:Edge|undefined;
      for(const e of edges){
        const was=inside[0]===1&&holes===0;inside[e.layer]^=1;if(e.layer)holes+=inside[e.layer]?1:-1;
        const wall=inside[0]===1&&holes===0;if(!was&&wall)left=e;
        else if(was&&!wall&&left){
          const l=left,r=e,lo0=xAt(l,y0),hi0=xAt(r,y0),lo1=xAt(l,y1),hi1=xAt(r,y1);
          vertex(lo0,y0,l,r);vertex(hi0,y0,l,r);vertex(hi1,y1,l,r);
          vertex(lo0,y0,l,r);vertex(hi1,y1,l,r);vertex(lo1,y1,l,r);left=undefined;
        }
      }
    }
  }
  return {pos:new Float32Array(pos),uv:new Float32Array(uv),rim:new Float32Array(rim)};
}
