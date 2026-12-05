// The truth instrument for the scar layer: the part with no browser in it.
//
// Two pictures of the same held frame are compared, one with the Scar layer on and one with it off.
// Every pixel that changed is carried back: pixel -> the triangle of the heart's outside drawn there
// -> its place on the chart (the registration's own fromFace) -> the engine's tissue byte of that cell.
// A changed pixel must land on a cell that is not healthy. The verdict is FAIL when
//   - no pixel changed (the scar is not drawn: never a pass),
//   - a changed pixel lands on a healthy cell, on tissue with no place on the chart, or off the heart,
//   - the switch was not taken by the page, or two pictures of the same state differ (not steady).
//
// The pixel-to-triangle step is done here, not by the page: the outside mesh is moved by the product's own
// beat to the frame's time and drawn into a depth buffer with the camera the page's readout reports
// (src/core/SceneCore.ts, draw; src/core/scene-readout.ts). `outlineOf` gives the box of the moved vertices
// so the caller can check this camera against the page's own heart.outline before trusting a verdict.
import * as M from './model.mjs';

const HEALTHY=1;

/** The eye and screen of the product's scene. `camera` as the readout gives it (degrees); `box` = the canvas's CSS box [left,top,width,height]. */
export function sceneView(camera,box){
  const t=Math.tan(camera.fovDeg*Math.PI/360),z=290*Math.tan(35*Math.PI/360)/t,a=camera.azimuth*Math.PI/180,e=camera.elevation*Math.PI/180,ring=z*Math.cos(e);
  const eye=[ring*Math.sin(a),z*Math.sin(e),ring*Math.cos(a)],f=M.unit(M.mul(eye,-1)),r=M.unit(M.cross(f,[0,1,0])),u=M.cross(r,f);
  const aspect=box[2]/box[3],scale=M.organScale(aspect);
  /** Heart-local millimetres -> [page x, page y, depth along the view]. */
  const toScreen=p=>{const d=M.sub(M.mul(p,scale),eye),w=M.dot(d,f);return [box[0]+(M.dot(d,r)/(w*t*aspect)+1)/2*box[2],box[1]+(1-M.dot(d,u)/(w*t))/2*box[3],w];};
  return {eye,scale,toScreen,eyeLocal:M.mul(eye,1/scale)};
}

/** Every vertex of the mesh, moved and put on the page: Float64Array of x, y, depth. */
export function screenVertices(mesh,view,move=null){
  const P=mesh.positions,n=P.length/3,S=new Float64Array(P.length);
  for(let i=0;i<n;i++){const p=[P[3*i],P[3*i+1],P[3*i+2]],q=view.toScreen(move?move(p):p);S[3*i]=q[0];S[3*i+1]=q[1];S[3*i+2]=q[2];}
  return S;
}

/** The box [left,top,right,bottom] around every moved vertex: the page's heart.outline, worked out here. */
export function outlineOf(S){
  const o=[Infinity,Infinity,-Infinity,-Infinity];
  for(let i=0;i<S.length;i+=3){o[0]=Math.min(o[0],S[i]);o[1]=Math.min(o[1],S[i+1]);o[2]=Math.max(o[2],S[i]);o[3]=Math.max(o[3],S[i+1]);}
  return o;
}

/**
 * Which triangle is drawn at the centre of each page pixel, and where in it. Front faces only (the tissue
 * material draws front faces), nearest wins. Returns face (-1 where the heart is not drawn) and the
 * triangle weights b1, b2 of its second and third corner, corrected for perspective.
 */
export function rasterFaces(mesh,S,width,height){
  const I=mesh.indices,nf=I.length/3,face=new Int32Array(width*height).fill(-1),near=new Float32Array(width*height),b1=new Float32Array(width*height),b2=new Float32Array(width*height);
  for(let f=0;f<nf;f++){
    const i0=3*I[3*f],i1=3*I[3*f+1],i2=3*I[3*f+2];
    const x0=S[i0],y0=S[i0+1],w0=S[i0+2],x1=S[i1],y1=S[i1+1],w1=S[i1+2],x2=S[i2],y2=S[i2+1],w2=S[i2+2];
    if(!(w0>1&&w1>1&&w2>1))continue;
    // Page y runs down, so a triangle that faces the eye (counter-clockwise seen from outside) has a negative area here.
    const area=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(!(area<0))continue;
    const xa=Math.max(0,Math.floor(Math.min(x0,x1,x2)-.5)),xb=Math.min(width-1,Math.ceil(Math.max(x0,x1,x2)-.5));
    const ya=Math.max(0,Math.floor(Math.min(y0,y1,y2)-.5)),yb=Math.min(height-1,Math.ceil(Math.max(y0,y1,y2)-.5));
    for(let y=ya;y<=yb;y++)for(let x=xa;x<=xb;x++){
      const px=x+.5,py=y+.5;
      const l1=((px-x0)*(y2-y0)-(x2-x0)*(py-y0))/area,l2=((x1-x0)*(py-y0)-(px-x0)*(y1-y0))/area,l0=1-l1-l2;
      if(l0<0||l1<0||l2<0)continue;
      const q0=l0/w0,q1=l1/w1,q2=l2/w2,q=q0+q1+q2,k=y*width+x;
      if(q>near[k]){near[k]=q;face[k]=f;b1[k]=q1/q;b2[k]=q2/q;}
    }
  }
  return {face,b1,b2,width,height};
}

/** Pixels (index list) where two RGBA pictures of the same size differ in red, green or blue, inside `box` [left,top,width,height]. */
export function differing(a,b,width,height,box){
  const out=[],xa=Math.max(0,Math.floor(box[0])),xb=Math.min(width,Math.ceil(box[0]+box[2])),ya=Math.max(0,Math.floor(box[1])),yb=Math.min(height,Math.ceil(box[1]+box[3]));
  for(let y=ya;y<yb;y++)for(let x=xa;x<xb;x++){const k=4*(y*width+x);if(a[k]!==b[k]||a[k+1]!==b[k+1]||a[k+2]!==b[k+2])out.push(y*width+x);}
  return out;
}

/** Carries a page pixel back to the chart: {face:-1} off the heart, {ok:false,reason} with no place, or {ok:true,cell:[u,v],tissue}. Kept once per pixel. */
export function carrier(raster,reg,wall){
  const [nx,ny,nz]=wall.dimensions,outer=nz-1,kept=new Map();
  return k=>{
    let c=kept.get(k);if(c)return c;
    const f=raster.face[k];
    if(f<0)c={face:-1};
    else{
      const w1=raster.b1[k],w2=raster.b2[k],a=reg.fromFace(f,[Math.max(0,1-w1-w2),w1,w2]);
      if(!a.ok)c={face:f,ok:false,reason:a.reason};
      // A chart cell is the whole-number point nearest the place: the engine's cells stand on whole numbers.
      else{const u=Math.round(a.uv[0]),v=Math.round(a.uv[1]);c={face:f,ok:true,cell:[u,v],tissue:wall.tissue[u+nx*(v+ny*outer)]};}
    }
    kept.set(k,c);return c;
  };
}

const KIND={scar:0,healthy:1,noPlace:2,off:3};
const kindOf=c=>c.face<0?KIND.off:!c.ok?KIND.noPlace:c.tissue===HEALTHY?KIND.healthy:KIND.scar;

/**
 * The verdict. `changed` and `unsteady` are pixel index lists (Scar on against Scar off; Scar on against Scar on again).
 * `switched` says whether the page itself reported the layer off after it was asked.
 * A pixel is judged by its own centre. A pixel that fails by its centre is given to the best of its eight
 * neighbours, because the page's picture is an average of sub-samples about a pixel wide (SceneCore.ts, draw):
 * a pixel on the scar's edge or the heart's edge carries part of its neighbour.
 */
export function judge({changed,unsteady,switched,carry,raster,wall,layer='Scar'}){
  const {width,height}=raster,[nx,ny,nz]=wall.dimensions,outer=nz-1,tissueAt=(u,v)=>wall.tissue[u+nx*(v+ny*outer)];
  const count={changed:changed.length,scar:0,byNeighbour:0,healthy:0,noPlace:0,offHeart:0},byTissue={},reasons={},worst=[];
  const cellsChanged=new Set();
  // How many cells a healthy cell lies from the nearest cell that is not healthy (any direction, whole cells).
  const farFromScar=(u,v)=>{for(let r=1;r<Math.max(nx,ny);r++)for(let y=Math.max(0,v-r);y<=Math.min(ny-1,v+r);y++)for(let x=Math.max(0,u-r);x<=Math.min(nx-1,u+r);x++)
    if(Math.max(Math.abs(x-u),Math.abs(y-v))===r&&tissueAt(x,y)!==HEALTHY)return r;return Infinity;};
  const far={1:0,2:0,more:0};
  for(const k of changed){
    const x=k%width,y=(k-x)/width;let c=carry(k),kind=kindOf(c),own=true;
    if(kind!==KIND.scar)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      const X=x+dx,Y=y+dy;if((!dx&&!dy)||X<0||Y<0||X>=width||Y>=height)continue;
      const n=carry(Y*width+X),nk=kindOf(n);if(nk<kind){c=n;kind=nk;own=false;}
    }
    if(kind===KIND.scar){count.scar++;if(!own)count.byNeighbour++;byTissue[c.tissue]=(byTissue[c.tissue]??0)+1;cellsChanged.add(c.cell[0]+nx*c.cell[1]);continue;}
    if(kind===KIND.healthy){count.healthy++;const r=farFromScar(...c.cell);far[r<=1?1:r<=2?2:'more']++;if(worst.length<3)worst.push({pixel:[x,y],cell:c.cell,cellsFromScar:r});}
    else if(kind===KIND.noPlace){count.noPlace++;reasons[c.reason]=(reasons[c.reason]??0)+1;if(worst.length<3)worst.push({pixel:[x,y],why:c.reason});}
    else{count.offHeart++;if(worst.length<3)worst.push({pixel:[x,y],why:'no heart is drawn here'});}
  }
  const fails=[];
  if(!switched)fails.push(`the switch was not taken: the page does not say the ${layer} layer is off after it was asked`);
  if(unsteady.length)fails.push(`the picture is not steady: ${unsteady.length} pixels differ between two pictures of the same state`);
  if(!changed.length)fails.push(`the ${layer.toLowerCase()} is not drawn: no pixel changed between ${layer} on and ${layer} off`);
  const bad=count.healthy+count.noPlace+count.offHeart;
  if(bad)fails.push(`${bad} changed pixels are not ${layer.toLowerCase()}: ${count.healthy} on healthy cells, ${count.noPlace} on tissue with no place on the chart, ${count.offHeart} off the heart`);
  return {pass:!fails.length,fails,count,byTissue,reasons,healthyCellsFromScar:far,examples:worst,cellsChanged:cellsChanged.size,unsteady:unsteady.length,switched};
}

/** Of the cells that are not healthy and can be seen in this picture, how many have a changed pixel. A figure, not part of the verdict. */
export function coverage(raster,carry,changed,wall){
  const [nx]=wall.dimensions,seen=new Map(),hit=new Set(changed);
  for(let k=0;k<raster.face.length;k++){if(raster.face[k]<0)continue;const c=carry(k);if(!c.ok||c.tissue===HEALTHY)continue;
    const id=c.cell[0]+nx*c.cell[1],s=seen.get(id)??{tissue:c.tissue,pixels:0,changed:0};s.pixels++;if(hit.has(k))s.changed++;seen.set(id,s);}
  const by={};
  for(const s of seen.values()){const t=by[s.tissue]??={cellsInSight:0,cellsChanged:0,pixels:0,pixelsChanged:0};t.cellsInSight++;if(s.changed)t.cellsChanged++;t.pixels+=s.pixels;t.pixelsChanged+=s.changed;}
  return by;
}

const TISSUE={0:'dead',2:'weak return',3:'entrance',4:'channel 1',5:'channel 2',6:'channel 3'};
export const tissueName=t=>TISSUE[t]??(t>=7?'mixed':'tissue '+t);

/** The closing lines, plain words. The last line is the verdict. */
export function lines(result,cover=null,layer='Scar'){
  const c=result.count,out=[];
  out.push(`changed pixels: ${c.changed}`);
  out.push(`  on cells that are not healthy: ${c.scar} (of these ${c.byNeighbour} carried by a neighbouring pixel)`);
  out.push(`  on healthy cells: ${c.healthy}`+(c.healthy?` (1 cell from the nearest not-healthy cell: ${result.healthyCellsFromScar[1]}; 2 cells: ${result.healthyCellsFromScar[2]}; more: ${result.healthyCellsFromScar.more})`:''));
  out.push(`  on tissue with no place on the chart: ${c.noPlace}`+(c.noPlace?` (${Object.entries(result.reasons).map(([k,v])=>k+' '+v).join(', ')})`:''));
  out.push(`  off the heart: ${c.offHeart}`);
  if(c.scar)out.push('  by tissue: '+Object.entries(result.byTissue).map(([t,n])=>`${tissueName(+t)} ${n}`).join(', ')+`; cells touched: ${result.cellsChanged}`);
  for(const e of result.examples)out.push('  example: pixel ['+e.pixel.join(',')+']'+(e.cell?` cell [${e.cell.join(',')}], ${e.cellsFromScar} cells from the nearest not-healthy cell`:' '+e.why));
  out.push(`pixels that differ between two pictures of ${layer} on: ${result.unsteady}`);
  out.push(`the page says ${layer} is off after it was asked: ${result.switched?'yes':'no'}`);
  if(cover)for(const [t,v] of Object.entries(cover))out.push(`in sight, ${tissueName(+t)}: ${v.cellsInSight} cells, ${v.cellsChanged} with a changed pixel; ${v.pixels} pixels, ${v.pixelsChanged} changed`);
  out.push(result.pass?`PASS: every changed pixel is on a cell that is not healthy`:'FAIL: '+result.fails.join('; '));
  return out;
}
